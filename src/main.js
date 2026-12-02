import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { buildWorld } from './world.js';
import { createTextures } from './textures.js';
import { FRUIT_DEFS, createFruit, createBomb, createHalves } from './fruits.js';
import { JuiceParticles, ScreenSplatter, BladeTrail, createKatana } from './effects.js';
import { SoundEngine } from './audio.js';

const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.05, 60);
camera.position.set(0, 1.55, 0);
const rig = new THREE.Group();
rig.position.set(0, 0, 3.6);
rig.add(camera);
scene.add(rig);
camera.lookAt(0, 1.45, 0);

buildWorld(scene);
const textures = createTextures();
const particles = new JuiceParticles(scene);
const splatter = new ScreenSplatter(camera);
const sound = new SoundEngine();

const ui = {
  hud: document.getElementById('hud'),
  menu: document.getElementById('menu'),
  gameover: document.getElementById('gameover'),
  score: document.getElementById('score'),
  best: document.getElementById('best'),
  lives: document.getElementById('lives'),
  combo: document.getElementById('combo'),
  finalScore: document.getElementById('final-score'),
  overTitle: document.getElementById('over-title'),
  newRecord: document.getElementById('new-record'),
};

const boardCanvas = document.createElement('canvas');
boardCanvas.width = 768;
boardCanvas.height = 320;
const boardCtx = boardCanvas.getContext('2d');
const boardTexture = new THREE.CanvasTexture(boardCanvas);
boardTexture.colorSpace = THREE.SRGBColorSpace;
const board = new THREE.Mesh(
  new THREE.PlaneGeometry(2.3, 0.96),
  new THREE.MeshBasicMaterial({ map: boardTexture, transparent: true })
);
board.position.set(0, 3.75, -0.6);
scene.add(board);

let state = 'menu';
let score = 0;
let lives = 3;
let best = Number(localStorage.getItem('vr-fruit-ninja-best') || 0);
let elapsed = 0;
let spawnTimer = 0.8;
let comboChain = 0;
let lastSliceTime = -10;
let shake = 0;
let overTimer = 0;
let overReason = '';
const GRAVITY = 5.5;
const fruits = [];
const halves = [];
const fruitKeys = Object.keys(FRUIT_DEFS);

function drawBoard() {
  const ctx = boardCtx;
  ctx.clearRect(0, 0, 768, 320);
  ctx.fillStyle = 'rgba(28,14,10,0.92)';
  ctx.fillRect(0, 0, 768, 320);
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 754, 306);
  ctx.textAlign = 'center';
  if (state === 'over') {
    ctx.fillStyle = '#ff7a5a';
    ctx.font = '900 74px "Microsoft YaHei", sans-serif';
    ctx.fillText(overReason, 384, 120);
    ctx.fillStyle = '#ffe27a';
    ctx.font = '900 60px sans-serif';
    ctx.fillText(`得分 ${score}`, 384, 210);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '34px "Microsoft YaHei", sans-serif';
    ctx.fillText(renderer.xr.isPresenting ? '即将重新开局…' : '点击按钮再来一局', 384, 272);
  } else {
    ctx.fillStyle = '#ffe27a';
    ctx.font = '900 96px sans-serif';
    ctx.fillText(String(score), 200, 150);
    ctx.fillStyle = '#c9d6ea';
    ctx.font = '32px "Microsoft YaHei", sans-serif';
    ctx.fillText(`最高 ${best}`, 200, 215);
    ctx.fillStyle = '#ff5a4a';
    ctx.font = '64px sans-serif';
    ctx.fillText('♥'.repeat(Math.max(lives, 0)) || '—', 540, 140);
    ctx.fillStyle = '#c9d6ea';
    ctx.font = '32px "Microsoft YaHei", sans-serif';
    ctx.fillText('生命', 540, 215);
    if (state === 'menu') {
      ctx.fillStyle = '#ffb63d';
      ctx.font = '40px "Microsoft YaHei", sans-serif';
      ctx.fillText('挥刀切水果，小心炸弹！', 384, 285);
    }
  }
  boardTexture.needsUpdate = true;
}

function updateHud() {
  ui.score.textContent = score;
  ui.best.textContent = `最高分 ${best}`;
  ui.lives.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const d = document.createElement('div');
    d.className = 'life' + (i < lives ? '' : ' lost');
    ui.lives.appendChild(d);
  }
  drawBoard();
}

function showCombo(n) {
  ui.combo.textContent = `${n} 连击！ +${n}`;
  ui.combo.classList.remove('pop');
  void ui.combo.offsetWidth;
  ui.combo.classList.add('pop');
  sound.combo(n);
}

