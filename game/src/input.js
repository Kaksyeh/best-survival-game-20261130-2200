// Keyboard and mouse input for ASHEN TIDE.
// Tracks held keys, edge-triggered presses, and the mouse in canvas pixels.
(function (global) {
  'use strict';

  var AT = global.AT;

  function createInput(canvas) {
    var input = {
      up: false, down: false, left: false, right: false,
      mouseX: 0, mouseY: 0, clicked: false,
      pressed: {}, // edge-triggered keys, consumed each frame
      anyKey: false
    };
    var map = {
      KeyW: 'up', ArrowUp: 'up',
      KeyS: 'down', ArrowDown: 'down',
      KeyA: 'left', ArrowLeft: 'left',
      KeyD: 'right', ArrowRight: 'right'
    };
    function key(code) { return map[code] || null; }

    document.addEventListener('keydown', function (e) {
      var k = key(e.code);
      if (k) { input[k] = true; e.preventDefault(); }
      if (!e.repeat) {
        input.pressed[e.code] = true;
        input.anyKey = true;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
    });
    document.addEventListener('keyup', function (e) {
      var k = key(e.code);
      if (k) input[k] = false;
    });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      var r = canvas.getBoundingClientRect();
      input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
      input.clicked = true;
      input.anyKey = true;
    });
    document.addEventListener('blur', function () {
      input.up = input.down = input.left = input.right = false;
    });
    return input;
  }

  function wasPressed(input, code) {
    if (input.pressed[code]) { input.pressed[code] = false; return true; }
    return false;
  }

  function endFrame(input) {
    input.pressed = {};
    input.clicked = false;
    input.anyKey = false;
  }

  AT.createInput = createInput;
  AT.inputPressed = wasPressed;
  AT.inputEndFrame = endFrame;
})(typeof window !== 'undefined' ? window : globalThis);
