// Heritage case study: a five-step detection explainer, in-page image zoom and path tracing.
// Loaded only on the heritage pages (front matter `scripts`). No dependencies.
(function () {
  'use strict';

  function matches(query) { return !!(window.matchMedia && window.matchMedia(query).matches); }
  function toArray(list) { return Array.prototype.slice.call(list); }
  var reduce = matches('(prefers-reduced-motion: reduce)');

  /* 1. From photo to candidates: plays once when it scrolls into view; every step can be revisited. */
  (function () {
    var fig = document.querySelector('[data-hp]');
    if (!fig) return;
    var stage = fig.querySelector('.hp-stage');
    var controls = fig.querySelector('.hp-controls');
    var fallback = fig.querySelector('.hp-fallback');
    var caption = fig.querySelector('.hp-caption');
    var toggle = fig.querySelector('.hp-toggle');
    var steps = toArray(fig.querySelectorAll('.hp-step'));
    if (!stage || !controls || !caption || !toggle || !steps.length) return;

    var LAST = steps.length;
    var HOLD = [0, 1500, 1900, 1500, 1600]; // ms on steps 1–4 before moving on
    var current = LAST;
    var playing = false;
    var paused = false;
    var touched = false;
    var timer = 0;
    var startedAt = 0;
    var remaining = 0;

    controls.hidden = false;
    if (fallback) fallback.hidden = true;
    fig.classList.add('hp-ready');
    if (reduce) fig.classList.add('is-reduced');

    function refresh() {
      var state = playing && !paused ? 'pause' : (current >= LAST ? 'replay' : 'play');
      toggle.setAttribute('data-state', state);
      toggle.textContent = toggle.getAttribute('data-' + state) || '';
      fig.classList.toggle('is-playing', playing);
      fig.classList.toggle('is-paused', playing && paused);
    }

    function paint(n) {
      current = n;
      for (var i = 1; i <= LAST; i++) stage.classList.toggle('hp-s' + i, i <= n);
      steps.forEach(function (btn, i) {
        var k = i + 1;
        btn.classList.toggle('is-done', k < n);
        btn.classList.toggle('is-current', k === n);
        if (k === n) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });
      if (n > 0) caption.textContent = steps[n - 1].getAttribute('data-caption') || '';
      refresh();
    }

    function jumpTo(n) { // change state without transitions
      stage.classList.add('hp-instant');
      paint(n);
      void stage.getBoundingClientRect();
      stage.classList.remove('hp-instant');
    }

    function live(on) { caption.setAttribute('aria-live', on ? 'polite' : 'off'); }

    function hold(ms) {
      clearTimeout(timer);
      remaining = ms;
      startedAt = Date.now();
      fig.style.setProperty('--hp-dur', ms + 'ms');
      timer = setTimeout(next, ms);
    }

    function next() {
      var n = current + 1;
      if (n >= LAST) {
        playing = false;
        paused = false;
        paint(LAST);
        live(true);
        return;
      }
      paint(n);
      hold(HOLD[n]);
    }

    function playFromStart() {
      clearTimeout(timer);
      live(false);
      playing = true;
      paused = false;
      jumpTo(0);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          paint(1);
          hold(HOLD[1]);
        });
      });
    }

    toggle.addEventListener('click', function () {
      touched = true;
      if (playing && !paused) {
        clearTimeout(timer);
        remaining = Math.max(0, remaining - (Date.now() - startedAt));
        paused = true;
        live(true);
        refresh();
      } else if (playing && paused) {
        paused = false;
        live(false);
        startedAt = Date.now();
        timer = setTimeout(next, remaining);
        refresh();
      } else if (current >= LAST || current === 0) {
        playFromStart();
      } else {
        playing = true;
        paused = false;
        live(false);
        refresh();
        hold(HOLD[current]);
      }
    });

    steps.forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        touched = true;
        clearTimeout(timer);
        playing = false;
        paused = false;
        live(true);
        paint(i + 1);
      });
    });

    if (reduce || !('IntersectionObserver' in window)) {
      paint(LAST);
      live(true);
      return;
    }

    jumpTo(0);
    caption.textContent = steps[0].getAttribute('data-caption') || '';
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (!touched) playFromStart();
      });
    }, { threshold: 0.5 });
    io.observe(stage);
  })();

  /* 2. Screenshots open in place on wide screens; smaller screens keep the plain link. */
  (function () {
    var root = document.querySelector('.heritage-case');
    var links = toArray(document.querySelectorAll('.heritage-case .heritage-figure > a[href]'));
    if (!root || !links.length || typeof window.HTMLDialogElement !== 'function') return;
    var WIDE = '(min-width: 900px) and (hover: hover) and (pointer: fine)';
    var ko = (document.documentElement.getAttribute('lang') || '').indexOf('ko') === 0;
    var dlg, img, capText, orig, trigger, thumb;
    var closing = false;
    var armTimer = 0;

    root.classList.add('hl-on');

    function transformFor(target, source) {
      return 'translate(' + (target.left - source.left) + 'px,' + (target.top - source.top) + 'px) ' +
        'scale(' + (target.width / source.width) + ',' + (target.height / source.height) + ')';
    }

    function build() {
      if (dlg) return;
      dlg = document.createElement('dialog');
      dlg.className = 'heritage-lightbox';
      dlg.setAttribute('aria-label', ko ? '이미지 크게 보기' : 'Enlarged image');

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'hl-close';
      closeBtn.setAttribute('aria-label', ko ? '닫기' : 'Close');
      closeBtn.innerHTML = '<span aria-hidden="true">&times;</span>';

      var figure = document.createElement('figure');
      figure.className = 'hl-figure';
      img = document.createElement('img');
      img.className = 'hl-img';
      img.decoding = 'async';
      var cap = document.createElement('figcaption');
      cap.className = 'hl-caption';
      capText = document.createElement('span');
      orig = document.createElement('a');
      orig.target = '_blank';
      orig.rel = 'noopener';
      orig.innerHTML = (ko ? '원본 열기' : 'Open original') +
        ' <span aria-hidden="true">↗</span><span class="sr-only">' + (ko ? ' (새 창)' : ' (opens in a new tab)') + '</span>';
      cap.appendChild(capText);
      cap.appendChild(orig);
      figure.appendChild(img);
      figure.appendChild(cap);
      dlg.appendChild(closeBtn);
      dlg.appendChild(figure);
      document.body.appendChild(dlg);

      dlg.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('a')) return;
        shut();
      });
      dlg.addEventListener('cancel', function (e) {
        e.preventDefault();
        shut();
      });
    }

    function open(link) {
      build();
      trigger = link;
      thumb = link.querySelector('img');
      // Size the enlarged image up front (never past its own pixels) so the zoom has
      // real geometry on its first frame, before the browser has decoded the file.
      var w = thumb ? thumb.naturalWidth : 0;
      var h = thumb ? thumb.naturalHeight : 0;
      if (w && h) {
        var k = Math.min(1, Math.min(window.innerWidth * 0.92, 1180) / w, (window.innerHeight - 150) / h);
        img.style.width = Math.round(w * k) + 'px';
        img.style.height = Math.round(h * k) + 'px';
      } else {
        img.style.width = '';
        img.style.height = '';
      }
      img.src = link.href;
      img.alt = thumb ? thumb.alt : '';
      var fc = link.parentNode.querySelector('figcaption');
      capText.textContent = fc ? fc.textContent.replace(/\s+/g, ' ').trim() : '';
      capText.hidden = !capText.textContent;
      orig.href = link.href;

      dlg.classList.add('is-entering');
      dlg.showModal();
      void dlg.offsetWidth;
      dlg.classList.remove('is-entering');

      if (!reduce && thumb && img.animate) {
        var to = img.getBoundingClientRect();
        var from = thumb.getBoundingClientRect();
        if (to.width && to.height && from.width) {
          img.animate([{ transform: transformFor(from, to) }, { transform: 'none' }],
            { duration: 480, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        }
      }
      clearTimeout(armTimer);
      armTimer = setTimeout(function () {
        window.addEventListener('scroll', shut, { passive: true });
        window.addEventListener('resize', shut);
      }, 250);
    }

    function shut() {
      if (!dlg || !dlg.open || closing) return;
      closing = true;
      clearTimeout(armTimer);
      window.removeEventListener('scroll', shut);
      window.removeEventListener('resize', shut);
      dlg.classList.add('is-closing');

      function finish() {
        dlg.close();
        dlg.classList.remove('is-closing');
        closing = false;
        if (trigger) {
          try { trigger.focus({ preventScroll: true }); } catch (_) { trigger.focus(); }
        }
      }

      if (reduce || !thumb || !img.animate) { finish(); return; }
      var from = img.getBoundingClientRect();
      var to = thumb.getBoundingClientRect();
      if (!from.width || !to.width) { finish(); return; }
      var anim = img.animate([{ transform: 'none' }, { transform: transformFor(to, from) }],
        { duration: 340, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
      anim.onfinish = function () {
        finish();
        anim.cancel();
      };
    }

    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (!matches(WIDE)) return;
        e.preventDefault();
        open(link);
      });
    });
  })();

  /* 3. Under the hood: hovering or tapping a path traces it hop by hop. */
  (function () {
    if (reduce) return;
    toArray(document.querySelectorAll('.heritage-case .heritage-path')).forEach(function (row) {
      var timer = 0;
      function trace() {
        row.classList.remove('is-tracing');
        void row.offsetWidth;
        row.classList.add('is-tracing');
        clearTimeout(timer);
        timer = setTimeout(function () { row.classList.remove('is-tracing'); }, 1900);
      }
      row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') trace(); });
      row.addEventListener('click', trace);
    });
  })();
})();
