// Skanna site: clips play only while on screen, and YouTube loads only when clicked.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Muted looping clips: play while visible, pause when scrolled away.
  var clips = document.querySelectorAll('video[data-autoplay]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (v.preload === 'none') v.preload = 'auto';
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else { v.pause(); }
      });
    }, { threshold: 0.25 });
    clips.forEach(function (v) { io.observe(v); });
  }

  // YouTube facade. Each video is a plain link to YouTube with a thumbnail we
  // host ourselves; on click it turns into the player (youtube-nocookie), so
  // nothing loads from YouTube until someone presses play.
  document.querySelectorAll('a.yt[data-id]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return;
      ev.preventDefault();
      var id = a.getAttribute('data-id');
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1';
      f.title = a.getAttribute('aria-label') || 'YouTube video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      var box = document.createElement('div');
      box.className = a.className; box.appendChild(f);
      a.replaceWith(box);
    });
  });

  // A phone clip with several parts: the caption follows the part playing.
  // data-cues="0|First caption;12|Second caption" (seconds|text).
  document.querySelectorAll('figure[data-cues]').forEach(function (fig) {
    var v = fig.querySelector('video'), cap = fig.querySelector('figcaption');
    if (!v || !cap) return;
    var cues = fig.getAttribute('data-cues').split(';').map(function (c) {
      var i = c.indexOf('|'); return [parseFloat(c.slice(0, i)), c.slice(i + 1)];
    });
    v.addEventListener('timeupdate', function () {
      var text = cues[0][1];
      cues.forEach(function (c) { if (v.currentTime >= c[0]) text = c[1]; });
      if (cap.textContent !== text) cap.textContent = text;
    });
  });

  // Renders: one view, the 3D model on the left and the render on the right.
  document.querySelectorAll('[data-compare]').forEach(function (box) {
    var dir = box.getAttribute('data-compare'), stage = box.querySelector('.stage'), range = box.querySelector('input');
    var before = box.querySelector('.before'), after = box.querySelector('.after'), right = box.querySelector('.right');
    var view = 'garden', level = 'styled', held = false;
    var names = { garden: 'the garden side', street: 'the street side', dusk: 'the entrance at dusk', drone: 'the house from above' };
    function move() { box.style.setProperty('--pos', range.value + '%'); }
    function show() {
      before.src = dir + view + '-plan.jpg'; after.src = dir + view + '-' + level + '.jpg';
      before.alt = '3D model of ' + names[view];
      right.textContent = level === 'basic' ? 'Basic render' : 'Styled render';
      after.alt = right.textContent + ' of ' + names[view];
      box.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.view ? b.dataset.view === view : b.dataset.level === level));
      });
    }
    function drag(e) { var r = stage.getBoundingClientRect(); range.value = (e.clientX - r.left) / r.width * 100; move(); }
    range.addEventListener('input', move);
    box.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { if (b.dataset.view) view = b.dataset.view; else level = b.dataset.level; show(); });
    });
    stage.addEventListener('pointerdown', function (e) { held = true; stage.setPointerCapture(e.pointerId); drag(e); });
    stage.addEventListener('pointermove', function (e) { if (held) drag(e); });
    ['pointerup', 'pointercancel'].forEach(function (t) { stage.addEventListener(t, function () { held = false; }); });
  });
})();
