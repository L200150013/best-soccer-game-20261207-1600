// hud.js — the DOM overlay: scoreboard, clock, LINK pips, stamina bar,
// goal banner, kick-off flash and the full-time panel. The canvas draws
// the game; this file only writes text and classes into the page.
(function () {
  var el = {};
  ['score', 'clock', 'linkpips', 'linkstate', 'stamfill', 'playerlabel',
   'banner', 'fulltime', 'ftscore', 'ftnote', 'kickoff', 'kickofftext'].forEach(function (id) {
    el[id] = document.getElementById(id);
  });

  function setHidden(node, hidden) {
    if (hidden) node.classList.add('hidden');
    else node.classList.remove('hidden');
  }

  function render(match, controlled) {
    el.score.textContent = match.scoreHome + ' - ' + match.scoreAway;
    el.clock.textContent = match.clockText();

    // LINK pips: filled for each completed pass, hot red while armed.
    var pips = el.linkpips.children;
    for (var i = 0; i < pips.length; i++) {
      pips[i].className = i < match.link ? (match.linkHot ? 'hot' : 'on') : '';
    }
    var linkbar = document.getElementById('linkbar');
    if (match.linkHot) linkbar.style.borderColor = '#ff5d3a';
    else linkbar.style.borderColor = 'rgba(255,255,255,.25)';
    el.linkstate.textContent = match.linkHot
      ? 'LINK ARMED — next shot is truer!'
      : (match.link > 0 ? match.link + ' of 3 passes — keep it moving' : 'build it with 3 passes');

    // Stamina of the controlled player.
    var st = controlled ? controlled.stamina : 100;
    el.stamfill.style.width = st.toFixed(0) + '%';
    el.stamfill.className = st < 25 ? 'low' : '';
    el.stamfill.id = 'stamfill';
    el.playerlabel.textContent = controlled ? ('YOU: #' + controlled.number + ' ' + controlled.role.toUpperCase()) : 'YOU: —';

    // Banner and panels follow the match state.
    if (match.state === 'goal') {
      el.banner.textContent = match.goalText;
      setHidden(el.banner, false);
    } else {
      setHidden(el.banner, true);
    }
    if (match.state === 'kickoff') {
      el.kickofftext.textContent = match.elapsed === 0 && match.scoreHome === 0 && match.scoreAway === 0
        ? 'KICK-OFF' : 'KICK-OFF';
      setHidden(el.kickoff, false);
    } else {
      setHidden(el.kickoff, true);
    }
    if (match.state === 'fulltime') {
      el.ftscore.textContent = 'Harbor Sparks ' + match.scoreHome + ' — ' + match.scoreAway + ' Moss Vale';
      el.ftnote.textContent = match.resultLine() + ' Shots ' + match.shotsHome + '–' + match.shotsAway + ' · Passes ' + match.passesHome + '.';
      setHidden(el.fulltime, false);
    } else {
      setHidden(el.fulltime, true);
    }
  }

  window.LLLHud = { render: render };
})();
