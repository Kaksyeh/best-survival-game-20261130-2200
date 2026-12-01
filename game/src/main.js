// Entry point for ASHEN TIDE: the game loop, state machine, camera,
// crafting placement, snares, sounds, and the deterministic shot hook
// (?shot=<name>&seed=<n>) that sets an exact reproducible scene.
(function (global) {
  'use strict';

  var AT = global.AT;

  var canvas;
  var ctx;
  var game = null;
  var audio = null;
  var muted = false;

  function blip(freq, dur) {
    if (muted || !audio) return;
    try {
      var o = audio.createOscillator();
      var g = audio.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.06, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g);
      g.connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + dur);
    } catch (e) { /* audio is decoration, never fatal */ }
  }

  function ensureAudio() {
    if (audio) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audio = new AC();
    } catch (e) { audio = null; }
  }

  function newGame(seed) {
    var rng = AT.makeRng(seed);
    var world = AT.createWorld(seed);
    var g = {
      seed: seed,
      rng: rng,
      world: world,
      clock: AT.createClock(1, 20),
      weather: AT.createWeather(rng),
      inv: AT.createInventory(),
      player: AT.createPlayer(world.island.cx, world.island.cy + 40),
      creatures: AT.createCreatures(),
      input: null,
      state: 'title',
      craftOpen: false,
      prompt: null,
      floaters: [],
      time: 0,
      shake: 0,
      flashRed: 0,
      blinkOn: true,
      blinkT: 0,
      cam: { x: 0, y: 0 },
      stats: { days: 0, gathered: 0, driven: 0 },
      shotMode: false,
      blip: blip
    };
    g.input = AT.createInput(canvas);
    return g;
  }

  function placeStructure(game, kind) {
    var p = game.player;
    var x = p.x + p.face * 56;
    var y = p.y + 10;
    x = Math.max(60, Math.min(AT.WORLD_W - 60, x));
    y = Math.max(60, Math.min(AT.WORLD_H - 60, y));
    if (kind === 'campfire') game.world.campfires.push({ x: x, y: y });
    if (kind === 'barricade') game.world.barricades.push({ x: x, y: y, hp: 2 });
    if (kind === 'snare') game.world.snares.push({ x: x, y: y, timer: 45, caught: false });
    game.floaters.push({ x: x, y: y - 30, text: kind + ' built', life: 1.4, color: '#ffd76a' });
  }

  function tryCraft(game, recipe) {
    if (!AT.invCanCraft(game.inv, recipe)) return false;
    AT.invCraft(game.inv, recipe);
    if (recipe.place) placeStructure(game, recipe.place);
    else if (recipe.makes === 'torch') game.floaters.push({ x: game.player.x, y: game.player.y - 34, text: 'torch lit', life: 1.3, color: '#ffd76a' });
    else game.floaters.push({ x: game.player.x, y: game.player.y - 34, text: '+1 ' + AT.ITEMS[recipe.makes].name.toLowerCase(), life: 1.3, color: '#cfe8a8' });
    blip(740, 0.1);
    return true;
  }

  function useSlot(game, index) {
    var item = AT.SLOTS[index];
    if (!item) return;
    var p = game.player;
    if (item === 'rawfish' || item === 'cookedfish') {
      var meal = AT.invEat(game.inv, item);
      if (!meal) return;
      p.hunger = Math.min(100, p.hunger + meal.hunger);
      if (meal.sick) { p.sick = 5; game.floaters.push({ x: p.x, y: p.y - 34, text: 'that tasted wrong…', life: 1.4, color: '#9fe08a' }); }
      else game.floaters.push({ x: p.x, y: p.y - 34, text: '+' + meal.hunger + ' hunger', life: 1.3, color: '#e0a458' });
      blip(440, 0.08);
    } else if (item === 'bandage') {
      if (!AT.invUseBandage(game.inv)) return;
      p.hp = Math.min(100, p.hp + 25);
      game.floaters.push({ x: p.x, y: p.y - 34, text: '+25 health', life: 1.3, color: '#e8ddc4' });
      blip(560, 0.08);
    }
  }

  function updatePrompt(game) {
    var p = game.player;
    if (game.state !== 'play') { game.prompt = null; return; }
    if (p.fishing && p.fishing.stage === 'bite') { game.prompt = 'BITE!  Press E!'; return; }
    if (p.cooking) { game.prompt = 'Cooking fish…'; return; }
    var near = AT.nearestResource(game.world, p.x, p.y, 58);
    if (near) { game.prompt = 'E — gather ' + AT.ITEMS[near.kind].name.toLowerCase(); return; }
    var fire = AT.nearestCampfire(game.world, p.x, p.y, 90);
    if (fire && (game.inv.counts.rawfish || 0) > 0) { game.prompt = 'E — cook fish at the campfire'; return; }
    if (!p.fishing && p.fishCd <= 0 && AT.shoreDistance(p.x, p.y) < 46) { game.prompt = 'F — cast a line'; return; }
    game.prompt = null;
  }

  function updateCamera(game, dt) {
    var p = game.player;
    var tx = p.x + p.vx * 0.35 - AT.VIEW_W / 2;
    var ty = p.y + p.vy * 0.35 - AT.VIEW_H / 2;
    tx = Math.max(0, Math.min(AT.WORLD_W - AT.VIEW_W, tx));
    ty = Math.max(0, Math.min(AT.WORLD_H - AT.VIEW_H, ty));
    var k = Math.min(1, dt * 5);
    game.cam.x += (tx - game.cam.x) * k;
    game.cam.y += (ty - game.cam.y) * k;
  }

  function updateSnares(game, dt) {
    for (var i = game.world.snares.length - 1; i >= 0; i--) {
      var s = game.world.snares[i];
      s.timer -= dt;
      if (s.timer <= 0) {
        game.world.snares.splice(i, 1);
        AT.invAdd(game.inv, 'rawfish', 1);
        game.stats.gathered += 1;
        game.floaters.push({ x: game.player.x, y: game.player.y - 34, text: 'snare caught a fish! +1 raw fish', life: 1.6, color: '#7fb3c8' });
        blip(880, 0.09);
      }
    }
  }

  function handleKeys(game) {
    var input = game.input;
    if (AT.inputPressed(input, 'KeyC') || AT.inputPressed(input, 'Tab')) {
      if (game.state === 'play') game.craftOpen = !game.craftOpen;
    }
    if (AT.inputPressed(input, 'KeyP') && game.state === 'play') game.state = 'pause';
    else if (AT.inputPressed(input, 'KeyP') && game.state === 'pause') game.state = 'play';
    if (AT.inputPressed(input, 'KeyM')) muted = !muted;
    if (game.state === 'title' && (AT.inputPressed(input, 'Enter') || input.clicked)) {
      ensureAudio();
      game.state = 'play';
    }
    if ((game.state === 'over' || game.state === 'win') && AT.inputPressed(input, 'KeyR')) {
      var seed = 'ashen-' + Math.floor(Math.random() * 100000);
      var fresh = newGame(seed);
      fresh.state = 'play';
      game = fresh;
      window.ATGame = game;
      return game;
    }
    if (game.state !== 'play') return game;
    if (AT.inputPressed(input, 'KeyE') || AT.inputPressed(input, 'KeyF')) {
      var res = AT.playerInteract(game);
      if (res === 'gather') game.stats.gathered += 1;
    }
    if (game.craftOpen) {
      for (var i = 0; i < AT.RECIPES.length; i++) {
        if (AT.inputPressed(input, 'Digit' + (i + 1))) tryCraft(game, AT.RECIPES[i]);
      }
    } else {
      for (var s = 0; s < AT.SLOTS.length; s++) {
        if (AT.inputPressed(input, 'Digit' + (s + 1))) useSlot(game, s);
      }
    }
    if (input.clicked) handleClick(game);
    return game;
  }

  function handleClick(game) {
    var input = game.input;
    var mx = input.mouseX;
    var my = input.mouseY;
    if (game.craftOpen) {
      var rects = AT.craftRects();
      for (var i = 0; i < rects.length; i++) {
        var r = rects[i];
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
          tryCraft(game, r.recipe);
          return;
        }
      }
    }
    var slots = AT.slotRects();
    for (var s = 0; s < slots.length; s++) {
      var sl = slots[s];
      if (mx >= sl.x && mx <= sl.x + sl.w && my >= sl.y && my <= sl.y + sl.h) {
        useSlot(game, s);
        return;
      }
    }
    var res = AT.playerInteract(game);
    if (res === 'gather') game.stats.gathered += 1;
  }

  function update(game, dt) {
    game.time += dt;
    game.blinkT += dt;
    if (game.blinkT > 0.5) { game.blinkT = 0; game.blinkOn = !game.blinkOn; }
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 22);
    if (game.flashRed > 0) game.flashRed -= dt;
    for (var k in game.inv.flash) {
      if (game.inv.flash[k] > 0) game.inv.flash[k] -= dt;
    }
    for (var i = game.floaters.length - 1; i >= 0; i--) {
      var f = game.floaters[i];
      f.life -= dt;
      f.y -= 22 * dt;
      if (f.life <= 0) game.floaters.splice(i, 1);
    }
    if (game.state !== 'play') return;
    var dawned = AT.updateClock(game.clock, dt);
    if (dawned && game.clock.day >= 4) {
      game.state = 'win';
      game.stats.days = 3;
      return;
    }
    AT.updateWeather(game.weather, dt, AT.isNight(game.clock));
    AT.updatePlayer(game, dt);
    AT.updateCreatures(game, dt);
    AT.updateRespawns(game.world, game.rng, dt);
    updateSnares(game, dt);
    updateCamera(game, dt);
    updatePrompt(game);
    if (game.player.hp <= 0) {
      game.state = 'over';
      game.stats.days = game.clock.day - 1;
    }
  }

  // ---- deterministic shot hook -------------------------------------------
  // ?shot=1-day-gather (etc.) + optional &seed=... sets an exact scene:
  // fixed seed, fixed time of day, fixed player, inventory, structures and
  // creatures. The world then stands still for the screenshot.
  function applyShot(game, name) {
    var p = game.player;
    var world = game.world;
    game.shotMode = true;
    game.state = 'play';
    game.clock.frozen = true;
    if (name === '1-day-gather') {
      game.clock.day = 1; game.clock.t = 30;
      // Stand in the densest reed bed, so gathering reads at a glance.
      var bestReed = world.reeds[3] || { x: 1200, y: 900 };
      var bestN = -1;
      for (var ri = 0; ri < world.reeds.length; ri++) {
        var n = 0;
        for (var rj = 0; rj < world.reeds.length; rj++) {
          if (Math.hypot(world.reeds[ri].x - world.reeds[rj].x, world.reeds[ri].y - world.reeds[rj].y) < 160) n++;
        }
        if (n > bestN) { bestN = n; bestReed = world.reeds[ri]; }
      }
      var reed = bestReed;
      p.x = reed.x + 40; p.y = reed.y + 26;
      p.hp = 100; p.hunger = 92;
      game.inv.counts.reed = 3; game.inv.counts.driftwood = 2; game.inv.counts.flint = 1;
      world.campfires.push({ x: p.x + 120, y: p.y - 60 });
      game.floaters.push({ x: reed.x, y: reed.y - 18, text: '+1 reed', life: 99, color: '#cfe8a8' });
    } else if (name === '2-night-torch') {
      game.clock.day = 1; game.clock.t = 104;
      p.x = world.island.cx; p.y = world.island.cy;
      p.hp = 88; p.hunger = 64;
      game.inv.counts.reed = 2; game.inv.counts.driftwood = 1; game.inv.counts.flint = 1;
      game.inv.torchTime = 60;
      var spots = [[-190, -120], [210, -60], [60, 220]];
      for (var i = 0; i < 3; i++) {
        game.creatures.wisps.push({ x: p.x + spots[i][0], y: p.y + spots[i][1], vx: 0, vy: 0, phase: i * 2.1, flee: 0 });
      }
    } else if (name === '3-campfire-craft') {
      game.clock.day = 1; game.clock.t = 86;
      p.x = world.island.cx + 60; p.y = world.island.cy + 30;
      p.hp = 76; p.hunger = 58;
      game.inv.counts.rawfish = 1; game.inv.counts.cookedfish = 2; game.inv.counts.reed = 4; game.inv.counts.driftwood = 1;
      world.campfires.push({ x: p.x + 110, y: p.y - 40 });
      game.craftOpen = true;
      game.weather.rain = true; game.weather.rainT = 99;
      game.prompt = 'Cooked fish ready — eat with key 5';
    } else if (name === '4-mirelight-chase') {
      game.clock.day = 2; game.clock.t = 108;
      p.x = world.island.cx; p.y = world.island.cy + 120;
      p.hp = 24; p.hunger = 31;
      game.inv.counts.bandage = 1; game.inv.counts.reed = 1;
      game.inv.torchTime = 18;
      world.barricades.push({ x: p.x, y: p.y - 110, hp: 2 });
      var L = { x: p.x, y: p.y - 210, state: 'charge', tx: 0, ty: 0, t: 0.8, angle: Math.PI / 2, hp: 3, chargeX: p.x, chargeY: p.y };
      game.creatures.lurker = L;
      var wspots = [[-160, -180], [190, -140], [-220, 60], [150, 190]];
      for (var j = 0; j < 4; j++) {
        game.creatures.wisps.push({ x: p.x + wspots[j][0], y: p.y + wspots[j][1], vx: 0, vy: 0, phase: j * 1.7, flee: 0 });
      }
    }
    updateCamera(game, 1);
    game.cam.x = Math.max(0, Math.min(AT.WORLD_W - AT.VIEW_W, p.x - AT.VIEW_W / 2));
    game.cam.y = Math.max(0, Math.min(AT.WORLD_H - AT.VIEW_H, p.y - AT.VIEW_H / 2));
    game.shotReady = true;
  }

  function start() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    var params = new URLSearchParams(window.location.search);
    var seed = params.get('seed') || ('ashen-' + Math.floor(Math.random() * 100000));
    game = newGame(seed);
    window.ATGame = game;
    window.AT = AT;
    var shot = params.get('shot');
    if (shot) {
      var shotSeed = params.get('seed') || 'ashen-shot';
      game = newGame(shotSeed);
      window.ATGame = game;
      applyShot(game, shot);
    }
    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      game = handleKeys(game);
      if (game.shotMode) {
        // The scene stands still: only the ambient time advances so reeds
        // sway and flames flicker for the screenshot.
        game.time += dt;
        game.blinkT += dt;
      } else {
        update(game, dt);
      }
      AT.render(ctx, game);
      if (game.state === 'title') AT.drawTitle(ctx, game);
      if (game.state === 'pause') {
        ctx.save();
        ctx.fillStyle = 'rgba(6, 20, 24, 0.6)';
        ctx.fillRect(0, 0, AT.VIEW_W, AT.VIEW_H);
        ctx.fillStyle = '#ffe9b8';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED — press P to continue', AT.VIEW_W / 2, AT.VIEW_H / 2);
        ctx.restore();
      }
      if (game.state === 'play' || game.state === 'pause') AT.drawHud(ctx, game);
      if (game.state === 'over') AT.drawEnd(ctx, game, false);
      if (game.state === 'win') AT.drawEnd(ctx, game, true);
      AT.inputEndFrame(game.input);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : globalThis);
