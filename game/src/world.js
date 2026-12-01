// The drowned salt-marsh: one mudflat island in open water, with reeds,
// driftwood, flint and dead trees scattered on it by a seeded generator.
(function (global) {
  'use strict';

  var AT = global.AT;
  var WORLD_W = 2600;
  var WORLD_H = 1800;
  var ISLAND = { cx: 1300, cy: 950, rx: 1020, ry: 690 };

  // Superellipse test: true when the point is on dry mudflat.
  function isLand(x, y) {
    var dx = (x - ISLAND.cx) / ISLAND.rx;
    var dy = (y - ISLAND.cy) / ISLAND.ry;
    var ax = Math.abs(dx);
    var ay = Math.abs(dy);
    return Math.pow(ax, 2.6) + Math.pow(ay, 2.6) <= 1;
  }

  // Distance (in px) from the point to the water, negative when in water.
  // Approximated by sampling outward along the island normal.
  function shoreDistance(x, y) {
    if (!isLand(x, y)) return -1;
    var dx = (x - ISLAND.cx) / ISLAND.rx;
    var dy = (y - ISLAND.cy) / ISLAND.ry;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = dx / len;
    var ny = dy / len;
    var lo = 0;
    var hi = 400;
    for (var i = 0; i < 12; i++) {
      var mid = (lo + hi) / 2;
      if (isLand(x + nx * mid, y + ny * mid)) lo = mid; else hi = mid;
    }
    return lo;
  }

  function scatter(rng, count, margin, test) {
    var out = [];
    var guard = 0;
    while (out.length < count && guard < count * 60) {
      guard++;
      var x = rng.range(margin, WORLD_W - margin);
      var y = rng.range(margin, WORLD_H - margin);
      if (test(x, y)) out.push({ x: x, y: y, phase: rng.range(0, 6.28), size: rng.range(0.8, 1.25) });
    }
    return out;
  }

  function createWorld(seed) {
    var rng = AT.makeRng(seed);
    var reeds = scatter(rng, 64, 90, function (x, y) {
      return isLand(x, y) && shoreDistance(x, y) < 150;
    }).map(function (r) { r.kind = 'reed'; return r; });
    var wood = scatter(rng, 26, 90, function (x, y) {
      return isLand(x, y) && shoreDistance(x, y) > 60;
    }).map(function (r) { r.kind = 'driftwood'; return r; });
    var flints = scatter(rng, 16, 90, function (x, y) {
      return isLand(x, y) && shoreDistance(x, y) > 120;
    }).map(function (r) { r.kind = 'flint'; return r; });
    var trees = scatter(rng, 15, 140, function (x, y) {
      return isLand(x, y) && shoreDistance(x, y) > 180;
    });
    // Grass tufts all over the mudflat, and lily pads in the shallows
    // just off the shore, so the water is not a flat sheet.
    var tufts = scatter(rng, 110, 80, function (x, y) {
      return isLand(x, y);
    });
    var lilies = [];
    var lguard = 0;
    while (lilies.length < 26 && lguard < 1600) {
      lguard++;
      var lx = rng.range(80, WORLD_W - 80);
      var ly = rng.range(80, WORLD_H - 80);
      if (isLand(lx, ly)) continue;
      var ex = (lx - ISLAND.cx) / (ISLAND.rx * 1.16);
      var ey = (ly - ISLAND.cy) / (ISLAND.ry * 1.16);
      if (Math.pow(Math.abs(ex), 2.6) + Math.pow(Math.abs(ey), 2.6) > 1) continue;
      lilies.push({ x: lx, y: ly, r: rng.range(9, 18), phase: rng.range(0, 6.28), flower: rng.chance(0.3) });
    }
    // Speckles for the mud texture, fixed per seed.
    var speckles = [];
    for (var i = 0; i < 420; i++) {
      var sx = rng.range(60, WORLD_W - 60);
      var sy = rng.range(60, WORLD_H - 60);
      if (isLand(sx, sy)) speckles.push({ x: sx, y: sy, r: rng.range(1, 3.4), a: rng.range(0.05, 0.16) });
    }
    return {
      w: WORLD_W, h: WORLD_H, island: ISLAND, seed: seed,
      reeds: reeds, wood: wood, flints: flints, trees: trees, speckles: speckles,
      tufts: tufts, lilies: lilies,
      campfires: [], barricades: [], snares: [],
      respawn: [] // {kind, at} — resources that grow back
    };
  }

  // Put a fresh resource of a kind back into the world after a delay.
  function scheduleRespawn(world, rng, kind, delay) {
    world.respawn.push({ kind: kind, at: delay });
  }

  function updateRespawns(world, rng, dt) {
    for (var i = world.respawn.length - 1; i >= 0; i--) {
      var r = world.respawn[i];
      r.at -= dt;
      if (r.at > 0) continue;
      world.respawn.splice(i, 1);
      var list = r.kind === 'reed' ? world.reeds : r.kind === 'driftwood' ? world.wood : world.flints;
      var placed = scatter(rng, 1, 90, function (x, y) {
        if (!isLand(x, y)) return false;
        var sd = shoreDistance(x, y);
        if (r.kind === 'reed') return sd < 150;
        if (r.kind === 'driftwood') return sd > 60;
        return sd > 120;
      });
      if (placed.length) { placed[0].kind = r.kind; list.push(placed[0]); }
    }
  }

  AT.WORLD_W = WORLD_W;
  AT.WORLD_H = WORLD_H;
  AT.isLand = isLand;
  AT.shoreDistance = shoreDistance;
  AT.createWorld = createWorld;
  AT.scheduleRespawn = scheduleRespawn;
  AT.updateRespawns = updateRespawns;
})(typeof window !== 'undefined' ? window : globalThis);
