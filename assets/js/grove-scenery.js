/* One original Greenwood, parked as scenery beside the Grove Street driveway. */
export async function addParkedGreenwood(T, data, native, collision, track, base, signal) {
  const names = [...new Set(data.meshes.flatMap(m => m.materials.map(v => v.texture)).filter(Boolean))];
  const loader = new T.TextureLoader();
  const textures = new Map(await Promise.all(names.map(async name => {
    const texture = await loader.loadAsync(new URL("../game/world/greenwood-" + name + ".webp", base).href);
    if (signal.aborted) { texture.dispose(); return [name, null]; }
    texture.colorSpace = T.SRGBColorSpace;
    texture.flipY = false;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    return [name, track(texture)];
  })));
  if (signal.aborted) return;
  const car = new T.Group();
  car.position.set(-1.5, 6, 13.06);
  car.rotation.z = 0.35;
  native.add(car);
  for (const mesh of data.meshes) {
    const geometry = track(new T.BufferGeometry());
    geometry.setAttribute("position", new T.Float32BufferAttribute(mesh.positions, 3));
    if (mesh.uv.length) geometry.setAttribute("uv", new T.Float32BufferAttribute(mesh.uv, 2));
    // Group the original triangles by material to avoid hundreds of draw calls.
    const indices = [];
    for (let material = 0; material < mesh.materials.length; material++) {
      const start = indices.length;
      mesh.materialIds.forEach((id, i) => {
        if (id === material) indices.push(...mesh.indices.slice(i * 3, i * 3 + 3));
      });
      geometry.addGroup(start, indices.length - start, material);
    }
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const materials = mesh.materials.map(({ texture, color: rgba }) => {
      const [r, g, b, alpha] = rgba;
      const paint = (r === 60 && g === 255 && b === 0) || (r === 255 && g === 0 && b === 175);
      const lamp = texture === "vehiclelights128";
      const color = paint ? "#314b38" : lamp ? "#aaaa94" : new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace);
      return track(new T.MeshPhongMaterial({ map: textures.get(texture) || null,
        color, side: T.DoubleSide, transparent: alpha < 255, opacity: alpha / 255,
        depthWrite: alpha === 255, shininess: paint ? 42 : 12, specular: "#423c30" }));
    });
    car.add(new T.Mesh(geometry, materials));
  }
  // A compact native-axis hull joins the existing collision tree before it builds.
  const hull = new T.Mesh(track(new T.BoxGeometry(2.15, 5.6, 1.45)), track(new T.MeshBasicMaterial()));
  hull.position.set(-1.5, 6, 13.12);
  hull.rotation.z = car.rotation.z;
  collision.add(hull);
  const shadowTexture = await loader.loadAsync(new URL("../game/world/shad_car.webp", base).href);
  if (signal.aborted) { shadowTexture.dispose(); return; }
  track(shadowTexture);
  const shadow = new T.Mesh(track(new T.PlaneGeometry(3.3, 6.6)), track(new T.MeshBasicMaterial({
    map: shadowTexture, transparent: true, opacity: 0.65, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1,
  })));
  shadow.position.set(-1.5, 6, 12.36);
  shadow.rotation.z = car.rotation.z;
  native.add(shadow);
}
