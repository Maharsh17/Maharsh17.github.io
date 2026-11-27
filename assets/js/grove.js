/* Native Grove Street and CJ, rendered locally. No iframe or remote runtime. */
import { createGroveVisuals } from "./grove-visuals.js";
import { addParkedGreenwood } from "./grove-scenery.js";
export async function mountGrove(
  { THREE: T, Octree, Capsule },
  world,
  signal,
  base,
) {
  const canvas = world.querySelector("#gta-scene"),
    prompt = world.querySelector("#gta-action-prompt"),
    hint = world.querySelector("#gta-mission-hint");
  const links = [...world.querySelectorAll(".gta-mission")],
    coarse = matchMedia("(pointer:coarse)").matches;
  const defaultHint = coarse
    ? "Left stick to move. Drag the scene to look."
    : "WASD to move. Drag the scene to look.";
  const listen = (node, event, fn, options = {}) =>
    node.addEventListener(event, fn, { ...options, signal });
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1 : 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const anisotropy = Math.min(coarse ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  const scene = new T.Scene();
  scene.background = new T.Color("#bbced5");
  scene.fog = new T.Fog("#bbced5", 38, 72);
  const camera = new T.PerspectiveCamera(60, 1, 0.12, 90),
    tree = new Octree();
  const collision = new T.Group(),
    native = new T.Group();
  native.rotation.x = -Math.PI / 2;
  scene.add(native);
  const controller = new AbortController();
  signal.addEventListener("abort", () => controller.abort(), { once: true });
  let disposed = false,
    raf = 0,
    briefingRaf = 0;
  const resources = new Set();
  function track(object) {
    resources.add(object);
    return object;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    cancelAnimationFrame(raf);
    cancelAnimationFrame(briefingRaf);
    renderer.dispose();
    resources.forEach((r) => r.dispose?.());
    world.classList.remove("is-3d");
  }
  signal.addEventListener("abort", dispose, { once: true });
  function loading(progress, label) {
    world.dispatchEvent(
      new CustomEvent("gta:loading", { detail: { progress, label } }),
    );
  }
  async function inflate(url, weight) {
    const r = await fetch(url, { signal: controller.signal });
    if (!r.ok) throw Error("Scene asset " + r.status);
    const total = Number(r.headers.get("content-length"));
    let received = 0;
    const counted = r.body.pipeThrough(
      new TransformStream({
        transform(chunk, output) {
          received += chunk.byteLength;
          if (total > 0)
            loading((received / total) * weight, "Loading Grove Street");
          output.enqueue(chunk);
        },
      }),
    );
    return new Uint8Array(
      await new Response(
        counted.pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer(),
    );
  }
  function geometry(p, i) {
    const g = track(new T.BufferGeometry());
    g.setAttribute("position", new T.BufferAttribute(p, 3));
    if (i) g.setIndex(new T.BufferAttribute(i, 1));
    return g;
  }
  function nativeMatrix(f) {
    return new T.Matrix4().fromArray(f.matrix);
  }
  function placement(p) {
    const m = new T.Matrix4();
    return m.compose(
      new T.Vector3(p.position[0] - 2495, p.position[1] + 1687, p.position[2]),
      new T.Quaternion(
        -p.rotation[0],
        -p.rotation[1],
        -p.rotation[2],
        p.rotation[3],
      ),
      new T.Vector3(1, 1, 1),
    );
  }
  function makeTexture(t) {
    const mip = t.mips[0];
    let texture;
    if (t.compressed) {
      texture = new T.CompressedTexture(
        t.mips,
        mip.width,
        mip.height,
        t.compressed === "DXT1"
          ? T.RGBA_S3TC_DXT1_Format
          : T.RGBA_S3TC_DXT3_Format,
      );
      texture.minFilter =
        t.mips.length > 1 ? T.LinearMipmapLinearFilter : T.LinearFilter;
    } else {
      texture = new T.DataTexture(
        new Uint8Array(
          mip.data.buffer,
          mip.data.byteOffset,
          mip.data.byteLength,
        ),
        mip.width,
        mip.height,
      );
      texture.generateMipmaps = true;
      texture.minFilter = T.LinearMipmapLinearFilter;
    }
    texture.magFilter = T.LinearFilter;
    texture.anisotropy = anisotropy;
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = t.addressU === 1 ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    texture.wrapT = t.addressV === 1 ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    texture.needsUpdate = true;
    return track(texture);
  }
  try {
    prompt.textContent = "Loading Grove Street";
    hint.textContent = "Building the world and getting CJ ready...";
    const [bytes, cjBytes, gearBytes, carBytes] = await Promise.all([
      inflate(new URL("../game/world/grove.scene.gz", base), 0.8),
      inflate(new URL("../game/world/cj.json.gz", base), 0.05),
      inflate(new URL("../game/world/jetpack.json.gz", base), 0),
      inflate(new URL("../game/world/greenwood.json.gz", base), 0),
    ]);
    if (signal.aborted) return;
    const visuals = await createGroveVisuals(T, scene, track, base, controller.signal, coarse);
    if (signal.aborted) return;
    loading(0.84, "Preparing the neighborhood");
    const size = new DataView(bytes.buffer).getUint32(4, true),
      pack = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size))),
      offset = 8 + size;
    const buffers = pack.buffers.map(([at, n]) =>
      bytes.slice(offset + at, offset + at + n),
    );
    const types = {
      Float32Array,
      Uint32Array,
      Uint16Array,
      Uint8Array,
      Uint8ClampedArray,
      Int16Array,
      Int32Array,
    };
    function unpack(x) {
      if (!x || typeof x !== "object") return x;
      if (x.$native) {
        if (x.$native === "File") return null;
        const Type = types[x.$native];
        return new Type(
          buffers[x.buffer].buffer,
          x.offset,
          x.length / Type.BYTES_PER_ELEMENT,
        );
      }
      if (Array.isArray(x)) return x.map(unpack);
      return Object.fromEntries(
        Object.entries(x).map(([k, v]) => [k, unpack(v)]),
      );
    }
    const parts = unpack(pack.scene.parts),
      textureCache = new Map();
    for (const part of parts) {
      // Detailed models replace their distant LODs in this bounded neighborhood.
      if (/^lod/i.test(part.name)) continue;
      const textures = new Map(
        part.textures.map((t) => {
          const key = t.sourceDictionary + ":" + t.name;
          if (!textureCache.has(key)) textureCache.set(key, makeTexture(t));
          return [t.name.toLowerCase(), textureCache.get(key)];
        }),
      );
      const geometries = part.model.geometries.map((g) => {
        const geo = geometry(g.positions, g.indices);
        if (g.uvs[0])
          geo.setAttribute("uv", new T.BufferAttribute(g.uvs[0], 2));
        if (g.colors) {
          const colors = new Float32Array((g.colors.length / 4) * 3);
          for (let i = 0; i < g.colors.length / 4; i++)
            for (let k = 0; k < 3; k++)
              colors[i * 3 + k] = g.colors[i * 4 + k] / 255;
          geo.setAttribute("color", new T.BufferAttribute(colors, 3));
        }
        let start = 0,
          material = g.materialIds[0];
        for (let i = 1; i <= g.materialIds.length; i++)
          if (i === g.materialIds.length || g.materialIds[i] !== material) {
            geo.addGroup(start * 3, (i - start) * 3, material);
            start = i;
            material = g.materialIds[i];
          }
        const materials = g.materials.map((m) =>
          visuals.shadeWorld(track(
            new T.MeshBasicMaterial({
              map: textures.get(m.texture?.toLowerCase()) || null,
              color: new T.Color(
                m.color[0] / 255,
                m.color[1] / 255,
                m.color[2] / 255,
              ),
              vertexColors: !!g.colors,
              side: T.DoubleSide,
              alphaTest: 0.38,
              opacity: m.color[3] / 255,
              transparent: m.color[3] < 255,
            }),
          )),
        );
        return { geo, materials };
      });
      for (const p of part.placements) {
        const group = new T.Group();
        group.matrix.copy(placement(p));
        group.matrixAutoUpdate = false;
        native.add(group);
        const frames = part.model.frames.map((f) => {
          const n = new T.Object3D();
          n.matrix.copy(nativeMatrix(f));
          n.matrixAutoUpdate = false;
          return n;
        });
        part.model.frames.forEach((f, i) =>
          (f.parent >= 0 ? frames[f.parent] : group).add(frames[i]),
        );
        for (const a of part.model.atomics) {
          if (!(a.flags & 4)) continue;
          const { geo, materials } = geometries[a.geometry];
          frames[a.frame].add(new T.Mesh(geo, materials));
        }
        const col = part.collision;
        if (!col) continue;
        const cg = new T.Group();
        cg.matrix.copy(group.matrix);
        cg.matrixAutoUpdate = false;
        collision.add(cg);
        if (col.mesh?.positions.length) {
          const indices = new Uint32Array(col.mesh.indices.length * 2);
          indices.set(col.mesh.indices);
          for (let j = 0; j < col.mesh.indices.length; j += 3)
            indices.set(
              [
                col.mesh.indices[j],
                col.mesh.indices[j + 2],
                col.mesh.indices[j + 1],
              ],
              col.mesh.indices.length + j,
            );
          cg.add(new T.Mesh(geometry(col.mesh.positions, indices)));
        }
        for (const b of col.boxes) {
          const min = new T.Vector3(...b.min),
            max = new T.Vector3(...b.max),
            dim = max.clone().sub(min);
          const mesh = new T.Mesh(
            track(new T.BoxGeometry(dim.x, dim.y, dim.z)),
          );
          mesh.position.copy(min.add(max).multiplyScalar(0.5));
          cg.add(mesh);
        }
        for (const s of col.spheres) {
          const mesh = new T.Mesh(track(new T.SphereGeometry(s.radius, 8, 6)));
          mesh.position.set(...s.center);
          cg.add(mesh);
        }
      }
    }
    await addParkedGreenwood(T, JSON.parse(new TextDecoder().decode(carBytes)), native, collision, track, base, controller.signal);
    if (signal.aborted) return;
    collision.rotation.x = -Math.PI / 2;
    collision.updateMatrixWorld(true);
    tree.fromGraphNode(collision);
    loading(0.92, "Getting CJ ready");
    const cj = JSON.parse(new TextDecoder().decode(cjBytes)),
      gear = JSON.parse(new TextDecoder().decode(gearBytes)),
      character = new T.Group(),
      body = new T.Group();
    body.rotation.x = -Math.PI / 2;
    character.add(body);
    scene.add(character);
    Object.assign(cj.clips, gear.clips);
    const bones = cj.frames.map((f, i) => {
      const b = new T.Bone();
      b.name = "cj" + i;
      nativeMatrix(f).decompose(b.position, b.quaternion, b.scale);
      return b;
    });
    cj.frames.forEach((f, i) =>
      (f.parent >= 0 ? bones[f.parent] : body).add(bones[i]),
    );
    body.updateMatrixWorld(true);
    const ids = new Map(cj.frames.map((f, i) => [f.id, i]));
    const ordered = cj.bones.map((b) => bones[ids.get(b.id)]);
    // Each body piece shares CJ's own skeleton and bind pose.
    const inverse = cj.inverses.map((a) =>
      new T.Matrix4().fromArray(a).multiply(body.matrixWorld.clone().invert()),
    );
    const skeleton = new T.Skeleton(ordered, inverse);
    track(skeleton);
    const loader = new T.TextureLoader();
    for (const m of cj.meshes) {
      const geo = geometry(
        new Float32Array(m.positions),
        new Uint16Array(m.indices),
      );
      geo.setAttribute("uv", new T.Float32BufferAttribute(m.uv, 2));
      geo.setAttribute(
        "skinIndex",
        new T.Uint16BufferAttribute(m.skinIndices, 4),
      );
      geo.setAttribute(
        "skinWeight",
        new T.Float32BufferAttribute(m.skinWeights, 4),
      );
      const texture = await loader.loadAsync(
        new URL("../game/world/" + m.texture + ".webp", base).href,
      );
      if (signal.aborted) {
        texture.dispose();
        return;
      }
      track(texture);
      texture.colorSpace = T.SRGBColorSpace;
      texture.flipY = false;
      texture.anisotropy = anisotropy;
      geo.computeVertexNormals();
      const mesh = new T.SkinnedMesh(
        geo,
        track(new T.MeshLambertMaterial({ map: texture, side: T.DoubleSide })),
      );
      body.add(mesh);
      body.updateMatrixWorld(true);
      mesh.bind(skeleton, body.matrixWorld);
      mesh.frustumCulled = false;
    }
    const jetpack = new T.Group();
    // RenderJetPack uses hierarchy matrix 3, the Spine1 frame in CJ's rig.
    jetpack.position.set(0.1, 0.08, 0);
    jetpack.rotation.y = Math.PI / 2;
    ordered[3].add(jetpack);
    const gearFrames = gear.frames.map((frame) => {
      const object = new T.Group();
      nativeMatrix(frame).decompose(object.position, object.quaternion, object.scale);
      return object;
    });
    gear.frames.forEach((frame, i) => (frame.parent >= 0 ? gearFrames[frame.parent] : jetpack).add(gearFrames[i]));
    const gearTexture = await loader.loadAsync(new URL("../game/world/jetpack.webp", base).href);
    if (signal.aborted) { gearTexture.dispose(); return; }
    track(gearTexture);
    gearTexture.colorSpace = T.SRGBColorSpace;
    gearTexture.flipY = false;
    gearTexture.anisotropy = anisotropy;
    const gearMaterial = track(new T.MeshLambertMaterial({ map: gearTexture, side: T.DoubleSide }));
    for (const mesh of gear.meshes) {
      const geo = geometry(new Float32Array(mesh.positions), new Uint16Array(mesh.indices));
      geo.setAttribute("uv", new T.Float32BufferAttribute(mesh.uv, 2));
      geo.computeVertexNormals();
      gearFrames[mesh.frame].add(new T.Mesh(geo, gearMaterial));
    }
    const flames = visuals.exhaust;
    jetpack.add(flames);
    let effects = window.GroveCheats.state;
    let touchThrustUntil = 0, wastedUntil = 0, landing = false;
    const jumpButton = world.querySelector("[data-game-jump]");
    const exitButton = world.querySelector("[data-game-exit]");
    const wastedBanner = world.querySelector("#gta-wasted");
    function syncEffects(event) {
      effects = event?.detail || window.GroveCheats.state;
      jetpack.visible = effects.jetpack;
      exitButton.hidden = !effects.jetpack;
      if (!effects.jetpack) landing = false;
      jumpButton.textContent = effects.jetpack ? "Up" : "Jump";
      jumpButton.setAttribute("aria-label", effects.jetpack ? "Ascend with jetpack" : "Jump");
      canvas.setAttribute("aria-label", effects.jetpack
        ? "Third-person Grove Street. WASD steers CJ, Space ascends, Shift descends, drag to look."
        : "Third-person Grove Street. WASD moves CJ, drag to look, Shift sprints, Space jumps.");
    }
    syncEffects();
    listen(window, "gta:stats", syncEffects);
    // CJ's shoulder helpers follow the upper arms with half their local X twist.
    // This is the player-body correction performed after animation in CPed.
    const shoulders = [
      [301, 22, 21],
      [302, 32, 31],
    ].map(([helper, arm, clavicle]) => ({
      helper: bones[ids.get(helper)],
      arm: bones[ids.get(arm)],
      clavicle: bones[ids.get(clavicle)],
    }));
    const armRotation = new T.Quaternion(),
      clavicleRotation = new T.Quaternion(),
      parentRotation = new T.Quaternion(),
      shoulderAngles = new T.Euler(0, 0, 0, "ZYX"),
      shoulderPosition = new T.Vector3();
    function updateShoulders() {
      body.updateMatrixWorld(true);
      for (const { helper, arm, clavicle } of shoulders) {
        arm.getWorldQuaternion(armRotation);
        clavicle.getWorldQuaternion(clavicleRotation);
        parentRotation.copy(clavicleRotation).invert();
        armRotation.premultiply(parentRotation);
        shoulderAngles.setFromQuaternion(armRotation, "ZYX");
        shoulderAngles.x *= 0.5;
        armRotation.setFromEuler(shoulderAngles).premultiply(clavicleRotation);
        helper.parent.getWorldQuaternion(parentRotation);
        helper.quaternion.copy(parentRotation.invert().multiply(armRotation));
        arm.getWorldPosition(shoulderPosition);
        helper.position.copy(helper.parent.worldToLocal(shoulderPosition));
        helper.updateMatrixWorld(true);
      }
    }
    const mixer = new T.AnimationMixer(body),
      actions = {};
    for (const [name, tracks] of Object.entries(cj.clips)) {
      const keys = [];
      for (const t of tracks) {
        const index = ids.get(t.id);
        if (index == null || !t.times.length) continue;
        const rotations = t.rotations.slice();
        for (let j = 0; j < rotations.length; j += 4) {
          const q = new T.Quaternion(...rotations.slice(j, j + 4)).normalize();
          q.toArray(rotations, j);
        }
        keys.push(
          new T.QuaternionKeyframeTrack(
            "cj" + index + ".quaternion",
            t.times,
            rotations,
          ),
        );
        if (t.translations.length) {
          const tr = t.translations.slice();
          for (let j = 0; j < tr.length; j += 3) {
            tr[j] = 0;
            tr[j + 1] = 0;
          }
          keys.push(
            new T.VectorKeyframeTrack("cj" + index + ".position", t.times, tr),
          );
        }
      }
      actions[name] = mixer.clipAction(new T.AnimationClip(name, -1, keys));
      if (name === "ko_shot_front") {
        actions[name].setLoop(T.LoopOnce, 1);
        actions[name].clampWhenFinished = true;
      }
    }
    let activeAction;
    function animate(name) {
      if (activeAction === name) return;
      const action = actions[name];
      if (!action) return;
      action.reset().fadeIn(0.16).play();
      if (activeAction) actions[activeAction].fadeOut(0.16);
      activeAction = name;
    }
    animate("idle_stance");
    mixer.update(0.16);
    updateShoulders();
    const shadow = new T.Mesh(
      track(new T.PlaneGeometry(1.35, 2.4)),
      track(
        new T.MeshBasicMaterial({
          map: visuals.pedestrian,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      ),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.rotation.z = -0.85;
    scene.add(shadow);
    // Capsule feet sit on the original collision surface. Five substeps prevent tunneling.
    const savedPose = window.__gtaWorldPose;
    const spawnPoint = new T.Vector3(0, 14, -12);
    const homeGround = tree.rayIntersect(new T.Ray(spawnPoint.clone().add(new T.Vector3(0, 0.5, 0)), new T.Vector3(0, -1, 0)));
    const respawnPoint = spawnPoint.clone();
    if (homeGround) respawnPoint.y = homeGround.position.y + 0.32;
    const spawn = new T.Vector3(
      savedPose?.x ?? spawnPoint.x,
      savedPose?.y ?? spawnPoint.y,
      savedPose?.z ?? spawnPoint.z,
    );
    const capsule = new Capsule(
        spawn.clone(),
        spawn.clone().add(new T.Vector3(0, 1.05, 0)),
        0.32,
      ),
      velocity = new T.Vector3();
    const spawnGround = tree.rayIntersect(
      new T.Ray(
        spawn.clone().add(new T.Vector3(0, 0.5, 0)),
        new T.Vector3(0, -1, 0),
      ),
    );
    if (spawnGround)
      capsule.translate(
        new T.Vector3(0, spawnGround.position.y + 0.32 - capsule.start.y, 0),
      );
    let fallPeak = capsule.start.y;
    const flightCeiling = (homeGround?.position.y ?? 12.34) + 18;
    const keys = new Set(),
      direction = new T.Vector3(),
      delta = new T.Vector3(),
      look = new T.Vector3(),
      desired = new T.Vector3();
    let insideSince = 0,
      grounded = false,
      yaw = savedPose?.yaw ?? 3.65,
      pitch = savedPose?.pitch ?? 0.08,
      heading = savedPose?.heading ?? 3.65,
      last = 0,
      drag = null,
      stick = null,
      near = null,
      entering = false,
      contentOpen = Boolean(document.getElementById("grove-panel")?.open),
      shotBlend = 0,
      shotTurn = 0,
      shotStarted = false,
      boundaryActive = false,
      autoEntryReady = !savedPose,
      introRemaining = window.__gtaWorldHintSeen ? 0 : 6,
      introWasVisible = introRemaining > 0,
      equipmentHintWas = "";
    let entryTimer;
    signal.addEventListener("abort", () => clearTimeout(entryTimer), {
      once: true,
    });
    const radar = world.querySelector(".gta-radar"),
      arrow = world.querySelector(".gta-radar-center"),
      north = world.querySelector(".gta-radar-north");
    const radarCanvas = document.createElement("canvas");
    radarCanvas.width = radarCanvas.height = 256;
    radarCanvas.className = "gta-radar-map";
    radar.querySelector(".gta-radar-face").append(radarCanvas);
    const radarContext = radarCanvas.getContext("2d"),
      mapImage = new Image();
    radarContext.imageSmoothingEnabled = true;
    radarContext.imageSmoothingQuality = "high";
    mapImage.src = new URL("../game/world/radar.webp", base).href;
    const blips = links.map((link) => link.querySelector("img"));
    const playground = { minX: -24, maxX: 24, minZ: -38, maxZ: 5.5 };
    const radius = 10, sideOffset = radius * Math.sqrt(3) / 2;
    const locations = {
      projects: [radius / 2, spawnPoint.z + sideOffset],
      experience: [-radius, spawnPoint.z],
      contact: [radius / 2, spawnPoint.z - sideOffset],
    };
    const markers = links.map((link) => {
      const [x, z] = locations[link.dataset.mission],
        hit = tree.rayIntersect(
          new T.Ray(new T.Vector3(x, 45, z), new T.Vector3(0, -1, 0)),
        );
      const y = hit ? hit.position.y : 12.34;
      link.dataset.worldX = x;
      link.dataset.worldY = y;
      link.dataset.worldZ = z;
      const group = new T.Group();
      group.position.set(x, y + 0.04, z);
      scene.add(group);
      const color = link.style.getPropertyValue("--marker").trim();
      const checkpointGeometry = track(new T.CylinderGeometry(1.15, 1.15, 2, 32, 1, true));
      const checkpointColors = [];
      const checkpointPositions = checkpointGeometry.getAttribute("position");
      for (let i = 0; i < checkpointPositions.count; i++)
        checkpointColors.push(1, 1, 1, (1 - (checkpointPositions.getY(i) + 1) / 2) * 0.85);
      checkpointGeometry.setAttribute("color", new T.Float32BufferAttribute(checkpointColors, 4));
      const cylinder = new T.Mesh(
        checkpointGeometry,
        track(
          new T.MeshBasicMaterial({
            color,
            vertexColors: true,
            transparent: true,
            opacity: 0.2,
            side: T.DoubleSide,
            depthWrite: false,
          }),
        ),
      );
      cylinder.position.y = 1;
      group.add(cylinder);
      const ring = new T.Mesh(
        track(new T.RingGeometry(0.95, 1.16, 40)),
        track(
          new T.MeshBasicMaterial({
            color,
            side: T.DoubleSide,
            transparent: true,
            opacity: 0.8,
          }),
        ),
      );
      ring.rotation.x = -Math.PI / 2;
      group.add(ring);
      const cone = new T.Mesh(
        track(new T.ConeGeometry(0.25, 0.6, 4)),
        track(new T.MeshBasicMaterial({ color })),
      );
      cone.rotation.z = Math.PI;
      cone.position.y = 3;
      group.add(cone);
      return { link, group, cone, cylinder };
    });
    let hudBounds = [];
    function measureHud() {
      hudBounds = [".gta-help", ".gta-game-hud", ".gta-world-footer"].map((s) =>
        world.querySelector(s).getBoundingClientRect(),
      );
    }
    function resize() {
      const w = world.clientWidth,
        h = world.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      measureHud();
      if (contentOpen) {
        updateCamera(0);
        visuals.update(0, camera, false, false);
        renderer.render(scene, camera);
      }
    }
    const hudObserver = new ResizeObserver(measureHud);
    hudObserver.observe(world.querySelector(".gta-help"));
    hudObserver.observe(world.querySelector(".gta-game-hud"));
    signal.addEventListener("abort", () => hudObserver.disconnect(), { once: true });
    function clear() {
      keys.clear();
      stick = null;
      drag = null;
      velocity.x = velocity.z = 0;
      touchThrustUntil = 0;
      landing = false;
      flames.visible = false;
      world
        .querySelector(".gta-touch-stick")
        .style.setProperty("--stick-x", "0px");
      world
        .querySelector(".gta-touch-stick")
        .style.setProperty("--stick-y", "0px");
    }
    listen(window, "gta:cheat", clear);
    function exitJetpack() {
      if (!effects.jetpack || !grounded || effects.health <= 0) return;
      clear();
      window.GroveCheats.removeJetpack();
      if (document.activeElement === exitButton) world.closest("main").focus({ preventScroll: true });
    }
    function explore() {
      if (!world.classList.contains("is-exploring"))
        world.dispatchEvent(new Event("gta:exploring"));
    }
    function savePose() {
      window.__gtaWorldPose = {
        x: capsule.start.x,
        y: capsule.start.y,
        z: capsule.start.z,
        yaw,
        pitch,
        heading,
        distance,
      };
    }
    function go() {
      if (near && !entering) {
        entering = true;
        autoEntryReady = false;
        savePose();
        clear();
        near.link.click();
        entryTimer = setTimeout(() => (entering = false), 1500);
      }
    }
    function gameKey(e) {
      if (
        world.hidden ||
        effects.health <= 0 ||
        world.closest("[inert]") ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.closest("input,textarea,button,select,a,.gta-arrival-copy")
      )
        return;
      const k = e.key.toLowerCase();
      if (effects.jetpack && (k === "f" || k === "enter")) {
        e.preventDefault();
        if (!e.repeat) exitJetpack();
        return;
      }
      if (
        [
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "shift",
          "alt",
          " ",
        ].includes(k)
      ) {
        e.preventDefault();
        if (k !== "shift" && k !== "alt") explore();
        if (effects.jetpack && k === " ") landing = false;
        keys.add(k);
      }
      if (e.code === "Space" && grounded && !e.repeat && !effects.jetpack) {
        velocity.y = effects.superJump ? 19 : 6;
        grounded = false;
      }
      if (e.key === "Enter" && !e.repeat) {
        e.preventDefault();
        go();
      }
    }
    listen(document, "keydown", gameKey);
    listen(document, "keyup", (e) => keys.delete(e.key.toLowerCase()));
    listen(window, "blur", clear);
    listen(document, "visibilitychange", () => {
      clear();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(briefingRaf);
      if (!document.hidden && !world.hidden && contentOpen) startBriefingShot(false);
      if (!document.hidden && !world.hidden && !contentOpen) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    });
    listen(window, "resize", resize);
    listen(canvas, "pointerdown", (e) => {
      if (e.button !== 0 || effects.health <= 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY };
      document.querySelector("main").focus({ preventScroll: true });
    });
    listen(canvas, "pointermove", (e) => {
      if (!drag) return;
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 2) explore();
      yaw -= (e.clientX - drag.x) * 0.006;
      pitch = Math.max(
        -0.2,
        Math.min(0.8, pitch + (e.clientY - drag.y) * 0.004),
      );
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
    listen(canvas, "pointerup", () => (drag = null));
    listen(canvas, "pointercancel", () => (drag = null));
    listen(
      canvas,
      "wheel",
      (e) => {
        e.preventDefault();
        distance = Math.max(3, Math.min(6, distance + e.deltaY * 0.005));
      },
      { passive: false },
    );
    const touch = world.querySelector(".gta-touch-stick");
    listen(touch, "pointerdown", (e) => {
      if (effects.health <= 0) return;
      touch.setPointerCapture(e.pointerId);
      const r = touch.getBoundingClientRect();
      stick = {
        ox: r.left + r.width / 2,
        oy: r.top + r.height / 2,
        x: 0,
        y: 0,
      };
    });
    listen(touch, "pointermove", (e) => {
      if (!stick) return;
      stick.x = Math.max(-1, Math.min(1, (e.clientX - stick.ox) / 35));
      stick.y = Math.max(-1, Math.min(1, (e.clientY - stick.oy) / 35));
      if (Math.hypot(stick.x, stick.y) > 0.12) explore();
      touch.style.setProperty("--stick-x", stick.x * 25 + "px");
      touch.style.setProperty("--stick-y", stick.y * 25 + "px");
    });
    const release = () => {
      stick = null;
      touch.style.setProperty("--stick-x", "0px");
      touch.style.setProperty("--stick-y", "0px");
    };
    listen(touch, "pointerup", release);
    listen(touch, "pointercancel", release);
    listen(jumpButton, "click", () => {
      if (effects.health <= 0) return;
      explore();
      if (effects.jetpack) { landing = false; touchThrustUntil = performance.now() + 500; return; }
      if (grounded) {
        velocity.y = effects.superJump ? 19 : 6;
        grounded = false;
      }
    });
    listen(exitButton, "click", () => {
      if (!effects.jetpack || effects.health <= 0) return;
      if (grounded) exitJetpack();
      else { landing = true; touchThrustUntil = 0; keys.delete(" "); }
    });
    listen(prompt, "click", go);
    listen(world, "gta:transition", () => {
      if (!world.hidden) savePose();
      clear();
    });
    listen(world, "gta:mode", (event) => {
      const wasContentOpen = contentOpen;
      contentOpen = event.detail.mode === "content";
      markers.forEach((marker) => { marker.group.visible = !contentOpen; });
      if (wasContentOpen && !contentOpen) {
        cancelAnimationFrame(briefingRaf);
        shotStarted = false;
        if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
          shotBlend = 0;
          camera.userData.started = false;
          camera.clearViewOffset();
          updateCamera(0);
        }
        insideSince = 0;
        autoEntryReady = !near;
      }
      clear();
      if (!world.hidden) resize();
      if (world.hidden || contentOpen) {
        cancelAnimationFrame(raf);
        if (!world.hidden && contentOpen) startBriefingShot(!wasContentOpen);
      }
      else {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    });
    let distance = savedPose?.distance ?? 5.2;
    function startBriefingShot(animateShot) {
      cancelAnimationFrame(briefingRaf);
      if (!shotStarted) {
        const target = capsule.start.clone().add(new T.Vector3(0, 1.05, 0));
        let bestAngle = yaw, bestRoom = -1;
        for (const angle of [heading + Math.PI - 0.55, heading + Math.PI + 0.55, heading + Math.PI / 2, heading - Math.PI / 2]) {
          const ray = new T.Vector3(Math.sin(angle), 0.3, Math.cos(angle)).normalize();
          const hit = tree.rayIntersect(new T.Ray(target, ray));
          const room = Math.min(3.2, hit ? hit.distance - 0.25 : 3.2);
          if (room > bestRoom) { bestRoom = room; bestAngle = angle; }
          if (room >= 3.15) break;
        }
        shotTurn = Math.atan2(Math.sin(bestAngle - yaw), Math.cos(bestAngle - yaw));
        shotStarted = true;
      }
      animate(effects.health === 0 ? "ko_shot_front" : effects.jetpack ? "jetpack_idle" : "idle_stance");
      mixer.update(0.18);
      updateShoulders();
      canvas.dataset.animation = activeAction;
      const initialBlend = shotBlend;
      const started = performance.now();
      const duration = animateShot && !matchMedia("(prefers-reduced-motion:reduce)").matches ? 650 : 0;
      function frame(now) {
        if (disposed || signal.aborted || !contentOpen || world.hidden || document.hidden) return;
        const t = duration ? Math.min(1, (now - started) / duration) : 1;
        shotBlend = initialBlend + (1 - initialBlend) * (1 - Math.pow(1 - t, 3));
        updateCamera(0);
        visuals.update(0, camera, false, false);
        renderer.render(scene, camera);
        if (t < 1) briefingRaf = requestAnimationFrame(frame);
      }
      frame(started);
    }
    function updateCamera(dt) {
      // Camera follows position independently of heading, just like third-person controls.
      look.copy(capsule.start);
      look.y += 0.9 + shotBlend * 0.15;
      const angle = yaw + shotTurn * shotBlend;
      const cameraDistance = distance + (3.2 - distance) * shotBlend;
      const cameraPitch = pitch + (0.12 - pitch) * shotBlend;
      desired
        .set(
          Math.sin(angle) * Math.cos(cameraPitch) * cameraDistance,
          Math.sin(cameraPitch) * cameraDistance + 0.65,
          Math.cos(angle) * Math.cos(cameraPitch) * cameraDistance,
        )
        .add(look);
      const raydir = desired.clone().sub(look),
        length = raydir.length();
      const wall = tree.rayIntersect(new T.Ray(look, raydir.normalize()));
      if (wall && wall.distance < length)
        desired
          .copy(look)
          .addScaledVector(raydir, Math.max(0.6, wall.distance - 0.25));
      if (!camera.userData.started || shotBlend > 0.001) {
        camera.position.copy(desired);
        camera.userData.started = true;
      } else camera.position.lerp(desired, 1 - Math.exp(-12 * dt));
      camera.lookAt(look);
      const w = world.clientWidth, h = world.clientHeight;
      if (shotBlend > 0.001 && w > 1100 && h > 0)
        camera.setViewOffset(w, h, w * 0.2 * shotBlend, 0, w, h);
      else if (camera.view?.enabled) camera.clearViewOffset();
    }
    function loop(now) {
      if (disposed || document.hidden || world.hidden || contentOpen) return;
      const elapsedSeconds = (now - (last || now)) / 1000;
      const realDt = Math.min(elapsedSeconds, 0.04);
      const dt = realDt * (effects.health > 0 ? effects.timeScale : 1);
      last = now;
      if (wastedUntil && now >= wastedUntil) {
        wastedUntil = 0;
        window.GroveCheats.respawn();
        capsule.start.copy(respawnPoint);
        capsule.end.copy(respawnPoint).add(new T.Vector3(0, 1.05, 0));
        velocity.set(0, 0, 0);
        fallPeak = respawnPoint.y;
        yaw = heading = 3.65;
        camera.userData.started = false;
        wastedBanner.hidden = true;
        world.classList.remove("is-wasted");
        autoEntryReady = true;
      }
      shotBlend *= Math.exp(-realDt * 9);
      if (shotBlend < 0.001) shotBlend = 0;
      if (!world.inert) {
        window.__gtaWorldHintSeen = true;
        introRemaining = Math.max(0, introRemaining - realDt);
        visuals.setTime(window.GroveCheats.advanceTime(elapsedSeconds * (effects.health > 0 ? effects.timeScale : 1)));
      }
      const introVisible = introRemaining > 0;
      const x =
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
        (keys.has("a") || keys.has("arrowleft") ? 1 : 0) +
        (stick?.x || 0);
      const z =
        (keys.has("s") || keys.has("arrowdown") ? 1 : 0) -
        (keys.has("w") || keys.has("arrowup") ? 1 : 0) +
        (stick?.y || 0);
      const moving = Math.hypot(x, z) > 0.12,
        speed = effects.jetpack ? 4.5 : keys.has("shift") ? 7.1 : keys.has("alt") ? 1.65 : 3.7;
      direction.set(x, 0, z);
      if (moving)
        direction.normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, yaw);
      velocity.x = direction.x * speed;
      velocity.z = direction.z * speed;
      if (moving) {
        const target = Math.atan2(-direction.x, -direction.z);
        heading +=
          Math.atan2(Math.sin(target - heading), Math.cos(target - heading)) *
          Math.min(1, dt * 14);
      }
      if (moving && grounded && velocity.y <= 0) {
        const probe = new T.Vector3(
          capsule.start.x + direction.x * 0.42,
          capsule.start.y + 0.18,
          capsule.start.z + direction.z * 0.42,
        );
        const step = tree.rayIntersect(
          new T.Ray(probe, new T.Vector3(0, -1, 0)),
        );
        if (step) {
          const rise = step.position.y - (capsule.start.y - 0.32);
          if (rise > 0.025 && rise < 0.65)
            capsule.translate(new T.Vector3(0, rise + 0.01, 0));
        }
      }
      const wasGrounded = grounded;
      const flying = effects.jetpack && effects.health > 0;
      const thrusting = flying && (keys.has(" ") || now < touchThrustUntil);
      if (flying) velocity.y = thrusting ? 5 : keys.has("shift") || landing ? -5 : -1.2;
      grounded = false;
      for (let step = 0; step < 5; step++) {
        if (!flying) velocity.y -= (18 * dt) / 5;
        delta.copy(velocity).multiplyScalar(dt / 5);
        capsule.translate(delta);
        const contact = tree.capsuleIntersect(capsule);
        if (contact) {
          if (contact.normal.y > 0.45) {
            grounded = true;
            velocity.y = Math.max(0, velocity.y);
          } else
            velocity.addScaledVector(
              contact.normal,
              -contact.normal.dot(velocity),
            );
          capsule.translate(contact.normal.multiplyScalar(contact.depth));
        }
      }
      if (
        capsule.start.y < 0 ||
        Math.hypot(capsule.start.x, capsule.start.z) > 55
      ) {
        capsule.start.copy(respawnPoint);
        capsule.end.copy(respawnPoint).add(new T.Vector3(0, 1.05, 0));
        velocity.set(0, 0, 0);
        fallPeak = respawnPoint.y;
      }
      if (flying && capsule.start.y > flightCeiling) {
        capsule.translate(new T.Vector3(0, flightCeiling - capsule.start.y, 0));
        velocity.y = 0;
      }
      // Keep CJ in the cul-de-sac without resetting him or changing the camera.
      const boundX = Math.max(
        playground.minX,
        Math.min(playground.maxX, capsule.start.x),
      );
      const boundZ = Math.max(
        playground.minZ,
        Math.min(playground.maxZ, capsule.start.z),
      );
      const atBoundary =
        boundX !== capsule.start.x || boundZ !== capsule.start.z;
      if (atBoundary) {
        capsule.translate(
          new T.Vector3(boundX - capsule.start.x, 0, boundZ - capsule.start.z),
        );
      }
      const ground = tree.rayIntersect(
        new T.Ray(capsule.start, new T.Vector3(0, -1, 0)),
      );
      if (ground && ground.distance <= 0.39 && velocity.y <= 0) {
        const lift = ground.position.y + 0.32 - capsule.start.y;
        capsule.translate(new T.Vector3(0, lift, 0));
        velocity.y = 0;
        grounded = true;
      }
      if (flying) fallPeak = capsule.start.y;
      else if (grounded) {
        const drop = fallPeak - capsule.start.y;
        if (!wasGrounded && drop > 3) window.GroveCheats.damage((drop - 3) * 12);
        fallPeak = capsule.start.y;
      } else fallPeak = Math.max(fallPeak, capsule.start.y);
      if (grounded) landing = false;
      if (effects.jetpack) {
        const label = grounded ? "Exit" : "Land";
        if (exitButton.textContent !== label) {
          exitButton.textContent = label;
          exitButton.setAttribute("aria-label", grounded ? "Remove jetpack" : "Land with jetpack");
        }
      }
      if (effects.health === 0 && !wastedUntil) {
        wastedUntil = now + 1800;
        clear();
        wastedBanner.hidden = false;
        world.classList.add("is-wasted");
      }
      character.position.copy(capsule.start).add(new T.Vector3(0, 0.72, 0));
      character.rotation.y = heading;
      shadow.visible = !!ground;
      if (ground) {
        shadow.position.set(
          capsule.start.x - 0.3,
          ground.position.y + 0.015,
          capsule.start.z - 0.3,
        );
        shadow.material.opacity = Math.max(
          0.12,
          0.8 - (capsule.start.y - ground.position.y) * 0.3,
        );
      }
      animate(
        effects.health === 0
          ? "ko_shot_front"
          : effects.jetpack
            ? "jetpack_idle"
            : !grounded
          ? "jump_glide"
          : moving
            ? keys.has("shift")
              ? "sprint_civi"
              : keys.has("alt")
                ? "walk_player"
                : "run_player"
            : "idle_stance",
      );
      mixer.update(dt);
      updateShoulders();
      updateCamera(dt);
      visuals.update(dt, camera, effects.jetpack && effects.health > 0, thrusting);
      let closest = null,
        best = 3;
      const projected = new T.Vector3();
      const head = character.position.clone().add(new T.Vector3(0, 1, 0)).project(camera);
      const feet = character.position.clone().add(new T.Vector3(0, -1.1, 0)).project(camera);
      const cjLeft = (head.x * 0.5 + 0.5) * world.clientWidth - 48;
      const cjRight = cjLeft + 96;
      const cjTop = (-head.y * 0.5 + 0.5) * world.clientHeight;
      const cjBottom = (-feet.y * 0.5 + 0.5) * world.clientHeight;
      markers.forEach((m) => {
        m.cone.position.y = 3 + Math.sin(now * 0.003) * 0.15;
        m.cone.rotation.y = now * 0.001;
        const d = Math.hypot(
          capsule.start.x - m.group.position.x,
          capsule.start.z - m.group.position.z,
        );
        if (d < best) {
          best = d;
          closest = m;
        }
        let visible = false;
        // A phone's arrival copy can cover the high label. Keep its lower
        // alternative attached to the same marker, clear of the HUD.
        for (const height of [3.8, 1.4, 0.8]) {
          projected.copy(m.group.position);
          projected.y += height;
          projected.project(camera);
          const px = (projected.x * 0.5 + 0.5) * world.clientWidth,
            py = (-projected.y * 0.5 + 0.5) * world.clientHeight;
          const clearHud = hudBounds.every(
            (r) =>
              px + 70 < r.left ||
              px - 70 > r.right ||
              py < r.top - 10 ||
              py - 28 > r.bottom,
          );
          visible =
            clearHud &&
            (px + 70 < cjLeft || px - 70 > cjRight || py < cjTop - 10 || py - 28 > cjBottom) &&
            projected.z > -1 &&
            projected.z < 1 &&
            Math.abs(projected.x) < 0.9 &&
            Math.abs(projected.y) < 0.65;
          if (visible) break;
        }
        m.link.classList.toggle("is-in-view", visible);
        m.link.style.left = (projected.x * 0.5 + 0.5) * 100 + "%";
        m.link.style.top = (-projected.y * 0.5 + 0.5) * 100 + "%";
        m.cylinder.material.opacity = d < 3 ? 0.4 : 0.18;
      });
      const equipmentHint = !effects.jetpack ? "" : coarse
        ? grounded ? "Tap Exit to remove the jetpack." : "Tap Up to rise. Land to get off."
        : grounded ? "Press F to remove the jetpack." : "Space to rise. Shift to land.";
      if (
        closest !== near ||
        atBoundary !== boundaryActive ||
        introVisible !== introWasVisible ||
        equipmentHint !== equipmentHintWas
      ) {
        equipmentHintWas = equipmentHint;
        boundaryActive = atBoundary;
        introWasVisible = introVisible;
        insideSince = 0;
        near = closest;
        prompt.hidden = !near;
        prompt.textContent = near ? "Open " + near.link.dataset.title : "";
        hint.textContent = equipmentHint || (near
          ? near.link.dataset.note
          : atBoundary
            ? "End of Grove Street"
            : introVisible
              ? defaultHint
              : "");
        links.forEach((a) => a.classList.toggle("is-near", a === near?.link));
      }
      // Returning to a checkpoint must not reopen its page until CJ steps away.
      if (!autoEntryReady && (!near || best > 1.6)) autoEntryReady = true;
      if (
        autoEntryReady &&
        near &&
        best < 1.05 &&
        grounded &&
        Math.abs(capsule.start.y - 0.32 - near.group.position.y) < 1.2
      ) {
        if (!insideSince) insideSince = now;
        if (effects.health > 0 && (effects.timeScale > 1 || now - insideSince > 80)) go();
      } else insideSince = 0;
      if (mapImage.complete && mapImage.naturalWidth) {
        const span = coarse ? 16 : 24,
          radarMeters = span * 6000 / 1536,
          cx = ((5495 + capsule.start.x) / 6000) * 1536 - 1359,
          cy = ((4687 + capsule.start.z) / 6000) * 1536 - 1149;
        radarContext.clearRect(0, 0, 256, 256);
        radarContext.save();
        radarContext.translate(128, 128);
        radarContext.rotate(yaw);
        radarContext.drawImage(
          mapImage,
          cx - span / 2,
          cy - span / 2,
          span,
          span,
          -128,
          -128,
          256,
          256,
        );
        radarContext.restore();
        const cos = Math.cos(yaw), sin = Math.sin(yaw);
        markers.forEach((m, i) => {
          const dx = ((m.group.position.x - capsule.start.x) / radarMeters) * 256,
            dz = ((m.group.position.z - capsule.start.z) / radarMeters) * 256,
            x = 128 + dx * cos - dz * sin,
            y = 128 + dx * sin + dz * cos;
          radarContext.drawImage(blips[i], x - 12, y - 12, 24, 24);
        });
      }
      arrow.style.transform = "translate(-50%,-50%) rotate(" + ((yaw - heading) * 180) / Math.PI + "deg)";
      north.style.left = 50 + Math.sin(yaw) * 50 + "%";
      north.style.top = 50 - Math.cos(yaw) * 50 + "%";
      canvas.dataset.x = capsule.start.x.toFixed(2);
      canvas.dataset.y = capsule.start.y.toFixed(2);
      canvas.dataset.z = capsule.start.z.toFixed(2);
      canvas.dataset.animation = activeAction;
      canvas.dataset.camera = yaw.toFixed(2);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    }
    // A panel can open while assets load. Seed a valid frozen frame before
    // handing readiness to the page, even when no gameplay loop will run yet.
    character.position.copy(capsule.start).add(new T.Vector3(0, 0.72, 0));
    character.rotation.y = heading;
    shadow.visible = Boolean(spawnGround);
    if (spawnGround) {
      shadow.position.set(capsule.start.x - 0.3, spawnGround.position.y + 0.015, capsule.start.z - 0.3);
      shadow.material.opacity = 0.7;
    }
    updateCamera(0);
    visuals.setTime(window.GroveCheats.state.gameMinutes);
    visuals.update(0, camera, false, false);
    world.classList.add("is-3d");
    canvas.dataset.ready = "true";
    resize();
    prompt.hidden = true;
    hint.textContent = introRemaining > 0 ? defaultHint : "";
    world.dispatchEvent(
      new CustomEvent("gta:ready", { detail: { available: true } }),
    );
    cancelAnimationFrame(raf);
    if (!world.hidden && !contentOpen) raf = requestAnimationFrame(loop);
    else if (!world.hidden && contentOpen) startBriefingShot(false);
  } catch (error) {
    if (signal.aborted) return;
    dispose();
    console.error("Grove Street could not start", error);
    prompt.hidden = true;
    hint.textContent = "Choose a page.";
    canvas.hidden = true;
    world.dispatchEvent(
      new CustomEvent("gta:ready", { detail: { available: false } }),
    );
  }
}