const vrButton = VRButton.createButton(renderer);
vrButton.style.cssText += ';border-radius:999px;padding:12px 40px;font-size:16px;background:rgba(20,30,50,.8);color:#9fd0ff;border:1px solid #3a5a8a;cursor:pointer;';
document.getElementById('vr-slot').appendChild(vrButton);

const controllers = [];
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i);
  const katana = createKatana();
  ctrl.add(katana);
  rig.add(ctrl);
  controllers.push({
    ctrl,
    trail: new BladeTrail(scene),
    prevTip: new THREE.Vector3(),
    prevSpeed: 0,
    hasPrev: false,
  });
}

renderer.xr.addEventListener('sessionstart', () => {
  sound.ensure();
  startGame();
});
renderer.xr.addEventListener('sessionend', () => {
  state = 'menu';
  clearEntities();
  ui.menu.classList.remove('hidden');
  ui.gameover.classList.add('hidden');
  ui.hud.classList.add('hidden');
  drawBoard();
});

const swipeCanvas = document.createElement('canvas');
swipeCanvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;';
document.body.appendChild(swipeCanvas);
const swipeCtx = swipeCanvas.getContext('2d');
function resizeSwipe() {
  swipeCanvas.width = window.innerWidth;
  swipeCanvas.height = window.innerHeight;
}
resizeSwipe();

let swinging = false;
const swipePoints = [];
let lastWhoosh = 0;

renderer.domElement.addEventListener('pointerdown', e => {
  if (e.button !== 0 || state !== 'playing' || renderer.xr.isPresenting) return;
  swinging = true;
  swipePoints.length = 0;
  swipePoints.push({ x: e.clientX, y: e.clientY, t: performance.now() });
});
window.addEventListener('pointerup', () => { swinging = false; });
renderer.domElement.addEventListener('pointermove', e => {
  if (!swinging || state !== 'playing') return;
  const now = performance.now();
  const prev = swipePoints[swipePoints.length - 1];
  swipePoints.push({ x: e.clientX, y: e.clientY, t: now });
  if (!prev) return;
  const dx = e.clientX - prev.x;
  const dy = e.clientY - prev.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const speed = dist / Math.max(now - prev.t, 1) * 1000;
  if (speed > 1400 && now - lastWhoosh > 260) {
    sound.whoosh(speed / 1500);
    lastWhoosh = now;
  }
  sliceBySegment(prev, { x: e.clientX, y: e.clientY }, dx, dy);
});

function drawSwipe() {
  swipeCtx.clearRect(0, 0, swipeCanvas.width, swipeCanvas.height);
  const now = performance.now();
  while (swipePoints.length && now - swipePoints[0].t > 130) swipePoints.shift();
  if (swipePoints.length < 2) return;
  swipeCtx.lineCap = 'round';
  swipeCtx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < swipePoints.length; i++) {
      const p0 = swipePoints[i - 1];
      const p1 = swipePoints[i];
      const fade = (1 - (now - p1.t) / 130) * (i / swipePoints.length);
      swipeCtx.strokeStyle = pass === 0 ? `rgba(110,190,255,${fade * 0.5})` : `rgba(255,255,255,${fade * 0.95})`;
      swipeCtx.lineWidth = pass === 0 ? 22 * fade + 4 : 5 * fade + 1;
      swipeCtx.shadowColor = '#6ec4ff';
      swipeCtx.shadowBlur = pass === 0 ? 24 : 8;
      swipeCtx.beginPath();
      swipeCtx.moveTo(p0.x, p0.y);
      swipeCtx.lineTo(p1.x, p1.y);
      swipeCtx.stroke();
    }
  }
  swipeCtx.shadowBlur = 0;
}

const camWorldPos = new THREE.Vector3();
const camWorldQuat = new THREE.Quaternion();

function screenRadius(center, radius) {
  const dist = camWorldPos.distanceTo(center);
  return radius * (window.innerHeight / 2) / (Math.max(dist, 0.1) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
}

function pointSegmentDistance(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - x0) * dx + (py - y0) * dy) / len2 : 0;
  t = THREE.MathUtils.clamp(t, 0, 1);
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}

function sliceBySegment(p0, p1, dx, dy) {
  const h = window.innerHeight, w = window.innerWidth;
  for (let i = fruits.length - 1; i >= 0; i--) {
    const f = fruits[i];
    const center = f.mesh.getWorldPosition(new THREE.Vector3());
    const ndc = center.clone().project(camera);
    if (ndc.z > 1 || ndc.z < -1) continue;
    const sx = (ndc.x * 0.5 + 0.5) * w;
    const sy = (-ndc.y * 0.5 + 0.5) * h;
    const r = screenRadius(center, f.hitRadius) * 1.1;
    if (pointSegmentDistance(sx, sy, p0.x, p0.y, p1.x, p1.y) > r) continue;
    const dir = new THREE.Vector3(dx, -dy, 0).normalize().applyQuaternion(camWorldQuat);
    const view = camera.getWorldDirection(new THREE.Vector3());
    const normal = new THREE.Vector3().crossVectors(dir, view).normalize();
    if (normal.lengthSq() < 0.1) continue;
    sliceFruit(f, normal);
  }
}

