import * as THREE from 'three';

export class JuiceParticles {
  constructor(scene, max = 4000) {
    this.max = max;
    this.count = 0;
    this.positions = new Float32Array(max * 3);
    this.colors = new Float32Array(max * 3);
    this.sizes = new Float32Array(max);
    this.lives = new Float32Array(max);
    this.velocities = new Float32Array(max * 3);
    this.decays = new Float32Array(max);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aLife', new THREE.BufferAttribute(this.lives, 1).setUsage(THREE.DynamicDrawUsage));
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aLife;
        varying vec3 vColor;
        varying float vLife;
        void main() {
          vColor = aColor;
          vLife = aLife;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (600.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vLife;
        void main() {
          if (vLife <= 0.0) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.32, d) * min(vLife * 2.0, 0.95);
          float highlight = smoothstep(0.2, 0.0, length(uv - vec2(-0.12, -0.12)));
          vec3 col = vColor + highlight * 0.45;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
    this.geometry.setDrawRange(0, 0);
  }

  burst(center, normal, colorHex, amount = 70, power = 1) {
    const color = new THREE.Color(colorHex);
    const n = normal.clone().normalize();
    const tangent = new THREE.Vector3(1, 0, 0);
    if (Math.abs(n.x) > 0.8) tangent.set(0, 1, 0);
    const t1 = new THREE.Vector3().crossVectors(n, tangent).normalize();
    const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
    for (let i = 0; i < amount; i++) {
      if (this.count >= this.max) break;
      const idx = this.count++;
      const angle = Math.random() * Math.PI * 2;
      const side = Math.random() > 0.5 ? 1 : -1;
      const speed = (1.2 + Math.random() * 3.2) * power;
      const dir = t1.clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(t2, Math.sin(angle))
        .multiplyScalar(0.75 + Math.random() * 0.5)
        .addScaledVector(n, side * (0.15 + Math.random() * 0.75))
        .normalize();
      const p3 = idx * 3;
      this.positions[p3] = center.x + dir.x * 0.05;
      this.positions[p3 + 1] = center.y + dir.y * 0.05;
      this.positions[p3 + 2] = center.z + dir.z * 0.05;
      this.velocities[p3] = dir.x * speed;
      this.velocities[p3 + 1] = dir.y * speed + 0.6;
      this.velocities[p3 + 2] = dir.z * speed;
      const shade = 0.75 + Math.random() * 0.4;
      this.colors[p3] = Math.min(color.r * shade, 1);
      this.colors[p3 + 1] = Math.min(color.g * shade, 1);
      this.colors[p3 + 2] = Math.min(color.b * shade, 1);
      this.sizes[idx] = Math.random() < 0.18 ? 0.12 + Math.random() * 0.1 : 0.03 + Math.random() * 0.05;
      this.lives[idx] = 1;
      this.decays[idx] = 1 / (0.9 + Math.random() * 0.8);
    }
  }

  update(dt) {
    const gravity = 7.5;
    for (let i = 0; i < this.count; i++) {
      const p3 = i * 3;
      this.velocities[p3 + 1] -= gravity * dt;
      this.positions[p3] += this.velocities[p3] * dt;
      this.positions[p3 + 1] += this.velocities[p3 + 1] * dt;
      this.positions[p3 + 2] += this.velocities[p3 + 2] * dt;
      this.lives[i] -= this.decays[i] * dt;
      if (this.lives[i] <= 0 || this.positions[p3 + 1] < 0.01) {
        const last = this.count - 1;
        if (i !== last) {
          const l3 = last * 3;
          for (let k = 0; k < 3; k++) {
            this.positions[p3 + k] = this.positions[l3 + k];
            this.velocities[p3 + k] = this.velocities[l3 + k];
            this.colors[p3 + k] = this.colors[l3 + k];
          }
          this.sizes[i] = this.sizes[last];
          this.lives[i] = this.lives[last];
          this.decays[i] = this.decays[last];
        }
        this.count--;
        i--;
      }
    }
    this.geometry.setDrawRange(0, this.count);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aLife.needsUpdate = true;
  }
}

export class ScreenSplatter {
  constructor(camera) {
    this.camera = camera;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 640;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.splats = [];
    this.distance = 0.16;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthTest: false, depthWrite: false })
    );
    this.mesh.position.z = -this.distance;
    this.mesh.renderOrder = 999;
    this.mesh.frustumCulled = false;
    camera.add(this.mesh);
    this.resize();
  }

  resize() {
    const h = 2 * this.distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.mesh.scale.set(h * this.camera.aspect, h, 1);
  }

  add(worldPos, colorHex) {
    const ndc = worldPos.clone().project(this.camera);
    const baseX = THREE.MathUtils.clamp((ndc.x * 0.5 + 0.5) * this.canvas.width, 80, this.canvas.width - 80);
    const baseY = THREE.MathUtils.clamp((-ndc.y * 0.5 + 0.5) * this.canvas.height, 80, this.canvas.height - 80);
    const color = new THREE.Color(colorHex);
    const css = `rgb(${(color.r * 255) | 0},${(color.g * 255) | 0},${(color.b * 255) | 0})`;
    const blobs = [];
    const n = 5 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      blobs.push({
        x: baseX + (Math.random() - 0.5) * 200,
        y: baseY + (Math.random() - 0.5) * 160,
        r: 8 + Math.random() * 34,
        drip: 20 + Math.random() * 110,
        w: 2 + Math.random() * 5,
      });
    }
    this.splats.push({ blobs, color: css, life: 1 });
    if (this.splats.length > 14) this.splats.shift();
  }

  update(dt) {
    if (!this.splats.length) {
      if (this.dirty) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.texture.needsUpdate = true;
        this.dirty = false;
      }
      return;
    }
    this.dirty = true;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const s of this.splats) {
      s.life -= dt * 0.35;
      this.ctx.globalAlpha = Math.min(s.life, 1) * 0.85;
      this.ctx.fillStyle = s.color;
      for (const b of s.blobs) {
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(b.x + b.r * 0.5, b.y - b.r * 0.4, b.r * 0.45, 0, Math.PI * 2);
        this.ctx.fill();
        const dripLen = b.drip * (1.2 - s.life);
        this.ctx.fillRect(b.x - b.w / 2, b.y, b.w, dripLen);
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y + dripLen, b.w * 0.9, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    this.ctx.globalAlpha = 1;
    this.splats = this.splats.filter(s => s.life > 0);
    this.texture.needsUpdate = true;
  }
}

