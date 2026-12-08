// main.js — boots Last Light League: builds the teams, runs the loop,
// wires human input to the controlled player, and lets the away side and
// the home team-mates think for themselves. No input for a while and the
// match plays itself (attract mode) until the human touches a control.
(function () {
  var canvas = document.getElementById('pitch');
  var ctx = canvas.getContext('2d');
  var P = window.LLLPitch.rect;
  var AI = window.LLLAI;

  var home = [], away = [];
  for (var i = 0; i < 5; i++) {
    home.push(new window.LLLPlayers.Player('home', i, P));
    away.push(new window.LLLPlayers.Player('away', i, P));
  }
  var ball = new window.LLLBall(P.x + P.w / 2, P.y + P.h / 2);
  var match = new window.LLLMatch(P);
  window.LLLCrowd.build();

  var controlled = home[4]; // the #10 forward starts under human control
  controlled.controlled = true;
  var aiTimer = 0;
  var attractShootTimer = 1.2;
  var last = performance.now();
  var attractIdleMs = 0;

  match.start(home, away, ball);

  function switchPlayer() {
    var best = AI.nearestOutfield(home, ball, true);
    if (best && best !== controlled) {
      controlled.controlled = false;
      controlled = best;
      controlled.controlled = true;
    }
  }

  // Human pass: aim at the best team-mate near the click, or the one the
  // mouse points closest to. Hold the button for a through ball.
  function humanPass(rel) {
    if (!ball.owner || ball.owner !== controlled) return;
    var mx = rel.x, my = rel.y;
    var best = null, bestScore = 1e9;
    home.forEach(function (p) {
      if (p === controlled) return;
      var dClick = Math.hypot(p.x - mx, p.y - my);
      var dBall = Math.hypot(p.x - ball.x, p.y - ball.y);
      var score = dClick * 1.4 + dBall * 0.25 - (p.x - ball.x) * 0.35; // favour forward runs
      if (score < bestScore) { bestScore = score; best = p; }
    });
    if (best) match.pass(controlled, best, rel.held > 260, ball);
  }

  // Human shot: power from how long the right button was held.
  function humanShoot(rel) {
    if (!ball.owner || ball.owner !== controlled) return;
    var power = Math.min(1, 0.35 + rel.held / 900);
    match.shoot(controlled, rel.x, rel.y, power, ball);
  }

  // Away-side brain, ticked once a second while it holds the ball.
  function awayThink(dt) {
    aiTimer -= dt;
    if (aiTimer > 0) return;
    aiTimer = 0.9 + match.rnd() * 0.5;
    var carrier = ball.owner;
    if (!carrier || carrier.team !== 'away' || match.state !== 'play') return;
    var P2 = window.LLLPitch.rect;
    var goalX = P2.x, goalY = P2.y + P2.h / 2;
    var choice = AI.awayDecision(carrier, ball, P2, goalX, goalY, away[0], match.rnd.bind(match));
    if (choice === 'shoot') {
      match.shoot(carrier, goalX, goalY + (match.rnd() - 0.5) * 60, 0.4 + match.rnd() * 0.5, ball);
    } else if (choice === 'pass') {
      var mates = away.filter(function (p) { return p !== carrier; });
      var target = mates[Math.floor(match.rnd() * mates.length)];
      match.pass(carrier, target, match.rnd() < 0.3, ball);
    }
  }

  function step(dt) {
    var input = window.LLLInput;
    // Take each queued event exactly once: the take*() getters are
    // destructive, so calling one inside a condition would eat the event
    // before the handler below ever sees it.
    var didSwitch = input.takeSwitch();
    var leftRel = input.takeLeftRelease();
    var rightRel = input.takeRightRelease();
    // Any human action ends attract mode.
    if (input.anyKey() || didSwitch || leftRel || rightRel) {
      attractIdleMs = 0;
      match.attract = false;
    } else {
      attractIdleMs += dt * 1000;
      if (attractIdleMs > 5000) match.attract = true;
    }
    if (didSwitch) switchPlayer();
    if (match.state === 'fulltime' && input.takeRestart()) {
      match.start(home, away, ball);
      controlled.controlled = false;
      controlled = home[4];
      controlled.controlled = true;
    }

    if (leftRel && match.state === 'play') humanPass(leftRel);
    if (rightRel && match.state === 'play') humanShoot(rightRel);

    // Controlled player follows WASD (or the ball, in attract mode).
    var mv = input.moveVector();
    var sprinting = input.sprint() && controlled.stamina > 1;
    if (match.state === 'play') {
      if (match.attract) {
        var tgt = ball.owner === controlled
          ? { x: P.x + P.w - 60, y: P.y + P.h / 2 }
          : AI.supportTarget(controlled, ball, P, 1, match.linkHot);
        controlled.step(dt, tgt.x, tgt.y, tgt.sprint);
      } else if (mv.x !== 0 || mv.y !== 0) {
        var sp = sprinting ? 300 : 205;
        var tx = controlled.x + mv.x * sp * 0.35;
        var ty = controlled.y + mv.y * sp * 0.35;
        controlled.step(dt, tx, ty, sprinting);
      } else {
        controlled.step(dt, controlled.x, controlled.y, false);
      }
    }

    // Home team-mates: support runs, or chase when the away side has it.
    home.forEach(function (p) {
      if (p === controlled || match.state !== 'play') return;
      if (p.role === 'keeper') {
        var kt = AI.keeperTarget(p, ball, P, P.x);
        p.step(dt, kt.x, kt.y, kt.sprint);
      } else if (ball._passTarget === p) {
        // The intended receiver runs onto the pass instead of holding shape.
        p.step(dt, ball.x, ball.y, false);
      } else if (ball.owner === p) {
        // Any home carrier drives at the enemy goal and shoots in range,
        // so a pass does not strand the attack with a standing player.
        var gd = Math.hypot(P.x + P.w - ball.x, (P.y + P.h / 2) - ball.y);
        if (gd < 380 && match.rnd() < dt * 0.9) {
          match.shoot(p, P.x + P.w, P.y + P.h / 2 + (match.rnd() - 0.5) * 70, 0.5 + match.rnd() * 0.4, ball);
        } else {
          p.step(dt, P.x + P.w - 70, P.y + P.h / 2 + (p.index - 2) * 50, false);
        }
      } else if (ball.owner && ball.owner.team === 'away') {
        var chase = AI.nearestOutfield(home, ball, true) === p;
        p.step(dt, chase ? ball.x : p.homeX * 0.7 + ball.x * 0.3, chase ? ball.y : p.homeY * 0.7 + ball.y * 0.3, chase);
      } else {
        var st = AI.supportTarget(p, ball, P, 1, match.linkHot);
        p.step(dt, st.x, st.y, st.sprint);
      }
    });

    // Away side: press in pairs, keeper holds the line, carrier decides.
    var press = AI.pressTargets(away, ball, P);
    away.forEach(function (p) {
      if (match.state !== 'play') return;
      if (p.role === 'keeper') {
        var kt2 = AI.keeperTarget(p, ball, P, P.x + P.w);
        p.step(dt, kt2.x, kt2.y, kt2.sprint);
      } else if (ball._passTarget === p) {
        p.step(dt, ball.x, ball.y, false);
      } else if (ball.owner === p) {
        // Dribble toward the away goal (left) from further out, so shots
        // come from a realistic distance instead of point-blank.
        p.step(dt, P.x + 230, P.y + P.h / 2 + (p.index - 2) * 60, false);
      } else if (press[p.index]) {
        var pt = press[p.index];
        p.step(dt, pt.x, pt.y, pt.sprint);
      }
    });
    awayThink(dt);

    // Keep everyone on the grass.
    home.concat(away).forEach(function (p) {
      p.x = Math.max(P.x + 8, Math.min(P.x + P.w - 8, p.x));
      p.y = Math.max(P.y + 8, Math.min(P.y + P.h - 8, p.y));
    });

    // In attract mode the controlled forward shoots when in range and lays
    // the ball off when pressed, so a bot-vs-bot match produces real
    // chances at both ends instead of one dribble dying in a tackle.
    if (match.attract && match.state === 'play' && ball.owner === controlled) {
      var goalDist = Math.hypot(P.x + P.w - ball.x, (P.y + P.h / 2) - ball.y);
      attractShootTimer -= dt;
      if (goalDist < 420 && attractShootTimer <= 0) {
        match.shoot(controlled, P.x + P.w, P.y + P.h / 2 + (match.rnd() - 0.5) * 70, 0.55 + match.rnd() * 0.35, ball);
        attractShootTimer = 1.6;
      } else if (goalDist > 200) {
        var nearestFoe = null, nearestD = 1e9;
        away.forEach(function (f) {
          var d = Math.hypot(f.x - ball.x, f.y - ball.y);
          if (d < nearestD) { nearestD = d; nearestFoe = f; }
        });
        if (nearestFoe && nearestD < 70) {
          var furthest = null;
          home.forEach(function (m) {
            if (m !== controlled && m.role !== 'keeper' && (!furthest || m.x > furthest.x)) furthest = m;
          });
          if (furthest) match.pass(controlled, furthest, false, ball);
        }
      }
    }

    ball.step(dt);
    match.tryReceive(ball, home, away);
    match.tryPickup(ball, home, away);
    match.tryTackle(ball, home, away, dt);
    var goal = null;
    if (match.state === 'play') goal = match.checkGoal(ball, home, away);
    if (goal) match.onGoal(goal, ball);
    match.update(dt, home, away, ball);
    window.LLLCrowd.update(dt * 1000);

    // Ball carrier owns the ball; everyone else clears the flag.
    home.concat(away).forEach(function (p) { p.hasBall = (ball.owner === p); });
  }

  function draw(t) {
    window.LLLPitch.draw(ctx, t);
    window.LLLCrowd.draw(ctx, t);
    // Draw order: far side first, ball above the grass, near players last.
    var all = home.concat(away).slice().sort(function (a, b) { return a.y - b.y; });
    all.forEach(function (p) { p.draw(ctx); });
    ball.draw(ctx);
    // Aim guide while the right button is held for a shot.
    var input = window.LLLInput;
    if (input.rightHeldMs() > 120 && ball.owner === controlled && match.state === 'play') {
      var pow = Math.min(1, 0.35 + input.rightHeldMs() / 900);
      ctx.strokeStyle = 'rgba(255, 209, 102,' + (0.35 + pow * 0.5).toFixed(2) + ')';
      ctx.lineWidth = 2 + pow * 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(input.mouse.x, input.mouse.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw(now);
    window.LLLHud.render(match, controlled);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
