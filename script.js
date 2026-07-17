/* ==========================================================================
   PORTFOLIO 3D SCENE
   - Space background with floating geometric particles
   - Procedural, interactive 3D laptop (drag to rotate, inertia when idle)
   - Laptop screen renders a live canvas texture that mirrors the active
     nav section — the signature touch of the piece
   ========================================================================== */

(() => {
  const canvas = document.getElementById('scene');
  const dragHint = document.getElementById('dragHint');

  // ---------------------------------------------------------------------
  // RENDERER / SCENE / CAMERA
  // ---------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07070c, 0.028);

  const camera = new THREE.PerspectiveCamera(
    42, window.innerWidth / window.innerHeight, 0.1, 200
  );
  camera.position.set(0, 1.1, 8.5);

  // ---------------------------------------------------------------------
  // LIGHTS
  // ---------------------------------------------------------------------
  scene.add(new THREE.AmbientLight(0x8a8aa8, 0.55));

  const keyLight = new THREE.PointLight(0xffb454, 2.4, 30, 2);
  keyLight.position.set(4, 5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x7c5cff, 2.2, 30, 2);
  rimLight.position.set(-6, 2, -4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0x34e2c0, 0.9, 30, 2);
  fillLight.position.set(0, -3, 4);
  scene.add(fillLight);

  // ---------------------------------------------------------------------
  // SPACE PARTICLES — floating geometric shapes (not plain dots)
  // ---------------------------------------------------------------------
  const particleGroup = new THREE.Group();
  scene.add(particleGroup);

  const shapeGeos = [
    new THREE.TetrahedronGeometry(0.09),
    new THREE.OctahedronGeometry(0.08),
    new THREE.IcosahedronGeometry(0.075),
    new THREE.BoxGeometry(0.1, 0.1, 0.1),
  ];
  const shapeColors = [0x7c5cff, 0xff5ca8, 0x34e2c0, 0xffb454];

  const PARTICLE_COUNT = 220;
  const particles = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const geo = shapeGeos[i % shapeGeos.length];
    const mat = new THREE.MeshStandardMaterial({
      color: shapeColors[i % shapeColors.length],
      emissive: shapeColors[i % shapeColors.length],
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.3,
      transparent: true,
      opacity: 0.75,
    });
    const mesh = new THREE.Mesh(geo, mat);

    const radius = 6 + Math.random() * 18;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);
    mesh.position.set(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta) * 0.6,
      radius * Math.cos(phi) - 4
    );
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);

    mesh.userData = {
      spin: (Math.random() - 0.5) * 0.01,
      driftSpeed: 0.15 + Math.random() * 0.3,
      driftOffset: Math.random() * Math.PI * 2,
      baseY: mesh.position.y,
    };
    particles.push(mesh);
    particleGroup.add(mesh);
  }

  // Fine dust layer (THREE.Points) for depth
  const dustCount = 900;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = 10 + Math.random() * 40;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);
    dustPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    dustPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7;
    dustPositions[i * 3 + 2] = r * Math.cos(phi) - 4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xbfb8ff,
    size: 0.035,
    transparent: true,
    opacity: 0.55,
    sizeAttenuation: true,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // ---------------------------------------------------------------------
  // LAPTOP SCREEN CONTENT — canvas texture, redrawn per active section
  // ---------------------------------------------------------------------
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 640;
  const sctx = screenCanvas.getContext('2d');
  const screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace || THREE.sRGBEncoding;

  const SECTION_CONTENT = {
    hero: { label: 'hello_world.sh', lines: ['$ whoami', 'alex chen — software engineer', '$ status', 'available for staff eng roles'] },
    about: { label: 'about.md', lines: ['> 7 years building for the web', '> 24 shipped products', '> TypeScript · Go · Three.js', '> loading bio...'] },
    projects: { label: 'projects.json', lines: ['{ "ledgerline": "fintech" }', '{ "fieldwork": "dev tools" }', '{ "atlas_particles": "webgl" }', '> rendering cards...'] },
    contact: { label: 'contact.sh', lines: ['$ mailto hello@alexchen.dev', '$ status: inbox open', '> send a message', '> awaiting input_'] },
  };

  let currentSection = 'hero';
  let blinkOn = true;

  function drawScreen() {
    const w = screenCanvas.width, h = screenCanvas.height;
    const data = SECTION_CONTENT[currentSection];

    // background
    const grad = sctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#12121e');
    grad.addColorStop(1, '#0a0a14');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);

    // top bar
    sctx.fillStyle = 'rgba(255,255,255,0.05)';
    sctx.fillRect(0, 0, w, 56);
    sctx.fillStyle = '#ff5f57'; sctx.beginPath(); sctx.arc(34, 28, 9, 0, 7); sctx.fill();
    sctx.fillStyle = '#febc2e'; sctx.beginPath(); sctx.arc(64, 28, 9, 0, 7); sctx.fill();
    sctx.fillStyle = '#28c840'; sctx.beginPath(); sctx.arc(94, 28, 9, 0, 7); sctx.fill();

    sctx.fillStyle = 'rgba(255,255,255,0.45)';
    sctx.font = '500 22px "IBM Plex Mono", monospace';
    sctx.fillText(data.label, w / 2 - sctx.measureText(data.label).width / 2, 36);

    // body lines
    sctx.font = '28px "IBM Plex Mono", monospace';
    let y = 130;
    data.lines.forEach((line, i) => {
      sctx.fillStyle = i % 2 === 0 ? '#ffb454' : '#c9c6d8';
      sctx.fillText(line, 60, y);
      y += 58;
    });

    // blinking cursor
    if (blinkOn) {
      sctx.fillStyle = '#34e2c0';
      sctx.fillRect(60, y - 34, 16, 30);
    }

    // subtle scanline glow
    sctx.strokeStyle = 'rgba(124,92,255,0.25)';
    sctx.lineWidth = 2;
    sctx.strokeRect(1, 1, w - 2, h - 2);

    screenTexture.needsUpdate = true;
  }
  drawScreen();
  setInterval(() => { blinkOn = !blinkOn; drawScreen(); }, 600);

  // ---------------------------------------------------------------------
  // LAPTOP MODEL (procedural, low-poly futuristic build)
  // ---------------------------------------------------------------------
  const laptopPivot = new THREE.Group(); // handles user drag rotation
  const laptop = new THREE.Group();      // holds base + hinge + screen
  laptopPivot.add(laptop);
  scene.add(laptopPivot);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1b1b26, metalness: 0.75, roughness: 0.28,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xffb454, metalness: 0.6, roughness: 0.3,
    emissive: 0xffb454, emissiveIntensity: 0.25,
  });

  // Base
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.1), bodyMat);
  base.position.set(0, 0, 0);
  laptop.add(base);

  // Base edge glow strip
  const baseEdge = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.02, 2.12), edgeMat);
  baseEdge.position.set(0, -0.065, 0);
  laptop.add(baseEdge);

  // Keyboard deck (canvas texture: subtle key grid)
  const kbCanvas = document.createElement('canvas');
  kbCanvas.width = 512; kbCanvas.height = 340;
  const kctx = kbCanvas.getContext('2d');
  kctx.fillStyle = '#15151f'; kctx.fillRect(0, 0, 512, 340);
  kctx.fillStyle = '#232333';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 13; c++) {
      kctx.fillRect(14 + c * 37, 20 + r * 34, 30, 26);
    }
  }
  kctx.fillStyle = '#2d2d40';
  kctx.fillRect(120, 260, 270, 46); // trackpad
  const kbTexture = new THREE.CanvasTexture(kbCanvas);
  const keyboard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 1.85),
    new THREE.MeshStandardMaterial({ map: kbTexture, roughness: 0.6, metalness: 0.2 })
  );
  keyboard.rotation.x = -Math.PI / 2;
  keyboard.position.set(0, 0.071, 0.02);
  laptop.add(keyboard);

  // Hinge + screen group, rotates open around back edge of base
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 0.07, -1.02);
  laptop.add(screenGroup);

  const screenOpenAngle = -Math.PI * 0.62; // opened position
  screenGroup.rotation.x = 0;

  // Screen back panel
  const screenBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 0.09), bodyMat);
  screenBack.position.set(0, 1.0, -0.045);
  screenGroup.add(screenBack);

  // Screen back logo glow (small emissive circle via ring geometry)
  const logo = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.15, 32),
    new THREE.MeshStandardMaterial({ color: 0xffb454, emissive: 0xffb454, emissiveIntensity: 1.4 })
  );
  logo.position.set(0, 1.0, -0.09);
  logo.rotation.y = Math.PI;
  screenGroup.add(logo);

  // Screen bezel
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(3.05, 1.86, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x0d0d14, roughness: 0.5, metalness: 0.4 })
  );
  bezel.position.set(0, 1.0, 0.01);
  screenGroup.add(bezel);

  // Actual glowing display
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(2.86, 1.72),
    new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
  );
  display.position.set(0, 1.0, 0.037);
  screenGroup.add(display);

  // subtle screen bloom plane behind display
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.05),
    new THREE.MeshBasicMaterial({ color: 0xffb454, transparent: true, opacity: 0.06 })
  );
  glow.position.set(0, 1.0, 0.02);
  screenGroup.add(glow);

  // animate screen opening on load
  screenGroup.rotation.x = -0.15;
  let screenOpenProgress = 0;

  laptop.scale.setScalar(1.05);
  laptop.position.set(0, -0.3, 0);
  laptopPivot.rotation.set(-0.12, 0.5, 0);

  // ---------------------------------------------------------------------
  // DRAG-TO-ROTATE INTERACTION (with idle inertia)
  // ---------------------------------------------------------------------
  let isDragging = false;
  let prevPointer = { x: 0, y: 0 };
  let velocity = { x: 0, y: 0 };
  let targetRotation = { x: laptopPivot.rotation.x, y: laptopPivot.rotation.y };
  let idleTime = 0;
  let hasInteracted = false;

  function onPointerDown(e) {
    isDragging = true;
    canvas.classList.add('dragging');
    prevPointer.x = e.clientX ?? e.touches[0].clientX;
    prevPointer.y = e.clientY ?? e.touches[0].clientY;
    hasInteracted = true;
    dragHint.classList.add('hidden');
  }
  function onPointerMove(e) {
    if (!isDragging) return;
    const x = e.clientX ?? e.touches[0].clientX;
    const y = e.clientY ?? e.touches[0].clientY;
    const dx = x - prevPointer.x;
    const dy = y - prevPointer.y;
    velocity.y = dx * 0.0045;
    velocity.x = dy * 0.0045;
    targetRotation.y += velocity.y;
    targetRotation.x = THREE.MathUtils.clamp(targetRotation.x + velocity.x, -0.7, 0.7);
    prevPointer.x = x;
    prevPointer.y = y;
    idleTime = 0;
  }
  function onPointerUp() {
    isDragging = false;
    canvas.classList.remove('dragging');
  }

  canvas.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
  canvas.addEventListener('touchstart', onPointerDown, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });
  window.addEventListener('touchend', onPointerUp);

  // ---------------------------------------------------------------------
  // SCROLL-DRIVEN CAMERA PARALLAX + LAPTOP FADE
  // ---------------------------------------------------------------------
  let scrollT = 0; // 0..1 over hero height
  function updateScroll() {
    const heroH = window.innerHeight;
    scrollT = THREE.MathUtils.clamp(window.scrollY / heroH, 0, 1);
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // ---------------------------------------------------------------------
  // ACTIVE SECTION DETECTION -> updates laptop screen content
  // ---------------------------------------------------------------------
  const sectionEls = document.querySelectorAll('.section[id]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && entry.intersectionRatio > 0.45) {
        const id = entry.target.id;
        if (SECTION_CONTENT[id] && id !== currentSection) {
          currentSection = id;
          drawScreen();
        }
      }
    });
  }, { threshold: [0.45] });
  sectionEls.forEach((el) => observer.observe(el));

  // ---------------------------------------------------------------------
  // RESIZE
  // ---------------------------------------------------------------------
  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  // ---------------------------------------------------------------------
  // ANIMATION LOOP
  // ---------------------------------------------------------------------
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // particles: gentle drift + spin + slow group rotation
    particleGroup.rotation.y += dt * 0.015;
    particles.forEach((p) => {
      p.rotation.x += p.userData.spin;
      p.rotation.y += p.userData.spin * 1.4;
      p.position.y = p.userData.baseY + Math.sin(t * p.userData.driftSpeed + p.userData.driftOffset) * 0.4;
    });
    dust.rotation.y += dt * 0.006;

    // laptop: opening animation on load
    if (screenOpenProgress < 1) {
      screenOpenProgress = Math.min(1, screenOpenProgress + dt * 0.6);
      const eased = 1 - Math.pow(1 - screenOpenProgress, 3);
      screenGroup.rotation.x = THREE.MathUtils.lerp(-0.15, screenOpenAngle, eased);
    }

    // idle auto-rotate when not dragging
    if (!isDragging) {
      idleTime += dt;
      velocity.x *= 0.9;
      velocity.y *= 0.9;
      targetRotation.y += velocity.y;
      targetRotation.x = THREE.MathUtils.clamp(targetRotation.x + velocity.x, -0.7, 0.7);
      if (idleTime > 1.2) {
        targetRotation.y += dt * 0.12; // gentle ambient spin
      }
    }

    laptopPivot.rotation.x = THREE.MathUtils.lerp(laptopPivot.rotation.x, targetRotation.x, 0.12);
    laptopPivot.rotation.y = THREE.MathUtils.lerp(laptopPivot.rotation.y, targetRotation.y, 0.12);

    // subtle float
    laptop.position.y = -0.3 + Math.sin(t * 0.6) * 0.04;

    // fade + shrink laptop as user scrolls past hero; fade dust/particles slightly less
    const heroVisible = 1 - scrollT;
    laptopPivot.visible = heroVisible > 0.01;
    laptop.scale.setScalar(1.05 * (0.85 + heroVisible * 0.15));
    laptopPivot.position.y = -scrollT * 1.4;
    [display.material, glow.material].forEach((m) => { m.opacity = 1 * (m === glow.material ? 0.06 : 1); });
    screenBack.material.opacity = 1;

    // camera parallax on scroll
    camera.position.y = 1.1 - scrollT * 0.6;
    camera.position.z = 8.5 - scrollT * 1.5;
    camera.lookAt(0, 0.6 - scrollT * 0.3, 0);

    // lights subtle motion
    keyLight.position.x = 4 + Math.sin(t * 0.3) * 0.6;
    rimLight.position.x = -6 + Math.cos(t * 0.25) * 0.6;

    renderer.render(scene, camera);
  }

  animate();

  // hide drag hint automatically after a while even without interaction
  setTimeout(() => {
    if (!hasInteracted) dragHint.classList.add('hidden');
  }, 6000);
})();
