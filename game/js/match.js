// match.js — the match itself: state, clock, LINK chain, goals, saves.
// One match lasts 90 real seconds; the clock shows it as 0'–90'.
// Scoring is deliberately tight: keepers save, shots miss, and the away
// side shoots rarely, so a full match lands around 0–5 total goals.
(function () {
  var MATCH_SECONDS = 90;
  var GOAL_CELEBRATION_MS = 2600;

  function Match(pitch) {
    this.pitch = pitch;
    this.state = 'kickoff'; // kickoff | play | goal | fulltime
    this.stateT = 0;
    this.elapsed = 0;
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.link = 0;          // consecutive completed passes, 0..3
    this.linkHot = false;   // armed after 3 passes: sharper runs, truer shots
    this.shotsHome = 0;
    this.shotsAway = 0;
    this.passesHome = 0;
    this.lastScorer = null;
    this.goalText = '';
    this.attract = false;   // both sides bot-driven until the human acts
    this.attractTimer = 0;
    this.rndSeed = (Date.now() % 2147483646) + 1; // fresh luck every match
    this.events = [];       // plain log for the HUD and the play-test
  }

  Match.prototype.rnd = function () {
    this.rndSeed = (this.rndSeed * 1103515245 + 12345) & 0x7fffffff;
    return this.rndSeed / 0x7fffffff;
  };

  Match.prototype.log = function (msg) {
    this.events.push({ t: this.elapsed, msg: msg });
    if (this.events.length > 40) this.events.shift();
  };

  Match.prototype.clockText = function () {
    var mins = Math.floor((this.elapsed / MATCH_SECONDS) * 90);
    var secs = Math.floor(((this.elapsed / MATCH_SECONDS) * 90 - mins) * 60);
    if (secs < 10) secs = '0' + secs;
    return String(mins).padStart(2, '0') + ':' + secs;
  };

  Match.prototype.minute = function () {
    return Math.floor((this.elapsed / MATCH_SECONDS) * 90);
  };

  Match.prototype.resetKickoff = function (home, away, ball, concedingTeam) {
    var P = this.pitch;
    home.forEach(function (p) { p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.stamina = Math.min(100, p.stamina + 25); });
    away.forEach(function (p) { p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.stamina = Math.min(100, p.stamina + 25); });
    ball.x = P.x + P.w / 2; ball.y = P.y + P.h / 2;
    ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.trail.length = 0; ball.shotHeat = 0;
    var kickoffTeam = concedingTeam === 'away' ? home : away;
    var taker = kickoffTeam[4];
    ball.owner = taker; taker.hasBall = true;
    this.link = 0; this.linkHot = false;
    this.state = 'kickoff'; this.stateT = 0;
    this.playTime = 0; // seconds since this spell of open play began
  };

  Match.prototype.start = function (home, away, ball) {
    this.scoreHome = 0; this.scoreAway = 0;
    this.elapsed = 0; this.shotsHome = 0; this.shotsAway = 0; this.passesHome = 0;
    this.events.length = 0;
    this.resetKickoff(home, away, ball, 'away');
    this.log('Kick-off: Harbor Sparks vs Moss Vale');
  };

  // A pass from passer to a team-mate. through=true leads the runner.
  Match.prototype.pass = function (passer, target, through, ball) {
    if (!ball.owner || ball.owner !== passer) return false;
    var tx = target.x, ty = target.y;
    if (through) {
      tx += target.vx * 0.55 + (target.team === 'home' ? 46 : -46);
      ty += target.vy * 0.55;
    }
    var dx = tx - ball.x, dy = ty - ball.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var speed = through ? 620 : 470;
    ball.kick((dx / dist) * speed, (dy / dist) * speed, 0, 0.3);
    ball.lastTouch = passer;
    passer.hasBall = false;
    ball._passTarget = target;
    ball._passThrough = through;
    if (passer.team === 'home') this.passesHome++;
    this.log('Pass #' + (passer.team === 'home' ? this.passesHome : '—') + ' from #' + passer.number);
    return true;
  };

  // A shot toward the enemy goal. power 0..1, accuracy boosted while LINK hot.
  Match.prototype.shoot = function (shooter, aimX, aimY, power, ball) {
    if (!ball.owner || ball.owner !== shooter) return false;
    if (shooter.stamina < 8) { this.log('#' + shooter.number + ' too tired to shoot'); return false; }
    shooter.stamina = Math.max(0, shooter.stamina - 14);
    var P = this.pitch;
    var goalX = shooter.team === 'home' ? P.x + P.w : P.x;
    var goalY = P.y + P.h / 2 + (aimY - (P.y + P.h / 2)) * 0.55;
    var accuracy = shooter.team === 'home'
      ? (this.linkHot ? 0.86 : 0.66)
      : 0.55;
    var v = window.LLLAI.aimedShot(ball, goalX, goalY, power, accuracy, this.rnd.bind(this));
    ball.kick(v.vx, v.vy, v.vz, power);
    ball.lastTouch = shooter;
    shooter.hasBall = false;
    if (shooter.team === 'home') this.shotsHome++; else this.shotsAway++;
    if (this.linkHot && shooter.team === 'home') {
      this.linkHot = false; this.link = 0;
      this.log('LINK shot! Accuracy spent.');
    }
    this.log('Shot by #' + shooter.number + ' (' + shooter.team + ')');
    return true;
  };

  // Ball arrives near a team-mate: complete the pass, grow the LINK chain.
  Match.prototype.tryReceive = function (ball, home, away) {
    if (!ball._passTarget) return;
    var t = ball._passTarget;
    var d = Math.hypot(ball.x - t.x, ball.y - t.y);
    var ballSpeed = Math.hypot(ball.vx, ball.vy);
    if (d < 34 && ball.z < 8 && ballSpeed < 700) {
      ball.owner = t; t.hasBall = true;
      ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
      ball._passTarget = null;
      this.lastReceiveT = this.elapsed; // first-touch protection starts now
      if (t.team === 'home') {
        this.link = Math.min(3, this.link + 1);
        if (this.link === 3) { this.linkHot = true; this.log('LINK ARMED — runs sharper, next shot truer'); }
      }
    } else if (ballSpeed < 30 || d > 700) {
      ball._passTarget = null; // pass died: chain breaks
      if (ball.lastTouch && ball.lastTouch.team === 'home') this.link = 0;
    }
  };

  // A loose ball is picked up by the nearest player who reaches it.
  Match.prototype.tryPickup = function (ball, home, away) {
    if (ball.owner || ball._passTarget || ball.z > 10) return;
    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 420) return; // too hot to trap
    var all = home.concat(away);
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (Math.hypot(ball.x - p.x, ball.y - p.y) < 20) {
        ball.owner = p; p.hasBall = true;
        ball.vx = 0; ball.vy = 0;
        if (p.team === 'away' && ball.lastTouch && ball.lastTouch.team === 'home') this.link = 0;
        return;
      }
    }
  };

  // A tackle: a close defender can win a loose dribble, so the ball never
  // gets stuck in a scrum and turnovers keep the match moving. No tackles
  // in the first two seconds of open play, and none within 0.6 s of a
  // reception: the kick-off taker and a first touch get a moment.
  Match.prototype.tryTackle = function (ball, home, away, dt) {
    if (!ball.owner || this.state !== 'play' || this.playTime < 2) return;
    if (this.elapsed - (this.lastReceiveT || -10) < 0.6) return;
    var carrier = ball.owner;
    var foes = carrier.team === 'home' ? away : home;
    for (var i = 0; i < foes.length; i++) {
      var f = foes[i];
      if (f.role === 'keeper') continue;
      var d = Math.hypot(ball.x - f.x, ball.y - f.y);
      if (d < 20 && this.rnd() < dt * 0.35) {
        carrier.hasBall = false;
        ball.owner = f; f.hasBall = true;
        ball.vx = 0; ball.vy = 0; ball.z = 0;
        if (carrier.team === 'home') this.link = 0;
        this.log('Tackle by #' + f.number + ' (' + f.team + ')');
        return;
      }
    }
  };

  // Goal-line and keeper logic. Returns 'home' | 'away' | null.
  Match.prototype.checkGoal = function (ball, home, away) {
    var P = this.pitch;
    var gy = P.y + P.h / 2;
    var mouth = window.LLLPitch.goalMouth / 2;
    if (ball.z > 26) return null; // over the bar
    // Keeper save: the keeper smothers shots that come near him.
    var keepers = [home[0], away[0]];
    for (var i = 0; i < keepers.length; i++) {
      var k = keepers[i];
      var d = Math.hypot(ball.x - k.x, ball.y - k.y);
      var ballSpeed = Math.hypot(ball.vx, ball.vy);
      if (d < 30 && ballSpeed > 200 && ball.owner === null) {
        var saveChance = 0.5;
        if (this.rnd() < saveChance) {
          ball.kick(-ball.vx * 0.45 + (this.rnd() - 0.5) * 160, -ball.vy * 0.45 + (this.rnd() - 0.5) * 160, 60, 0.2);
          ball.lastTouch = k;
          this.log('SAVE! Keeper #' + k.number + ' (' + k.team + ')');
          return null;
        }
      }
    }
    if (ball.x < P.x - 4 && Math.abs(ball.y - gy) < mouth) return 'away'; // into the left goal (Moss Vale's)
    if (ball.x > P.x + P.w + 4 && Math.abs(ball.y - gy) < mouth) return 'home'; // into the right goal (Sparks')
    return null;
  };

  Match.prototype.onGoal = function (scoringTeam, ball) {
    if (scoringTeam === 'home') this.scoreHome++; else this.scoreAway++;
    this.lastScorer = scoringTeam;
    this.goalText = scoringTeam === 'home' ? 'GOAL!' : 'CONCEDED';
    this.state = 'goal'; this.stateT = 0;
    this.link = 0; this.linkHot = false;
    // Freeze the ball in the net so the goal cannot count twice.
    ball.vx = 0; ball.vy = 0; ball.vz = 0; ball._passTarget = null;
    this.log('GOAL ' + this.scoreHome + '-' + this.scoreAway + ' (' + scoringTeam + ')');
    window.LLLCrowd.celebrate();
  };

  Match.prototype.update = function (dt, home, away, ball) {
    this.stateT += dt * 1000;
    if (this.state === 'kickoff' && this.stateT > 900) { this.state = 'play'; this.stateT = 0; this.playTime = 0; }
    if (this.state === 'goal' && this.stateT > GOAL_CELEBRATION_MS) {
      this.resetKickoff(home, away, ball, this.lastScorer === 'home' ? 'away' : 'home');
    }
    if (this.state === 'play') {
      this.elapsed += dt;
      this.playTime += dt;
      if (this.elapsed >= MATCH_SECONDS) {
        this.elapsed = MATCH_SECONDS;
        this.state = 'fulltime'; this.stateT = 0;
        ball.vx = 0; ball.vy = 0; ball.vz = 0;
        this.log('Full time: ' + this.scoreHome + '-' + this.scoreAway);
      }
    }
    // Ball out of bounds (not a goal): throw it back in play at the spot.
    var P = this.pitch;
    if (!ball.owner && (ball.y < P.y - 30 || ball.y > P.y + P.h + 30 ||
        ball.x < P.x - 60 || ball.x > P.x + P.w + 60)) {
      ball.x = Math.max(P.x + 40, Math.min(P.x + P.w - 40, ball.x));
      ball.y = Math.max(P.y + 40, Math.min(P.y + P.h - 40, ball.y));
      ball.vx = 0; ball.vy = 0; ball.vz = 0;
      ball._passTarget = null;
      this.log('Ball back in play');
    }
  };

  Match.prototype.resultLine = function () {
    if (this.scoreHome > this.scoreAway) return 'Harbor Sparks take the dusk derby.';
    if (this.scoreAway > this.scoreHome) return 'Moss Vale steal it at the death.';
    return 'Honours even under the sunset.';
  };

  window.LLLMatch = Match;
})();
