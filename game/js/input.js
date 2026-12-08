// input.js — keyboard and mouse state for Last Light League.
// One job: turn raw DOM events into a clean, frame-ready input snapshot.
(function () {
  var keys = {};
  var mouse = { x: 640, y: 360, leftDown: false, rightDown: false };
  var leftPress = null;   // {x, y, t} of the latest left-button press
  var rightPress = null;  // {x, y, t} of the latest right-button press
  var leftRelease = null; // consumed by the match once per click
  var rightRelease = null;
  var switchQueued = false;
  var restartQueued = false;

  function keyName(e) {
    // Lowercase everything: 'Shift' and 'ArrowLeft' must land on the same
    // keys the movement code checks ('shift', 'arrowleft').
    return e.key.toLowerCase();
  }

  window.addEventListener('keydown', function (e) {
    var k = keyName(e);
    if (k === 'q' && !keys.q) switchQueued = true;
    if (k === 'r' && !keys.r) restartQueued = true;
    keys[k] = true;
    if (k === ' ' || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', function (e) { keys[keyName(e)] = false; });
  window.addEventListener('blur', function () { for (var k in keys) keys[k] = false; });

  var canvas = null;
  function bindCanvas() {
    canvas = document.getElementById('pitch');
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      e.preventDefault();
      // Read the position from the event itself, not from the last
      // mousemove: a click without a prior move must still aim right.
      var r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      var now = performance.now();
      if (e.button === 0) { mouse.leftDown = true; leftPress = { x: mouse.x, y: mouse.y, t: now }; }
      if (e.button === 2) { mouse.rightDown = true; rightPress = { x: mouse.x, y: mouse.y, t: now }; }
    });
    window.addEventListener('mouseup', function (e) {
      var now = performance.now();
      if (e.button === 0 && mouse.leftDown) {
        mouse.leftDown = false;
        leftRelease = { x: mouse.x, y: mouse.y, t: now, held: leftPress ? now - leftPress.t : 0 };
      }
      if (e.button === 2 && mouse.rightDown) {
        mouse.rightDown = false;
        rightRelease = { x: mouse.x, y: mouse.y, t: now, held: rightPress ? now - rightPress.t : 0 };
      }
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindCanvas);
  } else { bindCanvas(); }

  // Move vector from WASD / arrows, normalised.
  function moveVector() {
    var x = 0, y = 0;
    if (keys.a || keys.arrowleft) x -= 1;
    if (keys.d || keys.arrowright) x += 1;
    if (keys.w || keys.arrowup) y -= 1;
    if (keys.s || keys.arrowdown) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x: x, y: y };
  }

  window.LLLInput = {
    moveVector: moveVector,
    sprint: function () { return !!keys.shift; },
    mouse: mouse,
    takeSwitch: function () { var v = switchQueued; switchQueued = false; return v; },
    takeRestart: function () { var v = restartQueued; restartQueued = false; return v; },
    takeLeftRelease: function () { var v = leftRelease; leftRelease = null; return v; },
    takeRightRelease: function () { var v = rightRelease; rightRelease = null; return v; },
    leftHeldMs: function () { return leftPress && mouse.leftDown ? performance.now() - leftPress.t : 0; },
    rightHeldMs: function () { return rightPress && mouse.rightDown ? performance.now() - rightPress.t : 0; },
    anyKey: function () {
      for (var k in keys) if (keys[k]) return true;
      return mouse.leftDown || mouse.rightDown;
    }
  };
})();
