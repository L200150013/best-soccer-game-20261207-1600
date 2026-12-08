// ai.js — bot brains for both sides: support runs, pressing, keeper dives,
// and shooting decisions tuned so a 90-second match ends 0–5, not 11–13.
// The human's team-mates run into space; the away side presses in pairs
// and shoots rarely, from distance, with a keeper that actually saves.
(function () {
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  // Pick the outfield team-mate nearest the ball (for auto-switching).
  function nearestOutfield(team, ball, excludeKeeper) {
    var best = null, bestD = 1e9;
    team.forEach(function (p) {
      if (excludeKeeper && p.role === 'keeper') return;
      var d = (p.x - ball.x) * (p.x - ball.x) + (p.y - ball.y) * (p.y - ball.y);
      if (d < bestD) { bestD = d; best = p; }
    });
    return best;
  }

  // Keeper: shuffle along the goal line, track the ball, dive at shots.
  function keeperTarget(k, ball, pitch, ownGoalX) {
    var gy = pitch.y + pitch.h / 2;
    var t = clamp((ball.y - (pitch.y + 140)) / (pitch.h - 280), 0, 1);
    var lineY = pitch.y + 140 + t * (pitch.h - 280);
    var depth = ownGoalX < 640 ? pitch.x + 26 : pitch.x + pitch.w - 26;
    var ballComing = (ownGoalX < 640 && ball.vx < -260) || (ownGoalX > 640 && ball.vx > 260);
    if (ballComing && Math.abs(ball.x - ownGoalX) < 420) {
      return { x: ball.x * 0.55 + depth * 0.45, y: ball.y, sprint: true };
    }
    return { x: depth, y: gy + (lineY - gy) * 0.68, sprint: false };
  }

  // A forward's support run: push toward the enemy goal when LINK is hot.
  function supportTarget(p, ball, pitch, attackDir, linkHot) {
    var spread = p.index % 2 === 0 ? -1 : 1;
    var push = linkHot ? 150 : 70;
    var tx = clamp(ball.x + attackDir * push, pitch.x + 60, pitch.x + pitch.w - 60);
    var ty = clamp(ball.y + spread * 95, pitch.y + 50, pitch.y + pitch.h - 50);
    if (ball.x * attackDir > (pitch.x + pitch.w / 2) * attackDir - 300) {
      tx = clamp(ball.x + attackDir * 190, pitch.x + 60, pitch.x + pitch.w - 60);
    }
    return { x: tx, y: ty, sprint: linkHot };
  }

  // A forward's decision with the ball. `lateral` is how far off the goal's
  // centre line the ball sits: a shot from straight in front is central,
  // one from a wide angle is not, whatever the compass bearing says.
  function awayDecision(carrier, ball, pitch, goalX, goalY, keeper, rnd) {
    var dx = goalX - ball.x, dy = goalY - ball.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var lateral = Math.abs(dy);
    // Only shoot close and fairly central, and even then not always.
    if (dist < 220 && lateral < 130 && rnd() < 0.25) return 'shoot';
    if (dist < 300 && lateral < 80 && rnd() < 0.18) return 'shoot';
    if (rnd() < 0.45) return 'pass';
    return 'dribble';
  }

  // Shot error: keepers save a fair share, posts happen, goals stay rare.
  // Returns a velocity vector toward the goal with a miss cone.
  function aimedShot(ball, goalX, goalY, power, accuracy, rnd) {
    var dx = goalX - ball.x, dy = goalY - ball.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var base = Math.atan2(dy, dx);
    var spread = (1 - accuracy) * 0.34; // radians of wobble
    var ang = base + (rnd() * 2 - 1) * spread;
    var speed = 520 + power * 260;
    // Loft is kept low on purpose: the arc must come back down before the
    // goal line, or every shot sails over the bar and never counts.
    return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, vz: 60 + power * 100 };
  }

  // Pressing: ONE nearest away outfielder chases the ball; the next holds
  // a containing line 100 px off it, so the carrier always has an escape
  // and a pass lane. Two glued pressers made every reception a turnover.
  function pressTargets(away, ball, pitch) {
    var sorted = away.slice().sort(function (a, b) {
      var da = (a.x - ball.x) * (a.x - ball.x) + (a.y - ball.y) * (a.y - ball.y);
      var db = (b.x - ball.x) * (b.x - ball.x) + (b.y - ball.y) * (b.y - ball.y);
      return da - db;
    });
    var out = {};
    sorted.forEach(function (p, i) {
      if (p.role === 'keeper') return;
      if (i === 0) out[p.index] = { x: ball.x, y: ball.y, sprint: true };
      else if (i === 1) {
        var dx = ball.x - p.x, dy = ball.y - p.y;
        var d = Math.hypot(dx, dy) || 1;
        out[p.index] = { x: ball.x - (dx / d) * 100, y: ball.y - (dy / d) * 100, sprint: false };
      } else {
        var gx = ball.x + (p.homeX - ball.x) * 0.35;
        var gy = ball.y + (p.homeY - ball.y) * 0.35;
        out[p.index] = { x: clamp(gx, pitch.x + 30, pitch.x + pitch.w - 30), y: clamp(gy, pitch.y + 30, pitch.y + pitch.h - 30), sprint: false };
      }
    });
    return out;
  }

  window.LLLAI = {
    nearestOutfield: nearestOutfield,
    keeperTarget: keeperTarget,
    supportTarget: supportTarget,
    awayDecision: awayDecision,
    aimedShot: aimedShot,
    pressTargets: pressTargets,
    clamp: clamp
  };
})();
