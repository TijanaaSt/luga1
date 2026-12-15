/* ============================================================
   TIJANA STANOJEVIĆ — interactions
   No dependencies. IntersectionObserver + rAF only.
   Every motion path is guarded by prefers-reduced-motion.
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 1. Reveal on scroll ---------- */
  (function reveal() {
    var items = $$('[data-reveal], [data-reveal-mask]');
    if (!items.length) return;

    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

    items.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- 2. Header: state, auto-hide, scroll progress ---------- */
  (function header() {
    var head = $('#siteHeader');
    var bar  = $('#scrollProgress');
    if (!head) return;

    var lastY = window.scrollY;
    var ticking = false;

    function update() {
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;

      head.classList.toggle('is-scrolled', y > 24);

      // hide on scroll down, reveal on scroll up — never while the menu is open
      if (!document.body.classList.contains('is-locked')) {
        var goingDown = y > lastY && y > 260;
        head.classList.toggle('is-hidden', goingDown);
      }

      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

      lastY = y;
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });

    update();
  })();

  /* ---------- 3. Active section in nav ---------- */
  (function activeNav() {
    var links = $$('.nav__link');
    if (!links.length || !('IntersectionObserver' in window)) return;

    var map = {};
    var sections = links.map(function (link) {
      var id = link.getAttribute('href');
      var sec = id && id.charAt(0) === '#' ? $(id) : null;
      if (sec) map[sec.id] = link;
      return sec;
    }).filter(Boolean);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = map[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('is-active'); });
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (s) { io.observe(s); });
  })();

  /* ---------- 4. Mobile menu ---------- */
  (function mobileMenu() {
    var burger = $('#burger');
    var menu   = $('#mobileMenu');
    if (!burger || !menu) return;

    var openState = false;

    function focusables() {
      return $$('a[href], button:not([disabled])', menu);
    }

    function open() {
      openState = true;
      menu.hidden = false;
      // next frame so the transition runs from the closed state
      window.requestAnimationFrame(function () { menu.classList.add('is-open'); });
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('is-locked');
      var first = focusables()[0];
      if (first) first.focus({ preventScroll: true });
    }

    function close(returnFocus) {
      openState = false;
      menu.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Open menu');
      document.body.classList.remove('is-locked');
      window.setTimeout(function () { if (!openState) menu.hidden = true; }, reduced ? 0 : 620);
      if (returnFocus) burger.focus({ preventScroll: true });
    }

    burger.addEventListener('click', function () { openState ? close(true) : open(); });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) close(false);
    });

    document.addEventListener('keydown', function (e) {
      if (!openState) return;
      if (e.key === 'Escape') { close(true); return; }
      if (e.key !== 'Tab') return;

      var f = focusables();
      if (!f.length) return;
      var first = f[0];
      var last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    window.addEventListener('resize', function () {
      if (openState && window.innerWidth >= 1040) close(false);
    });
  })();

  /* ---------- 5. Process: progress rail + active step ---------- */
  (function process() {
    var list = $('#processList');
    if (!list) return;

    var steps = $$('.step', list);
    var ticking = false;

    function update() {
      var rect = list.getBoundingClientRect();
      var anchor = window.innerHeight * 0.55;
      var pct = (anchor - rect.top) / rect.height;
      pct = Math.max(0, Math.min(1, pct));
      list.style.setProperty('--progress', (pct * 100).toFixed(2) + '%');

      steps.forEach(function (step) {
        var r = step.getBoundingClientRect();
        step.classList.toggle('is-active', r.top < anchor && r.bottom > 0);
      });
      ticking = false;
    }

    if (reduced) {
      list.style.setProperty('--progress', '100%');
      steps.forEach(function (s) { s.classList.add('is-active'); });
      return;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  })();

  /* ---------- 6. Subtle parallax ---------- */
  (function parallax() {
    var items = $$('[data-parallax]');
    if (!items.length || reduced || window.matchMedia('(pointer: coarse)').matches) return;

    var ticking = false;

    function update() {
      var vh = window.innerHeight;
      items.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.05;
        var offset = (rect.top + rect.height / 2 - vh / 2) * -speed;
        el.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0)';
      });
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  })();

  /* ---------- 7. Stat count-up ---------- */
  (function counters() {
    var nums = $$('[data-count]');
    if (!nums.length) return;

    function paint(el, value) {
      el.textContent = value + (el.getAttribute('data-suffix') || '');
    }

    if (reduced || !('IntersectionObserver' in window)) {
      nums.forEach(function (el) { paint(el, el.getAttribute('data-count')); });
      return;
    }

    nums.forEach(function (el) { paint(el, 0); });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);

        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var duration = 1300;
        var start = null;

        function frame(ts) {
          if (start === null) start = ts;
          var p = Math.min((ts - start) / duration, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          paint(el, Math.round(target * eased));
          if (p < 1) window.requestAnimationFrame(frame);
        }
        window.requestAnimationFrame(frame);
      });
    }, { threshold: 0.6 });

    nums.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- 8. FAQ accordion ---------- */
  (function accordion() {
    var root = $('#accordion');
    if (!root) return;

    var buttons = $$('.acc__btn', root);

    function collapse(btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel || btn.getAttribute('aria-expanded') !== 'true') return;
      btn.setAttribute('aria-expanded', 'false');
      panel.style.height = panel.scrollHeight + 'px';
      window.requestAnimationFrame(function () { panel.style.height = '0px'; });
      window.setTimeout(function () {
        if (btn.getAttribute('aria-expanded') === 'false') panel.hidden = true;
      }, reduced ? 0 : 430);
    }

    function expand(btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      btn.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
      panel.style.height = '0px';
      window.requestAnimationFrame(function () {
        panel.style.height = panel.scrollHeight + 'px';
      });
      window.setTimeout(function () {
        if (btn.getAttribute('aria-expanded') === 'true') panel.style.height = 'auto';
      }, reduced ? 0 : 430);
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        buttons.forEach(collapse);           // one at a time keeps the rhythm calm
        if (!isOpen) expand(btn);
      });
    });
  })();

  /* ---------- 9. Footer year ---------- */
  (function year() {
    var el = $('#year');
    if (el) el.textContent = new Date().getFullYear();
  })();
})();
