// Home page: project drawings that play once in view, and a small F1 easter egg.
// Loaded only on the home pages (front matter `scripts`). No dependencies.
(function () {
  'use strict';

  function matches(query) { return !!(window.matchMedia && window.matchMedia(query).matches); }
  function toArray(list) { return Array.prototype.slice.call(list); }
  var reduce = matches('(prefers-reduced-motion: reduce)');

  /* 1. Selected Work: each drawing plays its four steps once it is mostly in view.
     The stage carries wk-s1…wk-s4 for the steps reached; CSS does the drawing.
     Elements with data-fire="n" are SMIL transients (packets, scans) started at step n. */
  function scene(root) {
    var stage = root.querySelector('.wk-stage');
    var svg = root.querySelector('.wk-svg');
    var steps = toArray(root.querySelectorAll('.wk-step'));
    var toggle = root.querySelector('.wk-toggle');
    if (!stage || !toggle || !steps.length) return null;

    var LAST = steps.length;
    var holds = (root.getAttribute('data-holds') || '').split(',').map(function (v) { return parseInt(v, 10) || 1300; });
    var smil = !!(svg && typeof svg.pauseAnimations === 'function');
    var current = LAST;
    var playing = false;
    var paused = false;
    var touched = false;
    var timer = 0;
    var startedAt = 0;
    var remaining = 0;

    toggle.hidden = reduce;
    root.classList.add('is-ready');

    function refresh() {
      var state = playing ? (paused ? 'play' : 'pause') : (current >= LAST ? 'replay' : 'play');
      toggle.setAttribute('data-state', state);
      toggle.setAttribute('aria-label', toggle.getAttribute('data-' + state) || '');
      root.classList.toggle('is-playing', playing);
      root.classList.toggle('is-paused', playing && paused);
    }

    function paint(n) {
      current = n;
      for (var i = 1; i <= LAST; i++) stage.classList.toggle('wk-s' + i, i <= n);
      steps.forEach(function (li, i) {
        var k = i + 1;
        li.classList.toggle('is-done', k < n || (!playing && k <= n));
        li.classList.toggle('is-current', playing && k === n);
      });
      refresh();
    }

    function jumpTo(n) { // change state without transitions
      stage.classList.add('wk-instant');
      paint(n);
      void stage.getBoundingClientRect();
      stage.classList.remove('wk-instant');
    }

    function fire(n) {
      if (!smil) return;
      toArray(svg.querySelectorAll('[data-fire="' + n + '"]')).forEach(function (a) {
        if (typeof a.beginElementAt !== 'function') return;
        try { a.beginElementAt((parseInt(a.getAttribute('data-dl'), 10) || 0) / 1000); } catch (e) { /* not started */ }
      });
    }

    function hold(ms) {
      clearTimeout(timer);
      remaining = ms;
      startedAt = Date.now();
      root.style.setProperty('--wk-dur', ms + 'ms');
      timer = setTimeout(next, ms);
    }

    function next() {
      if (current >= LAST) {
        playing = false;
        paused = false;
        paint(LAST);
        return;
      }
      var n = current + 1;
      paint(n);
      fire(n);
      hold(holds[n - 1] || 1300);
    }

    function play() {
      clearTimeout(timer);
      playing = true;
      paused = false;
      if (smil) svg.unpauseAnimations();
      jumpTo(0);
      requestAnimationFrame(function () { requestAnimationFrame(function () { next(); }); });
    }

    function finish() {
      clearTimeout(timer);
      playing = false;
      paused = false;
      jumpTo(LAST);
    }

    toggle.addEventListener('click', function () {
      touched = true;
      if (playing && !paused) {
        clearTimeout(timer);
        remaining = Math.max(0, remaining - (Date.now() - startedAt));
        paused = true;
        if (smil) svg.pauseAnimations();
        refresh();
      } else if (playing) {
        paused = false;
        startedAt = Date.now();
        if (smil) svg.unpauseAnimations();
        timer = setTimeout(next, remaining);
        refresh();
      } else {
        play();
      }
    });

    if (reduce || !('IntersectionObserver' in window)) {
      paint(LAST);
      return { finish: finish };
    }

    jumpTo(0);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (!touched) play();
      });
    }, { threshold: 0.6 });
    io.observe(stage);
    return { finish: finish };
  }

  var scenes = toArray(document.querySelectorAll('[data-wk]')).map(scene).filter(Boolean);
  // Printing shows every drawing at its last step.
  window.addEventListener('beforeprint', function () {
    scenes.forEach(function (s) { s.finish(); });
  });

  /* 2. Easter egg: the line-drawn F1 car on the hero's blue line.
     Five lights come on, go out after a short random hold, and the car runs a lap. */
  (function () {
    var wrap = document.querySelector('[data-f1]');
    if (!wrap) return;
    var car = wrap.querySelector('.f1-car');
    var lights = toArray(wrap.querySelectorAll('.f1-lights i'));
    if (!car || !lights.length) return;
    var busy = false;
    wrap.hidden = false;

    function done() {
      wrap.classList.remove('is-lights', 'is-racing');
      busy = false;
    }

    function lap() {
      if (reduce || typeof car.animate !== 'function') {
        setTimeout(done, 600);
        return;
      }
      var box = car.getBoundingClientRect();
      var out = Math.ceil(document.documentElement.clientWidth - box.left + 24);
      var back = Math.ceil(box.right + 24);
      wrap.classList.add('is-racing');
      var exit = car.animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(' + out + 'px)' }],
        { duration: 640, easing: 'cubic-bezier(0.55, 0.05, 0.9, 0.4)', fill: 'forwards' }
      );
      exit.onfinish = function () {
        wrap.classList.remove('is-lights');
        var home = car.animate(
          [{ transform: 'translateX(' + (-back) + 'px)' }, { transform: 'translateX(0)' }],
          { duration: 1500, easing: 'cubic-bezier(0.12, 0.8, 0.24, 1)' }
        );
        exit.cancel();
        home.onfinish = function () {
          wrap.classList.remove('is-racing');
          car.animate(
            [{ transform: 'translateY(0)' }, { transform: 'translateY(-1.5px)' }, { transform: 'translateY(0)' }],
            { duration: 240, easing: 'ease-out' }
          );
          done();
        };
      };
    }

    car.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      wrap.classList.add('is-lights');
      var lit = 0;
      (function light() {
        if (lit < lights.length) {
          lights[lit].classList.add('is-on');
          lit += 1;
          setTimeout(light, 300);
          return;
        }
        setTimeout(function () {
          lights.forEach(function (l) { l.classList.remove('is-on'); });
          lap();
        }, 560 + Math.round(Math.random() * 400));
      })();
    });
  })();
})();
