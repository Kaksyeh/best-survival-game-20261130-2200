// Scene rendering for ASHEN TIDE: marsh water, mudflat, reeds and dead
// trees, structures, creatures, the warden, fog, rain, and night light.
(function (global) {
  'use strict';

  var AT = global.AT;
  var VW = 1280;
  var VH = 720;

  var darkCanvas = null;

  function islandPath(ctx, world) {
    var I = world.island;
    ctx.beginPath();
    var N = 72;
    for (var i = 0; i <= N; i++) {
      var a = i / N * Math.PI * 2;
      var c = Math.cos(a);
      var s = Math.sin(a);
      var r = Math.pow(Math.pow(Math.abs(c), 2.6) + Math.pow(Math.abs(s), 2.6), -1 / 2.6);
      var x = I.cx + c * r * I.rx;
      var y = I.cy + s * r * I.ry;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawWorld(ctx, game) {
    var world = game.world;
    var t = game.time;
    // Water: deep teal with slow light bands.
    var wg = ctx.createLinearGradient(0, game.cam.y - 80, 0, game.cam.y + VH + 80);
    wg.addColorStop(0, '#0e3a3f');
    wg.addColorStop(0.5, '#125055');
    wg.addColorStop(1, '#0b2f36');
    ctx.fillStyle = wg;
    ctx.fillRect(game.cam.x - 20, game.cam.y - 20, VW + 40, VH + 40);
    // Ripple arcs drifting on the water.
    ctx.strokeStyle = 'rgba(150, 220, 210, 0.10)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 26; i++) {
      var rx = ((i * 397) % 2600 + Math.sin(t * 0.3 + i) * 30);
      var ry = ((i * 271) % 1800 + Math.cos(t * 0.22 + i * 2) * 24);
      if (rx < game.cam.x - 60 || rx > game.cam.x + VW + 60) continue;
      if (ry < game.cam.y - 60 || ry > game.cam.y + VH + 60) continue;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 34 + (i % 5) * 9, 7 + (i % 3) * 2, 0, 0.3, 2.8);
      ctx.stroke();
    }
    // The mudflat island.
    islandPath(ctx, world);
    var mg = ctx.createRadialGradient(world.island.cx, world.island.cy, 80, world.island.cx, world.island.cy, 1100);
    mg.addColorStop(0, '#8a6f4d');
    mg.addColorStop(0.7, '#6d5638');
    mg.addColorStop(1, '#54432c');
    ctx.fillStyle = mg;
    ctx.fill();
    // Wet sand rim where land meets water.
    islandPath(ctx, world);
    ctx.strokeStyle = 'rgba(210, 185, 130, 0.55)';
    ctx.lineWidth = 14;
    ctx.stroke();
    // Mud speckles.
    for (var s = 0; s < world.speckles.length; s++) {
      var sp = world.speckles[s];
      if (sp.x < game.cam.x - 10 || sp.x > game.cam.x + VW + 10) continue;
      if (sp.y < game.cam.y - 10 || sp.y > game.cam.y + VH + 10) continue;
      ctx.fillStyle = 'rgba(30, 22, 12, ' + sp.a + ')';
      ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, 6.29); ctx.fill();
    }
    // Grass tufts and lily pads, so neither mud nor water is a flat sheet.
    for (var ti = 0; ti < world.tufts.length; ti++) {
      var tf = world.tufts[ti];
      if (tf.x < game.cam.x - 10 || tf.x > game.cam.x + VW + 10) continue;
      if (tf.y < game.cam.y - 10 || tf.y > game.cam.y + VH + 10) continue;
      ctx.strokeStyle = 'rgba(96, 122, 58, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tf.x - 5, tf.y);
      ctx.lineTo(tf.x - 7, tf.y - 9);
      ctx.moveTo(tf.x, tf.y);
      ctx.lineTo(tf.x, tf.y - 12);
      ctx.moveTo(tf.x + 5, tf.y);
      ctx.lineTo(tf.x + 7, tf.y - 9);
      ctx.stroke();
    }
    for (var li = 0; li < world.lilies.length; li++) {
      var lp = world.lilies[li];
      if (!onScreen(game, lp.x, lp.y, 30)) continue;
      var bob = Math.sin(t * 0.7 + lp.phase) * 2;
      ctx.fillStyle = '#3f7a4e';
      ctx.beginPath();
      ctx.ellipse(lp.x, lp.y + bob, lp.r, lp.r * 0.55, 0, 0.3, 5.9);
      ctx.fill();
      if (lp.flower) {
        ctx.fillStyle = '#e8a8c8';
        ctx.beginPath(); ctx.arc(lp.x, lp.y + bob - 3, 3.5, 0, 6.29); ctx.fill();
      }
    }
    drawReeds(ctx, game);
    drawTrees(ctx, game);
    drawResources(ctx, game);
    drawStructures(ctx, game);
  }

  function drawReeds(ctx, game) {
    var t = game.time;
    for (var i = 0; i < game.world.reeds.length; i++) {
      var r = game.world.reeds[i];
      if (!onScreen(game, r.x, r.y, 40)) continue;
      var sway = Math.sin(t * 1.1 + r.phase) * 5;
      ctx.strokeStyle = '#5d8a3c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (var k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(r.x + k * 8, r.y + 4);
        ctx.quadraticCurveTo(r.x + k * 10 + sway, r.y - 16, r.x + k * 6 + sway * 1.6, r.y - 30 * r.size);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a6f3c';
      ctx.beginPath(); ctx.ellipse(r.x + 2, r.y - 30 * r.size, 3, 7, 0.3, 0, 6.29); ctx.fill();
    }
  }

  function drawTrees(ctx, game) {
    for (var i = 0; i < game.world.trees.length; i++) {
      var tr = game.world.trees[i];
      if (!onScreen(game, tr.x, tr.y, 90)) continue;
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 7 * tr.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tr.x, tr.y);
      ctx.quadraticCurveTo(tr.x + 6, tr.y - 40, tr.x - 4, tr.y - 78 * tr.size);
      ctx.stroke();
      ctx.lineWidth = 3.5 * tr.size;
      var branches = [[-26, -46, -40, -72], [22, -52, 38, -80], [-8, -60, -2, -92], [14, -66, 26, -94]];
      for (var b = 0; b < branches.length; b++) {
        ctx.beginPath();
        ctx.moveTo(tr.x + branches[b][0] * 0.4, tr.y + branches[b][1]);
        ctx.lineTo(tr.x + branches[b][2], tr.y + branches[b][3] * tr.size);
        ctx.stroke();
      }
    }
  }

  function drawResources(ctx, game) {
    var t = game.time;
    for (var i = 0; i < game.world.wood.length; i++) {
      var w = game.world.wood[i];
      if (!onScreen(game, w.x, w.y, 40)) continue;
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(Math.sin(w.phase) * 0.2);
      ctx.strokeStyle = '#a9804f';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16, 6); ctx.quadraticCurveTo(0, -10, 16, 4); ctx.stroke();
      ctx.strokeStyle = '#7d5f36';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, -5); ctx.stroke();
      ctx.restore();
    }
    for (var j = 0; j < game.world.flints.length; j++) {
      var f = game.world.flints[j];
      if (!onScreen(game, f.x, f.y, 40)) continue;
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath();
      ctx.moveTo(f.x, f.y - 12); ctx.lineTo(f.x + 12, f.y + 8); ctx.lineTo(f.x - 12, f.y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(230, 236, 242, 0.7)';
      ctx.beginPath();
      ctx.moveTo(f.x, f.y - 12); ctx.lineTo(f.x + 5, f.y + 4); ctx.lineTo(f.x - 5, f.y + 5);
      ctx.closePath(); ctx.fill();
      void t;
    }
  }

  function drawStructures(ctx, game) {
    var t = game.time;
    var world = game.world;
    for (var i = 0; i < world.campfires.length; i++) {
      var c = world.campfires[i];
      if (!onScreen(game, c.x, c.y, 80)) continue;
      // Stone ring.
      ctx.fillStyle = '#6f6a60';
      for (var s = 0; s < 7; s++) {
        var a = s / 7 * 6.28;
        ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * 22, c.y + Math.sin(a) * 22, 6, 0, 6.29); ctx.fill();
      }
      // Logs and flame.
      ctx.strokeStyle = '#6b4a26';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(c.x - 14, c.y + 8); ctx.lineTo(c.x + 14, c.y - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x + 14, c.y + 8); ctx.lineTo(c.x - 14, c.y - 6); ctx.stroke();
      var fl = 1 + Math.sin(t * 9 + c.x) * 0.18;
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 30 * fl);
      ctx.quadraticCurveTo(c.x + 12, c.y - 8, c.x + 5, c.y + 6);
      ctx.quadraticCurveTo(c.x, c.y + 11, c.x - 5, c.y + 6);
      ctx.quadraticCurveTo(c.x - 12, c.y - 8, c.x, c.y - 30 * fl);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 18 * fl);
      ctx.quadraticCurveTo(c.x + 7, c.y - 4, c.x, c.y + 6);
      ctx.quadraticCurveTo(c.x - 7, c.y - 4, c.x, c.y - 18 * fl);
      ctx.fill();
    }
    for (var j = 0; j < world.barricades.length; j++) {
      var b = world.barricades[j];
      if (!onScreen(game, b.x, b.y, 60)) continue;
      ctx.strokeStyle = b.hp === 2 ? '#8a6a3e' : '#a5502e';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (var k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(b.x + k * 20, b.y + 16);
        ctx.lineTo(b.x + k * 20 + (k === 0 ? 4 : 0), b.y - 22);
        ctx.stroke();
      }
      ctx.strokeStyle = '#6b4a26';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(b.x - 26, b.y - 2); ctx.lineTo(b.x + 26, b.y - 2); ctx.stroke();
    }
    for (var m = 0; m < world.snares.length; m++) {
      var sn = world.snares[m];
      if (!onScreen(game, sn.x, sn.y, 60)) continue;
      ctx.strokeStyle = '#c8b98a';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(sn.x, sn.y, 16, 8, 0, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sn.x - 16, sn.y); ctx.lineTo(sn.x - 26, sn.y - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sn.x + 16, sn.y); ctx.lineTo(sn.x + 26, sn.y - 10); ctx.stroke();
      if (sn.caught) {
        ctx.fillStyle = '#7fb3c8';
        ctx.beginPath(); ctx.ellipse(sn.x, sn.y - 4, 10, 5, 0, 0, 6.29); ctx.fill();
      }
    }
  }

  function drawCreatures(ctx, game) {
    var t = game.time;
    var c = game.creatures;
    for (var i = 0; i < c.wisps.length; i++) {
      var w = c.wisps[i];
      if (!onScreen(game, w.x, w.y, 80)) continue;
      var glow = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, 46);
      glow.addColorStop(0, 'rgba(190, 240, 235, 0.85)');
      glow.addColorStop(0.4, 'rgba(140, 220, 210, 0.35)');
      glow.addColorStop(1, 'rgba(140, 220, 210, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(w.x, w.y, 46, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#e8fff8';
      ctx.beginPath();
      ctx.ellipse(w.x, w.y + Math.sin(w.phase) * 3, 9, 13, 0, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = '#0e3a3f';
      ctx.beginPath(); ctx.arc(w.x - 3, w.y - 2, 1.8, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(w.x + 3, w.y - 2, 1.8, 0, 6.29); ctx.fill();
      // Wisp tail.
      ctx.strokeStyle = 'rgba(190, 240, 235, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y + 10);
      ctx.quadraticCurveTo(w.x + Math.sin(w.phase * 2) * 12, w.y + 26, w.x, w.y + 38);
      ctx.stroke();
    }
    var L = c.lurker;
    if (L && onScreen(game, L.x, L.y, 120)) {
      ctx.save();
      ctx.translate(L.x, L.y);
      ctx.rotate(L.angle);
      // Legs.
      ctx.strokeStyle = '#3a2c1c';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (var leg = -2; leg <= 2; leg++) {
        if (leg === 0) continue;
        ctx.beginPath();
        ctx.moveTo(leg * 8, leg * 14);
        ctx.lineTo(leg * 8 - 14, leg * 26);
        ctx.stroke();
      }
      // Shell.
      ctx.fillStyle = '#4a3a22';
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 22, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#5d4a2c';
      ctx.beginPath(); ctx.ellipse(-4, -3, 20, 13, 0, 0, 6.29); ctx.fill();
      // Eyes.
      ctx.fillStyle = L.state === 'aim' || L.state === 'charge' ? '#ff5a2a' : '#ffb347';
      ctx.beginPath(); ctx.arc(20, -8, 4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(20, 8, 4, 0, 6.29); ctx.fill();
      ctx.restore();
      if (L.state === 'aim') {
        ctx.save();
        ctx.fillStyle = '#ff5a2a';
        ctx.font = 'bold 30px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', L.x, L.y - 44 + Math.sin(t * 14) * 3);
        ctx.restore();
      }
      if (L.state === 'charge') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 90, 42, 0.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(L.x, L.y);
        ctx.lineTo(L.chargeX, L.chargeY);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawPlayer(ctx, game) {
    var p = game.player;
    if (!onScreen(game, p.x, p.y, 80)) return;
    var bob = p.moving ? Math.sin(game.time * 11) * 2 : Math.sin(game.time * 2) * 0.8;
    var t = game.time;
    ctx.save();
    ctx.translate(p.x, p.y + bob * 0.4);
    // Shadow.
    ctx.fillStyle = 'rgba(10, 16, 12, 0.35)';
    ctx.beginPath(); ctx.ellipse(0, 16, 16, 6, 0, 0, 6.29); ctx.fill();
    // Cloak.
    ctx.fillStyle = '#274b3f';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(13, -8, 14, 12);
    ctx.quadraticCurveTo(0, 18, -14, 12);
    ctx.quadraticCurveTo(-13, -8, 0, -20);
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = '#1d3a30';
    ctx.beginPath(); ctx.arc(0, -14, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8c890';
    ctx.beginPath(); ctx.arc(p.face * 3, -13, 5.5, 0, 6.29); ctx.fill();
    // Lantern in hand when the torch burns.
    if (game.inv.torchTime > 0) {
      var flick = 0.8 + Math.sin(t * 13) * 0.2;
      var lg = ctx.createRadialGradient(p.face * 18, -4, 2, p.face * 18, -4, 34);
      lg.addColorStop(0, 'rgba(255, 190, 90, ' + (0.75 * flick) + ')');
      lg.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(p.face * 18, -4, 34, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#3a2c1c';
      ctx.fillRect(p.face * 16 - 3, -10, 6, 12);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(p.face * 16 - 2, -8, 4, 8);
    }
    // Fishing rod while fishing.
    if (p.fishing) {
      ctx.strokeStyle = '#8a6a3e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.face * 8, -6);
      ctx.lineTo(p.face * 34, -34);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230, 230, 220, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.face * 34, -34);
      ctx.lineTo(p.face * 40, -6);
      ctx.stroke();
      if (p.fishing.stage === 'bite') {
        ctx.fillStyle = '#ffd76a';
        ctx.font = 'bold 26px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', p.x - game.cam.x + p.face * 40, p.y - game.cam.y - 44);
      }
    }
    ctx.restore();
    // Cooking progress ring.
    if (p.cooking) {
      var f = 1 - p.cooking.at / 3;
      ctx.save();
      ctx.strokeStyle = 'rgba(8, 26, 30, 0.8)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(p.x, p.y - 34, 14, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = '#e0a458';
      ctx.beginPath(); ctx.arc(p.x, p.y - 34, 14, -1.57, -1.57 + f * 6.29); ctx.stroke();
      ctx.restore();
    }
  }

  function drawFloaters(ctx, game) {
    ctx.save();
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    for (var i = 0; i < game.floaters.length; i++) {
      var f = game.floaters[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function onScreen(game, x, y, m) {
    return x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;
  }

  function render(ctx, game) {
    var shakeX = 0;
    var shakeY = 0;
    if (game.shake > 0.3) {
      shakeX = Math.sin(game.time * 91) * game.shake;
      shakeY = Math.cos(game.time * 83) * game.shake;
    }
    ctx.save();
    ctx.translate(-game.cam.x + shakeX, -game.cam.y + shakeY);
    drawWorld(ctx, game);
    drawStructures(ctx, game);
    drawCreatures(ctx, game);
    drawPlayer(ctx, game);
    drawFloaters(ctx, game);
    ctx.restore();

    // Fog banks drift over the world.
    var w = game.weather;
    ctx.save();
    for (var i = 0; i < w.fog.length; i++) {
      var f = w.fog[i];
      var fx = f.x - game.cam.x;
      var fy = f.y - game.cam.y;
      if (fx < -f.r || fx > VW + f.r || fy < -f.r || fy > VH + f.r) continue;
      var fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, f.r);
      fg.addColorStop(0, 'rgba(200, 215, 205, ' + f.a + ')');
      fg.addColorStop(1, 'rgba(200, 215, 205, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy, f.r, 0, 6.29); ctx.fill();
    }
    ctx.restore();

    // Night darkness with pools of light punched out.
    var dark = AT.darkness(game.clock);
    if (dark > 0.02) {
      if (!darkCanvas) { darkCanvas = document.createElement('canvas'); darkCanvas.width = VW; darkCanvas.height = VH; }
      var dctx = darkCanvas.getContext('2d');
      dctx.clearRect(0, 0, VW, VH);
      dctx.fillStyle = 'rgba(6, 10, 30, ' + (dark * 0.66) + ')';
      dctx.fillRect(0, 0, VW, VH);
      dctx.globalCompositeOperation = 'destination-out';
      var lights = [];
      if (game.inv.torchTime > 0) lights.push({ x: game.player.x - game.cam.x, y: game.player.y - game.cam.y, r: 250 });
      for (var ci = 0; ci < game.world.campfires.length; ci++) {
        var c = game.world.campfires[ci];
        lights.push({ x: c.x - game.cam.x, y: c.y - game.cam.y, r: 290 });
      }
      for (var li = 0; li < lights.length; li++) {
        var L = lights[li];
        var lg = dctx.createRadialGradient(L.x, L.y, 10, L.x, L.y, L.r);
        lg.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
        lg.addColorStop(0.7, 'rgba(0, 0, 0, 0.55)');
        lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        dctx.fillStyle = lg;
        dctx.beginPath(); dctx.arc(L.x, L.y, L.r, 0, 6.29); dctx.fill();
      }
      dctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(darkCanvas, 0, 0);
      // Warm tint inside the light pools.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var wi = 0; wi < lights.length; wi++) {
        var W2 = lights[wi];
        var wg2 = ctx.createRadialGradient(W2.x, W2.y, 10, W2.x, W2.y, W2.r * 0.8);
        wg2.addColorStop(0, 'rgba(255, 170, 70, 0.10)');
        wg2.addColorStop(1, 'rgba(255, 170, 70, 0)');
        ctx.fillStyle = wg2;
        ctx.beginPath(); ctx.arc(W2.x, W2.y, W2.r * 0.8, 0, 6.29); ctx.fill();
      }
      ctx.restore();
    }

    // Rain streaks over everything.
    if (w.rain) {
      ctx.save();
      ctx.strokeStyle = 'rgba(190, 210, 220, 0.35)';
      ctx.lineWidth = 1.5;
      for (var di = 0; di < w.drops.length; di++) {
        var d = w.drops[di];
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.l * 0.18, d.y - d.l);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(40, 60, 80, 0.10)';
      ctx.fillRect(0, 0, VW, VH);
      ctx.restore();
    }
    // Lightning flash.
    if (w.flash > 0) {
      ctx.fillStyle = 'rgba(230, 235, 255, ' + Math.min(0.5, w.flash * 1.6) + ')';
      ctx.fillRect(0, 0, VW, VH);
    }
    // Vignette.
    var vg = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
    vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vg.addColorStop(1, 'rgba(4, 10, 12, 0.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VW, VH);
  }

  AT.render = render;
  AT.VIEW_W = VW;
  AT.VIEW_H = VH;
})(typeof window !== 'undefined' ? window : globalThis);
