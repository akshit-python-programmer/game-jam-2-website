/* Lowkey a Game: motion made with Anime.js (animejs.com, MIT), vendor/anime.umd.min.js
   - Title intro: the "LOWKEY A GAME" letters drop in on a spring; hover or tap the title to make them hop
   - Score bars: the judging bars fill in a staggered sweep when they scroll into view
   - Checklist: pixel confetti when a team ticks off everything it needs to register
   Everything stays still when the visitor's device asks for reduced motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  var A = window.anime;
  function motionOn() { return root.getAttribute('data-motion') !== 'off'; }
  function done() { root.classList.remove('title-intro'); }

  if (!A || !A.animate || !motionOn()) { done(); return; }
  var animate = A.animate, stagger = A.stagger, spring = A.spring, random = A.utils.random;

  /* ---------- Title: split into letters, drop them in, hop on hover ---------- */
  function title() {
    var h1 = document.getElementById('hero-title');
    if (!h1) return done();
    var label = h1.textContent.replace(/\s+/g, ' ').trim();

    // wrap each character in an <i>, keeping the line spans and the <em>
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split('').forEach(function (c) {
            if (c === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
            var i = document.createElement('i');
            i.className = 'ch';
            i.textContent = c;
            frag.appendChild(i);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) split(n);
      });
    })(h1);

    // screen readers get the plain words once, not letter by letter
    var visual = document.createElement('span');
    visual.className = 'title-art';
    visual.setAttribute('aria-hidden', 'true');
    while (h1.firstChild) visual.appendChild(h1.firstChild);
    var sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = label;
    h1.appendChild(sr);
    h1.appendChild(visual);

    var letters = h1.querySelectorAll('.ch');
    animate(letters, {
      y: { from: '-1.6em' },
      rotate: { from: function () { return random(-30, 30); } },
      scale: { from: 0.4 },
      opacity: { from: 0, duration: 200, ease: 'linear' },
      ease: spring({ bounce: 0.55, duration: 700 }),
      delay: stagger(55, { from: 'center', start: 150 })
    });
    done();

    var busy = false;
    function hop() {
      if (busy) return;
      busy = true;
      animate(letters, {
        y: [{ to: '-0.28em', duration: 160, ease: 'out(3)' }, { to: 0, ease: spring({ bounce: 0.6, duration: 500 }) }],
        delay: stagger(40),
        onComplete: function () { busy = false; }
      });
    }
    h1.addEventListener('pointerenter', hop);
    h1.addEventListener('click', hop);
  }

  /* ---------- Score bars: staggered sweep across the grid of segments ---------- */
  function scoreBars() {
    var stats = document.querySelector('[data-stats]');
    if (!stats) return;
    var segs = stats.querySelectorAll('.stat-bar i');
    if (!segs.length) return;
    var rows = stats.querySelectorAll('.stat').length;
    var cols = Math.round(segs.length / rows);
    A.utils.set(segs, { scaleY: 0.15, opacity: 0.3 });
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      animate(segs, {
        scaleY: [{ to: 1.5, duration: 160, ease: 'out(2)' }, { to: 1, ease: spring({ bounce: 0.5, duration: 450 }) }],
        opacity: { to: 1, duration: 180 },
        delay: stagger(45, { grid: [cols, rows], from: 'first' })
      });
    }, { threshold: 0.5 });
    io.observe(stats);
  }

  /* ---------- Checklist: confetti once everything is ticked ---------- */
  function confetti() {
    var list = document.querySelector('.need-list');
    if (!list) return;
    var colors = ['#FF3D81', '#FFD23F', '#2EF2E0', '#C8124F', '#120A2A'];
    list.addEventListener('change', function (e) {
      var box = e.target.closest('input');
      if (!box) return;
      var mark = box.nextElementSibling;
      if (mark) animate(mark, { scale: [{ to: 1.35, duration: 120 }, { to: 1, ease: spring({ bounce: 0.6, duration: 400 }) }] });

      var head = document.querySelector('.check-head');
      if (!box.checked || !head || !head.classList.contains('is-complete')) return;
      var layer = document.createElement('div');
      layer.className = 'confetti';
      layer.setAttribute('aria-hidden', 'true');
      head.appendChild(layer);
      var bits = [];
      for (var i = 0; i < 28; i++) {
        var b = document.createElement('i');
        b.style.background = colors[i % colors.length];
        layer.appendChild(b);
        bits.push(b);
      }
      animate(bits, {
        x: function () { return random(-160, 160); },
        y: [{ to: function () { return random(-120, -40); }, duration: 380, ease: 'out(3)' },
            { to: function () { return random(40, 140); }, duration: 700, ease: 'in(2)' }],
        rotate: function () { return random(-360, 360); },
        opacity: [{ to: 1, duration: 60 }, { to: 0, delay: 650, duration: 300 }],
        delay: stagger(8),
        onComplete: function () { layer.remove(); }
      });
      animate(head.querySelector('.check-title'), { scale: [{ to: 1.12, duration: 150 }, { to: 1, ease: spring({ bounce: 0.5 }) }] });
    });
  }

  function start() {
    try { title(); } catch (e) { done(); }
    try { scoreBars(); } catch (e) {}
    try { confetti(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
