// The marsh's creatures for ASHEN TIDE.
// Mirelights: pale wisps that hunt at night and are driven back by light.
// Mudlurker: a heavy crab-thing that patrols by day and night, and charges.
(function (global) {
  'use strict';

  var AT = global.AT;

  function lightRadius(game) {
    var r = 0;
    if (game.inv.torchTime > 0) r = Math.max(r, 270);
    for (var i = 0; i < game.world.campfires.length; i++) {
      var c = game.world.campfires[i];
      var dx = c.x - game.player.x;
      var dy = c.y - game.player.y;
      if (Math.sqrt(dx * dx + dy * dy) < 320) r = Math.max(r, 300);
    }
    return r;
  }

  function createCreatures() {
    return { wisps: [], lurker: null, spawnT: 6, lurkerT: 4 };
  }

  function spawnWisp(game, rng) {
    var p = game.player;
    var a = rng.range(0, 6.28);
    var d = rng.range(420, 620);
    var x = p.x + Math.cos(a) * d;
    var y = p.y + Math.sin(a) * d;
    x = Math.max(40, Math.min(AT.WORLD_W - 40, x));
    y = Math.max(40, Math.min(AT.WORLD_H - 40, y));
    game.creatures.wisps.push({ x: x, y: y, vx: 0, vy: 0, phase: rng.range(0, 6.28), flee: 0 });
  }

  function spawnLurker(game, rng) {
    var p = game.player;
    var a = rng.range(0, 6.28);
    var d = rng.range(500, 700);
    game.creatures.lurker = {
      x: Math.max(60, Math.min(AT.WORLD_W - 60, p.x + Math.cos(a) * d)),
      y: Math.max(60, Math.min(AT.WORLD_H - 60, p.y + Math.sin(a) * d)),
      state: 'patrol', tx: 0, ty: 0, t: 0, angle: 0, hp: 3, chargeX: 0, chargeY: 0
    };
  }

  function barricadeHit(world, x, y, r) {
    for (var i = 0; i < world.barricades.length; i++) {
      var b = world.barricades[i];
      var dx = x - b.x;
      var dy = y - b.y;
      if (Math.sqrt(dx * dx + dy * dy) < r + 26) return b;
    }
    return null;
  }

  function updateCreatures(game, dt) {
    var rng = game.rng;
    var night = AT.isNight(game.clock);
    var c = game.creatures;
    var p = game.player;
    // Night spawns wisps; the count grows as the days wear on.
    if (night && game.state === 'play') {
      c.spawnT -= dt;
      var want = 2 + game.clock.day;
      if (c.spawnT <= 0 && c.wisps.length < want) {
        spawnWisp(game, rng);
        c.spawnT = rng.range(3, 6);
      }
    }
    if (!c.lurker && game.state === 'play') {
      c.lurkerT -= dt;
      if (c.lurkerT <= 0) spawnLurker(game, rng);
    }
    var lr = lightRadius(game);
    for (var i = c.wisps.length - 1; i >= 0; i--) {
      var w = c.wisps[i];
      w.phase += dt * 2;
      var dx = p.x - w.x;
      var dy = p.y - w.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var speed = 46 + game.clock.day * 4;
      if (d < lr + 60) {
        // Light drives it back.
        w.vx += (-dx / d) * speed * 2.4 * dt;
        w.vy += (-dy / d) * speed * 2.4 * dt;
        w.flee = 1.2;
      } else {
        w.vx += (dx / d) * speed * dt;
        w.vy += (dy / d) * speed * dt;
        if (w.flee > 0) w.flee -= dt;
      }
      var bobX = Math.cos(w.phase) * 14;
      var bobY = Math.sin(w.phase * 1.3) * 14;
      w.vx *= 0.94; w.vy *= 0.94;
      w.x += (w.vx + bobX * 0.4) * dt;
      w.y += (w.vy + bobY * 0.4) * dt;
      var b = barricadeHit(game.world, w.x, w.y, 14);
      if (b) {
        var bdx = w.x - b.x;
        var bdy = w.y - b.y;
        var bd = Math.sqrt(bdx * bdx + bdy * bdy) || 1;
        w.x = b.x + bdx / bd * 40;
        w.y = b.y + bdy / bd * 40;
      }
      if (d < 30) {
        AT.hurtPlayer(game, 6, w.x, w.y);
        c.wisps.splice(i, 1);
        game.stats.driven += 1;
      } else if (!night && w.flee <= 0) {
        // Dawn burns the wisps away.
        c.wisps.splice(i, 1);
        game.stats.driven += 1;
      }
    }
    updateLurker(game, dt);
  }

  function updateLurker(game, dt) {
    var L = game.creatures.lurker;
    if (!L) return;
    var p = game.player;
    var dx = p.x - L.x;
    var dy = p.y - L.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    L.angle = Math.atan2(dy, dx);
    if (L.state === 'patrol') {
      L.t -= dt;
      if (L.t <= 0) {
        L.tx = L.x + game.rng.range(-260, 260);
        L.ty = L.y + game.rng.range(-260, 260);
        L.t = game.rng.range(3, 6);
      }
      var pdx = L.tx - L.x;
      var pdy = L.ty - L.y;
      var pd = Math.sqrt(pdx * pdx + pdy * pdy);
      if (pd > 8) { L.x += pdx / pd * 42 * dt; L.y += pdy / pd * 42 * dt; }
      if (d < 280 && game.state === 'play') {
        L.state = 'aim';
        L.t = 0.7;
        game.blip(110, 0.2);
      }
    } else if (L.state === 'aim') {
      L.t -= dt;
      L.chargeX = p.x;
      L.chargeY = p.y;
      if (L.t <= 0) { L.state = 'charge'; L.t = 1.1; }
    } else if (L.state === 'charge') {
      L.t -= dt;
      var cdx = L.chargeX - L.x;
      var cdy = L.chargeY - L.y;
      var cd = Math.sqrt(cdx * cdx + cdy * cdy);
      var step = 330 * dt;
      if (cd > step) { L.x += cdx / cd * step; L.y += cdy / cd * step; }
      else { L.x = L.chargeX; L.y = L.chargeY; }
      var b = barricadeHit(game.world, L.x, L.y, 20);
      if (b) {
        b.hp -= 1;
        game.shake = 9;
        game.blip(90, 0.25);
        if (b.hp <= 0) {
          game.world.barricades.splice(game.world.barricades.indexOf(b), 1);
          game.floaters.push({ x: b.x, y: b.y - 26, text: 'barricade smashed!', life: 1.4, color: '#e07856' });
        }
        L.state = 'stun';
        L.t = 2;
      } else if (d < 34) {
        AT.hurtPlayer(game, 14, L.x, L.y);
        L.state = 'stun';
        L.t = 1.6;
      }
      if (L.t <= 0 && L.state === 'charge') { L.state = 'patrol'; L.t = 2; }
    } else if (L.state === 'stun') {
      L.t -= dt;
      if (L.t <= 0) { L.state = 'patrol'; L.t = 1; }
    }
    L.x = Math.max(30, Math.min(AT.WORLD_W - 30, L.x));
    L.y = Math.max(30, Math.min(AT.WORLD_H - 30, L.y));
  }

  AT.createCreatures = createCreatures;
  AT.updateCreatures = updateCreatures;
  AT.lightRadius = lightRadius;
})(typeof window !== 'undefined' ? window : globalThis);
