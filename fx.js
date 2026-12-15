/* Game Jam 2.0: visual effects and sound.
   - Three.js voxel world behind the hero
   - decrypting section titles, spotlight cards, pixel click sparks
   - arcade sounds (made with ElevenLabs), off until the visitor turns them on
   Everything here is extra: the page works fully without it. */
(function () {
  'use strict';

  var root = document.documentElement;
  function motionOn() { return root.getAttribute('data-motion') !== 'off'; }
  function onMotionChange(fn) {
    new MutationObserver(fn).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  }
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Three.js voxel world ---------- */
  function heroWorld() {
    var hero = document.querySelector('.hero');
    var sky = hero && hero.querySelector('.sky');
    if (!sky || !window.THREE) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'hero-3d';
    canvas.setAttribute('aria-hidden', 'true');
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) { return; }
    if (!renderer.getContext()) return;
    sky.appendChild(canvas);
    hero.classList.add('has-3d');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x120A2A, 14, 46);
    var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
    var camBase = new THREE.Vector3(0, 3.6, 12);

    scene.add(new THREE.AmbientLight(0x6A4FD0, 0.9));
    var keyPink = new THREE.DirectionalLight(0xFF3D81, 1.1); keyPink.position.set(-8, 10, 6); scene.add(keyPink);
    var keyCyan = new THREE.DirectionalLight(0x2EF2E0, 0.8); keyCyan.position.set(9, 6, -4); scene.add(keyCyan);

    // terrain: a field of voxel columns that rolls toward the camera
    var COLS = 44, ROWS = 34, DEPTH = ROWS;
    var count = COLS * ROWS;
    var terrain = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.9, 1, 0.9),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      count
    );
    scene.add(terrain);
    var dummy = new THREE.Object3D();
    var cLow = new THREE.Color(0x2A1B5C), cMid = new THREE.Color(0xFF3D81), cTop = new THREE.Color(0xFFD23F);
    var tmp = new THREE.Color();

    function height(x, z, t) {
      var road = Math.min(1, Math.max(0, (Math.abs(x) - 2.5) / 6));      // a low valley down the middle
      var wave = Math.sin(x * 0.42 + t * 0.6) * Math.cos(z * 0.33 - t * 0.4);
      var ridge = Math.sin(z * 0.17 + x * 0.09) * 0.8 + 0.8;
      return 0.25 + road * (Math.max(0, wave) * 2.6 + ridge * 1.6);
    }

    // floating glowing cubes
    var floaters = [];
    var cubeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    [[-7.5, 6.5, -6, 0xFF3D81, 1.4], [8, 5.2, -9, 0x2EF2E0, 1.8], [3.5, 7.6, -16, 0xFFD23F, 1.1], [-12, 4.5, -18, 0x2EF2E0, 2.2]]
      .forEach(function (f) {
        var line = new THREE.LineSegments(cubeGeo, new THREE.LineBasicMaterial({ color: f[3] }));
        var core = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: f[3], transparent: true, opacity: 0.35 }));
        var g = new THREE.Group(); g.add(line); g.add(core);
        g.position.set(f[0], f[1], f[2]); g.scale.setScalar(f[4]);
        g.userData.y = f[1]; g.userData.phase = Math.random() * 6;
        scene.add(g); floaters.push(g);
      });

    // drifting pixel sparks
    var N = 260, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    var palette = [new THREE.Color(0xFFD23F), new THREE.Color(0x2EF2E0), new THREE.Color(0xFF3D81), new THREE.Color(0xF5F0FF)];
    for (var i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 1] = Math.random() * 14;
      pos[i * 3 + 2] = -Math.random() * 36 + 6;
      var p = palette[i % palette.length];
      col[i * 3] = p.r; col[i * 3 + 1] = p.g; col[i * 3 + 2] = p.b;
    }
    var sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, opacity: 0.85 }));
    scene.add(sparks);

    var pointer = { x: 0, y: 0 };
    if (finePointer) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        pointer.x = (e.clientX - r.left) / r.width - 0.5;
        pointer.y = (e.clientY - r.top) / r.height - 0.5;
      });
    }

    function frame(t) {
      var scroll = t * 1.6;
      var k = 0;
      for (var r = 0; r < ROWS; r++) {
        var z = ((r - scroll) % DEPTH + DEPTH) % DEPTH;        // 0 near, DEPTH far
        var worldZ = 8 - z;
        for (var c = 0; c < COLS; c++, k++) {
          var x = c - COLS / 2 + 0.5;
          var h = height(x, worldZ + scroll, t);
          dummy.position.set(x, h / 2 - 1.2, worldZ);
          dummy.scale.set(1, h, 1);
          dummy.updateMatrix();
          terrain.setMatrixAt(k, dummy.matrix);
          var m = Math.min(1, h / 4.2);
          if (m < 0.5) tmp.copy(cLow).lerp(cMid, m * 2); else tmp.copy(cMid).lerp(cTop, (m - 0.5) * 2);
          terrain.setColorAt(k, tmp);
        }
      }
      terrain.instanceMatrix.needsUpdate = true;
      if (terrain.instanceColor) terrain.instanceColor.needsUpdate = true;

      floaters.forEach(function (g, i) {
        g.rotation.x = t * 0.35 + i;
        g.rotation.y = t * 0.5 + i;
        g.position.y = g.userData.y + Math.sin(t * 1.2 + g.userData.phase) * 0.4;
      });

      var a = sparkGeo.attributes.position.array;
      for (var j = 0; j < N; j++) {
        a[j * 3 + 1] += 0.012;
        if (a[j * 3 + 1] > 14) a[j * 3 + 1] = 0;
      }
      sparkGeo.attributes.position.needsUpdate = true;

      camera.position.x += (camBase.x + pointer.x * 2.2 - camera.position.x) * 0.05;
      camera.position.y += (camBase.y - pointer.y * 1.2 - camera.position.y) * 0.05;
      camera.position.z = camBase.z;
      camera.lookAt(0, 2, -12);
      renderer.render(scene, camera);
    }

    function resize() {
      var w = hero.clientWidth, h = hero.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // pull the camera back on narrow screens so the world still fills it
      camBase.z = w < 600 ? 15 : 12;
      camera.updateProjectionMatrix();
      if (!running) frame(clock);
    }

    var running = false, visible = true, clock = 0, last = 0, raf = 0;
    function loop(now) {
      if (!running) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now; clock += dt;
      frame(clock);
      raf = requestAnimationFrame(loop);
    }
    function sync() {
      var want = visible && motionOn();
      if (want && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
      if (!want && running) { running = false; cancelAnimationFrame(raf); frame(clock); }
    }

    var ro = new ResizeObserver(resize);
    ro.observe(hero);
    var io = new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; sync(); });
    io.observe(hero);
    onMotionChange(sync);
    camera.position.copy(camBase);
    resize();
    frame(0);
    sync();
  }

  /* ---------- Decrypting section titles ---------- */
  function decryptTitles() {
    var glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=?';
    var titles = Array.prototype.slice.call(document.querySelectorAll('main h2:not(.visually-hidden)'));
    var seen = new WeakSet();
    function run(el) {
      if (seen.has(el) || !motionOn()) return;
      seen.add(el);
      var final = el.textContent;
      el.setAttribute('aria-label', final);
      var frames = 18, n = 0;
      var tick = setInterval(function () {
        n++;
        var keep = Math.floor(final.length * n / frames);
        var out = '';
        for (var i = 0; i < final.length; i++) {
          var ch = final[i];
          out += (i < keep || ch === ' ') ? ch : glyphs[(Math.random() * glyphs.length) | 0];
        }
        el.textContent = out;
        if (n >= frames) { clearInterval(tick); el.textContent = final; }
      }, 40);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) run(e.target); });
    }, { threshold: 0.6 });
    titles.forEach(function (t) { io.observe(t); });
  }

  /* ---------- Spotlight cards ---------- */
  function spotlights() {
    if (!finePointer) return;
    var sel = '.stop-card, .slot, .topic, .fact, .guest-card, .scoreboard, .register-box, .contact, .podium-item, .signpost';
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest(sel);
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* ---------- Pixel click sparks ---------- */
  function clickSparks() {
    var colors = ['#FFD23F', '#2EF2E0', '#FF3D81', '#9BFF4F'];
    document.addEventListener('click', function (e) {
      if (!motionOn() || !e.target.closest('a, button')) return;
      if (e.clientX === 0 && e.clientY === 0) return;      // keyboard clicks have no position
      for (var i = 0; i < 10; i++) {
        var s = document.createElement('i');
        s.className = 'spark';
        var ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
        var dist = 34 + Math.random() * 26;
        s.style.left = e.clientX + 'px';
        s.style.top = e.clientY + 'px';
        s.style.background = colors[i % colors.length];
        s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
        s.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
        document.body.appendChild(s);
        s.addEventListener('animationend', function () { this.remove(); });
      }
    });
  }

  /* ---------- Score bars count up ---------- */
  function countUp() {
    var nums = document.querySelectorAll('.stat-pts');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (!motionOn()) return;
        var el = e.target, end = parseInt(el.textContent, 10);
        if (!end) return;
        var start = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - start) / 700);
          el.textContent = Math.round(end * p);
          if (p < 1) requestAnimationFrame(step); else el.textContent = end;
        })(start);
      });
    }, { threshold: 0.8 });
    nums.forEach(function (n) { io.observe(n); });
  }

  /* ---------- Arcade sounds ---------- */
  function sounds() {
    var btn = document.getElementById('sound-toggle');
    if (!btn) return;
    var label = btn.querySelector('.motion-label');
    var files = { blip: 'assets/sfx/blip.mp3', coin: 'assets/sfx/coin.mp3', start: 'assets/sfx/start.mp3' };
    var vol = { blip: 0.25, coin: 0.45, start: 0.5 };
    var cache = {};
    var on = false;
    try { on = localStorage.getItem('jam-sound') === 'on'; } catch (e) {}

    function play(name) {
      if (!on) return;
      try {
        var a = cache[name] || (cache[name] = new Audio(files[name]));
        a.volume = vol[name];
        a.currentTime = 0;
        var p = a.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
    function render() {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (label) label.textContent = on ? 'Sound on' : 'Sound off';
      btn.classList.toggle('is-on', on);
    }
    btn.addEventListener('click', function () {
      on = !on;
      try { localStorage.setItem('jam-sound', on ? 'on' : 'off'); } catch (e) {}
      render();
      play('start');
    });
    render();

    var lastBlip = 0;
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest && e.target.closest('.btn, .site-nav a, .day-tab, .tabbar a');
      if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
      var now = performance.now();
      if (now - lastBlip < 90) return;
      lastBlip = now;
      play('blip');
    });
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('a, button');
      if (!t || t === btn) return;
      play(t.matches('.btn--primary, [data-register-link]') ? 'coin' : 'blip');
    });
  }

  function start() {
    try { heroWorld(); } catch (e) { /* the CSS scene stays as the fallback */ }
    decryptTitles();
    spotlights();
    clickSparks();
    countUp();
    sounds();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
