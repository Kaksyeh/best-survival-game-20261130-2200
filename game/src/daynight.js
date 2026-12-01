// Day and night, rain, fog and storm lightning for ASHEN TIDE.
// One full day is DAY_LEN seconds of light plus NIGHT_LEN of dark; the
// rescue tide comes at dawn of day 4.
(function (global) {
  'use strict';

  var AT = global.AT;
  var DAY_LEN = 90;
  var NIGHT_LEN = 50;
  var CYCLE = DAY_LEN + NIGHT_LEN;

  function createClock(day, timeOfDay) {
    return {
      day: day || 1,
      t: timeOfDay || 20, // seconds into the current day (0..CYCLE)
      frozen: false
    };
  }

  function isNight(clock) { return clock.t >= DAY_LEN; }

  // 0 = full daylight, 1 = deepest night. Ramps at dusk and dawn.
  function darkness(clock) {
    var t = clock.t;
    if (t < DAY_LEN - 12) return 0;
    if (t < DAY_LEN) return (t - (DAY_LEN - 12)) / 12 * 0.85;
    if (t < DAY_LEN + 6) return 0.85 + (t - DAY_LEN) / 6 * 0.15;
    if (t < CYCLE - 10) return 1;
    return 1 - (t - (CYCLE - 10)) / 10;
  }

  // 0..1 around the HUD dial: 0 = dawn, 0.5 = dusk, 1 = next dawn.
  function dialFraction(clock) { return clock.t / CYCLE; }

  function updateClock(clock, dt) {
    if (clock.frozen) return false;
    clock.t += dt;
    if (clock.t >= CYCLE) {
      clock.t -= CYCLE;
      clock.day += 1;
      return true; // a new day dawned
    }
    return false;
  }

  function createWeather(rng) {
    var fog = [];
    for (var i = 0; i < 7; i++) {
      fog.push({
        x: rng.range(0, AT.WORLD_W), y: rng.range(0, AT.WORLD_H),
        r: rng.range(180, 340), vx: rng.range(4, 12), a: rng.range(0.05, 0.11)
      });
    }
    return {
      rng: rng,
      rain: false, rainT: 0, rainNext: rng.range(18, 40),
      fog: fog,
      storm: false, flash: 0, flashNext: rng.range(20, 50),
      drops: rainDrops(rng)
    };
  }

  // The rain streak pool exists from the start, so rain can show even
  // when the world is frozen for a screenshot.
  function rainDrops(rng) {
    var drops = [];
    for (var j = 0; j < 90; j++) {
      drops.push({ x: rng.range(0, 1400), y: rng.range(0, 800), v: rng.range(520, 760), l: rng.range(10, 22) });
    }
    return drops;
  }

  function updateWeather(w, dt, night) {
    w.rainNext -= dt;
    if (!w.rain && w.rainNext <= 0) {
      w.rain = true;
      w.rainT = w.rng.range(8, 16);
      w.storm = night && w.rng.chance(0.45);
    }
    if (w.rain) {
      w.rainT -= dt;
      if (w.rainT <= 0) {
        w.rain = false;
        w.rainNext = w.rng.range(22, 48);
        w.storm = false;
      }
    }
    if (w.storm) {
      w.flashNext -= dt;
      if (w.flashNext <= 0) {
        w.flash = 0.28;
        w.flashNext = w.rng.range(9, 26);
      }
    }
    if (w.flash > 0) w.flash -= dt;
    for (var i = 0; i < w.fog.length; i++) {
      var f = w.fog[i];
      f.x += f.vx * dt;
      if (f.x - f.r > AT.WORLD_W) { f.x = -f.r; f.y = w.rng.range(0, AT.WORLD_H); }
    }
    // Rain streaks, recycled in a fixed pool.
    if (w.rain) {
      for (var k = 0; k < w.drops.length; k++) {
        var d = w.drops[k];
        d.y += d.v * dt; d.x += d.v * dt * 0.18;
        if (d.y > 820) { d.y = -20; d.x = w.rng.range(-40, 1400); }
      }
    }
  }

  AT.DAY_LEN = DAY_LEN;
  AT.NIGHT_LEN = NIGHT_LEN;
  AT.createClock = createClock;
  AT.isNight = isNight;
  AT.darkness = darkness;
  AT.dialFraction = dialFraction;
  AT.updateClock = updateClock;
  AT.createWeather = createWeather;
  AT.updateWeather = updateWeather;
})(typeof window !== 'undefined' ? window : globalThis);
