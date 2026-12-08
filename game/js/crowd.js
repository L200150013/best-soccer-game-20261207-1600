// crowd.js — the stands: seated dots that jump in a travelling wave
// when a goal goes in, so a goal reads even in a shrunken screenshot.
(function () {
  var FANS = [];
  var SEED = 1234567;
  function rnd() { SEED = (SEED * 1103515245 + 12345) & 0x7fffffff; return SEED / 0x7fffffff; }

  var PALETTE = ['#ffd166', '#ff8a6b', '#7fb3ff', '#f2f5f8', '#37d67a', '#ff5d8f', '#c9a7ff'];

  function buildFans() {
    var P = window.LLLPitch.rect;
    // Four stands: top, bottom, left, right of the pitch.
    var zones = [
      { x0: P.x, x1: P.x + P.w, y0: 34, y1: 88, rows: 3 },
      { x0: P.x, x1: P.x + P.w, y0: 634, y1: 688, rows: 3 },
      { x0: 10, x1: 72, y0: P.y, y1: P.y + P.h, rows: 3 },
      { x0: 1208, x1: 1270, y0: P.y, y1: P.y + P.h, rows: 3 }
    ];
    zones.forEach(function (z, zi) {
      var horizontal = zi < 2;
      for (var r = 0; r < z.rows; r++) {
        var n = horizontal ? 62 : 26;
        for (var i = 0; i < n; i++) {
          var u = (i + 0.5) / n;
          var v = (r + 0.5) / z.rows;
          var x = horizontal ? z.x0 + u * (z.x1 - z.x0) : z.x0 + v * (z.x1 - z.x0);
          var y = horizontal ? z.y0 + v * (z.y1 - z.y0) : z.y0 + u * (z.y1 - z.y0);
          FANS.push({
            x: x, y: y, baseY: y,
            color: PALETTE[Math.floor(rnd() * PALETTE.length)],
            phase: rnd() * Math.PI * 2,
            size: 3.6 + rnd() * 1.8,
            wave: (x + y) * 0.012 + rnd() * 0.6
          });
        }
      }
    });
  }

  var cheer = 0;      // 0..1, decays after a goal
  var cheerTime = 0;  // ms since the cheer started

  window.LLLCrowd = {
    build: buildFans,
    count: function () { return FANS.length; },
    celebrate: function () { cheer = 1; cheerTime = 0; },
    update: function (dt) {
      if (cheer > 0) {
        cheerTime += dt;
        cheer = Math.max(0, 1 - cheerTime / 5200);
      }
    },
    draw: function (ctx, t) {
      // Stand base.
      var P = window.LLLPitch.rect;
      ctx.fillStyle = '#1b2a44';
      ctx.fillRect(0, 20, 1280, 72);
      ctx.fillRect(0, 628, 1280, 72);
      ctx.fillRect(0, P.y, 80, P.h);
      ctx.fillRect(1200, P.y, 80, P.h);
      for (var i = 0; i < FANS.length; i++) {
        var f = FANS[i];
        var jump = 0;
        if (cheer > 0) {
          // Travelling wave: fans leap as the wave front passes them.
          var waveFront = (cheerTime / 900) * Math.PI * 2;
          var d = Math.sin(f.wave * 2.4 - waveFront);
          if (d > 0.55) jump = (d - 0.55) * 26 * cheer;
        } else {
          jump = Math.sin(t * 0.002 + f.phase) * 0.8; // idle sway
        }
        var r = jump > 6 ? f.size + 1.0 : f.size;
        ctx.fillStyle = f.color;
        ctx.beginPath(); ctx.arc(f.x, f.y - jump, r, 0, Math.PI * 2); ctx.fill();
        // Raised arms while cheering.
        if (jump > 8) {
          ctx.strokeStyle = f.color;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(f.x - 3, f.y - jump + 2); ctx.lineTo(f.x - 6, f.y - jump - 6); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(f.x + 3, f.y - jump + 2); ctx.lineTo(f.x + 6, f.y - jump - 6); ctx.stroke();
        }
      }
    }
  };
})();
