import * as THREE from 'three';

const imageCache = new Map();
export function loadImage(url) {
  if (imageCache.has(url)) return imageCache.get(url);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
  imageCache.set(url, p);
  return p;
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function grain(ctx, w, h, amount = 0.05) {
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - .5) * 255 * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(data, 0, 0);
}

function hashNoise(w, h, scale = 1) {
  const [c, ctx] = canvas(w, h);
  const data = ctx.createImageData(w, h);
  for (let i = 0; i < data.data.length; i += 4) {
    const v = 110 + Math.random() * 34;
    data.data[i] = v; data.data[i + 1] = v; data.data[i + 2] = v; data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

function heightField(size = 256) {
  const small = 32;
  const [c, ctx] = canvas(small, small);
  const data = ctx.createImageData(small, small);
  for (let i = 0; i < data.data.length; i += 4) {
    const v = Math.random() * 255;
    data.data[i] = v; data.data[i + 1] = v; data.data[i + 2] = v; data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  const [out, octx] = canvas(size, size);
  octx.imageSmoothingEnabled = true;
  octx.drawImage(c, 0, 0, size, size);
  return octx.getImageData(0, 0, size, size).data;
}

export function makePaperNormalMap(size = 256) {
  const h = heightField(size);
  const [c, ctx] = canvas(size, size);
  const img = ctx.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size * size + (x + size) % size) * 4] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * .9;
    const dy = (at(x, y + 1) - at(x, y - 1)) * .9;
    const i = (y * size + x) * 4;
    img.data[i] = 128 + dx * 100;
    img.data[i + 1] = 128 + dy * 100;
    img.data[i + 2] = 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export function makeRoughnessMap() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(0, 0, 256, 256);
  grain(ctx, 256, 256, .22);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function label(ctx, text, x, y, font, color = '#B39A65', align = 'center', spacing) {
  ctx.save();
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (spacing) {
    const chars = [...text];
    const widths = chars.map(ch => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = align === 'center' ? x - total / 2 : x;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += widths[i] + spacing; });
  } else ctx.fillText(text, x, y);
  ctx.restore();
}

function sigil(ctx, cx, cy, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.strokeStyle = color; ctx.fillStyle = 'none';
  ctx.lineWidth = Math.max(1, r * .012);
  // outer double circle
  for (const k of [1, .91]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0, Math.PI * 2); ctx.stroke(); }
  // twelve thin rays
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .93, Math.sin(a) * r * .93);
    ctx.lineTo(Math.cos(a) * r * .99, Math.sin(a) * r * .99); ctx.stroke();
  }
  // central diamond / axis
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 2;
    const x = Math.cos(a) * r * .44, y = Math.sin(a) * r * .44;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  // sun above, crescent below
  ctx.beginPath(); ctx.arc(0, -r * .58, r * .14, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .17, -r * .58 + Math.sin(a) * r * .17);
    ctx.lineTo(Math.cos(a) * r * .23, -r * .58 + Math.sin(a) * r * .23); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, r * .50, r * .22, .35, Math.PI * 2 - .35); ctx.stroke();
  // vertical axis with small node
  ctx.beginPath(); ctx.moveTo(0, -r * .39); ctx.lineTo(0, r * .22); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, r * .02, r * .035, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  // four small corner diamonds
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    ctx.save(); ctx.translate(Math.cos(a) * r * .70, Math.sin(a) * r * .70); ctx.rotate(a);
    ctx.strokeRect(-r * .035, -r * .035, r * .07, r * .07); ctx.restore();
  }
  ctx.restore();
}

