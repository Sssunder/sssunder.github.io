(() => {
  "use strict";
  const root = document.documentElement;
  const canvas = document.querySelector("#bg3d");
  const pages = [...document.querySelectorAll("main > section")];
  const nav = [...document.querySelectorAll(".rail a")];
  const language = document.querySelector("#language");
  const counter = document.querySelector("#counter");
  const gauge = document.querySelector(".progress");
  const description = document.querySelector('meta[name="description"]');
  const enDescription = description.content;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(pointer: fine)");
  const phone = matchMedia("(max-width: 768px)");
  const landscape = matchMedia("(max-height: 520px) and (orientation: landscape)");
  const clamp = x => Math.max(0, Math.min(1, x));
  const labels = [...document.querySelectorAll("[data-ru]")].map(el => [el, el.textContent]);
  const aria = [...document.querySelectorAll("[data-label-ru]")].map(el => [el, el.getAttribute("aria-label")]);

  let stops = [], progress = 0, active = -1, pending = 0;
  let invalidate = () => {}, resizeScene = () => {};

  function update() {
    pending = 0;
    let next = 0;
    const y = window.scrollY;
    for (let i = 0; i < stops.length; i++) {
      next += clamp(1 + (y - stops[i][0]) / stops[i][1]);
    }
    progress = next;
    const index = Math.round(progress);
    const changed = index !== active;
    if (changed) {
      active = index;
      root.dataset.chapter = String(index);
      counter.textContent = String(index + 1).padStart(2, "0") + " / 05";
      nav.forEach((link, i) => {
        if (i === index) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    gauge.style.setProperty("--progress", String(progress / (pages.length - 1)));
    if (changed || !reduced.matches) invalidate();
  }

  function measure() {
    stops = pages.slice(1).map((el, i) => [
      el.offsetTop, Math.max(1, Math.min(innerHeight, pages[i].offsetHeight, el.offsetHeight))
    ]);
    if (pending) cancelAnimationFrame(pending);
    update();
  }

  language.addEventListener("click", () => {
    const ru = root.lang !== "ru";
    const page = pages[active];
    const offset = page.getBoundingClientRect().top;
    root.lang = ru ? "ru" : "en";
    for (const [el, en] of labels) el.textContent = ru ? el.dataset.ru : en;
    for (const [el, en] of aria) el.setAttribute("aria-label", ru ? el.dataset.labelRu : en);
    language.setAttribute("aria-label", ru ? "Switch to English" : "Переключить на русский");
    description.content = ru ? description.dataset.contentRu : enDescription;
    scrollTo({top: page.offsetTop - offset, behavior: "instant"});
    measure();
  });

  language.hidden = false;
  counter.hidden = false;

  addEventListener("scroll", () => {
    if (!pending) pending = requestAnimationFrame(update);
  }, {passive: true});
  addEventListener("resize", () => { resizeScene(); measure(); });
  addEventListener("pageshow", measure);
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.querySelector("main"));
  document.fonts?.ready.then(measure);
  measure();

  // Cards are readable in plain HTML. A missed callback cannot leave a card hidden.
  if ("IntersectionObserver" in window) {
    const cards = document.querySelectorAll(".card");
    const entrances = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle("in-frame", entry.isIntersecting && !reduced.matches);
      }
    }, {rootMargin: "0px 0px -3% 0px", threshold: .02});
    for (const card of cards) entrances.observe(card);
    reduced.addEventListener("change", () => {
      for (const card of cards) card.classList.remove("in-frame");
    });
  }

  async function build() {
    const context = canvas.getContext("webgl2", {alpha: true, antialias: true, powerPreference: "low-power"});
    if (!context) return;
    const T = await import("https://unpkg.com/three@0.170.0/build/three.module.js");
    const renderer = new T.WebGLRenderer({canvas, context, alpha: true, antialias: true});
    renderer.setClearColor(0x090b0e, 0);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(0x0b121c, .05);
    const camera = new T.PerspectiveCamera(43, 1, .1, 85);
    const key = new T.DirectionalLight(0xebf4ff, 3.2);
    key.position.set(-4, 6, 3);
    const rim = new T.DirectionalLight(0x7fb3ff, 5);
    rim.position.set(4, 1, -3);
    scene.add(key, rim, new T.AmbientLight(0xadc9ef, 1.1));

    const ice = 0xdce6f2, blue = 0x7fb3ff;
    const groups = Array.from({length: 4}, () => new T.Group());
    scene.add(...groups);
    const [crystal, shield, lattice, audio] = groups;
    const mesh = (parent, geometry, material) => {
      const item = new T.Mesh(geometry, material);
      parent.add(item);
      return item;
    };
    const alloy = (color, roughness = .29) => new T.MeshStandardMaterial({
      color, roughness, metalness: .58
    });
    const bright = new T.MeshBasicMaterial({color: ice});
    const silver = alloy(ice);
    function cage(parent, geometry, color, opacity) {
      const wire = new T.LineSegments(new T.EdgesGeometry(geometry, 8),
        new T.LineBasicMaterial({color, transparent: true, opacity, depthWrite: false}));
      parent.add(wire);
      return wire;
    }

    // An irregular elongated crystal. Shared positions deform together to keep the surface closed.
    const rock = new T.IcosahedronGeometry(1.56, 1);
    const vertices = rock.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
      const r = 1 + .075 * Math.sin(4 * x + 7 * y + 3 * z);
      vertices.setXYZ(i, r * x * .87 + y * .11, r * y * 1.43, r * z * .86);
    }
    rock.computeVertexNormals();
    const frost = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `
        varying vec3 vN, vP, vEye;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          vN = normalize(normalMatrix * normal);
          vEye = -mv.xyz;
          vP = position;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec3 vN, vP, vEye;
        void main() {
          vec3 n = normalize(vN), e = normalize(vEye);
          vec3 r = reflect(-e, n);
          float edge = pow(1. - clamp(dot(e,n),0.,1.), 2.4);
          float face = max(0., dot(n,normalize(vec3(-.65,.85,.53))));
          float strip = pow(max(0.,1. - abs(r.y + .24*r.x - .38)), 15.);
          float bed = dot(vP,vec3(3.2,1.3,1.1)) + .15*sin(vP.z*9.);
          float seam = pow(max(0.,cos(bed*4.)), 44.);
          float inner = .5 + .5*sin(bed*2.9 + r.x*4.);
          vec3 c = mix(vec3(.015,.043,.082),vec3(.69,.85,.98),face*face);
          c += vec3(.34,.61,.94)*(edge*.94 + inner*.13 + seam*.11);
          c += vec3(.92,.98,1.)*strip*.77;
          gl_FragColor = vec4(c, min(.98, .58 + .28*face + .3*edge));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    mesh(crystal, rock, frost).renderOrder = 2;
    cage(crystal, rock, ice, .43).renderOrder = 3;
    const outer = cage(crystal, rock, blue, .2);
    outer.scale.setScalar(1.14);
    outer.renderOrder = 4;
    const heart = mesh(crystal, new T.OctahedronGeometry(.63), bright);
    heart.scale.set(.55, 1.95, .6);
    const glowMap = document.createElement("canvas");
    glowMap.width = glowMap.height = 128;
    const ctx = glowMap.getContext("2d");
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "#f5fcff");
    gradient.addColorStop(.21, "#83cdffe8");
    gradient.addColorStop(.57, "#4e95ff52");
    gradient.addColorStop(1, "#3b7eff00");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const glow = new T.Sprite(new T.SpriteMaterial({
      map: new T.CanvasTexture(glowMap), blending: T.AdditiveBlending, depthWrite: false
    }));
    glow.scale.set(3.45, 4.1, 1);
    glow.renderOrder = 1;
    crystal.add(glow);
    const grid = new T.GridHelper(12, 24, blue, ice);
    grid.material.transparent = true;
    grid.material.opacity = .12;
    grid.material.depthWrite = false;
    scene.add(grid);

    // The bevelled aperture remains open even at the most oblique angle.
    const contour = [[0,1.72],[1.55,1.16],[1.39,-.42],[.94,-1.12],[0,-1.89],
      [-.94,-1.12],[-1.39,-.42],[-1.55,1.16]];
    function outline(scale, reverse = false) {
      const points = contour.map(([x, y]) => new T.Vector2(x * scale, y * scale));
      return reverse ? points.reverse() : points;
    }
    const shape = new T.Shape(outline(1));
    shape.holes.push(new T.Path(outline(.82, true)));
    const prism = new T.ExtrudeGeometry(shape, {
      depth: .18, bevelEnabled: true, bevelSize: .038, bevelThickness: .04, bevelSegments: 2
    });
    prism.center();
    const shields = [1, .72, .46].map((s, i) => {
      const item = mesh(shield, prism, new T.MeshStandardMaterial({
        color: [ice, blue, ice][i], metalness: .36, roughness: .16, transparent: true,
        opacity: .73 + .08 * i, side: T.DoubleSide, depthWrite: false
      }));
      item.scale.setScalar(s);
      item.position.z = (i - 1) * .32;
      cage(item, prism, ice, .35);
      return item;
    });
    mesh(shield, new T.OctahedronGeometry(.24), bright);

    // One instanced draw call for the 64 independently pulsing metal cells.
    const blocks = new T.InstancedMesh(new T.BoxGeometry(.52, .52, .52), silver, 64);
    blocks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    lattice.add(blocks);
    const cell = new T.Object3D();
    const ink = new T.Color(0x365574), glint = new T.Color(0xdce6f2), tint = new T.Color();
    const frame = cage(lattice, new T.BoxGeometry(2.84, 2.84, 2.84), blue, .65);
    const orbit = mesh(lattice, new T.TorusGeometry(2.05, .012, 6, 112), bright);
    orbit.rotation.x = 1.13;
    const bead = mesh(lattice, new T.SphereGeometry(.078, 12, 8), bright);

    const knot = mesh(audio, new T.TorusKnotGeometry(1.08, .145, 180, 12, 2, 3), silver);
    const wave = Array.from({length: 160}, (_, i) => {
      const angle = i * Math.PI / 80, r = 1.58 + .12 * Math.cos(9 * angle);
      return new T.Vector3(r * Math.cos(angle), r * Math.sin(angle), .54 * Math.sin(3 * angle));
    });

    // A closed strip follows the original 9-lobe waveform. Bake its rest frame once.
    const path = new T.CatmullRomCurve3(wave, true);
    const segments = 240, rows = 6;
    const foil = new T.PlaneGeometry(1, 1, segments, rows);
    const centers = new T.BufferAttribute(new Float32Array(foil.attributes.position.count * 3), 3);
    const tangents = new T.BufferAttribute(new Float32Array(centers.count * 3), 3);
    const point = new T.Vector3(), tangent = new T.Vector3(), axis = new T.Vector3();
    const up = new T.Vector3(0, 0, 1), across = new T.Vector3();
    const normal = new T.Vector3(), sample = new T.Vector3();
    for (let i = 0; i <= segments; i++) {
      const u = (i % segments) / segments;
      const theta = 2 * Math.PI * u;
      path.getPoint(u, point);
      path.getTangent(u, tangent);
      axis.crossVectors(up, tangent).normalize().applyAxisAngle(tangent, 2 * theta + .38 * Math.sin(3 * theta));
      across.crossVectors(tangent, axis).normalize();
      for (let j = 0; j <= rows; j++) {
        const k = j * (segments + 1) + i;
        const v = 1 - 2 * j / rows;
        sample.copy(point).addScaledVector(axis, v * .17).addScaledVector(across, .015 * (1 - v * v));
        normal.copy(across).addScaledVector(axis, v * .1765).normalize();
        foil.attributes.position.setXYZ(k, sample.x, sample.y, sample.z);
        foil.attributes.normal.setXYZ(k, normal.x, normal.y, normal.z);
        centers.setXYZ(k, point.x, point.y, point.z);
        tangents.setXYZ(k, tangent.x, tangent.y, tangent.z);
      }
    }
    foil.setAttribute("spine", centers);
    foil.setAttribute("axisDir", tangents);
    foil.boundingSphere = new T.Sphere(new T.Vector3(), 2.1);
    const foilSurface = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        phase: {value: 0},
        copper: {value: new T.Color("#D48249")},
        iceRim: {value: new T.Color("#7FB3FF")}
      },
      vertexShader: `
        uniform float phase;
        attribute vec3 spine, axisDir;
        varying vec3 vN, vEye;
        varying float vLane;
        vec3 spin(vec3 p, vec3 a, float c, float s) {
          return p*c + cross(a,p)*s + a*dot(a,p)*(1.-c);
        }
        void main() {
          float twist = .24 * sin(phase + uv.x * 12.5663706);
          float c = cos(twist), s = sin(twist);
          vec3 p = spine + spin(position - spine, axisDir, c, s);
          vec4 mv = modelViewMatrix * vec4(p,1.);
          vN = normalMatrix * spin(normal, axisDir, c, s);
          vEye = -mv.xyz;
          vLane = uv.y * 2. - 1.;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 copper, iceRim;
        varying vec3 vN, vEye;
        varying float vLane;
        void main() {
          vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
          vec3 v = normalize(vEye);
          vec3 r = reflect(-v,n);
          float roughness = gl_FrontFacing ? .22 : .38;
          float edge = smoothstep(.83, .985, abs(vLane));
          float grazes = pow(1. - clamp(dot(n, v), 0., 1.), 5.);
          vec3 metal = gl_FrontFacing ? copper : vec3(.027,.039,.061);
          vec3 f0 = mix(metal, vLane > 0. ? iceRim : copper, edge);
          vec3 fresnel = f0 + (vec3(1.) - f0) * grazes;
          float keyBand = 1. - smoothstep(.01, roughness, abs(r.y + .28*r.x - .43));
          float iceBand = 1. - smoothstep(.01, .55*roughness, abs(r.x + .21*r.z + .54));
          float fill = .19 + .52 * max(0., dot(n, normalize(vec3(-.6,.72,.44))));
          vec3 studio = vec3(fill) + vec3(3.2,2.6,2.1)*keyBand + iceRim*iceBand*2.7;
          vec3 c = fresnel * studio + iceRim * (.49 * grazes + .13 * iceBand);
          c += edge * mix(copper,iceRim,step(0.,vLane)) * .76;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const ribbon = mesh(audio, foil, foilSurface);
    const halo = mesh(audio, new T.TorusGeometry(1.96, .009, 6, 156), bright);
    halo.rotation.x = .62;

    let seed = 103;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const dustShape = new T.BufferGeometry();
    const bounds = [22, 16, 11];
    const cloud = Float32Array.from({length: 550 * 3}, (_, i) => (random() - .5) * bounds[i % 3]);
    dustShape.setAttribute("position", new T.BufferAttribute(cloud, 3));
    const dust = new T.Points(dustShape, new T.PointsMaterial({
      color: ice, size: .017, transparent: true, opacity: .6, depthWrite: false
    }));
    scene.add(dust);

    let width, height, small, narrow, unit, span, scale;
    let at = progress, time = 0, last = 0, request = 0, lost = false;
    let mx = 0, my = 0, px = 0, py = 0;
    let previousY = window.scrollY, scrollVelocity = 0, presented = false;

    function schedule() {
      if (!request && !document.hidden && !lost) request = requestAnimationFrame(draw);
    }
    function size() {
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      narrow = landscape.matches;
      small = phone.matches || narrow;
      const ratio = small ? Math.min(1.5, devicePixelRatio || 1) : Math.min(2, devicePixelRatio || 1);
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      dustShape.setDrawRange(0, small ? 260 : 550);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      unit = 16 * Math.tan(camera.fov * Math.PI / 360);
      span = unit * camera.aspect;
      scale = narrow ? Math.min(.86, camera.aspect * .52) :
        small ? Math.min(.42, camera.aspect * .95) : Math.min(1.04, camera.aspect * .68);
      previousY = window.scrollY;
      schedule();
    }
    function draw(now) {
      request = 0;
      const dt = last ? Math.max(.001, Math.min(.065, (now - last) / 1000)) : 1 / 60;
      last = now;
      const still = reduced.matches;
      if (!still) time += dt;
      const t = time;
      const y = window.scrollY;
      const speed = T.MathUtils.clamp((y - previousY) / (height * dt * 1.65), -1, 1);
      previousY = y;
      scrollVelocity = still ? 0 : T.MathUtils.lerp(scrollVelocity, speed, 1 - Math.exp(-10 * dt));
      camera.rotation.z = -.021 * scrollVelocity;
      const blend = still ? 1 : 1 - Math.exp(-dt * 8);
      at = T.MathUtils.lerp(at, still ? active : progress, blend);
      px = T.MathUtils.lerp(px, still ? 0 : mx, blend);
      py = T.MathUtils.lerp(py, still ? 0 : my, blend);
      const step = Math.min(3, at);
      const finale = Math.max(0, at - 3);
      const side = narrow ? span * .29 : small ? 0 : span * .23;
      const rise = small && !narrow ? unit * .25 : 0;
      const top = -step * 3.45;
      camera.position.set(-2 * side * finale + px * .18, top + py * .14, 8 - step * 10.4);
      for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        const distance = Math.abs(i - step);
        group.visible = distance < .79;
        if (!group.visible) continue;
        const fade = 1 - T.MathUtils.smoothstep(distance, .18, .79);
        group.position.set((i % 2 ? -1 : 1) * side, rise - i * 3.45 + .07 * Math.sin(t * .75), -10.4 * i);
        group.scale.setScalar(fade * scale);
      }
      grid.visible = crystal.visible;
      grid.position.copy(crystal.position);
      grid.position.y -= 2.42 * scale;
      grid.scale.setScalar(scale);
      grid.material.opacity = .12 * (1 - clamp(step * 2));
      dust.position.set(camera.position.x * .64, top + rise * .32, -step * 10.4);
      dust.rotation.y = t * .012;
      crystal.rotation.set(.08 + py * .08, .34 + t * .115 + px * .16, -.13);
      heart.rotation.y = -t * .5;
      glow.material.opacity = .56 + .09 * Math.sin(t * 1.55);
      if (shield.visible) {
        for (let i = 0; i < shields.length; i++) {
          const item = shields[i];
          item.rotation.y = (i % 2 ? -1 : 1) * (.36 + .64 * Math.sin(.48 * t + i * .72));
          item.rotation.x = .28 * Math.sin(t * .5 + i) + .1 * py;
        }
        shield.rotation.y = px * .12;
      }
      if (lattice.visible) {
        lattice.rotation.set(.44 + .1 * py, .64 + t * .17, -.12);
        for (let i = 0; i < 64; i++) {
          const x = i % 4, y = Math.floor(i / 4) % 4, z = Math.floor(i / 16);
          const pulse = .5 + .5 * Math.cos(t * 1.65 - (x + y + z) * .71);
          cell.position.set((x - 1.5) * .65, (y - 1.5) * .65, (z - 1.5) * .65);
          cell.scale.setScalar(.81 + .28 * pulse);
          cell.updateMatrix();
          blocks.setMatrixAt(i, cell.matrix);
          blocks.setColorAt(i, tint.copy(ink).lerp(glint, .21 + .79 * pulse));
        }
        blocks.instanceMatrix.needsUpdate = true;
        blocks.instanceColor.needsUpdate = true;
        bead.position.set(2.05 * Math.cos(t), 2.05 * Math.sin(t), 0).applyEuler(orbit.rotation);
        frame.material.opacity = .46 + .15 * Math.sin(1.4 * t);
      }
      if (audio.visible) {
        audio.rotation.set(.17 + .14 * py + .065 * scrollVelocity, -.36 + finale * 1.05 + px * .16, -.27);
        foilSurface.uniforms.phase.value = .74 * t + .18 * scrollVelocity;
        knot.rotation.z = t * .24;
        ribbon.rotation.set(.83 + Math.sin(.4 * t) * .45, -.28, -t * .32);
        halo.rotation.y = -.48 + t * .19;
      }
      renderer.render(scene, camera);
      if (!presented) {
        root.classList.add("webgl");
        presented = true;
      }
      if (!still) schedule();
    }

    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      lost = true;
      presented = false;
      last = 0;
      cancelAnimationFrame(request);
      request = 0;
      root.classList.remove("webgl");
    });
    canvas.addEventListener("webglcontextrestored", () => {
      lost = false;
      size();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(request);
        request = 0;
        last = 0;
      } else {
        previousY = window.scrollY;
        scrollVelocity = 0;
        schedule();
      }
    });
    addEventListener("pointermove", e => {
      if (fine.matches && !reduced.matches) {
        mx = e.clientX / width * 2 - 1;
        my = 1 - e.clientY / height * 2;
      }
    }, {passive: true});
    document.addEventListener("pointerleave", () => { mx = my = 0; });
    reduced.addEventListener("change", () => {
      last = 0;
      mx = my = scrollVelocity = 0;
      previousY = window.scrollY;
      schedule();
    });
    resizeScene = size;
    invalidate = schedule;
    size();
  }

  build().catch(() => root.classList.remove("webgl"));
})();
