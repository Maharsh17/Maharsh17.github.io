/* Original San Andreas atmosphere and particle rasters, kept local and small. */
export async function createGroveVisuals(T, scene, track, base, signal, coarse) {
  const loader = new T.TextureLoader();
  const names = ["cloudmasked", "cloudhigh", "coronastar", "shad_ped"];
  const [loaded, cycle] = await Promise.all([Promise.all(names.map(async (name) => {
    const texture = await loader.loadAsync(new URL("../game/world/" + name + ".webp", base).href);
    if (signal.aborted) { texture.dispose(); return null; }
    texture.colorSpace = T.SRGBColorSpace;
    return track(texture);
  })), fetch(new URL("../data/timecyc.json", base), { signal }).then(response => {
    if (!response.ok) throw Error("Sky data " + response.status);
    return response.json();
  })]);
  if (signal.aborted) return null;
  const [gas, cloud, corona, pedestrian] = loaded;

  const keys = cycle.keys.map(key => ({ hour: key.hour,
    top: new T.Color(`rgb(${key.top.join(",")})`),
    bottom: new T.Color(`rgb(${key.bottom.join(",")})`),
  }));
  // The same native timecycle and active-play clock drive the world and HUD.
  const horizon = new T.Color("rgb(200,144,85)");
  scene.background = horizon;
  scene.fog = new T.Fog(horizon, 45, 80);
  const sky = new T.Mesh(track(new T.SphereGeometry(84, 24, 12)), track(new T.ShaderMaterial({
    uniforms: { top: { value: new T.Color("rgb(90,205,255)") }, bottom: { value: horizon } },
    vertexShader: `varying vec3 direction;
      void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 direction;
      void main() {
        float height = smoothstep(0.0, 0.75, normalize(direction).y);
        gl_FragColor = vec4(mix(bottom, top, height), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: T.BackSide, depthWrite: false,
  })));
  sky.renderOrder = -10;
  scene.add(sky);
  const skyDetails = new T.Group();
  skyDetails.renderOrder = -9;
  scene.add(skyDetails);
  const cloudMaterial = track(new T.SpriteMaterial({ map: cloud, color: "#ffe7c6", opacity: 0.24,
    transparent: true, depthWrite: false, fog: false }));
  // Fixed distant cloud banks. No new world streaming or per-frame textures.
  for (const [x, y, z, width, angle] of [
    [-48, 14, 45, 32, 0.15], [35, 19, 48, 38, -0.2],
    [54, 12, -36, 30, 0.3], [-37, 20, -48, 42, -0.12],
  ]) {
    const material = track(cloudMaterial.clone());
    material.rotation = angle;
    const bank = new T.Sprite(material);
    bank.position.set(x, y, z);
    bank.scale.set(width, width * 0.28, 1);
    bank.renderOrder = -9;
    skyDetails.add(bank);
  }
  const sun = new T.Sprite(track(new T.SpriteMaterial({ map: corona, color: "#ffe0a1",
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.8 })));
  sun.position.set(40, 17, 48);
  sun.scale.set(12, 12, 1);
  sun.renderOrder = -8;
  skyDetails.add(sun);
  // The buildings retain their baked native vertex shading. CJ gets soft daylight.
  const ambient = new T.HemisphereLight("#ffe8c8", "#707482", 1.8);
  scene.add(ambient);
  const sunlight = new T.DirectionalLight("#ffe2b8", 1.2);
  sunlight.position.copy(sun.position);
  scene.add(sunlight);

  const exhaust = new T.Group();
  const puffs = [], count = coarse ? 5 : 8;
  const hot = new T.Color("#ffff64"), cool = new T.Color("#00b4ff");
  for (const x of [-0.387, 0.387]) {
    for (let i = 0; i < count; i++) {
      const sprite = new T.Sprite(track(new T.SpriteMaterial({ map: gas,
        transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: true })));
      sprite.position.set(x, -0.229, 0.024612);
      exhaust.add(sprite);
      puffs.push({ sprite, x, phase: i / count });
    }
  }
  let elapsed = 0;
  const worldMaterials = [], worldTint = new T.Color();
  let lastMinute = -1;
  return {
    pedestrian, exhaust,
    shadeWorld(material) {
      worldMaterials.push({ material, baseColor: material.color.clone() });
      return material;
    },
    setTime(minutes) {
      if (Math.abs(minutes - lastMinute) < 0.05) return;
      lastMinute = minutes;
      const hour = minutes / 60;
      let next = keys.findIndex(key => key.hour > hour);
      if (next < 0) next = 0;
      const a = keys[(next + keys.length - 1) % keys.length], b = keys[next];
      const end = b.hour + (next === 0 ? 24 : 0);
      const t = (hour - a.hour) / (end - a.hour);
      sky.material.uniforms.top.value.copy(a.top).lerp(b.top, t);
      horizon.copy(a.bottom).lerp(b.bottom, t);
      scene.fog.color.copy(horizon);
      const angle = (hour - 6) / 12 * Math.PI;
      const daylight = T.MathUtils.clamp((Math.sin(angle) + 0.35) * 2, 0, 1);
      sun.visible = hour >= 5.5 && hour <= 19;
      sun.position.set(Math.cos(angle) * 40, Math.sin((hour - 5.5) / 13 * Math.PI) * 60, 48);
      sunlight.position.copy(sun.position);
      sunlight.intensity = daylight * 1.2;
      ambient.intensity = 0.5 + daylight * 1.3;
      cloudMaterial.opacity = 0.08 + daylight * 0.16;
      skyDetails.children.forEach(child => {
        if (child !== sun) child.material.opacity = cloudMaterial.opacity;
      });
      worldTint.setRGB(0.18 + daylight * 0.82, 0.22 + daylight * 0.78, 0.3 + daylight * 0.7);
      for (const { material, baseColor } of worldMaterials)
        material.color.copy(baseColor).multiply(worldTint);
    },
    update(dt, camera, enabled, thrusting) {
      sky.position.copy(camera.position);
      skyDetails.position.copy(camera.position);
      exhaust.visible = enabled;
      if (!enabled) return;
      elapsed += dt;
      const length = thrusting ? 0.9 : 0.4;
      for (const { sprite, x, phase } of puffs) {
        const age = (elapsed * 5 + phase) % 1;
        sprite.position.set(x + Math.sin(age * 15 + x) * 0.025 * age, -0.229, 0.024612 - age * length);
        const width = 0.08 + age * 0.18;
        sprite.scale.set(width, width * 1.35, 1);
        sprite.material.color.copy(hot).lerp(cool, Math.min(1, age * 4));
        sprite.material.opacity = (1 - age) * (thrusting ? 0.8 : 0.38);
        sprite.material.rotation = age * 2 + phase * 6;
      }
    },
  };
}
