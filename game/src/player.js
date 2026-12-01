// The warden: movement, gathering, fishing and cooking for ASHEN TIDE.
(function (global) {
  'use strict';

  var AT = global.AT;
  var SPEED = 205;
  var RADIUS = 16;

  function createPlayer(x, y) {
    return {
      x: x, y: y, vx: 0, vy: 0, face: 1, moving: false,
      hp: 100, hunger: 100, sick: 0, hurtCd: 0,
      fishing: null, // {stage:'wait'|'bite', at:number}
      cooking: null, // {at:number}
      fishCd: 0
    };
  }

  function nearestResource(world, x, y, maxD) {
    var best = null;
    var bestD = maxD;
    var lists = [
      ['reed', world.reeds], ['driftwood', world.wood], ['flint', world.flints]
    ];
    for (var li = 0; li < lists.length; li++) {
      var kind = lists[li][0];
      var arr = lists[li][1];
      for (var i = 0; i < arr.length; i++) {
        var dx = arr[i].x - x;
        var dy = arr[i].y - y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < bestD) { bestD = d; best = { kind: kind, index: i, item: arr[i], d: d }; }
      }
    }
    return best;
  }

  function nearestCampfire(world, x, y, maxD) {
    var best = null;
    var bestD = maxD;
    for (var i = 0; i < world.campfires.length; i++) {
      var c = world.campfires[i];
      var dx = c.x - x;
      var dy = c.y - y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }

  function updatePlayer(game, dt) {
    var p = game.player;
    var input = game.input;
    var ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    var len = Math.sqrt(ax * ax + ay * ay);
    if (len > 0) { ax /= len; ay /= len; }
    var target = SPEED;
    p.vx += (ax * target - p.vx) * Math.min(1, dt * 10);
    p.vy += (ay * target - p.vy) * Math.min(1, dt * 10);
    p.moving = len > 0;
    if (ax !== 0) p.face = ax > 0 ? 1 : -1;
    var nx = p.x + p.vx * dt;
    var ny = p.y + p.vy * dt;
    // Stay on the mudflat, but let the player step to the water's edge.
    if (AT.isLand(nx, p.y) || AT.shoreDistance(nx, p.y) >= -26) p.x = nx;
    if (AT.isLand(p.x, ny) || AT.shoreDistance(p.x, ny) >= -26) p.y = ny;
    p.x = Math.max(24, Math.min(AT.WORLD_W - 24, p.x));
    p.y = Math.max(24, Math.min(AT.WORLD_H - 24, p.y));
    // Barricades are solid to the player.
    for (var i = 0; i < game.world.barricades.length; i++) {
      var b = game.world.barricades[i];
      var dx = p.x - b.x;
      var dy = p.y - b.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 30 && d > 0.01) { p.x = b.x + dx / d * 30; p.y = b.y + dy / d * 30; }
    }
    if (p.hurtCd > 0) p.hurtCd -= dt;
    if (p.fishCd > 0) p.fishCd -= dt;
    // Hunger drains; an empty belly eats health instead.
    p.hunger = Math.max(0, p.hunger - dt * 0.42);
    if (p.hunger <= 0) p.hp = Math.max(0, p.hp - dt * 2);
    if (p.sick > 0) {
      p.sick -= dt;
      p.hp = Math.max(0, p.hp - dt * 1.2);
    }
    // Torch burns down.
    if (game.inv.torchTime > 0) game.inv.torchTime -= dt;
    updateFishing(game, dt);
    updateCooking(game, dt);
  }

  function updateFishing(game, dt) {
    var p = game.player;
    if (!p.fishing) return;
    var f = p.fishing;
    f.at -= dt;
    if (f.stage === 'wait' && f.at <= 0) {
      f.stage = 'bite';
      f.at = 1.4;
      game.floaters.push({ x: p.x, y: p.y - 34, text: 'BITE!  E!', life: 1.4, color: '#ffd76a' });
      game.blip(880, 0.09);
    } else if (f.stage === 'bite' && f.at <= 0) {
      p.fishing = null;
      p.fishCd = 1;
      game.floaters.push({ x: p.x, y: p.y - 34, text: 'it got away…', life: 1.2, color: '#b9c4c9' });
    }
  }

  function updateCooking(game, dt) {
    var p = game.player;
    if (!p.cooking) return;
    p.cooking.at -= dt;
    if (p.cooking.at <= 0) {
      p.cooking = null;
      AT.invAdd(game.inv, 'cookedfish', 1);
      game.floaters.push({ x: p.x, y: p.y - 34, text: '+1 cooked fish', life: 1.4, color: '#e0a458' });
      game.blip(660, 0.08);
    }
  }

  // The one interact key: gather, catch a biting fish, cook, or start fishing.
  function interact(game) {
    var p = game.player;
    var world = game.world;
    if (p.fishing && p.fishing.stage === 'bite') {
      p.fishing = null;
      p.fishCd = 1;
      AT.invAdd(game.inv, 'rawfish', 1);
      game.floaters.push({ x: p.x, y: p.y - 34, text: '+1 raw fish', life: 1.4, color: '#7fb3c8' });
      game.blip(990, 0.07);
      return 'fish';
    }
    var near = nearestResource(world, p.x, p.y, 58);
    if (near) {
      var list = near.kind === 'reed' ? world.reeds : near.kind === 'driftwood' ? world.wood : world.flints;
      list.splice(near.index, 1);
      AT.invAdd(game.inv, near.kind, 1);
      AT.scheduleRespawn(world, game.rng, near.kind, game.rng.range(20, 40));
      game.floaters.push({ x: near.item.x, y: near.item.y - 18, text: '+1 ' + AT.ITEMS[near.kind].name.toLowerCase(), life: 1.3, color: '#cfe8a8' });
      game.blip(520, 0.06);
      return 'gather';
    }
    var fire = nearestCampfire(world, p.x, p.y, 90);
    if (fire && (game.inv.counts.rawfish || 0) > 0 && !p.cooking) {
      game.inv.counts.rawfish -= 1;
      p.cooking = { at: 3 };
      game.floaters.push({ x: p.x, y: p.y - 34, text: 'cooking…', life: 1.2, color: '#e0a458' });
      return 'cook';
    }
    if (!p.fishing && p.fishCd <= 0 && AT.shoreDistance(p.x, p.y) < 46) {
      p.fishing = { stage: 'wait', at: game.rng.range(2, 4.5) };
      game.floaters.push({ x: p.x, y: p.y - 34, text: 'fishing…', life: 1.4, color: '#7fb3c8' });
      return 'fish-start';
    }
    return null;
  }

  function hurtPlayer(game, amount, fromX, fromY) {
    var p = game.player;
    if (p.hurtCd > 0 || game.state !== 'play') return;
    p.hurtCd = 0.8;
    p.hp = Math.max(0, p.hp - amount);
    game.shake = 7;
    game.flashRed = 0.5;
    var dx = p.x - fromX;
    var dy = p.y - fromY;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    p.x += dx / d * 26;
    p.y += dy / d * 26;
    game.blip(160, 0.16);
    if (p.hp <= 0) game.state = 'over';
  }

  AT.createPlayer = createPlayer;
  AT.updatePlayer = updatePlayer;
  AT.playerInteract = interact;
  AT.hurtPlayer = hurtPlayer;
  AT.nearestResource = nearestResource;
  AT.nearestCampfire = nearestCampfire;
  AT.PLAYER_SPEED = SPEED;
})(typeof window !== 'undefined' ? window : globalThis);
