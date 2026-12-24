// ATIO case study: "One wrong tag, one wrong answer" and the duplicate page-view bar.
// Both figures are complete without JavaScript; this adds the switch and the motion.
(function () {
  'use strict';

  function matches(query) { return !!(window.matchMedia && window.matchMedia(query).matches); }
  function toArray(list) { return Array.prototype.slice.call(list); }
  var reduce = matches('(prefers-reduced-motion: reduce)');
  var canObserve = 'IntersectionObserver' in window;

  // One wrong tag, one wrong answer ------------------------------------------
  (function () {
    var fig = document.querySelector('[data-atio-demo]');
    if (!fig) return;
    var switcher = fig.querySelector('.atd-switch');
    var options = toArray(fig.querySelectorAll('.atd-opt'));
    var status = fig.querySelector('.atd-status');
    var cite = fig.querySelector('.atd-cite');
    var record = fig.querySelector('.atd-record');
    var HOLD = 2600;    // ms the faulty state stays on screen before the fix plays
    var SETTLE = 2300;  // ms until the last panel has settled after a change
    var touched = false;
    var played = false;
    var autoTimer = 0;
    var citeDelay = 0;
    var citeTimer = 0;

    function restart(name) { // re-run a CSS cascade keyed to a class
      fig.classList.remove(name);
      void fig.offsetWidth;
      fig.classList.add(name);
    }

    function flashCite(ms) {
      clearTimeout(citeTimer);
      fig.classList.add('is-citing');
      citeTimer = setTimeout(function () { fig.classList.remove('is-citing'); }, ms);
    }

    function setState(state, how) { // how: 'auto' | 'user'
      if (fig.getAttribute('data-state') === state) return;
      fig.setAttribute('data-state', state);
      options.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === state));
      });
      restart('is-flowing');
      restart('is-changing');
      if (how === 'user') {
        status.setAttribute('aria-live', 'polite');
        status.textContent = status.getAttribute('data-' + state);
      }
      clearTimeout(citeDelay);
      if (state === 'after' && !reduce) citeDelay = setTimeout(function () { flashCite(1500); }, SETTLE);
    }

    // Interactive mode starts from the faulty state, without transitions.
    fig.classList.add('is-ready', 'is-instant');
    fig.setAttribute('data-state', 'before');
    options.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === 'before'));
    });
    switcher.hidden = false;
    void fig.offsetWidth;
    fig.classList.remove('is-instant');

    options.forEach(function (b) {
      b.addEventListener('click', function () {
        touched = true;
        clearTimeout(autoTimer);
        setState(b.getAttribute('data-set'), 'user');
      });
    });

    if (cite) {
      cite.addEventListener('mouseenter', function () { fig.classList.add('is-citing'); });
      cite.addEventListener('mouseleave', function () { fig.classList.remove('is-citing'); });
      cite.addEventListener('focus', function () { fig.classList.add('is-citing'); });
      cite.addEventListener('blur', function () { fig.classList.remove('is-citing'); });
      cite.addEventListener('click', function (event) {
        event.preventDefault();
        var box = record.getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight) {
          record.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
        }
        flashCite(1600);
      });
    }

    if (reduce || !canObserve) { // no autoplay; bars are shown at once
      fig.classList.add('is-flowing');
      return;
    }

    var entered = false;
    var io = new IntersectionObserver(function (entries) {
      var visible = entries.some(function (e) { return e.isIntersecting; });
      if (!visible) { clearTimeout(autoTimer); return; }
      if (!entered) { entered = true; fig.classList.add('is-flowing'); }
      if (played || touched) { io.disconnect(); return; }
      clearTimeout(autoTimer);
      autoTimer = setTimeout(function () {
        if (touched) return;
        played = true;
        io.disconnect();
        setState('after', 'auto');
      }, HOLD);
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0 });
    io.observe(fig);
  })();

  // Duplicate page views ------------------------------------------------------
  (function () {
    var fig = document.querySelector('[data-atio-dupes]');
    if (!fig || reduce || !canObserve || !window.requestAnimationFrame) return;
    var num = fig.querySelector('.adb-num');
    var from = Number(num.getAttribute('data-from'));
    var to = Number(num.getAttribute('data-to'));
    var DURATION = 1500;

    function show(n) { num.textContent = Math.round(n).toLocaleString('en-US'); }

    fig.classList.add('is-armed');
    show(from);

    var io = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      setTimeout(function () {
        fig.classList.add('is-split');
        var start = 0;
        function tick(now) {
          if (!start) start = now;
          var p = Math.min(1, (now - start) / DURATION);
          show(from + (to - from) * (1 - Math.pow(1 - p, 3)));
          if (p < 1) window.requestAnimationFrame(tick);
        }
        window.requestAnimationFrame(tick);
      }, 350);
    }, { threshold: 0.6 });
    io.observe(fig);
  })();
})();
