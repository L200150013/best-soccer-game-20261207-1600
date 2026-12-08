// players.js — player bodies: a running figure, not a numbered dot.
// Legs swing with a run cycle, arms pump, the chest triangle points where
// the player faces, and a soft shadow grounds the sprite on the grass.
(function () {
  var KITS = {
    home: { shirt: '#ff6b4a', short: '#ffffff', sock: '#ff6b4a', trim: '#ffd166' },
    away: { shirt: '#2f6fd0', short: '#0d2a55', sock: '#2f6fd0', trim: '#9cc2ff' }
  };
  var FORMATIONS = {
    home: [[0.16, 0.5], [0.32, 0.22], [0.32, 0.78], [0.44, 0.38], [0.44, 0.62]],
    away: [[0.84, 0.5], [0.68, 0.22], [0.68, 0.78], [0.56, 0.38], [0.56, 0.62]]
  };
  var NUMBERS = [1, 4, 7, 9, 10];

  function Player(team, index, pitch) {
    var spot = FORMATIONS[team][index];
    this.team = team;
    this.index = index;
    this.number = NUMBERS[index];
    this.homeX = pitch.x + pitch.w * spot[0];
    this.homeY = pitch.y + pitch.h * spot[1];
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0; this.vy = 0;
    this.face = team === 'home' ? 0 : Math.PI; // facing the enemy goal
    this.speed = 0;
    this.runPhase = Math.random() * Math.PI * 2;
    this.stamina = 100;
    this.role = index === 0 ? 'keeper' : (index >= 3 ? 'forward' : 'mid');
    this.controlled = false;
    this.hasBall = false;
  }

  Player.prototype.step = function (dt, tx, ty, sprinting) {
    // Steer toward a target point; sprinting costs stamina.
    var dx = tx - this.x, dy = ty - this.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var maxSpeed = this.role === 'keeper' ? 150 : 205;
    if (sprinting && this.stamina > 1) maxSpeed *= 1.45;
    var want = Math.min(maxSpeed, dist * 6);
    if (dist > 4) {
      this.vx = (dx / dist) * want;
      this.vy = (dy / dist) * want;
      this.face = Math.atan2(dy, dx);
    } else {
      this.vx *= 0.8; this.vy *= 0.8;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    this.runPhase += dt * (4 + this.speed * 0.055);
    if (sprinting && this.speed > 60) this.stamina = Math.max(0, this.stamina - dt * 16);
    else this.stamina = Math.min(100, this.stamina + dt * 9);
  };

  Player.prototype.draw = function (ctx) {
    var kit = KITS[this.team];
    var swing = Math.sin(this.runPhase) * Math.min(1, this.speed / 120);
    var bob = Math.abs(Math.cos(this.runPhase)) * 2.2 * Math.min(1, this.speed / 160);
    var c = Math.cos(this.face), s = Math.sin(this.face);
    var px = -s, py = c; // perpendicular axis for limbs

    // Ground shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 13, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();

    // Legs: two swinging strokes along the facing axis.
    ctx.strokeStyle = kit.short;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    [-1, 1].forEach(function (side) {
      var sw = swing * 9 * side;
      var footX = this.x + c * sw + px * side * 4;
      var footY = this.y + 12 - Math.max(0, Math.cos(this.runPhase + (side > 0 ? 0 : Math.PI))) * 5 * Math.min(1, this.speed / 160) + s * sw;
      ctx.beginPath(); ctx.moveTo(this.x + px * side * 4, this.y + 4);
      ctx.lineTo(footX, footY); ctx.stroke();
    }, this);

    // Body: shirt circle with trim ring, chest points at facing.
    ctx.fillStyle = kit.shirt;
    ctx.beginPath(); ctx.arc(this.x, this.y - bob, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = kit.trim;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.x, this.y - bob, 12, 0, Math.PI * 2); ctx.stroke();

    // Arms pumping opposite the legs.
    ctx.strokeStyle = kit.shirt;
    ctx.lineWidth = 3.5;
    [-1, 1].forEach(function (side) {
      var sw = -swing * 7 * side;
      ctx.beginPath(); ctx.moveTo(this.x + px * side * 10, this.y - bob);
      ctx.lineTo(this.x + px * side * 15 + c * sw, this.y - bob + 6 + s * sw); ctx.stroke();
    }, this);

    // Facing nose: a small triangle on the rim, plus a head dot.
    ctx.fillStyle = kit.trim;
    ctx.beginPath();
    ctx.moveTo(this.x + c * 15, this.y - bob + s * 15);
    ctx.lineTo(this.x + c * 8 + px * 5, this.y - bob + s * 8 + py * 5);
    ctx.lineTo(this.x + c * 8 - px * 5, this.y - bob + s * 8 - py * 5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1c12';
    ctx.beginPath(); ctx.arc(this.x + c * 2, this.y - bob - 2, 4.5, 0, Math.PI * 2); ctx.fill();

    // Number on the chest.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), this.x, this.y - bob + 0.5);

    // Tired legs: a small amber drop above the head while stamina is low.
    if (this.stamina < 25) {
      ctx.fillStyle = '#ffb02e';
      ctx.beginPath(); ctx.arc(this.x, this.y - bob - 20, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Ring under the human-controlled player, and a marker on the ball carrier.
    if (this.controlled) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.x, this.y + 2, 19, 0, Math.PI * 2); ctx.stroke();
    }
    if (this.hasBall) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(this.x, this.y + 2, 22 + Math.sin(this.runPhase * 2) * 1.5, 0, Math.PI * 2); ctx.stroke();
    }
  };

  window.LLLPlayers = { Player: Player, KITS: KITS };
})();
