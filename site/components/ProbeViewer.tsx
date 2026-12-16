"use client";

import { useEffect, useRef, useState } from "react";
import type * as THREE_NS from "three";

/**
 * A design-concept render of the probe, built procedurally in three.js.
 * This is NOT a scan of the built prototype — the caption on the figure says
 * so. Swap in real geometry by loading the STL once it is available.
 *
 * three.js is imported inside the effect so it is code-split and never runs
 * on the server.
 */
export default function ProbeViewer() {
  const mount = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // "Pause motion" stops the spin, the cursor lean and the page's small looping
  // animations (via html.motion-paused). Remembered for the visit.
  const [paused, setPaused] = useState(false);
  const [canMove, setCanMove] = useState(false);
  const pausedRef = useRef(false);
  const controlsRef = useRef<{ autoRotate: boolean } | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCanMove(!reduce);
    if (!reduce && sessionStorage.getItem("aahar-motion") === "paused") setPaused(true);
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    document.documentElement.classList.toggle("motion-paused", paused);
    if (controlsRef.current) controlsRef.current.autoRotate = canMove && !paused;
    try {
      if (paused) sessionStorage.setItem("aahar-motion", "paused");
      else sessionStorage.removeItem("aahar-motion");
    } catch {}
  }, [paused, canMove]);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      try {
        const THREE = await import("three");
        const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
        const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
        const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
        if (disposed) return;

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        host.appendChild(renderer.domElement);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.display = "block";
        renderer.domElement.style.touchAction = "pan-y";

        const scene = new THREE.Scene();

        // studio reflections, generated rather than downloaded
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envRT.texture;

        const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);

        // ---- materials -------------------------------------------------
        const steel = new THREE.MeshStandardMaterial({
          color: 0xdfe3e6, metalness: 1, roughness: 0.17,
        });
        const steelDull = new THREE.MeshStandardMaterial({
          color: 0xb9c0c6, metalness: 1, roughness: 0.38,
        });
        const shell = new THREE.MeshStandardMaterial({
          color: 0x20262b, metalness: 0.25, roughness: 0.62,
        });
        const insulator = new THREE.MeshStandardMaterial({
          color: 0x0d1013, metalness: 0.1, roughness: 0.75,
        });
        const glass = new THREE.MeshStandardMaterial({
          color: 0x0a0f14, metalness: 0.5, roughness: 0.14,
          emissive: new THREE.Color(0xc98a12), emissiveIntensity: 0.2,
        });
        const accent = new THREE.MeshStandardMaterial({
          color: 0xf2b134, metalness: 0.3, roughness: 0.4,
          emissive: new THREE.Color(0xc98a12), emissiveIntensity: 0.35,
        });

        const probe = new THREE.Group();

        // ---- instrument housing ----------------------------------------
        // Flatter and longer than a tool grip: the silhouette has to read as
        // a hand-held meter, not as a screwdriver.
        const BODY_W = 0.047;
        const BODY_H = 0.0225;
        const BODY_L = 0.156;
        const BODY_Z = 0.092;

        const body = new THREE.Mesh(
          new RoundedBoxGeometry(BODY_W, BODY_H, BODY_L, 6, 0.0075),
          shell,
        );
        body.position.z = BODY_Z;
        probe.add(body);

        // seam between the two halves of the housing
        const seam = new THREE.Mesh(
          new RoundedBoxGeometry(BODY_W + 0.0008, 0.0022, BODY_L - 0.010, 3, 0.0009),
          insulator,
        );
        seam.position.set(0, -0.0026, BODY_Z);
        probe.add(seam);

        // display: a wide readout across the face, not a watch dial
        const bezel = new THREE.Mesh(
          new RoundedBoxGeometry(0.0376, 0.0036, 0.0840, 4, 0.0016),
          insulator,
        );
        bezel.position.set(0, 0.0104, BODY_Z + 0.021);
        probe.add(bezel);

        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.0312, 0.0760), glass);
        screen.rotation.x = -Math.PI / 2;
        screen.position.set(0, 0.0124, BODY_Z + 0.021);
        probe.add(screen);

        // a value and a bar on the display, so it reads as switched on
        const lit = new THREE.MeshBasicMaterial({ color: 0xffd27a });
        const litDim = new THREE.MeshBasicMaterial({ color: 0x8a6418 });
        const readout = new THREE.Mesh(new THREE.PlaneGeometry(0.0150, 0.0062), lit);
        readout.rotation.x = -Math.PI / 2;
        readout.position.set(-0.0036, 0.01245, BODY_Z + 0.036);
        probe.add(readout);
        for (let i = 0; i < 2; i++) {
          const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.0206, 0.0022), litDim);
          bar.rotation.x = -Math.PI / 2;
          bar.position.set(-0.0024, 0.01245, BODY_Z + 0.016 - i * 0.0062);
          probe.add(bar);
        }

        // capture button, set back where a thumb falls
        const button = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0062, 0.0062, 0.0028, 28),
          accent,
        );
        button.position.set(0, 0.0122, BODY_Z - 0.050);
        probe.add(button);

        // shallow grip reliefs along the flanks
        for (const side of [-1, 1]) {
          const grip = new THREE.Mesh(
            new RoundedBoxGeometry(0.0035, 0.0125, 0.060, 3, 0.0012),
            insulator,
          );
          grip.position.set(side * 0.0232, -0.0012, BODY_Z - 0.038);
          probe.add(grip);
        }

        // ---- ferrule where the shaft leaves the body -------------------
        const ferrule = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0082, 0.0124, 0.0135, 36),
          steelDull,
        );
        ferrule.rotation.x = Math.PI / 2;
        ferrule.position.z = 0.0092;
        probe.add(ferrule);

        // ---- shaft -----------------------------------------------------
        const SHAFT_LEN = 0.205;
        const SHAFT_R = 0.0054;
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(SHAFT_R, SHAFT_R, SHAFT_LEN, 36),
          steel,
        );
        shaft.rotation.x = Math.PI / 2;
        shaft.position.z = -SHAFT_LEN / 2 + 0.004;
        probe.add(shaft);

        // four depth graduations, etched rather than threaded
        for (let i = 1; i <= 4; i++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(SHAFT_R + 0.00004, 0.00020, 6, 48),
            steelDull,
          );
          ring.position.z = -i * 0.040;
          probe.add(ring);
        }

        // ---- sensing tip: two electrodes split by an insulator ---------
        const tipZ = -SHAFT_LEN + 0.004;
        const band = (z: number, mat: THREE_NS.Material, r = SHAFT_R + 0.0008, h = 0.010) => {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36), mat);
          m.rotation.x = Math.PI / 2;
          m.position.z = z;
          probe.add(m);
        };
        band(tipZ + 0.034, steelDull);
        band(tipZ + 0.023, insulator, SHAFT_R + 0.0004, 0.012);
        band(tipZ + 0.012, steelDull);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(SHAFT_R, 0.016, 36), steel);
        tip.rotation.x = -Math.PI / 2;
        tip.position.z = tipZ - 0.0045;
        probe.add(tip);

        probe.rotation.set(0.10, -0.46, 0.16);
        probe.position.y = 0.004;

        // The probe hangs inside a tilt group so the pointer can lean it
        // without fighting the orbit controls for the camera.
        const tilt = new THREE.Group();
        tilt.add(probe);
        scene.add(tilt);

        // ---- lights on top of the environment --------------------------
        const key = new THREE.DirectionalLight(0xffffff, 2.1);
        key.position.set(0.5, 0.8, 0.6);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xffe2b0, 1.5);
        rim.position.set(-0.7, 0.3, -0.5);
        scene.add(rim);
        scene.add(new THREE.AmbientLight(0xffffff, 0.22));

        // ---- controls ---------------------------------------------------
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.dampingFactor = 0.07;
        controls.rotateSpeed = 0.55;
        controls.autoRotate = !reduce && !pausedRef.current;
        controlsRef.current = controls;
        controls.autoRotateSpeed = 0.75;
        controls.minPolarAngle = Math.PI * 0.22;
        controls.maxPolarAngle = Math.PI * 0.78;

        // Frame the probe from its own bounding box rather than from numbers
        // tuned by hand, so it stays centred whatever the panel's shape is.
        const box = new THREE.Box3().setFromObject(tilt);
        const centre = box.getCenter(new THREE.Vector3());
        const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
        controls.target.copy(centre);

        // the viewing angle; distance is worked out in resize()
        const dir = new THREE.Vector3(0.212, 0.244, 0.323).normalize();
        camera.position.copy(centre).addScaledVector(dir, radius * 2);

        const resize = () => {
          const w = host.clientWidth || 1;
          const h = host.clientHeight || 1;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();

          // A thin rod seen on the diagonal never fills its bounding sphere,
          // so fit to a fraction of it, and back off on narrow panels where
          // the horizontal edge becomes the limit instead.
          const fit = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 0.78;
          const d = camera.aspect < 1.6 ? fit * Math.pow(1.6 / camera.aspect, 0.6) : fit;
          const away = camera.position.clone().sub(controls.target).normalize();
          camera.position.copy(controls.target).addScaledVector(away, d);
          controls.update();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(host);

        // pause while off screen, so it costs nothing when not visible
        let visible = true;
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
        io.observe(host);

        // ---- pointer parallax -------------------------------------------
        // A small lean toward the cursor. It eases back to level when the
        // pointer leaves, and stands down while the model is being dragged.
        const TILT_X = 0.075;
        const TILT_Y = 0.115;
        let wantX = 0;
        let wantY = 0;
        let dragging = false;

        const onPointerMove = (e: PointerEvent) => {
          if (reduce || dragging || pausedRef.current) return;
          const r = host.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
          const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
          wantY = Math.max(-1, Math.min(1, nx)) * TILT_Y;
          wantX = Math.max(-1, Math.min(1, ny)) * TILT_X;
        };
        const onPointerLeave = () => { wantX = 0; wantY = 0; };
        const onDragStart = () => { dragging = true; wantX = 0; wantY = 0; };
        const onDragEnd = () => { dragging = false; };

        if (!reduce) {
          host.addEventListener("pointermove", onPointerMove);
          host.addEventListener("pointerleave", onPointerLeave);
          controls.addEventListener("start", onDragStart);
          controls.addEventListener("end", onDragEnd);
        }

        let raf = 0;
        const tick = () => {
          raf = requestAnimationFrame(tick);
          if (!visible) return;
          tilt.rotation.x += (wantX - tilt.rotation.x) * 0.06;
          tilt.rotation.y += (wantY - tilt.rotation.y) * 0.06;
          controls.update();
          renderer.render(scene, camera);
        };
        tick();
        setReady(true);

        cleanup = () => {
          cancelAnimationFrame(raf);
          host.removeEventListener("pointermove", onPointerMove);
          host.removeEventListener("pointerleave", onPointerLeave);
          controls.removeEventListener("start", onDragStart);
          controls.removeEventListener("end", onDragEnd);
          ro.disconnect();
          io.disconnect();
          controls.dispose();
          controlsRef.current = null;
          envRT.texture.dispose();
          pmrem.dispose();
          scene.traverse((o) => {
            const m = o as THREE_NS.Mesh;
            if (m.geometry) m.geometry.dispose();
            const mat = m.material;
            if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
            else if (mat) (mat as THREE_NS.Material).dispose();
          });
          renderer.dispose();
          if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
        };
      } catch (err) {
        console.error("probe viewer failed", err);
        setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div className="probe3d">
      <div ref={mount} className="probe3d-stage" />
      {!ready && !failed ? <p className="probe3d-msg">Loading the model&hellip;</p> : null}
      {failed ? (
        <div className="probe3d-fallback">
          <ProbeStatic />
          <p className="probe3d-msg probe3d-msg--low">
            This browser cannot show the 3D model. Outline shown instead.
          </p>
        </div>
      ) : null}
      {ready ? <p className="probe3d-hint">Drag to rotate</p> : null}
      {ready && canMove ? (
        <button
          type="button"
          className="btn btn--ghost btn--sm probe3d-pause"
          aria-pressed={paused}
          onClick={() => setPaused((v) => !v)}
        >
          {paused ? "Play motion" : "Pause motion"}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Shown when WebGL is unavailable. A plain outline is a better empty state
 * than an apology, and this is the hero figure, so it cannot be blank.
 */
function ProbeStatic() {
  const AXIS = 96;
  const H = 13;
  return (
    <svg viewBox="0 0 900 192" className="diagram" aria-hidden="true">
      <line className="dim" x1={40} y1={AXIS} x2={870} y2={AXIS} strokeDasharray="14 4 3 4" opacity="0.45" />
      <rect className="fillsoft" x={60} y={AXIS - 44} width={214} height={88} rx="13" />
      <rect
        x={82}
        y={AXIS - 24}
        width={78}
        height={48}
        rx="4"
        fill="var(--bg-sunk)"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <circle cx={236} cy={AXIS} r="12" fill="none" stroke="var(--tx-3)" strokeWidth="1.5" />
      <circle cx={236} cy={AXIS} r="4" className="accentfill" />
      <rect className="fillsoft" x={274} y={AXIS - 22} width={32} height={44} rx="3" />
      <rect className="fillsoft" x={306} y={AXIS - H} width={498} height={H * 2} rx="2" />
      {Array.from({ length: 10 }, (_, i) => 348 + i * 46).map((gx, i) => (
        <line key={gx} className="dim" x1={gx} y1={AXIS - H} x2={gx} y2={AXIS - H + (i % 2 === 0 ? 9 : 5)} />
      ))}
      <rect x={748} y={AXIS - H} width={9} height={H * 2} fill="var(--ok)" />
      <rect x={768} y={AXIS - H} width={9} height={H * 2} fill="var(--ok)" />
      <path className="accentfill" d={`M 804 ${AXIS - H} L 862 ${AXIS} L 804 ${AXIS + H} Z`} />
    </svg>
  );
}