export async function makePackFrontTexture() {
  await document.fonts.ready;
  const [c, ctx] = canvas(1024, 1600);
  const bg = ctx.createRadialGradient(512, 700, 80, 512, 800, 900);
  bg.addColorStop(0, '#15131a'); bg.addColorStop(.55, '#0e0d13'); bg.addColorStop(1, '#08080b');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 1600);
  // subtle woven grain
  ctx.globalAlpha = .09;
  for (let i = 0; i < 1600; i++) {
    ctx.strokeStyle = i % 3 ? '#d8c9a9' : '#000';
    ctx.lineWidth = .6;
    const x = Math.random() * 1024, y = Math.random() * 1600;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 20, y + Math.random() * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  grain(ctx, 1024, 1600, .035);
  // keylines
  ctx.strokeStyle = 'rgba(179,154,101,.82)'; ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 940, 1516);
  ctx.strokeStyle = 'rgba(179,154,101,.48)'; ctx.lineWidth = 1;
  ctx.strokeRect(56, 56, 912, 1488);
  // top
  label(ctx, 'ARCANA', 512, 124, '500 44px "Cinzel", serif', '#C8AF79', 'center', 15);
  label(ctx, 'THE SEALED DECK', 512, 178, '400 15px "IBM Plex Mono", monospace', '#8b7752', 'center', 5);
  ctx.strokeStyle = 'rgba(179,154,101,.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(350, 206); ctx.lineTo(674, 206); ctx.stroke();
  // sigil
  sigil(ctx, 512, 690, 246, '#C8AF79', .9);
  sigil(ctx, 512, 690, 168, 'rgba(179,154,101,.45)', 1);
  // central inscription
  label(ctx, 'MATERIA', 512, 1030, '300 54px "Cormorant Garamond", serif', '#DFD2B6', 'center', 11);
  label(ctx, 'LUX · ORDO · MEMORIA', 512, 1092, '400 16px "IBM Plex Mono", monospace', '#8b7752', 'center', 5);
  ctx.strokeStyle = 'rgba(179,154,101,.45)';
  ctx.beginPath(); ctx.moveTo(420, 1140); ctx.lineTo(604, 1140); ctx.stroke();
  label(ctx, 'A RITUAL IN SEVENTY-EIGHT CARDS', 512, 1186, '400 13px "IBM Plex Mono", monospace', '#8b7752', 'center', 3);
  // bottom
  label(ctx, 'LXXVIII', 512, 1384, '500 36px "Cinzel", serif', '#C8AF79', 'center', 8);
  label(ctx, 'THE ART OF DIVINATION', 512, 1454, '400 14px "IBM Plex Mono", monospace', '#766445', 'center', 4);
  label(ctx, 'MMXXVI', 512, 1514, '400 12px "IBM Plex Mono", monospace', '#5f5138', 'center', 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export async function makePackBackTexture() {
  await document.fonts.ready;
  const [c, ctx] = canvas(1024, 1600);
  ctx.fillStyle = '#08080b'; ctx.fillRect(0, 0, 1024, 1600);
  ctx.strokeStyle = 'rgba(179,154,101,.7)'; ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 940, 1516);
  sigil(ctx, 512, 760, 230, 'rgba(179,154,101,.62)', 1);
  label(ctx, 'ARCANA', 512, 1120, '500 40px "Cinzel", serif', '#B39A65', 'center', 16);
  label(ctx, 'KEEP WHAT IS GIVEN', 512, 1180, '400 13px "IBM Plex Mono", monospace', '#7d6b4b', 'center', 4);
  // fine cross-hatch at bottom
  ctx.globalAlpha = .16; ctx.strokeStyle = '#b39a65'; ctx.lineWidth = 1;
  for (let i = 0; i < 30; i++) {
    ctx.beginPath(); ctx.moveTo(180 + i * 22, 1320); ctx.lineTo(180 + i * 22 - 90, 1460); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}

export async function makeSealTexture() {
  const [c, ctx] = canvas(512, 512);
  const g = ctx.createRadialGradient(256, 220, 20, 256, 256, 250);
  g.addColorStop(0, '#8e3d46'); g.addColorStop(.55, '#632C37'); g.addColorStop(1, '#35131c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(256, 256, 250, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = .22; grain(ctx, 512, 512, .4); ctx.globalAlpha = 1;
  // rim
  ctx.strokeStyle = 'rgba(255,220,190,.28)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(256, 256, 224, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(25,7,12,.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(256, 256, 206, 0, Math.PI * 2); ctx.stroke();
  // embossed star + A
  ctx.save(); ctx.translate(256, 256);
  ctx.strokeStyle = 'rgba(255,224,198,.38)'; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 4;
    const r = i % 2 ? 88 : 166;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,226,200,.42)';
  ctx.font = '500 128px "Cinzel", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('A', 0, 16);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

export async function makeCardBackTexture() {
  await document.fonts.ready;
  const [c, ctx] = canvas(900, 1500);
  const g = ctx.createRadialGradient(450, 680, 50, 450, 760, 900);
  g.addColorStop(0, '#17141b'); g.addColorStop(1, '#07070a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 1500);
  ctx.strokeStyle = 'rgba(179,154,101,.75)'; ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 828, 1428);
  ctx.strokeStyle = 'rgba(179,154,101,.32)'; ctx.lineWidth = 1;
  ctx.strokeRect(52, 52, 796, 1396);
  sigil(ctx, 450, 690, 228, 'rgba(179,154,101,.72)', 1);
  label(ctx, 'ARCANA', 450, 1050, '500 34px "Cinzel", serif', '#B39A65', 'center', 14);
  ctx.strokeStyle = 'rgba(179,154,101,.4)'; ctx.beginPath(); ctx.moveTo(330, 1100); ctx.lineTo(570, 1100); ctx.stroke();
  label(ctx, 'THE SEALED DECK', 450, 1140, '400 13px "IBM Plex Mono", monospace', '#7d6b4b', 'center', 4);
  // geometric watermark
  ctx.globalAlpha = .12; ctx.strokeStyle = '#B39A65'; ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath(); ctx.arc(450, 690, 60 + i * 22, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}

export async function makeCardFaceTexture(card) {
  await document.fonts.ready;
  const img = await loadImage(card.image);
  const [c, ctx] = canvas(900, 1500);
  ctx.fillStyle = '#0b0a0e'; ctx.fillRect(0, 0, 900, 1500);
  const g = ctx.createLinearGradient(0, 0, 900, 1500);
  g.addColorStop(0, 'rgba(179,154,101,.06)'); g.addColorStop(.45, 'rgba(179,154,101,0)'); g.addColorStop(1, 'rgba(99,44,55,.08)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 1500);
  grain(ctx, 900, 1500, .04);
  // frame
  ctx.strokeStyle = 'rgba(179,154,101,.82)'; ctx.lineWidth = 5; ctx.strokeRect(30, 30, 840, 1440);
  ctx.strokeStyle = 'rgba(179,154,101,.38)'; ctx.lineWidth = 1; ctx.strokeRect(45, 45, 810, 1410);
  // header
  label(ctx, 'ARCANA', 70, 92, '400 15px "IBM Plex Mono", monospace', '#8b7752', 'left', 4);
  label(ctx, card.roman || (card.number != null ? String(card.number) : ''), 450, 104, '500 52px "Cinzel", serif', '#C8AF79', 'center', 3);
  label(ctx, 'RIDER–WAITE–SMITH', 830, 92, '400 12px "IBM Plex Mono", monospace', '#8b7752', 'right', 2);
  // image window
  const ix = 92, iy = 166, iw = 716, ih = 1022;
  ctx.fillStyle = '#141018'; ctx.fillRect(ix, iy, iw, ih);
  ctx.strokeStyle = 'rgba(179,154,101,.38)'; ctx.lineWidth = 2; ctx.strokeRect(ix - 4, iy - 4, iw + 8, ih + 8);
  const scale = Math.min(iw / img.width, ih / img.height);
  const dw = img.width * scale, dh = img.height * scale;
  ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
  // caption
  ctx.strokeStyle = 'rgba(179,154,101,.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(92, 1236); ctx.lineTo(808, 1236); ctx.stroke();
  label(ctx, card.name.toUpperCase(), 450, 1300, '500 42px "Cormorant Garamond", serif', '#DFD2B6', 'center', 2);
  label(ctx, card.name_zh, 450, 1352, '400 30px "Songti SC", "Noto Serif CJK SC", serif', '#b9aa8d', 'center', 6);
  label(ctx, card.arcana === 'Major' ? 'MAJOR ARCANA' : `${(card.suit || '').toUpperCase()} · ${(card.rank || '').toUpperCase()}`, 450, 1402, '400 13px "IBM Plex Mono", monospace', '#8b7752', 'center', 4);
  label(ctx, '1909 / 1910', 450, 1440, '400 11px "IBM Plex Mono", monospace', '#61543c', 'center', 3);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}

export function makeShadowTexture() {
  const [c, ctx] = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 120);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.42, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); return tex;
}

export function makeDustTexture() {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,236,197,1)'); g.addColorStop(.3, 'rgba(255,226,170,.55)'); g.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c); return tex;
}
