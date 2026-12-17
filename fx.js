/* Lowkey a Game: visual effects and sound.
   - Three.js voxel world behind the whole page; the camera flies through it as you scroll,
     with a CC0 robot guide (RobotExpressive by Tomas Laulhe) doing a move per section
     and CC0 arcade machines from Kenney's Mini Arcade kit floating along the way
   - 3D scroll-in for content, cards that tilt toward the cursor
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

  /* ---------- Three.js world: fills the page, flies with the scroll ---------- */
  function world() {
    if (!window.THREE) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'world-3d';
    canvas.setAttribute('aria-hidden', 'true');
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) { return; }
    if (!renderer.getContext()) return;
    document.body.insertBefore(canvas, document.body.firstChild);
    root.classList.add('has-world');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x120A2A);
    scene.fog = new THREE.Fog(0x120A2A, 12, 44);
    var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 160);

    scene.add(new THREE.HemisphereLight(0xB9A6FF, 0x2A1B5C, 0.9));
    var keyPink = new THREE.DirectionalLight(0xFF3D81, 1.2); keyPink.position.set(-8, 10, 6); scene.add(keyPink);
    var keyCyan = new THREE.DirectionalLight(0x2EF2E0, 0.9); keyCyan.position.set(9, 6, -4); scene.add(keyCyan);

    var narrow = false;

    // stars far away
    (function () {
      var n = 700, p = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) {
        p[i * 3] = (Math.random() - 0.5) * 260;
        p[i * 3 + 1] = 18 + Math.random() * 70;
        p[i * 3 + 2] = -Math.random() * 220 + 40;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      var stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xF5F0FF, size: 0.35, fog: false }));
      scene.add(stars);
    })();

    // terrain: voxel columns around the camera; heights come from world position
    var COLS = 46, ROWS = 40;
    var terrain = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.9, 1, 0.9),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      COLS * ROWS
    );
    scene.add(terrain);
    var dummy = new THREE.Object3D();
    var cLow = new THREE.Color(0x2A1B5C), cMid = new THREE.Color(0xFF3D81), cTop = new THREE.Color(0xFFD23F);
    var tmp = new THREE.Color();
    function height(x, z, t) {
      var road = Math.min(1, Math.max(0, (Math.abs(x) - 2.5) / 6));
      var wave = Math.sin(x * 0.42 + t * 0.6) * Math.cos(z * 0.33 - t * 0.4);
      var ridge = Math.sin(z * 0.17 + x * 0.09) * 0.8 + 0.8;
      return 0.25 + road * (Math.max(0, wave) * 2.6 + ridge * 1.6);
    }
    function mod(a, n) { return ((a % n) + n) % n; }

    // floating wireframe cubes along the flight path
    var floaters = [];
    var edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    var colors = [0xFF3D81, 0x2EF2E0, 0xFFD23F];
    for (var f = 0; f < 18; f++) {
      var c = colors[f % 3];
      var g = new THREE.Group();
      g.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: c })));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35 })));
      var side = f % 2 ? 1 : -1;
      g.position.set(side * (5 + Math.random() * 7), 4 + Math.random() * 6, 2 - f * 6.5);
      g.scale.setScalar(1 + Math.random() * 1.4);
      g.userData.y = g.position.y; g.userData.phase = Math.random() * 6;
      scene.add(g); floaters.push(g);
    }

    // rising sparks around the camera
    var N = 320, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3);
    var pal = [new THREE.Color(0xFFD23F), new THREE.Color(0x2EF2E0), new THREE.Color(0xFF3D81), new THREE.Color(0xF5F0FF)];
    for (var i = 0; i < N; i++) {
      sp[i * 3] = (Math.random() - 0.5) * 40; sp[i * 3 + 1] = Math.random() * 16; sp[i * 3 + 2] = -Math.random() * 40;
      var pc = pal[i % 4]; sc[i * 3] = pc.r; sc[i * 3 + 1] = pc.g; sc[i * 3 + 2] = pc.b;
    }
    var sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    var sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, opacity: 0.85 }));
    scene.add(sparks);

    // the robot guide, on a floating platform (model: RobotExpressive, CC0, by Tomas Laulhe)
    var guide = new THREE.Group();
    var pad = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 0.35, 6), new THREE.MeshLambertMaterial({ color: 0x2A1B5C }));
    pad.position.y = -0.18;
    var padRim = new THREE.LineSegments(new THREE.EdgesGeometry(pad.geometry), new THREE.LineBasicMaterial({ color: 0x2EF2E0 }));
    padRim.position.copy(pad.position);
    var glow = new THREE.Mesh(new THREE.CircleGeometry(1.9, 6), new THREE.MeshBasicMaterial({ color: 0x2EF2E0, transparent: true, opacity: 0.18 }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = -0.4;
    guide.add(pad); guide.add(padRim); guide.add(glow);
    guide.visible = false;            // shown once the robot has loaded
    scene.add(guide);

    var mixer = null, actions = {}, current = null, robot = null;
    var wantMove = 'Wave';
    function playMove(name) {
      wantMove = name;
      if (!mixer || !actions[name] || current === actions[name]) return;
      var next = actions[name];
      next.reset().setEffectiveWeight(1).fadeIn(0.35).play();
      if (current) current.fadeOut(0.35);
      current = next;
    }
    function onRobot(gltf) {
        robot = gltf.scene;
        robot.scale.setScalar(0.55);
        robot.traverse(function (o) { if (o.isMesh) o.frustumCulled = false; });
        guide.add(robot);
        mixer = new THREE.AnimationMixer(robot);
        gltf.animations.forEach(function (clip) { actions[clip.name] = mixer.clipAction(clip); });
        var w = wantMove; wantMove = null; playMove(w);
        guide.visible = true;
        root.classList.add('has-robot');
        if (!running) frame(clock);
    }
    if (THREE.GLTFLoader) {
      var loader = new THREE.GLTFLoader();
      // the packed .js copy is for hosts that will not serve .glb files
      var fromPacked = function () {
        var tag = document.createElement('script');
        tag.src = 'assets/models/robot-glb.js';
        tag.onload = function () {
          var bin = atob(window.ROBOT_GLB_B64 || ''), buf = new Uint8Array(bin.length);
          for (var b = 0; b < bin.length; b++) buf[b] = bin.charCodeAt(b);
          loader.parse(buf.buffer, '', onRobot, function () {});
        };
        document.head.appendChild(tag);
      };
      loader.load('assets/models/robot.glb', onRobot, undefined, fromPacked);
    }

    // arcade machines on floating pads along the flight path (Kenney Mini Arcade, CC0)
    var props = [
      ['arcade-machine', -1], ['claw-machine', 1], ['pinball', -1], ['dance-machine', 1], ['character-gamer', -1],
      ['air-hockey', 1], ['basketball-game', -1], ['prize-wheel', 1], ['vending-machine', -1], ['arcade-machine', 1]
    ];
    var propGroups = [];
    var padGeo = new THREE.CylinderGeometry(1.7, 1.3, 0.35, 6);
    var padEdges = new THREE.EdgesGeometry(padGeo);
    var padMat = new THREE.MeshLambertMaterial({ color: 0x2A1B5C });
    props.forEach(function (pr, i) {
      var g = new THREE.Group();
      var z = 0 - i * 8.6;
      var p = (12 - z) / 90;
      var cy = 3.6 + Math.sin(Math.max(0, Math.min(1, p)) * Math.PI) * 4.5;
      g.userData = { side: pr[1], z: z, y: cy - 1.6, phase: i * 1.7, name: pr[0] };
      var padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.position.y = -0.18;
      var rim = new THREE.LineSegments(padEdges, new THREE.LineBasicMaterial({ color: [0xFF3D81, 0x2EF2E0, 0xFFD23F][i % 3] }));
      rim.position.y = -0.18;
      g.add(padMesh); g.add(rim);
      scene.add(g);
      propGroups.push(g);
    });
    function placeProps(t, camX) {
      var spread = narrow ? 4.6 : 7.5;
      propGroups.forEach(function (g) {
        var u = g.userData;
        g.position.set(u.side * spread, u.y + Math.sin(t * 1.1 + u.phase) * 0.25, u.z);
        g.rotation.y = t * 0.35 * u.side + u.phase;
      });
    }
    var modelCache = {};
    function addModel(name, gltf) {
      var obj = gltf.scene;
      obj.scale.setScalar(2.1);
      obj.traverse(function (o) { if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material.side = THREE.DoubleSide; } });
      propGroups.forEach(function (g) {
        if (g.userData.name !== name || g.userData.model) return;
        var m = g.userData.model = (g.children.length > 2 ? obj.clone() : obj.clone());
        g.add(m);
      });
      if (!running) frame(clock, 0);
    }
    if (THREE.GLTFLoader) {
      var arcadeLoader = new THREE.GLTFLoader();
      var names = props.map(function (p) { return p[0]; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
      var packedTried = false;
      var fromPackedArcade = function () {
        if (packedTried) return; packedTried = true;
        var tag = document.createElement('script');
        tag.src = 'assets/models/arcade-glb.js';
        tag.onload = function () {
          var pack = window.ARCADE_GLB_B64 || {};
          names.forEach(function (n) {
            if (modelCache[n] || !pack[n]) return;
            var bin = atob(pack[n]), buf = new Uint8Array(bin.length);
            for (var b = 0; b < bin.length; b++) buf[b] = bin.charCodeAt(b);
            arcadeLoader.parse(buf.buffer, 'assets/models/arcade/', function (gltf) { modelCache[n] = 1; addModel(n, gltf); }, function () {});
          });
        };
        document.head.appendChild(tag);
      };
      names.forEach(function (n) {
        arcadeLoader.load('assets/models/arcade/' + n + '.glb', function (gltf) { modelCache[n] = 1; addModel(n, gltf); }, undefined, fromPackedArcade);
      });
    }

    // which move the robot does in each part of the page
    var moves = { top: 'Wave', schedule: 'Running', workshop: 'Yes', rules: 'ThumbsUp', details: 'Idle', register: 'Jump', results: 'Dance', contact: 'Wave' };
    var sections = Array.prototype.slice.call(document.querySelectorAll('main > section[id]'));
    function sectionMove() {
      var mid = window.innerHeight * 0.45, pick = 'top';
      sections.forEach(function (s) {
        if (s.hidden) return;
        var r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) pick = s.id;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) pick = 'contact';
      playMove(moves[pick] || 'Dance');
    }

    var pointer = { x: 0, y: 0 };
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        pointer.x = e.clientX / window.innerWidth - 0.5;
        pointer.y = e.clientY / window.innerHeight - 0.5;
      }, { passive: true });
    }

    var progress = 0, smooth = 0;
    function readScroll() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    }
    window.addEventListener('scroll', function () { readScroll(); sectionMove(); if (!running) frame(clock); }, { passive: true });

    var TRAVEL = 90;
    function frame(t, dt) {
      smooth += (progress - smooth) * (running ? 0.08 : 1);
      var p = smooth;
      // camera flight: forward through the world, rising and banking as you scroll
      var camZ = 12 - p * TRAVEL;
      var camY = 3.6 + Math.sin(p * Math.PI) * 4.5 - pointer.y * 1.2;
      var camX = Math.sin(p * Math.PI * 2) * 3 + pointer.x * 2.2;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(camX * 0.4, camY - 1.6 - Math.sin(p * Math.PI) * 1.2, camZ - 24);
      camera.rotateZ(Math.cos(p * Math.PI * 2) * 0.06);

      var drift = t * 1.6;
      var anchor = Math.floor(camZ + 6 - drift);
      var k = 0;
      for (var r = 0; r < ROWS; r++) {
        var zi = anchor - mod(anchor - r, ROWS);
        var z = zi + drift;
        for (var c = 0; c < COLS; c++, k++) {
          var x = c - COLS / 2 + 0.5 + Math.round(camX);
          var h = height(x, zi, t);
          dummy.position.set(x, h / 2 - 1.2, z);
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
        if (g.position.z > camZ + 4) g.position.z -= 18 * 6.5;   // recycle cubes behind the camera
        if (g.position.z < camZ - 18 * 6.5 + 4) g.position.z += 18 * 6.5;
      });

      var a = sparkGeo.attributes.position.array;
      for (var j = 0; j < N; j++) {
        a[j * 3 + 1] += 0.012;
        if (a[j * 3 + 1] > 16) a[j * 3 + 1] = 0;
        if (a[j * 3 + 2] > camZ + 4) a[j * 3 + 2] -= 40;
        if (a[j * 3 + 2] < camZ - 36) a[j * 3 + 2] += 40;
      }
      sparkGeo.attributes.position.needsUpdate = true;

      // robot rides along in front of the camera, on the right on wide screens
      var side = narrow ? 3.4 : 4.6;
      var ahead = narrow ? 11 : 8.5;
      guide.position.set(camX + side, camY - (narrow ? 4.6 : 2.7) + Math.sin(t * 1.6) * 0.18, camZ - ahead);
      guide.rotation.y = -0.45 + Math.sin(t * 0.5) * 0.12 + pointer.x * 0.6;
      guide.scale.setScalar(narrow ? 0.8 : 1);
      placeProps(t, camX);
      if (mixer && dt) mixer.update(dt);

      renderer.render(scene, camera);
    }

    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      narrow = w < 860;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = narrow ? 68 : 55;
      camera.updateProjectionMatrix();
      readScroll();
      if (!running) frame(clock, 0);
    }

    var running = false, clock = 0, last = 0, raf = 0;
    function loop(now) {
      if (!running) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now; clock += dt;
      frame(clock, dt);
      raf = requestAnimationFrame(loop);
    }
    function sync() {
      var want = motionOn() && !document.hidden;
      if (want && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
      if (!want && running) { running = false; cancelAnimationFrame(raf); frame(clock, 0); }
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', sync);
    onMotionChange(sync);
    resize();
    sectionMove();
    frame(0, 0);
    sync();
  }

  /* ---------- 3D scroll-in for content, 3D hero exit, card tilt ---------- */
  function depth() {
    if (!motionOn()) return;
    root.classList.add('fx-depth');
    var sel = '.section-head, .inventory .slot, .boss-banner, .day-tabs, .world-title, .guest-card, .topic, .rule, .scoreboard, .fact, .register-grid > *, .contact, .podium-item, .submit-how';
    var items = Array.prototype.slice.call(document.querySelectorAll(sel));
    items.forEach(function (el) {
      var sibs = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--d', Math.min(sibs, 6) * 70 + 'ms');
      el.classList.add('rv');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });

    // hero copy tips back into the world as you scroll away
    var hero = document.querySelector('.hero');
    if (hero) {
      var tick = false;
      window.addEventListener('scroll', function () {
        if (tick) return; tick = true;
        requestAnimationFrame(function () {
          tick = false;
          var hp = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight * 0.9)));
          hero.style.setProperty('--hp', hp.toFixed(3));
        });
      }, { passive: true });
    }

    // cards tilt toward the cursor
    if (finePointer) {
      var tiltSel = '.slot, .guest-card, .scoreboard, .register-box, .boss-banner';
      document.addEventListener('pointermove', function (e) {
        var card = e.target.closest && e.target.closest(tiltSel);
        if (!card) return;
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
      }, { passive: true });
      document.addEventListener('pointerout', function (e) {
        var card = e.target.closest && e.target.closest(tiltSel);
        if (card && !card.contains(e.relatedTarget)) { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }
      });
    }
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
    try { world(); } catch (e) { /* the CSS scene stays as the fallback */ }
    if (!root.classList.contains('has-world')) root.classList.add('no-world');
    depth();
    decryptTitles();
    spotlights();
    clickSparks();
    countUp();
    sounds();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
