/**
 * Scam Shield PK - Flowing-Line Mesh Background & Scroll-Triggered Reveal Engine
 * Lightweight Canvas 2D Bezier mesh + IntersectionObserver reveals + Three.js 3D Forensic Graph.
 * Respects prefers-reduced-motion, visibilitychange, and pointer-events: none.
 */
export const visualEffectsService = {
  _meshStarted: false,
  _observer: null,
  _threeAnimId: null,
  _threeRenderer: null,

  initFlowingMesh() {
    if (this._meshStarted) return;
    const canvas = document.getElementById('sw-mesh-bg');
    if (!canvas || !canvas.getContext) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this._meshStarted = true;
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let t = 0;
    let rafId = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const lines = [
      { yFrac: 0.22, amp: 28, speed: 0.008, color: 'rgba(2, 132, 199, 0.11)', lw: 1.4 },
      { yFrac: 0.42, amp: 36, speed: 0.006, color: 'rgba(14, 165, 233, 0.09)', lw: 1.2 },
      { yFrac: 0.64, amp: 32, speed: 0.007, color: 'rgba(3, 105, 161, 0.08)', lw: 1.3 },
      { yFrac: 0.82, amp: 24, speed: 0.009, color: 'rgba(13, 148, 136, 0.08)', lw: 1.1 }
    ];

    const draw = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      t += 1;

      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        const baseY = h * ln.yFrac;
        const phase = t * ln.speed + i * 1.4;
        ctx.beginPath();
        ctx.strokeStyle = ln.color;
        ctx.lineWidth = ln.lw;
        ctx.moveTo(0, baseY + Math.sin(phase) * ln.amp);
        const cp1x = w * 0.33;
        const cp1y = baseY + Math.cos(phase * 1.1) * ln.amp * 1.25;
        const cp2x = w * 0.66;
        const cp2y = baseY - Math.sin(phase * 0.9) * ln.amp * 1.25;
        const endY = baseY + Math.cos(phase + 1.0) * ln.amp;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, w, endY);
        ctx.stroke();

        // Subtle travelling node along curve
        const u = ((t * ln.speed * 0.45 + i * 0.27) % 1);
        const mu = 1 - u;
        const nx = 3 * mu * mu * u * cp1x + 3 * mu * u * u * cp2x + u * u * u * w;
        const ny = mu * mu * mu * (baseY + Math.sin(phase) * ln.amp) + 3 * mu * mu * u * cp1y + 3 * mu * u * u * cp2y + u * u * u * endY;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(2, 132, 199, 0.24)';
        ctx.arc(nx, ny, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !rafId) rafId = requestAnimationFrame(draw);
    });
  },

  observeReveals() {
    const els = document.querySelectorAll('.reveal-on-scroll');
    if (!els.length) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
      els.forEach(el => el.classList.add('is-visible'));
      return;
    }
    if (this._observer) this._observer.disconnect();
    this._observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          this._observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach(el => this._observer.observe(el));
  },

  initStage4ThreeMesh(ws) {
    const container = document.getElementById('sw-three-container');
    const canvas = document.getElementById('sw-three-canvas');
    if (!container || !canvas || typeof THREE === 'undefined') return;
    if (!ws || ws.steps?.investigation?.status === 'Pending' && (ws.input?.evidenceList || []).length === 0 && !ws.input?.url && !ws.input?.message) {
      return; // Do not render fake telemetry when no investigation data exists
    }

    if (this._threeAnimId) {
      cancelAnimationFrame(this._threeAnimId);
      this._threeAnimId = null;
    }
    if (this._threeRenderer) {
      try { this._threeRenderer.dispose(); } catch (e) {}
      this._threeRenderer = null;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 200;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0, 12);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(width, height, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this._threeRenderer = renderer;

    const group = new THREE.Group();
    scene.add(group);

    // Central investigation hub node
    const riskScore = ws.steps?.investigation?.record?.report?.riskScore ?? null;
    const hubColor = riskScore === null ? 0x0284c7 : (riskScore >= 70 ? 0xef4444 : (riskScore >= 40 ? 0xf59e0b : 0x10b981));
    const hubMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 1),
      new THREE.MeshBasicMaterial({ color: hubColor, wireframe: true })
    );
    group.add(hubMesh);

    // Real satellite nodes from actual stages & evidence
    const nodeSpecs = [
      { label: 'Input', active: ws.steps?.input?.status === 'Completed', color: 0x0284c7 },
      { label: 'Investigation', active: ws.steps?.investigation?.status === 'Completed', color: hubColor },
      { label: 'Research', active: ws.steps?.research?.status === 'Completed', color: 0x0d9488 },
      { label: 'Evidence', active: (ws.input?.evidenceList || []).length > 0, color: 0x0369a1 },
      { label: 'Report', active: ws.steps?.creation?.status === 'Completed' || ws.steps?.report?.status === 'Completed', color: 0x0f172a }
    ];

    const lineMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7 });
    nodeSpecs.forEach((spec, idx) => {
      const ang = (idx / nodeSpecs.length) * Math.PI * 2;
      const r = 4.2;
      const nx = Math.cos(ang) * r;
      const ny = Math.sin(ang) * (r * 0.58);
      const nz = (idx % 2 === 0 ? 0.6 : -0.6);

      const nodeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(spec.active ? 0.48 : 0.32, 16, 16),
        new THREE.MeshBasicMaterial({ color: spec.active ? spec.color : 0xcbd5e1 })
      );
      nodeMesh.position.set(nx, ny, nz);
      group.add(nodeMesh);

      const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(nx, ny, nz)];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      group.add(new THREE.Line(geo, lineMat));
    });

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = () => {
      if (!document.getElementById('sw-three-canvas')) return;
      if (!reduced) {
        group.rotation.y += 0.004;
        hubMesh.rotation.x += 0.006;
      }
      renderer.render(scene, camera);
      if (!reduced) {
        this._threeAnimId = requestAnimationFrame(animate);
      }
    };
    animate();
  }
};