function sliceFruit(f, normal) {
  const center = f.mesh.getWorldPosition(new THREE.Vector3());
  if (f.isBomb) {
    removeFruit(f);
    explode(center);
    return;
  }
  removeFruit(f);
  const cutHalves = createHalves(f, normal, textures);
  for (const { root, sign } of cutHalves) {
    scene.add(root);
    const vel = f.vel.clone()
      .addScaledVector(normal, sign * (0.9 + Math.random() * 0.7))
      .add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.9, (Math.random() - 0.5) * 0.4));
    halves.push({
      root,
      vel,
      angVel: new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6),
    });
  }
  const power = f.def.radius / 0.24;
  particles.burst(center, normal, textures[f.type].juice, Math.floor(100 * power + 40), Math.min(power, 1.6));
  splatter.add(center, textures[f.type].juice);
  sound.slice();
  score += 1;
  const now = elapsed;
  comboChain = now - lastSliceTime < 0.45 ? comboChain + 1 : 1;
  lastSliceTime = now;
  if (comboChain >= 3) {
    score += comboChain;
    showCombo(comboChain);
  }
  updateHud();
}

function explode(center) {
  particles.burst(center, new THREE.Vector3(0, 1, 0), '#ff9a2a', 260, 2.2);
  particles.burst(center, new THREE.Vector3(0, 1, 0), '#ff4a1a', 160, 1.6);
  particles.burst(center, new THREE.Vector3(0, 1, 0), '#3a3a42', 90, 1.2);
  sound.explosion();
  if (!renderer.xr.isPresenting) shake = 1;
  gameOver('切到炸弹！');
}

function removeFruit(f) {
  const idx = fruits.indexOf(f);
  if (idx >= 0) fruits.splice(idx, 1);
  scene.remove(f.mesh);
}

function clearEntities() {
  for (const f of [...fruits]) removeFruit(f);
  for (const h of halves) scene.remove(h.root);
  halves.length = 0;
  particles.count = 0;
  particles.geometry.setDrawRange(0, 0);
  splatter.splats.length = 0;
  for (const c of controllers) c.trail.clear();
}

function startGame() {
  clearEntities();
  score = 0;
  lives = 3;
  elapsed = 0;
  spawnTimer = 0.7;
  comboChain = 0;
  lastSliceTime = -10;
  shake = 0;
  state = 'playing';
  ui.menu.classList.add('hidden');
  ui.gameover.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  updateHud();
}

function gameOver(reason) {
  if (state !== 'playing') return;
  state = 'over';
  overReason = reason;
  overTimer = 0;
  swinging = false;
  const isRecord = score > best;
  if (isRecord) {
    best = score;
    localStorage.setItem('vr-fruit-ninja-best', String(best));
  }
  ui.finalScore.textContent = score;
  ui.overTitle.textContent = reason;
  ui.newRecord.classList.toggle('hidden', !isRecord);
  updateHud();
  if (!renderer.xr.isPresenting) {
    setTimeout(() => { if (state === 'over') ui.gameover.classList.remove('hidden'); }, reason === '切到炸弹！' ? 900 : 300);
  }
}

document.getElementById('start-btn').addEventListener('click', () => {
  sound.ensure();
  startGame();
});
document.getElementById('restart-btn').addEventListener('click', () => {
  sound.ensure();
  startGame();
});

function spawnWave() {
  const maxCount = Math.min(2 + Math.floor(elapsed / 18), 5);
  const count = 1 + Math.floor(Math.random() * maxCount);
  let bombSpawned = false;
  for (let i = 0; i < count; i++) {
    const bombChance = Math.min(0.07 + elapsed * 0.0012, 0.16);
    const isBomb = !bombSpawned && elapsed > 8 && Math.random() < bombChance;
    let f;
    if (isBomb) {
      f = createBomb();
      f.hitRadius = 0.26;
      bombSpawned = true;
    } else {
      const type = fruitKeys[Math.floor(Math.random() * fruitKeys.length)];
      f = createFruit(type, textures);
      f.hitRadius = f.def.radius * Math.max(f.def.scale.x, f.def.scale.y, f.def.scale.z);
    }
    const x = (Math.random() - 0.5) * 3.4;
    const z = -0.4 + Math.random() * 0.9;
    f.mesh.position.set(x, 0.05, z);
    const peak = 2 + Math.random() * 1.3;
    f.vel = new THREE.Vector3(-x * 0.45 + (Math.random() - 0.5) * 0.6, Math.sqrt(2 * GRAVITY * peak), (Math.random() - 0.5) * 0.3);
    f.angVel = new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    f.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    scene.add(f.mesh);
    fruits.push(f);
  }
}