export class BladeTrail {
  constructor(scene, color = '#bfe6ff') {
    this.max = 20;
    this.samples = [];
    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(this.max * 2 * 3);
    this.alphas = new Float32Array(this.max * 2);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage));
    const indices = [];
    for (let i = 0; i < this.max - 1; i++) {
      const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3;
      indices.push(a, b, c, b, d, c);
    }
    this.geometry.setIndex(indices);
    this.mesh = new THREE.Mesh(this.geometry, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(color) } },
      vertexShader: `
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() { gl_FragColor = vec4(uColor, vAlpha); }
      `,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;
    scene.add(this.mesh);
  }

  add(base, tip) {
    this.samples.push({ base: base.clone(), tip: tip.clone(), time: performance.now() });
    if (this.samples.length > this.max) this.samples.shift();
  }

  clear() { this.samples.length = 0; }

  update() {
    const now = performance.now();
    this.samples = this.samples.filter(s => now - s.time < 110);
    const n = this.samples.length;
    for (let i = 0; i < n; i++) {
      const s = this.samples[i];
      const alpha = (1 - (now - s.time) / 110) * 0.55 * (i / Math.max(n - 1, 1));
      this.positions.set([s.base.x, s.base.y, s.base.z], i * 6);
      this.positions.set([s.tip.x, s.tip.y, s.tip.z], i * 6 + 3);
      this.alphas[i * 2] = alpha * 0.15;
      this.alphas[i * 2 + 1] = alpha;
    }
    this.geometry.setDrawRange(0, n > 1 ? (n - 1) * 6 : 0);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
  }
}

export function createKatana() {
  const group = new THREE.Group();
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.016);
  bladeShape.lineTo(0.62, -0.012);
  bladeShape.quadraticCurveTo(0.72, -0.005, 0.74, 0.012);
  bladeShape.lineTo(0.7, 0.02);
  bladeShape.lineTo(0, 0.02);
  bladeShape.closePath();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bladeShape, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }),
    new THREE.MeshStandardMaterial({ color: '#dfe8f2', metalness: 0.95, roughness: 0.12, emissive: '#28303a', emissiveIntensity: 0.25 })
  );
  blade.rotation.y = -Math.PI / 2;
  blade.position.set(0.0025, 0, -0.06);
  group.add(blade);
  const guard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.008, 20),
    new THREE.MeshStandardMaterial({ color: '#8a6a2a', metalness: 0.85, roughness: 0.3 })
  );
  guard.position.z = -0.05;
  group.add(guard);
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.016, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: '#2a1a2e', roughness: 0.75 })
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.035;
  group.add(handle);
  for (let i = 0; i < 5; i++) {
    const wrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.015, 0.0035, 6, 14),
      new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 0.85 })
    );
    wrap.position.z = -0.02 + i * 0.026;
    group.add(wrap);
  }
  return group;
}
