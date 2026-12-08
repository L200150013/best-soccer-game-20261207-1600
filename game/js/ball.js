// ball.js — the ball: ground roll, lofted shots, and a big readable trail.
// The ball has a height (z) above the grass: shots arc up and their shadow
// stays on the ground, so a rising shot reads even at small size.
(function () {
  var TRAIL_MAX = 14;

  function Ball(x, y) {
    this.x = x; this.y = y;
    this.z = 0;      // height above the grass
    this.vz = 0;
    this.vx = 0; this.vy = 0;
    this.spin = 0;
    this.trail = [];
    this.shotHeat = 0; // 0..1, fades after a shot; drives trail size
    this.owner = null; // Player dribbling it, or null when loose
    this.lastTouch = null;
  }

  Ball.prototype.kick = function (vx, vy, vz, power) {
    this.vx = vx; this.vy = vy; this.vz = vz || 0;
    this.owner = null;
    this.shotHeat = Math.min(1, 0.45 + power * 0.55);
    this.trail.length = 0;
  };

  Ball.prototype.step = function (dt) {
    if (this.owner) {
      var o = this.owner;
      this.x = o.x + Math.cos(o.face) * 16;
      this.y = o.y + Math.sin(o.face) * 16 + 6;
      this.z = 0;
      this.vx = o.vx; this.vy = o.vy;
      this.shotHeat = Math.max(0, this.shotHeat - dt * 2);
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    this.vz -= 620 * dt; // gravity pulls the arc back down
    if (this.z <= 0) { this.z = 0; if (this.vz < 0) this.vz = 0; }
    // Grass friction, stronger once the ball lands.
    var drag = this.z > 2 ? 0.12 : 0.9;
    this.vx *= Math.max(0, 1 - drag * dt);
    this.vy *= Math.max(0, 1 - drag * dt);
    if (Math.abs(this.vx) < 4) this.vx = 0;
    if (Math.abs(this.vy) < 4) this.vy = 0;
    this.spin += dt * (Math.abs(this.vx) + Math.abs(this.vy)) * 0.02;
    this.shotHeat = Math.max(0, this.shotHeat - dt * 0.7);
    // Record the trail while the ball flies fast or high.
    var speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    if (speed > 260 || this.z > 6) {
      this.trail.push({ x: this.x, y: this.y - this.z, heat: this.shotHeat });
      if (this.trail.length > TRAIL_MAX) this.trail.shift();
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }
  };

  Ball.prototype.draw = function (ctx) {
    var i, p;
    // Fading trail, thick and warm while a shot is hot.
    for (i = 0; i < this.trail.length; i++) {
      p = this.trail[i];
      var a = (i / this.trail.length) * 0.55 * (0.35 + p.heat);
      var r = 3 + (i / this.trail.length) * (6 + p.heat * 9);
      ctx.fillStyle = 'rgba(255, 214, 90, ' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    // Shadow on the grass: grows and fades as the ball rises.
    var shadowR = 10 - Math.min(5, this.z * 0.09);
    var shadowA = 0.34 - Math.min(0.2, this.z * 0.004);
    ctx.fillStyle = 'rgba(0,0,0,' + shadowA.toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 6, shadowR + 3, shadowR * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    // Height guide: a faint dashed line from the shadow up to a high ball,
    // so the eye reads how far above the grass it is.
    if (this.z > 20) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(this.x, this.y + 4); ctx.lineTo(this.x, this.y - this.z + 8); ctx.stroke();
      ctx.setLineDash([]);
    }
    // Ball itself, lifted by z, with a hot glow while a shot flies.
    var by = this.y - this.z;
    var br = 10 + this.shotHeat * 3.5;
    if (this.shotHeat > 0.25) {
      var glow = ctx.createRadialGradient(this.x, by, 2, this.x, by, br + 16);
      glow.addColorStop(0, 'rgba(255, 214, 90,' + (0.5 * this.shotHeat).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(255, 214, 90, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(this.x, by, br + 16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f8f8f2';
    ctx.beginPath(); ctx.arc(this.x, by, br, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c2733';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(this.x, by, br, 0, Math.PI * 2); ctx.stroke();
    // Pentagon patches, rotating with the spin.
    ctx.fillStyle = '#1c2733';
    for (i = 0; i < 3; i++) {
      var ang = this.spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(this.x + Math.cos(ang) * br * 0.55, by + Math.sin(ang) * br * 0.55, br * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1c2733';
    ctx.beginPath(); ctx.arc(this.x, by, br * 0.22, 0, Math.PI * 2); ctx.fill();
  };

  window.LLLBall = Ball;
})();