function updateEntities(dt) {
  for (let i = fruits.length - 1; i >= 0; i--) {
    const f = fruits[i];
    f.vel.y -= GRAVITY * dt;
    f.mesh.position.addScaledVector(f.vel, dt);
    f.mesh.rotation.x += f.angVel.x * dt;
    f.mesh.rotation.y += f.angVel.y * dt;
    f.mesh.rotation.z += f.angVel.z * dt;
    if (f.isBomb && f.spark) {
      const s = 0.8 + Math.sin(elapsed * 40) * 0.35;
      f.spark.scale.setScalar(s);
    }
    if (f.mesh.position.y < -0.3 && f.vel.y < 0) {
      const wasBomb = f.isBomb;
      removeFruit(f);
      if (!wasBomb && state === 'playing') {
        lives -= 1;
        sound.miss();
        updateHud();
        if (lives <= 0) gameOver('漏掉太多水果');
      }
    }
  }
  for (let i = halves.length - 1; i >= 0; i--) {
    const h = halves[i];
    h.vel.y -= GRAVITY * dt;
    h.root.position.addScaledVector(h.vel, dt);
    h.root.rotateX(h.angVel.x * dt);
    h.root.rotateY(h.angVel.y * dt);
    h.root.rotateZ(h.angVel.z * dt);
    if (h.root.position.y < -0.6) {
      scene.remove(h.root);
      halves.splice(i, 1);
    }
  }
}

const tipNow = new THREE.Vector3();
const baseNow = new THREE.Vector3();
const segPrev = new THREE.Vector3();

function updateVR(dt) {
  if (!renderer.xr.isPresenting) return;
  for (const c of controllers) {
    c.ctrl.updateMatrixWorld();
    tipNow.set(0, 0, -0.74).applyMatrix4(c.ctrl.matrixWorld);
    baseNow.set(0, 0, -0.2).applyMatrix4(c.ctrl.matrixWorld);
    if (!c.hasPrev) {
      c.prevTip.copy(tipNow);
      c.hasPrev = true;
      continue;
    }
    const speed = tipNow.distanceTo(c.prevTip) / Math.max(dt, 0.001);
    if (speed > 0.9) c.trail.add(baseNow, tipNow);
    if (speed > 2 && c.prevSpeed <= 2) sound.whoosh(speed / 4);
    if (state === 'playing' && speed > 1.4) {
      const velDir = tipNow.clone().sub(c.prevTip).normalize();
      const bladeDir = tipNow.clone().sub(baseNow).normalize();
      for (let i = fruits.length - 1; i >= 0; i--) {
        const f = fruits[i];
        const center = f.mesh.getWorldPosition(new THREE.Vector3());
        segPrev.copy(c.prevTip);
        const closest = new THREE.Line3(segPrev.clone(), tipNow.clone()).closestPointToPoint(center, true, new THREE.Vector3());
        if (closest.distanceTo(center) > f.hitRadius + 0.05) continue;
        const normal = new THREE.Vector3().crossVectors(velDir, bladeDir).normalize();
        if (normal.lengthSq() < 0.1) continue;
        sliceFruit(f, normal);
      }
    }
    c.prevTip.copy(tipNow);
    c.prevSpeed = speed;
    c.trail.update();
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  splatter.resize();
  resizeSwipe();
});

const clock = new THREE.Clock();
updateHud();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  camera.getWorldPosition(camWorldPos);
  camera.getWorldQuaternion(camWorldQuat);

  if (state === 'playing') {
    elapsed += dt;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnWave();
      spawnTimer = Math.max(0.65, 1.5 - elapsed * 0.012) * (0.75 + Math.random() * 0.5);
    }
  } else if (state === 'over' && renderer.xr.isPresenting) {
    overTimer += dt;
    if (overTimer > 4) startGame();
  }

  updateEntities(dt);
  updateVR(dt);
  particles.update(dt);
  splatter.update(dt);
  if (!renderer.xr.isPresenting) {
    for (const c of controllers) c.trail.update();
    if (shake > 0) {
      shake = Math.max(0, shake - dt * 1.2);
      camera.position.set((Math.random() - 0.5) * shake * 0.08, 1.55 + (Math.random() - 0.5) * shake * 0.08, (Math.random() - 0.5) * shake * 0.05);
    } else if (camera.position.lengthSq() > 0 && state !== 'menu') {
      camera.position.set(0, 1.55, 0);
    }
    drawSwipe();
  }
  renderer.render(scene, camera);
});
