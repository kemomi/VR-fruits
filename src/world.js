import * as THREE from 'three';
import { woodTexture, shojiTexture, scrollTexture } from './textures.js';

export function buildWorld(scene) {
  scene.background = new THREE.Color('#141a26');
  scene.fog = new THREE.Fog('#141a26', 9, 24);

  const hemi = new THREE.HemisphereLight('#cdd8ff', '#4a3a28', 1.35);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff1d6', 2.6);
  key.position.set(3, 7, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight('#ffffff', 1.35);
  fill.position.set(-1, 2.5, 7);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#7fa8ff', 0.9);
  rim.position.set(-4, 3, -5);
  scene.add(rim);
  const warm = new THREE.PointLight('#ffb45e', 18, 14, 2);
  warm.position.set(0, 3.4, -3.4);
  scene.add(warm);

  const wood = woodTexture();
  wood.repeat.set(6, 6);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ map: wood, roughness: 0.8, color: '#9c7c58' })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture('#4a3018', '#2c1a0a'), roughness: 0.7 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#2a3348', roughness: 0.95 });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), wallMat);
  backWall.position.set(0, 3.5, -5);
  scene.add(backWall);

  const shoji = shojiTexture();
  for (let i = -1; i <= 1; i++) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.8),
      new THREE.MeshStandardMaterial({ map: shoji, roughness: 0.9, emissive: '#ffca7a', emissiveIntensity: 0.35, emissiveMap: shoji })
    );
    panel.position.set(i * 3.1, 2.6, -4.93);
    scene.add(panel);
  }

  const scroll = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.8),
    new THREE.MeshStandardMaterial({ map: scrollTexture(), roughness: 0.9 })
  );
  scroll.position.set(0, 2.5, -4.86);
  scene.add(scroll);

  for (const x of [-6.4, -4.65, 4.65, 6.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7, 0.32), darkWood);
    pillar.position.set(x, 3.5, -4.8);
    scene.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(18, 0.45, 0.5), darkWood);
  beam.position.set(0, 4.5, -4.75);
  scene.add(beam);

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 7), wallMat);
    wall.position.set(side * 8, 3.5, 2);
    wall.rotation.y = -side * Math.PI / 2;
    scene.add(wall);
  }

  const bambooMat = new THREE.MeshStandardMaterial({ color: '#4d7a3a', roughness: 0.6 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#5f9440', roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const x = -7.5 + i * 2.5;
    if (Math.abs(x) < 5) continue;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.5, 8), bambooMat);
    stalk.position.set(x, 2.75, -4.4);
    scene.add(stalk);
    for (let j = 0; j < 4; j++) {
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.16), leafMat);
      leaf.position.set(x + (j % 2 ? 0.35 : -0.35), 3.4 + j * 0.5, -4.3);
      leaf.rotation.set(0.3, j, j % 2 ? 0.5 : -0.5);
      scene.add(leaf);
    }
  }
}
