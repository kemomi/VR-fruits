import * as THREE from 'three';

export const FRUIT_DEFS = {
  watermelon: { radius: 0.4, scale: new THREE.Vector3(1, 0.92, 1), roughness: 0.32, shape: 'melon' },
  orange: { radius: 0.24, scale: new THREE.Vector3(1, 0.96, 1), roughness: 0.55, shape: 'round' },
  lemon: { radius: 0.2, scale: new THREE.Vector3(0.82, 1.2, 0.82), roughness: 0.5, shape: 'lemon' },
  apple: { radius: 0.24, scale: new THREE.Vector3(1, 0.94, 1), roughness: 0.3, shape: 'apple' },
  kiwi: { radius: 0.18, scale: new THREE.Vector3(0.88, 1.12, 0.88), roughness: 0.9, shape: 'round' },
  dragonfruit: { radius: 0.26, scale: new THREE.Vector3(0.95, 1.08, 0.95), roughness: 0.45, shape: 'round' },
};

const geoCache = new Map();
const matCache = new Map();
const UP = new THREE.Vector3(0, 1, 0);

function shapeGeometry(shape, half) {
  const key = `${shape}:${half ? 'half' : 'full'}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const geo = half
    ? new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2)
    : new THREE.SphereGeometry(1, 48, 32);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ny = v.y;
    if (shape === 'apple') {
      const top = Math.pow(Math.abs(ny), 6);
      v.y -= Math.sign(ny) * top * 0.16;
      const waist = 1 + 0.06 * Math.cos(ny * Math.PI);
      v.x *= waist;
      v.z *= waist;
    } else if (shape === 'lemon') {
      const pinch = 1 - 0.42 * Math.pow(Math.abs(ny), 3.5);
      v.x *= pinch;
      v.z *= pinch;
      v.y += Math.sign(ny) * Math.pow(Math.abs(ny), 10) * 0.12;
    } else if (shape === 'melon') {
      v.z *= 1.06;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  geoCache.set(key, geo);
  return geo;
}

function materials(type, textures) {
  if (matCache.has(type)) return matCache.get(type);
  const def = FRUIT_DEFS[type];
  const tex = textures[type];
  const skin = new THREE.MeshStandardMaterial({
    map: tex.skin,
    bumpMap: tex.skin,
    bumpScale: 0.15,
    roughness: def.roughness,
    metalness: 0.02,
  });
  const flesh = new THREE.MeshStandardMaterial({
    map: tex.flesh,
    roughness: 0.28,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mats = { skin, flesh };
  matCache.set(type, mats);
  return mats;
}

export function createFruit(type, textures) {
  const def = FRUIT_DEFS[type];
  const mats = materials(type, textures);
  const mesh = new THREE.Mesh(shapeGeometry(def.shape, false), mats.skin);
  mesh.scale.copy(def.scale).multiplyScalar(def.radius);
  return { mesh, type, def, isBomb: false };
}

export function createBomb() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 32, 24),
    new THREE.MeshStandardMaterial({ color: '#181a20', roughness: 0.25, metalness: 0.65 })
  );
  group.add(body);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.07, 12),
    new THREE.MeshStandardMaterial({ color: '#3a3f4a', metalness: 0.8, roughness: 0.35 })
  );
  cap.position.y = 0.24;
  group.add(cap);
  const fuseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.26, 0),
    new THREE.Vector3(0.05, 0.36, 0.02),
    new THREE.Vector3(0.12, 0.4, 0),
  ]);
  const fuse = new THREE.Mesh(
    new THREE.TubeGeometry(fuseCurve, 8, 0.015, 6),
    new THREE.MeshStandardMaterial({ color: '#a8895a', roughness: 0.9 })
  );
  group.add(fuse);
  const spark = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#ffcf4a' })
  );
  spark.position.set(0.12, 0.4, 0);
  group.add(spark);
  const glow = new THREE.PointLight('#ff9a2a', 3, 1.6, 2);
  glow.position.copy(spark.position);
  group.add(glow);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.242, 0.012, 8, 40),
    new THREE.MeshStandardMaterial({ color: '#c22a1e', roughness: 0.4, metalness: 0.3, emissive: '#5a0d08' })
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  return { mesh: group, isBomb: true, radius: 0.26, spark };
}

export function createHalves(fruit, normalWorld, textures) {
  const { mesh, type, def } = fruit;
  const mats = materials(type, textures);
  const center = mesh.getWorldPosition(new THREE.Vector3());
  const quat = mesh.getWorldQuaternion(new THREE.Quaternion());
  const inv = quat.clone().invert();
  const halves = [];
  for (const sign of [1, -1]) {
    const nLocal = normalWorld.clone().multiplyScalar(sign).applyQuaternion(inv).normalize();
    const align = new THREE.Quaternion().setFromUnitVectors(UP, nLocal);
    const root = new THREE.Group();
    root.quaternion.multiplyQuaternions(quat, align);
    root.position.copy(center).addScaledVector(normalWorld, sign * 0.012);
    const inner = new THREE.Group();
    inner.scale.copy(mesh.scale);
    const shell = new THREE.Mesh(shapeGeometry(def.shape, true), mats.skin);
    inner.add(shell);
    const capGeo = new THREE.CircleGeometry(1, 56);
    if (def.shape === 'apple') {
      const p = capGeo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) * 1.06, p.getY(i) * 1.06);
    } else if (def.shape === 'melon') {
      const p = capGeo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 1.06);
    }
    const cap = new THREE.Mesh(capGeo, mats.flesh);
    cap.rotation.x = Math.PI / 2;
    cap.position.y = 0.0005;
    inner.add(cap);
    root.add(inner);
    halves.push({ root, sign });
  }
  return halves;
}
