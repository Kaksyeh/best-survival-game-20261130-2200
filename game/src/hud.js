// The HUD for ASHEN TIDE: health and hunger bars, the sun/moon dial,
// six inventory slots, the crafting panel, and the title/end screens.
// Everything is drawn in the same amber-on-teal palette as the world.
(function (global) {
  'use strict';

  var AT = global.AT;
  var W = 1280;
  var H = 720;
  var SLOT = 56;
  var GAP = 8;

  function slotRects() {
    var total = AT.SLOTS.length * SLOT + (AT.SLOTS.length - 1) * GAP;
    var x0 = (W - total) / 2;
    var out = [];
    for (var i = 0; i < AT.SLOTS.length; i++) {
      out.push({ x: x0 + i * (SLOT + GAP), y: H - SLOT - 16, w: SLOT, h: SLOT, item: AT.SLOTS[i], key: String(i + 1) });
    }
    return out;
  }

  function craftRects() {
    var out = [];
    for (var i = 0; i < AT.RECIPES.length; i++) {
      out.push({ x: 924, y: 168 + i * 56, w: 324, h: 50, recipe: AT.RECIPES[i] });
    }
    return out;
  }

  function bar(ctx, x, y, w, h, frac, fill, label, num) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 26, 30, 0.82)';
    roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 8);
    ctx.fill();
    ctx.fillStyle = '#122e33';
    roundRect(ctx, x, y, w, h, 5);
    ctx.fill();
    var f = Math.max(0, Math.min(1, frac));
    ctx.fillStyle = fill;
    if (f > 0.02) { roundRect(ctx, x, y, w * f, h, 5); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.55)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 5);
    ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 10, y + h / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.fillText(String(num), x + w - 10, y + h / 2 + 0.5);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawIcon(ctx, item, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    var u = s / 40;
    ctx.lineCap = 'round';
    if (item === 'reed') {
      ctx.strokeStyle = '#7fae4c'; ctx.lineWidth = 3 * u;
      for (var i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 9 * u, 16 * u);
        ctx.quadraticCurveTo(i * 12 * u, 0, i * 7 * u, -15 * u);
        ctx.stroke();
      }
    } else if (item === 'driftwood') {
      ctx.strokeStyle = '#a9804f'; ctx.lineWidth = 5 * u;
      ctx.beginPath();
      ctx.moveTo(-15 * u, 10 * u);
      ctx.quadraticCurveTo(0, -12 * u, 15 * u, 6 * u);
      ctx.stroke();
      ctx.strokeStyle = '#8a6a3e'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(-8 * u, 2 * u); ctx.lineTo(8 * u, -4 * u); ctx.stroke();
    } else if (item === 'flint') {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath();
      ctx.moveTo(0, -15 * u); ctx.lineTo(14 * u, 10 * u); ctx.lineTo(-14 * u, 12 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c7ced6';
      ctx.beginPath();
      ctx.moveTo(0, -15 * u); ctx.lineTo(6 * u, 6 * u); ctx.lineTo(-6 * u, 8 * u);
      ctx.closePath(); ctx.fill();
    } else if (item === 'rawfish' || item === 'cookedfish') {
      ctx.fillStyle = item === 'rawfish' ? '#7fb3c8' : '#e0a458';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 * u, 7 * u, 0, 0, 6.29);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-12 * u, 0); ctx.lineTo(-20 * u, -8 * u); ctx.lineTo(-20 * u, 8 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#10262b';
      ctx.beginPath(); ctx.arc(8 * u, -2 * u, 2 * u, 0, 6.29); ctx.fill();
    } else if (item === 'bandage') {
      ctx.fillStyle = '#e8ddc4';
      roundRect(ctx, -15 * u, -9 * u, 30 * u, 18 * u, 6 * u);
      ctx.fill();
      ctx.strokeStyle = '#b09a6a'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(-5 * u, -9 * u); ctx.lineTo(-5 * u, 9 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5 * u, -9 * u); ctx.lineTo(5 * u, 9 * u); ctx.stroke();
    } else if (item === 'torch') {
      ctx.strokeStyle = '#8a6a3e'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(0, 16 * u); ctx.lineTo(0, 2 * u); ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(0, -16 * u);
      ctx.quadraticCurveTo(10 * u, -4 * u, 4 * u, 6 * u);
      ctx.quadraticCurveTo(0, 10 * u, -4 * u, 6 * u);
      ctx.quadraticCurveTo(-10 * u, -4 * u, 0, -16 * u);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDial(ctx, game) {
    var cx = 1212;
    var cy = 52;
    var r = 30;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 26, 30, 0.82)';
    ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, 6.29); ctx.stroke();
    // Sky inside the dial: gold by day, indigo by night.
    var night = AT.isNight(game.clock);
    var g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    if (night) { g.addColorStop(0, '#1b2340'); g.addColorStop(1, '#0a0e22'); }
    else { g.addColorStop(0, '#f2c96b'); g.addColorStop(1, '#e08a4c'); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
    var f = AT.dialFraction(game.clock);
    var a = -Math.PI / 2 + f * Math.PI * 2;
    var sx = cx + Math.cos(a) * (r - 8);
    var sy = cy + Math.sin(a) * (r - 8);
    if (night) {
      ctx.fillStyle = '#e8ecf5';
      ctx.beginPath(); ctx.arc(sx, sy, 8, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#1b2340';
      ctx.beginPath(); ctx.arc(sx + 3, sy - 2, 6.5, 0, 6.29); ctx.fill();
    } else {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(sx, sy, 9, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2;
      for (var i = 0; i < 8; i++) {
        var ra = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(ra) * 12, sy + Math.sin(ra) * 12);
        ctx.lineTo(sx + Math.cos(ra) * 16, sy + Math.sin(ra) * 16);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('DAY ' + game.clock.day + ' / 3', cx - r - 18, cy);
    ctx.restore();
  }

  function drawHud(ctx, game) {
    var p = game.player;
    ctx.save();
    var hpCol = p.hp > 50 ? '#d95f43' : p.hp > 25 ? '#e08a3c' : '#e83a2a';
    var huCol = p.hunger > 50 ? '#8fae4c' : p.hunger > 25 ? '#d8a83c' : '#e83a2a';
    bar(ctx, 22, 22, 250, 22, p.hp / 100, hpCol, 'HEALTH', Math.ceil(p.hp));
    bar(ctx, 22, 56, 250, 22, p.hunger / 100, huCol, 'HUNGER', Math.ceil(p.hunger));
    if (p.sick > 0) {
      ctx.fillStyle = '#9fe08a';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('sick — ate raw fish', 22, 96);
    }
    drawDial(ctx, game);
    // Torch meter, worn at the hip.
    if (game.inv.torchTime > 0) {
      ctx.fillStyle = 'rgba(8, 26, 30, 0.82)';
      roundRect(ctx, 22, 92, 150, 26, 8); ctx.fill();
      drawIcon(ctx, 'torch', 40, 105, 22);
      ctx.fillStyle = '#ffb347';
      var tf = game.inv.torchTime / 75;
      ctx.fillRect(58, 99, 100 * tf, 12);
      ctx.fillStyle = '#ffe9b8';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(Math.ceil(game.inv.torchTime) + 's', 164, 106);
    }
    // Inventory slots.
    var rects = slotRects();
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      var item = r.item;
      var n = game.inv.counts[item] || 0;
      ctx.fillStyle = 'rgba(8, 26, 30, 0.82)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      var fl = game.inv.flash[item] || 0;
      if (fl > 0) {
        ctx.fillStyle = 'rgba(255, 220, 150, ' + (fl * 0.55) + ')';
        roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      }
      ctx.strokeStyle = n > 0 ? 'rgba(255, 220, 150, 0.7)' : 'rgba(255, 220, 150, 0.25)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
      if (n > 0) drawIcon(ctx, item, r.x + r.w / 2, r.y + r.h / 2 - 2, 40);
      else { ctx.globalAlpha = 0.35; drawIcon(ctx, item, r.x + r.w / 2, r.y + r.h / 2 - 2, 40); ctx.globalAlpha = 1; }
      if (n > 0) {
        ctx.fillStyle = '#ffe9b8';
        ctx.font = 'bold 15px Georgia, serif';
        ctx.textAlign = 'right';
        ctx.fillText(String(n), r.x + r.w - 6, r.y + r.h - 6);
      }
      ctx.fillStyle = 'rgba(255, 233, 184, 0.75)';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(r.key, r.x + 5, r.y + 13);
    }
    if (game.craftOpen) drawCraftPanel(ctx, game);
    drawPrompt(ctx, game);
    // Low-health pulse at the screen edges.
    if (p.hp <= 25 && game.state === 'play') {
      var pulse = 0.22 + 0.12 * Math.sin(game.time * 6);
      var vg = ctx.createRadialGradient(640, 360, 300, 640, 360, 720);
      vg.addColorStop(0, 'rgba(180, 20, 10, 0)');
      vg.addColorStop(1, 'rgba(180, 20, 10, ' + pulse + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawCraftPanel(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 26, 30, 0.9)';
    roundRect(ctx, 912, 118, 348, 360, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.6)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 912, 118, 348, 360, 10); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('CRAFT  —  [C] close', 928, 142);
    var rects = craftRects();
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      var rec = r.recipe;
      var ok = AT.invCanCraft(game.inv, rec);
      ctx.fillStyle = ok ? 'rgba(255, 200, 90, 0.16)' : 'rgba(255, 255, 255, 0.04)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
      ctx.strokeStyle = ok ? 'rgba(255, 200, 90, 0.65)' : 'rgba(255, 220, 150, 0.2)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 7); ctx.stroke();
      ctx.fillStyle = ok ? '#ffe9b8' : '#9aa8a2';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(rec.key + '  ' + rec.name, r.x + 10, r.y + 17);
      ctx.font = '13px Georgia, serif';
      ctx.fillStyle = '#c8d4cc';
      var cost = Object.keys(rec.cost).map(function (k) {
        return rec.cost[k] + ' ' + AT.ITEMS[k].name.toLowerCase();
      }).join(' + ');
      ctx.fillText(cost, r.x + 10, r.y + 37);
      if (rec.makes === 'torch') drawIcon(ctx, 'torch', r.x + r.w - 24, r.y + 24, 30);
    }
    ctx.fillStyle = '#c8d4cc';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Cook raw fish at a campfire: stand close, press E.', 928, 466);
    ctx.restore();
  }

  function drawPrompt(ctx, game) {
    if (!game.prompt) return;
    ctx.save();
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    var w = ctx.measureText(game.prompt).width + 34;
    ctx.fillStyle = 'rgba(8, 26, 30, 0.85)';
    roundRect(ctx, (W - w) / 2, 588, w, 34, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.6)';
    roundRect(ctx, (W - w) / 2, 588, w, 34, 9); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.prompt, W / 2, 606);
    ctx.restore();
  }

  function drawTitle(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 20, 24, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('ASHEN TIDE', W / 2, 210);
    ctx.fillStyle = '#dfe9e2';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('A drowned salt-marsh. Three days until the rescue tide.', W / 2, 258);
    ctx.fillText('Gather by day. Light the dark. Do not let the marsh take you.', W / 2, 290);
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('WASD / arrows — move      E — gather · fish · cook      F — cast a line', W / 2, 360);
    ctx.fillText('C — crafting      1–6 — use an item      P — pause', W / 2, 392);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(game.blinkOn ? '— press ENTER or click to begin —' : '', W / 2, 470);
    ctx.restore();
  }

  function drawEnd(ctx, game, won) {
    ctx.save();
    ctx.fillStyle = won ? 'rgba(20, 40, 26, 0.78)' : 'rgba(30, 8, 8, 0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffd76a' : '#e07856';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText(won ? 'THE RESCUE TIDE' : 'THE MARSH KEEPS YOU', W / 2, 250);
    ctx.fillStyle = '#dfe9e2';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(won
      ? 'Dawn of day four — a lantern on the water, and you are still standing.'
      : 'The fog closes over the mudflat. The warden does not rise again.', W / 2, 300);
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Days survived: ' + game.stats.days + '    ·    Gathered: ' + game.stats.gathered +
      '    ·    Creatures driven off: ' + game.stats.driven, W / 2, 360);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('press R to try again', W / 2, 430);
    ctx.restore();
  }

  AT.drawHud = drawHud;
  AT.drawIcon = drawIcon;
  AT.drawTitle = drawTitle;
  AT.drawEnd = drawEnd;
  AT.slotRects = slotRects;
  AT.craftRects = craftRects;
  AT.HUD_W = W;
  AT.HUD_H = H;
})(typeof window !== 'undefined' ? window : globalThis);
