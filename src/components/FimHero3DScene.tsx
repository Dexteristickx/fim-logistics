"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { RotateCcw, Zap, Move3d, Navigation } from "lucide-react";

export function FimHero3DScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglSupported, setWebglSupported] = useState(true);
  const [turboMode, setTurboMode] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const turboRef = useRef(false);
  const resetViewRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    turboRef.current = turboMode;
  }, [turboMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Respect user reduced-motion preference
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 400;

    // Cap DPR at 2 for crisp visuals without draining mobile GPUs
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 5.2, 8.6);
    camera.lookAt(0, 0.25, 0);

    // Warm studio lighting matching FIM cream, forest green & champagne gold
    const hemiLight = new THREE.HemisphereLight(0xfdfef8, 0x10513d, 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffaf0, 1.45);
    dirLight.position.set(6, 10, 6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 25;
    dirLight.shadow.camera.left = -6;
    dirLight.shadow.camera.right = 6;
    dirLight.shadow.camera.top = 6;
    dirLight.shadow.camera.bottom = -6;
    scene.add(dirLight);

    const rimLight = new THREE.PointLight(0xd3bb82, 1.2, 18);
    rimLight.position.set(-5, 3.5, -4);
    scene.add(rimLight);

    // Root interactive pivot group
    const world = new THREE.Group();
    world.rotation.y = -0.35;
    world.rotation.x = 0.08;
    scene.add(world);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Shared brand materials
    const forestMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10513d,
        roughness: 0.34,
        metalness: 0.18,
      })
    );
    const darkForestMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b3d2e,
        roughness: 0.45,
        metalness: 0.15,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd3bb82,
        roughness: 0.28,
        metalness: 0.55,
      })
    );
    const creamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf9f7ea,
        roughness: 0.8,
        metalness: 0.05,
      })
    );
    const charcoalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c2723,
        roughness: 0.6,
        metalness: 0.2,
      })
    );
    const blockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe8efe9,
        roughness: 0.75,
        metalness: 0.05,
      })
    );

    // 1. Stylized Elevated Ibadan Map Pedestal
    const basePlate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.1, 4.25, 0.36, 48)),
      creamMat
    );
    basePlate.position.y = -0.22;
    basePlate.receiveShadow = true;
    world.add(basePlate);

    const goldRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.15, 0.045, 16, 64)),
      goldMat
    );
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = -0.04;
    world.add(goldRim);

    const gridHelper = new THREE.GridHelper(6.2, 12, 0xc7d6ce, 0xe5eadf);
    gridHelper.position.y = -0.03;
    world.add(gridHelper);

    // Subtle low-poly Ibadan city skyline blocks around perimeter
    const citySpecs: Array<[number, number, number, number, number]> = [
      [-2.7, -1.9, 0.55, 0.7, 0.55],
      [-2.1, -2.3, 0.45, 0.45, 0.45],
      [2.6, -1.7, 0.6, 0.85, 0.5],
      [1.9, -2.2, 0.42, 0.5, 0.42],
      [-2.8, 1.4, 0.5, 0.55, 0.5],
      [2.7, 1.5, 0.52, 0.65, 0.52],
      [0.2, -2.5, 0.7, 0.6, 0.45],
      [-0.6, 2.4, 0.55, 0.45, 0.45],
    ];
    for (const [x, z, w, h, d] of citySpecs) {
      const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), blockMat);
      b.position.set(x, h / 2 - 0.04, z);
      b.castShadow = true;
      b.receiveShadow = true;
      world.add(b);
    }

    // 2. Curved 3D Delivery Route (Bodija -> Mokola -> Ring Road)
    const routePoints = [
      new THREE.Vector3(-2.3, 0.04, -1.1),
      new THREE.Vector3(-1.1, 0.04, -0.35),
      new THREE.Vector3(0.0, 0.04, 0.55),
      new THREE.Vector3(1.25, 0.04, 0.15),
      new THREE.Vector3(2.35, 0.04, 1.05),
    ];
    const routeCurve = new THREE.CatmullRomCurve3(routePoints);

    const routeTube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(routeCurve, 64, 0.075, 12, false)),
      forestMat
    );
    routeTube.receiveShadow = true;
    world.add(routeTube);

    // Floating golden beacon arc above the route
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.3, 0.12, -1.1),
      new THREE.Vector3(0.0, 1.75, 0.0),
      new THREE.Vector3(2.35, 0.12, 1.05),
    ]);
    const arcMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xd3bb82,
        transparent: true,
        opacity: 0.42,
      })
    );
    const arcTube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(arcCurve, 48, 0.02, 8, false)),
      arcMat
    );
    world.add(arcTube);

    // 3. Pickup Pin (Forest Green) & Drop-off Pin (Champagne Gold) + Pulsing Rings
    const makePin = (pos: THREE.Vector3, mat: THREE.Material) => {
      const pinGroup = new THREE.Group();
      pinGroup.position.set(pos.x, 0, pos.z);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 20, 20)), mat);
      head.position.y = 0.72;
      head.castShadow = true;
      pinGroup.add(head);

      const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.42, 16)), mat);
      tip.rotation.x = Math.PI;
      tip.position.y = 0.36;
      tip.castShadow = true;
      pinGroup.add(tip);

      const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 14, 14)), creamMat);
      core.position.y = 0.72;
      pinGroup.add(core);

      const pulseMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: mat === forestMat ? 0x10513d : 0xd3bb82,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      );
      const pulseRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.22, 0.31, 32)), pulseMat);
      pulseRing.rotation.x = -Math.PI / 2;
      pulseRing.position.y = 0.02;
      pinGroup.add(pulseRing);

      world.add(pinGroup);
      return { pinGroup, pulseRing, pulseMat };
    };

    const pickupPin = makePin(routePoints[0], forestMat);
    const dropoffPin = makePin(routePoints[routePoints.length - 1], goldMat);

    // 4. Stylized 3D FIM Dispatch Bike + Gold Delivery Box
    const bikeGroup = new THREE.Group();
    const wheels: THREE.Mesh[] = [];

    const wheelGeo = trackGeo(new THREE.TorusGeometry(0.19, 0.065, 12, 24));
    const frontWheel = new THREE.Mesh(wheelGeo, charcoalMat);
    frontWheel.position.set(0, 0.22, 0.44);
    frontWheel.rotation.y = Math.PI / 2;
    frontWheel.castShadow = true;
    bikeGroup.add(frontWheel);
    wheels.push(frontWheel);

    const rearWheel = new THREE.Mesh(wheelGeo, charcoalMat);
    rearWheel.position.set(0, 0.22, -0.42);
    rearWheel.rotation.y = Math.PI / 2;
    rearWheel.castShadow = true;
    bikeGroup.add(rearWheel);
    wheels.push(rearWheel);

    // Bike chassis
    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.85)), forestMat);
    chassis.position.set(0, 0.38, 0.02);
    chassis.castShadow = true;
    bikeGroup.add(chassis);

    // Front fairing & headlight
    const fairing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.34, 0.24)), darkForestMat);
    fairing.position.set(0, 0.56, 0.38);
    fairing.rotation.x = -0.25;
    fairing.castShadow = true;
    bikeGroup.add(fairing);

    const headlight = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.06, 12, 12)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }))
    );
    headlight.position.set(0, 0.58, 0.52);
    bikeGroup.add(headlight);

    // Handlebars
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 10)), charcoalMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.72, 0.32);
    bikeGroup.add(bar);

    // Signature Champagne Gold Dispatch Box on rear rack
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.38, 0.44)), goldMat);
    box.position.set(0, 0.68, -0.34);
    box.castShadow = true;
    bikeGroup.add(box);

    // Forest green stripe across the gold delivery box
    const boxStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.43, 0.09, 0.45)), forestMat);
    boxStripe.position.set(0, 0.68, -0.34);
    bikeGroup.add(boxStripe);

    // Stylized Rider Helmet & Torso
    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.36, 14)), forestMat);
    torso.position.set(0, 0.68, 0.05);
    torso.rotation.x = 0.18;
    torso.castShadow = true;
    bikeGroup.add(torso);

    const helmet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 16, 16)), darkForestMat);
    helmet.position.set(0, 0.96, 0.1);
    helmet.castShadow = true;
    bikeGroup.add(helmet);

    // Floating GPS Signal Ring under bike
    const bikeSignalMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x10513d,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    const bikeSignal = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.45, 0.54, 32)),
      bikeSignalMat
    );
    bikeSignal.rotation.x = -Math.PI / 2;
    bikeSignal.position.y = 0.03;
    bikeGroup.add(bikeSignal);

    world.add(bikeGroup);

    // 5. GSAP Entrance & Ambient Pin Animations
    const gsapCtx = gsap.context(() => {
      if (!prefersReducedMotion) {
        gsap.from(world.scale, {
          x: 0.82,
          y: 0.82,
          z: 0.82,
          duration: 1.05,
          ease: "power3.out",
        });

        gsap.to(pickupPin.pinGroup.position, {
          y: 0.14,
          duration: 1.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.to(dropoffPin.pinGroup.position, {
          y: 0.16,
          duration: 1.8,
          delay: 0.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    });

    // Interactive Drag-to-Orbit + Subtle Mouse Parallax
    let targetRotY = -0.35;
    let targetRotX = 0.08;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    resetViewRef.current = () => {
      targetRotY = -0.35;
      targetRotX = 0.08;
      gsap.to(world.rotation, {
        x: 0.08,
        y: -0.35,
        duration: 0.75,
        ease: "power2.out",
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      setIsDragging(true);
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetRotY += dx * 0.0085;
        targetRotX = Math.max(-0.22, Math.min(0.45, targetRotX + dy * 0.006));
      } else if (!prefersReducedMotion) {
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        targetRotY = -0.35 + nx * 0.22;
        targetRotX = 0.08 + ny * 0.09;
      }
    };

    const onPointerUp = () => {
      dragging = false;
      setIsDragging(false);
    };

    const domEl = renderer.domElement;
    domEl.style.touchAction = "pan-y";
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Resize observer for crisp responsiveness
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // IntersectionObserver: pause WebGL render loop when off-screen (saves battery/GPU)
    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    // Animation loop
    let rafId = 0;
    let t = 0.15;
    let elapsed = 0;
    const pos = new THREE.Vector3();
    const lookAhead = new THREE.Vector3();
    let prevTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) {
        prevTime = now;
        return;
      }

      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      elapsed += dt;

      // Damped smooth orbit rotation
      world.rotation.y += (targetRotY - world.rotation.y) * 0.08;
      world.rotation.x += (targetRotX - world.rotation.x) * 0.08;

      if (!prefersReducedMotion) {
        const speed = turboRef.current ? 0.26 : 0.11;
        t = (t + dt * speed) % 1;

        routeCurve.getPointAt(t, pos);
        routeCurve.getPointAt((t + 0.02) % 1, lookAhead);

        bikeGroup.position.set(pos.x, pos.y + 0.02 + Math.sin(elapsed * 8) * 0.012, pos.z);
        bikeGroup.lookAt(
          world.localToWorld(lookAhead.clone().setY(pos.y + 0.02))
        );

        // Rotate wheels
        const wheelSpin = dt * (turboRef.current ? 16 : 8);
        for (const w of wheels) {
          w.rotation.z -= wheelSpin;
        }

        // Expanding radar pulse rings
        const p1 = (elapsed * 0.75) % 1;
        pickupPin.pulseRing.scale.setScalar(1 + p1 * 2.2);
        pickupPin.pulseMat.opacity = (1 - p1) * 0.65;

        const p2 = ((elapsed * 0.75) + 0.5) % 1;
        dropoffPin.pulseRing.scale.setScalar(1 + p2 * 2.2);
        dropoffPin.pulseMat.opacity = (1 - p2) * 0.65;

        const pBike = (elapsed * 1.1) % 1;
        bikeSignal.scale.setScalar(0.85 + pBike * 1.25);
        bikeSignalMat.opacity = (1 - pBike) * 0.5;
      } else {
        routeCurve.getPointAt(0.45, pos);
        bikeGroup.position.set(pos.x, pos.y + 0.02, pos.z);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      gsapCtx.revert();
      io.disconnect();
      resizeObserver.disconnect();
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  if (!webglSupported) {
    return (
      <div className="flex h-[380px] flex-col items-center justify-center rounded-3xl border border-fim-border bg-white p-8 text-center shadow-card">
        <Navigation className="h-10 w-10 text-fim-forest" />
        <p className="mt-3 text-base font-extrabold text-fim-ink">
          Live Ibadan Dispatch Tracking
        </p>
        <p className="mt-1 text-xs text-fim-muted">
          Fast, safe, and PIN-verified deliveries across Bodija, Ring Road, Akobo &amp; more.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-fim-border bg-gradient-to-b from-white via-fim-cream to-fim-cream-alt shadow-card">
      {/* Top Floating HUD */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-fim-border bg-white/90 px-3 py-1.5 text-[11px] font-bold text-fim-forest shadow-sm backdrop-blur-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-fim-forest" />
          Bodija → Ring Road · Live 3D Route
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-fim-border bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-fim-muted backdrop-blur-sm">
          <Move3d className="h-3.5 w-3.5 text-fim-gold-deep" /> Drag to rotate
        </span>
      </div>

      {/* Interactive 3D Canvas */}
      <div
        ref={containerRef}
        className={`h-[370px] w-full sm:h-[420px] ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        aria-label="Interactive 3D FIM Logistics dispatch bike moving along an Ibadan route"
      />

      {/* Bottom Interactive Controls */}
      <div className="absolute bottom-3.5 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-fim-border bg-white/90 px-3 py-1.5 text-[11px] font-bold text-fim-ink shadow-sm backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-fim-forest" /> Pickup
          <span className="mx-1 text-fim-muted">→</span>
          <span className="h-2 w-2 rounded-full bg-fim-gold-deep" /> Drop-off
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTurboMode((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-sm transition ${
              turboMode
                ? "bg-fim-forest text-fim-cream"
                : "border border-fim-border bg-white/90 text-fim-forest hover:bg-fim-forest-soft"
            }`}
          >
            <Zap className="h-3.5 w-3.5 text-fim-gold" />
            {turboMode ? "Express Mode" : "Boost Rider"}
          </button>
          <button
            type="button"
            onClick={() => resetViewRef.current?.()}
            className="inline-flex items-center gap-1 rounded-full border border-fim-border bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-fim-muted shadow-sm transition hover:text-fim-forest"
            title="Reset 3D camera angle"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
