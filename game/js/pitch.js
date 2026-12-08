// pitch.js — draws the dusk-lit pitch: stripes, markings, goals, nets.
// Coordinates are logical canvas pixels (1280 x 720). The pitch rect is
// inset so a crowd band and a running track frame it on all four sides.
(function () {
  var PITCH = { x: 84, y: 96, w: 1112, h: 528 };
  var GOAL_W = 96;   // mouth height along the goal line
  var GOAL_D = 30;   // net depth

  function drawSky(ctx, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, '#2c1e4e');
    g.addColorStop(0.45, '#7a3a56');
    g.addColorStop(0.75, '#c96a3f');
    g.addColorStop(1, '#e8a04c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
    // Low sun, pulsing gently with the match clock.
    var pulse = 1 + 0.03 * Math.sin(t * 0.0012);
    var sun = ctx.createRadialGradient(1080, 120, 4, 1080, 120, 150 * pulse);
    sun.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
    sun.addColorStop(0.35, 'rgba(255, 190, 90, 0.55)');
    sun.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(900, 0, 380, 300);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(1080, 120, 26 * pulse, 0, Math.PI * 2); ctx.fill();
  }

  function drawGrass(ctx) {
    var g = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + PITCH.h);
    g.addColorStop(0, '#2e7d46');
    g.addColorStop(1, '#1d5c31');
    ctx.fillStyle = g;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Mowing stripes.
    for (var i = 0; i < 12; i++) {
      if (i % 2 === 0) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(PITCH.x + (PITCH.w / 12) * i, PITCH.y, PITCH.w / 12, PITCH.h);
    }
    // Dusk glow bleeding onto the far touchline.
    var glow = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + 90);
    glow.addColorStop(0, 'rgba(232, 160, 76, 0.14)');
    glow.addColorStop(1, 'rgba(232, 160, 76, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, 90);
  }

  function drawLines(ctx) {
    var x = PITCH.x, y = PITCH.y, w = PITCH.w, h = PITCH.h;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    // Halfway line and centre circle.
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    [[x, 1], [x + w, -1]].forEach(function (side) {
      var gx = side[0], dir = side[1];
      var bx = dir > 0 ? gx : gx - 150;
      ctx.strokeRect(bx, y + 108, 150, h - 216);
      var sx = dir > 0 ? gx : gx - 64;
      ctx.strokeRect(sx, y + 196, 64, h - 392);
      // Penalty spot and arc.
      var px = gx + dir * 104;
      ctx.beginPath(); ctx.arc(px, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.arc(px, y + h / 2, 92, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
      ctx.stroke();
    });
    // Corner arcs.
    [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, -Math.PI / 2]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], 18, c[2], c[2] + Math.PI / 2); ctx.stroke();
    });
  }

  function drawGoal(ctx, side) {
    // side: -1 = left goal (Moss Vale defend), +1 = right goal (Sparks defend).
    var gy = PITCH.y + PITCH.h / 2;
    var gx = side < 0 ? PITCH.x : PITCH.x + PITCH.w;
    var nx = side < 0 ? gx - GOAL_D : gx;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(nx, gy - GOAL_W / 2, GOAL_D, GOAL_W);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(nx, gy - GOAL_W / 2 + (GOAL_W / 6) * i);
      ctx.lineTo(nx + GOAL_D, gy - GOAL_W / 2 + (GOAL_W / 6) * i); ctx.stroke();
    }
    for (var j = 0; j <= 3; j++) {
      ctx.beginPath(); ctx.moveTo(nx + (GOAL_D / 3) * j, gy - GOAL_W / 2);
      ctx.lineTo(nx + (GOAL_D / 3) * j, gy + GOAL_W / 2); ctx.stroke();
    }
    // Posts and crossbar, bright so they read at small size.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(gx, gy - GOAL_W / 2); ctx.lineTo(gx, gy + GOAL_W / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx, gy - GOAL_W / 2); ctx.lineTo(gx - side * 8, gy - GOAL_W / 2 - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx, gy + GOAL_W / 2); ctx.lineTo(gx - side * 8, gy + GOAL_W / 2 + 4); ctx.stroke();
  }

  window.LLLPitch = {
    rect: PITCH,
    goalMouth: GOAL_W,
    draw: function (ctx, t) {
      drawSky(ctx, t);
      drawGrass(ctx);
      drawLines(ctx);
      drawGoal(ctx, -1);
      drawGoal(ctx, 1);
    }
  };
})();
