import * as THREE from 'three';

let seed = 7;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
function range(a, b) { return a + rnd() * (b - a); }

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function speckle(ctx, w, h, count, colors, rMin, rMax, alpha = 1) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * range(0.4, 1);
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * h, range(rMin, rMax), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function watermelonSkin() {
  const [c, ctx] = canvas(1024, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#3d8a35');
  g.addColorStop(0.5, '#55a044');
  g.addColorStop(1, '#2f7a30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const stripes = 15;
  for (let s = 0; s < stripes; s++) {
    const cx = (s + 0.5) * (1024 / stripes);
    ctx.fillStyle = s % 2 ? '#1d5b22' : '#246b27';
    ctx.beginPath();
    for (let y = 0; y <= 512; y += 8) {
      const wave = Math.sin(y * 0.035 + s * 2.1) * 9 + Math.sin(y * 0.09 + s) * 4;
      const wdt = 15 + Math.sin(y * 0.02 + s) * 6;
      const x = cx + wave - wdt;
      if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let y = 512; y >= 0; y -= 8) {
      const wave = Math.sin(y * 0.035 + s * 2.1) * 9 + Math.sin(y * 0.09 + s) * 4;
      const wdt = 15 + Math.sin(y * 0.02 + s) * 6;
      ctx.lineTo(cx + wave + wdt, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  speckle(ctx, 1024, 512, 2600, ['#6db457', '#1c4d20', '#8fca6d'], 0.5, 1.6, 0.25);
  return texture(c);
}

function drawSeeds(ctx, cx, cy, radius, count, rMin, rMax, color, hl) {
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius * range(rMin, rMax);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2 + range(-0.3, 0.3));
    const w = range(3.4, 5.2);
    const h = w * range(1.5, 1.9);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.ellipse(-w * 0.25, -h * 0.3, w * 0.35, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function watermelonFlesh() {
  const [c, ctx] = canvas(512);
  const cx = 256, cy = 256;
  ctx.fillStyle = '#2c6e2b';
  ctx.fillRect(0, 0, 512, 512);
  const rings = [
    [252, '#2c6e2b'], [244, '#5f9c3f'], [236, '#d8ecc0'], [224, '#f6f2df'],
  ];
  for (const [r, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 222);
  g.addColorStop(0, '#ff7a68');
  g.addColorStop(0.35, '#f94f45');
  g.addColorStop(0.8, '#e5342f');
  g.addColorStop(1, '#f2705f');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 222, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 218;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,160,140,0.20)' : 'rgba(160,20,20,0.15)';
    ctx.lineWidth = range(1, 3);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * 8 + range(-6, 6), y + Math.sin(a) * 8 + range(-6, 6), x + Math.cos(a) * 18, y + Math.sin(a) * 18);
    ctx.stroke();
  }
  drawSeeds(ctx, cx, cy, 222, 46, 0.3, 0.85, '#22150f', '#6b4a38');
  drawSeeds(ctx, cx, cy, 222, 14, 0.1, 0.3, '#f3e6c8', '#fff8e6');
  return texture(c);
}

function citrusSkin(base, dark, light) {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  speckle(ctx, 512, 512, 5200, [dark, light, base], 0.8, 2.6, 0.55);
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = range(1.2, 2.8);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(60,30,0,0.13)';
    ctx.beginPath(); ctx.arc(x + r * 0.4, y + r * 0.5, r * 0.6, 0, Math.PI * 2); ctx.fill();
  }
  return texture(c);
}

function citrusFlesh(rind, pith, juiceA, juiceB, vesicle) {
  const [c, ctx] = canvas(512);
  const cx = 256, cy = 256;
  ctx.fillStyle = rind;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = rind;
  ctx.beginPath(); ctx.arc(cx, cy, 252, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pith;
  ctx.beginPath(); ctx.arc(cx, cy, 240, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(cx, cy, 5, cx, cy, 226);
  g.addColorStop(0, juiceA);
  g.addColorStop(1, juiceB);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 226, 0, Math.PI * 2); ctx.fill();
  const segments = 10;
  for (let s = 0; s < segments; s++) {
    const a0 = (s / segments) * Math.PI * 2;
    const a1 = ((s + 1) / segments) * Math.PI * 2;
    ctx.strokeStyle = pith;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a0) * 12, cy + Math.sin(a0) * 12);
    ctx.lineTo(cx + Math.cos(a0) * 226, cy + Math.sin(a0) * 226);
    ctx.stroke();
    for (let i = 0; i < 130; i++) {
      const a = range(a0 + 0.035, a1 - 0.035);
      const r = range(22, 218);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + Math.PI / 2 + range(-0.25, 0.25));
      ctx.fillStyle = rnd() > 0.45 ? vesicle : juiceA;
      ctx.globalAlpha = range(0.35, 0.85);
      ctx.beginPath();
      ctx.ellipse(0, 0, range(2, 4), range(5, 11), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = pith;
  ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
  return texture(c);
}

function appleSkin() {
  const [c, ctx] = canvas(512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#a82420');
  g.addColorStop(0.3, '#e03a2c');
  g.addColorStop(0.65, '#f05534');
  g.addColorStop(1, '#f2b04a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) {
    const x = rnd() * 512;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,160,100,0.10)' : 'rgba(140,20,15,0.12)';
    ctx.lineWidth = range(2, 7);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + range(-25, 25), 170, x + range(-25, 25), 340, x + range(-15, 15), 512);
    ctx.stroke();
  }
  speckle(ctx, 512, 512, 500, ['#ffd9a0', '#ffefc4'], 0.6, 1.6, 0.5);
  return texture(c);
}

function appleFlesh() {
  const [c, ctx] = canvas(512);
  const cx = 256, cy = 256;
  ctx.fillStyle = '#c9342a';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#e8583c';
  ctx.beginPath(); ctx.arc(cx, cy, 250, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 244);
  g.addColorStop(0, '#efe3bd');
  g.addColorStop(0.35, '#f7efcf');
  g.addColorStop(0.85, '#fbf6e2');
  g.addColorStop(1, '#f2e6c4');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 242, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 500; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 235;
    ctx.strokeStyle = 'rgba(210,190,140,0.18)';
    ctx.lineWidth = range(0.8, 2);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(214,182,120,0.55)';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(0, 42, 17, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  drawSeeds(ctx, cx, cy, 60, 6, 0.5, 1, '#4a2a14', '#8a5a30');
  return texture(c);
}

function kiwiSkin() {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(0, 0, 512, 512);
  speckle(ctx, 512, 512, 3000, ['#8f6d42', '#63472a', '#9c7c50'], 1, 3, 0.5);
  for (let i = 0; i < 6000; i++) {
    const x = rnd() * 512, y = rnd() * 512;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(210,180,130,0.5)' : 'rgba(70,48,25,0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + range(-4, 4), y + range(-4, 4)); ctx.stroke();
  }
  return texture(c);
}

function kiwiFlesh() {
  const [c, ctx] = canvas(512);
  const cx = 256, cy = 256;
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#a08350';
  ctx.beginPath(); ctx.arc(cx, cy, 250, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 244);
  g.addColorStop(0, '#e8ecc8');
  g.addColorStop(0.2, '#cfe3a0');
  g.addColorStop(0.45, '#8fc452');
  g.addColorStop(0.85, '#5f9c32');
  g.addColorStop(1, '#7db04a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 242, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 150; i++) {
    const a = (i / 150) * Math.PI * 2;
    ctx.strokeStyle = i % 2 ? 'rgba(230,245,190,0.35)' : 'rgba(60,110,30,0.28)';
    ctx.lineWidth = range(1, 2.5);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2f0d8';
  ctx.beginPath(); ctx.ellipse(cx, cy, 26, 36, 0.3, 0, Math.PI * 2); ctx.fill();
  drawSeeds(ctx, cx, cy, 100, 34, 0.75, 1.15, '#1d1a12', '#4c4432');
  return texture(c);
}

function dragonSkin() {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = '#d92e68';
  ctx.fillRect(0, 0, 512, 512);
  speckle(ctx, 512, 512, 1600, ['#e84a7d', '#c22056', '#f06a92'], 2, 6, 0.4);
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 512, y = rnd() * 512;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * Math.PI * 2);
    ctx.fillStyle = '#8fbf4a';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -14, 44, -6); ctx.quadraticCurveTo(20, 6, 0, 0);
    ctx.fill();
    ctx.fillStyle = '#d9e58a';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(16, -8, 34, -5); ctx.quadraticCurveTo(16, 2, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  return texture(c);
}

function dragonFlesh() {
  const [c, ctx] = canvas(512);
  const cx = 256, cy = 256;
  ctx.fillStyle = '#c92458';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#ef6d92';
  ctx.beginPath(); ctx.arc(cx, cy, 250, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 238);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.8, '#f6f3ee');
  g.addColorStop(1, '#f3d9dd');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 236, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 228;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * Math.PI);
    ctx.fillStyle = '#191512';
    ctx.beginPath(); ctx.ellipse(0, 0, range(1.2, 2), range(1.8, 2.8), 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return texture(c);
}

export function createTextures() {
  return {
    watermelon: { skin: watermelonSkin(), flesh: watermelonFlesh(), juice: '#f4433a', name: '西瓜' },
    orange: {
      skin: citrusSkin('#f28c1a', '#d9740c', '#ffb340'),
      flesh: citrusFlesh('#ef8a18', '#fff3dc', '#ffb838', '#f28c14', '#ffd778'),
      juice: '#ffa01e', name: '甜橙',
    },
    lemon: {
      skin: citrusSkin('#f2d21e', '#d3b30e', '#fff06a'),
      flesh: citrusFlesh('#e8cc1a', '#fffbe8', '#f7ec8a', '#e8d64a', '#fff8b8'),
      juice: '#f5e34a', name: '柠檬',
    },
    apple: { skin: appleSkin(), flesh: appleFlesh(), juice: '#eed98a', name: '红苹果' },
    kiwi: { skin: kiwiSkin(), flesh: kiwiFlesh(), juice: '#8fc452', name: '猕猴桃' },
    dragonfruit: { skin: dragonSkin(), flesh: dragonFlesh(), juice: '#f2eee6', name: '火龙果' },
  };
}

export function woodTexture(base = '#6b4a2e', dark = '#4a3018') {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const y = rnd() * 512;
    ctx.strokeStyle = rnd() > 0.4 ? dark : 'rgba(230,190,140,0.25)';
    ctx.globalAlpha = range(0.15, 0.5);
    ctx.lineWidth = range(1, 5);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + range(-14, 14), 340, y + range(-14, 14), 512, y + range(-8, 8));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function shojiTexture() {
  const [c, ctx] = canvas(512);
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 380);
  g.addColorStop(0, '#ffe9bd');
  g.addColorStop(1, '#d9b98a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#4a3320';
  for (let i = 0; i <= 4; i++) ctx.fillRect(i * 127, 0, 10, 512);
  for (let i = 0; i <= 5; i++) ctx.fillRect(0, i * 102, 512, 8);
  ctx.strokeStyle = '#33230f';
  ctx.lineWidth = 24;
  ctx.strokeRect(0, 0, 512, 512);
  return texture(c);
}

export function scrollTexture() {
  const [c, ctx] = canvas(256, 512);
  ctx.fillStyle = '#efe6cf';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#7a2a1a';
  ctx.fillRect(0, 0, 256, 36);
  ctx.fillRect(0, 476, 256, 36);
  ctx.fillStyle = '#1d1a16';
  ctx.font = '900 120px "KaiTi", "STKaiti", serif';
  ctx.textAlign = 'center';
  ctx.fillText('忍', 128, 200);
  ctx.fillText('道', 128, 360);
  return texture(c);
}
