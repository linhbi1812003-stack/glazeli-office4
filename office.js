// 3D office scene: colorful Glazeli Ceramics studio, proper desk/chair orientation, and live Brainstorm walking.
import * as THREE from 'three';
import { buildCharacter } from './characters.js?v=272';
import { createRigFx } from './fx.js?v=300';

const mat = (color, rough = 0.82, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const glaze = (color, rough = 0.16) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.03, clearcoat: 0.9, clearcoatRoughness: 0.1 });
const clay = (color, rough = 0.42) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.02, clearcoat: 0.35, clearcoatRoughness: 0.28 });

function box(parent, w, h, d, x, y, z, m) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
function cyl(parent, rt, rb, h, x, y, z, m, seg = 28) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
function sph(parent, r, x, y, z, m) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), m);
  o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) return ctx.roundRect(x, y, w, h, r);
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

const STATUS_TEXT = { idle: 'IDLE', planning: 'THINKING', working: 'WORKING', completed: 'DONE', failed: 'ERROR' };
const STATUS_RING = { working: '#f28b50', planning: '#b388eb', completed: '#6ec488', failed: '#ef6f6c' };

function makeLabel(name, sub = null) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(1.65, 0.41, 1);
  sprite.renderOrder = 11;
  sprite.userData = { canvas: c, name, sub };
  drawLabel(sprite, 'idle');
  return sprite;
}
function drawLabel(sprite, status, extra = '') {
  const { canvas: c, name } = sprite.userData, ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(255,253,249,.96)';
  ctx.strokeStyle = STATUS_RING[status] || '#e3b8c8';
  ctx.lineWidth = 6;
  rr(ctx, 8, 8, 496, 112, 30); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a3d46'; ctx.font = 'bold 42px Segoe UI, Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(name, 256, 58);
  ctx.fillStyle = '#8a7682'; ctx.font = '26px Segoe UI, Arial, sans-serif';
  ctx.fillText(sprite.userData.sub || ((STATUS_TEXT[status] || status.toUpperCase()) + (extra ? ' · ' + extra : '')), 256, 94);
  sprite.material.map.needsUpdate = true;
}

function makeBrandSign() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fffaf3'; ctx.strokeStyle = '#f29cb8'; ctx.lineWidth = 12;
  rr(ctx, 10, 10, 748, 172, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5a4450'; ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('GLAZELI STUDIO', 384, 96);
  ctx.fillStyle = '#e06d94'; ctx.font = 'bold 24px Segoe UI, sans-serif';
  ctx.fillText('PLAYFUL CERAMICS · HANOI', 384, 142);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
}

function makePosterMat(title, bgHex, artHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#fffaf3'; ctx.beginPath(); ctx.arc(128, 130, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = artHex; ctx.beginPath(); ctx.roundRect(96, 114, 64, 90, 20); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(title, 128, 272);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
}

function makeScreenMat(accentHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fffdf9'; ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = accentHex; ctx.fillRect(0, 0, 256, 26);
  ctx.fillStyle = '#f3ece4'; ctx.fillRect(14, 40, 100, 98);
  ctx.fillStyle = accentHex; ctx.globalAlpha = 0.5; ctx.fillRect(128, 40, 112, 42);
  ctx.globalAlpha = 0.85; ctx.fillRect(128, 94, 72, 44);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.38, roughness: 0.3 });
}

export function createOffice(host, { onPick, onAction }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfcefe4);
  scene.fog = new THREE.Fog(0xfcefe4, 24, 46);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xfffaf2, 0xc9b4a8, 2.15));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.35);
  sun.position.set(6, 13, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11 });
  scene.add(sun);

  /* ---- studio room */
  box(scene, 19, 0.25, 16, 0, -0.18, 0, mat(0xe8cba8, 0.72));
  for (let i = -7; i <= 7; i += 2) box(scene, 18.8, 0.01, 0.04, 0, -0.05, i, mat(0xdab68e, 0.85));

  // Colorful Pastel Checkered Studio Rug
  box(scene, 12.2, 0.028, 9.8, 0, -0.032, 0.4, mat(0xf4a6be, 0.92));
  const rugColors = [0xfff8eb, 0xffe49c, 0xc7e6cf, 0xfad2df];
  for (let gx = 0; gx < 6; gx++) {
    for (let gz = 0; gz < 5; gz++) {
      box(scene, 1.94, 0.036, 1.84, -4.85 + gx * 1.94, -0.022, -3.28 + gz * 1.84, mat(rugColors[(gx + gz) % rugColors.length], 0.95));
    }
  }

  // Walls + pastel sage wainscoting
  const wall = mat(0xfff7ea, 0.88), wainscot = mat(0xcbe5d0, 0.82), trimWood = mat(0xf6d5df, 0.75);
  box(scene, 19, 3.5, 0.22, 0, 1.6, -7.8, wall);
  box(scene, 0.22, 3.5, 16, -9.5, 1.6, 0, wall);
  box(scene, 0.22, 3.5, 16, 9.5, 1.6, 0, wall);
  box(scene, 18.8, 0.95, 0.06, 0, 0.45, -7.66, wainscot);
  box(scene, 0.06, 0.95, 15.8, -9.36, 0.45, 0, wainscot);
  box(scene, 0.06, 0.95, 15.8, 9.36, 0.45, 0, wainscot);
  box(scene, 18.8, 0.08, 0.09, 0, 0.96, -7.65, trimWood);
  box(scene, 0.09, 0.08, 15.8, -9.35, 0.96, 0, trimWood);
  box(scene, 0.09, 0.08, 15.8, 9.35, 0.96, 0, trimWood);
  box(scene, 4.2, 2.9, 0.05, 0, 1.5, -7.66, mat(0xf9dce5, 0.88));

  // Sunlit arched windows
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9ce0f5, roughness: 0.1, emissive: 0x7fd2ed, emissiveIntensity: 0.35 });
  const curtainMat = mat(0xfff4c2, 0.9);
  for (const wx of [-4.8, 4.8]) {
    box(scene, 2.3, 1.55, 0.06, wx, 1.85, -7.65, glassMat);
    const arch = cyl(scene, 1.15, 1.15, 0.06, wx, 2.62, -7.65, glassMat, 28);
    arch.rotation.x = Math.PI / 2;
    const frame = mat(0xffffff, 0.45);
    box(scene, 2.42, 0.08, 0.12, wx, 1.08, -7.58, frame);
    box(scene, 0.08, 1.6, 0.12, wx, 1.85, -7.58, frame);
    box(scene, 2.36, 0.07, 0.12, wx, 1.85, -7.58, frame);
    box(scene, 0.38, 1.95, 0.14, wx - 1.12, 1.95, -7.52, clay(0xfff4c2, 0.55));
    box(scene, 0.38, 1.95, 0.14, wx + 1.12, 1.95, -7.52, clay(0xfff4c2, 0.55));
    // Puffy 3D toy cloud inside each window!
    for (const [cx, cy, cr] of [[-0.45, 2.35, 0.24], [-0.15, 2.48, 0.30], [0.22, 2.38, 0.25], [0.48, 2.28, 0.18]]) {
      sph(scene, cr, wx + cx, cy, -7.56, clay(0xffffff, 0.35)).scale.set(1, 0.8, 0.45);
    }
  }

  // Bunting flags
  const flagColors = [0xff8fab, 0xffd166, 0x80d4a4, 0x7ec8e3, 0xb99ce8];
  for (let i = 0; i < 15; i++) {
    const fx = -7.0 + i * 1.0, fy = 3.05 - Math.sin((i / 14) * Math.PI) * 0.25;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 3), mat(flagColors[i % flagColors.length], 0.7));
    flag.position.set(fx, fy, -7.55); flag.rotation.x = Math.PI; scene.add(flag);
  }

  box(scene, 3.25, 0.88, 0.08, 0, 2.35, -7.6, mat(0xe88ca8, 0.5));
  box(scene, 3.1, 0.76, 0.09, 0, 2.35, -7.58, makeBrandSign());

  box(scene, 0.06, 1.3, 1.05, 9.34, 1.9, -2.5, mat(0xffffff));
  box(scene, 0.07, 1.16, 0.92, 9.33, 1.9, -2.5, makePosterMat('NEW DROP', '#f79cb8', '#ffe082'));
  box(scene, 0.06, 1.3, 1.05, 9.34, 1.9, 0.5, mat(0xffffff));
  box(scene, 0.07, 1.16, 0.92, 9.33, 1.9, 0.5, makePosterMat('WORKSHOP', '#7ec8a0', '#ff9eb8'));

  const cordMat = mat(0x5a4a53), bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffd269, emissiveIntensity: 0.95 });
  for (const [lx, lz, shadeColor] of [[0, -3.5, 0xffe08a], [0, -5.8, 0xf7b2c7]]) {
    cyl(scene, 0.015, 0.015, 1.1, lx, 3.55, lz, cordMat);
    cyl(scene, 0.18, 0.36, 0.22, lx, 2.95, lz, glaze(shadeColor), 24);
    sph(scene, 0.08, lx, 2.86, lz, bulbMat);
  }

  /* ---- brainstorm lounge (center) */
  cyl(scene, 1.65, 1.65, 0.05, 0, 0.025, -3.5, mat(0xffdf9e, 0.9), 48);
  cyl(scene, 0.82, 0.82, 0.08, 0, 0.68, -3.5, mat(0xfffaf2, 0.4), 40);
  cyl(scene, 0.15, 0.24, 0.64, 0, 0.34, -3.5, mat(0xf29cb8), 24);
  const vasePts = [[0,0],[0.06,0],[0.1,0.08],[0.09,0.16],[0.05,0.22],[0.06,0.26]].map(([x,y]) => new THREE.Vector2(x,y));
  const mVase = new THREE.Mesh(new THREE.LatheGeometry(vasePts, 20), glaze(0x7cc7d6));
  mVase.position.set(0, 0.72, -3.5); mVase.castShadow = true; scene.add(mVase);
  for (const [fx, fz, fc] of [[-0.04, -3.52, 0xffd166], [0.05, -3.48, 0xff7ca4], [0, -3.55, 0xa27ce8]]) {
    cyl(scene, 0.008, 0.008, 0.14, fx, 0.98, fz, mat(0x5eb370));
    sph(scene, 0.046, fx, 1.06, fz, glaze(fc));
  }
  const loungeSpots = [];
  const poufCols = [0xff8fab, 0x80d4a4, 0xffd166, 0xb99ce8, 0x7ec8e3];
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 + 0.3;
    const px = Math.cos(a) * 1.32, pz = -3.5 + Math.sin(a) * 1.32;
    const pc = clay(poufCols[i]);
    // Cute macaron toy poufs (pastel shell + cream filling + puffy top)
    cyl(scene, 0.27, 0.25, 0.14, px, 0.07, pz, pc, 24);
    cyl(scene, 0.26, 0.26, 0.08, px, 0.18, pz, clay(0xfffaf3), 24);
    sph(scene, 0.27, px, 0.24, pz, pc).scale.set(1, 0.55, 1);
    loungeSpots.push({ x: Math.cos(a) * 1.32, z: -3.5 + Math.sin(a) * 1.32, rotY: Math.atan2(-Math.cos(a), -Math.sin(a)), pose: 'sit', sitY: 0.12 });
  }

  /* ---- plants & ceramic shelves */
  const addPlant = (x, z, potColor, scale = 1) => {
    const p = new THREE.Group();
    cyl(p, 0.24 * scale, 0.19 * scale, 0.34 * scale, 0, 0.17 * scale, 0, glaze(potColor));
    cyl(p, 0.22 * scale, 0.22 * scale, 0.04 * scale, 0, 0.32 * scale, 0, mat(0x5b4639));
    cyl(p, 0.03 * scale, 0.04 * scale, 0.55 * scale, 0, 0.55 * scale, 0, mat(0x735b49));
    for (let i = 0; i < 8; i++) {
      const ang = i * 0.85, h = (0.5 + (i % 4) * 0.14) * scale, r = (0.14 + (i % 3) * 0.06) * scale;
      const leaf = sph(p, 0.13 * scale, Math.cos(ang) * r, h, Math.sin(ang) * r, mat(i % 2 ? 0x56b870 : 0x74cf88, 0.55));
      leaf.scale.set(1.15, 0.35, 0.75); leaf.rotation.y = -ang;
    }
    p.position.set(x, 0, z); scene.add(p);
  };
  [[-8.2, -6.5, 0xff9eb8, 1.15], [8.2, -6.5, 0x82d4d9, 1.15], [-8.2, 5.8, 0xffd166, 1.05], [8.2, 5.8, 0xb99ce8, 1.05]].forEach(([x, z, c, s]) => addPlant(x, z, c, s));

  const shelfWood = mat(0xfff5e8, 0.65);
  const shelfItems = [];            // ordered ceramic pieces → mapped to catalog items
  const shelfClick = [];            // everything on the shelf opens the Catalog panel
  const shelfColors = [0xff8fab, 0xffd166, 0x74cf9c, 0x7ec8e3, 0xc39ce8, 0xff9e75];
  for (let j = 0; j < 3; j++) {
    const sz = -2.4 + j * 2.1;
    shelfClick.push(box(scene, 0.1, 2.2, 1.55, -9.15, 1.1, sz, shelfWood));
    for (let k = 0; k < 3; k++) {
      const sy = 0.48 + k * 0.68;
      shelfClick.push(box(scene, 0.42, 0.05, 1.5, -8.98, sy, sz, shelfWood));
      for (let m = 0; m < 3; m++) {
        const cz = sz - 0.46 + m * 0.46;
        const cMat = glaze(shelfColors[(j * 3 + k * 2 + m) % shelfColors.length]);
        const piece = (j + k + m) % 2 === 0
          ? cyl(scene, 0.11, 0.09, 0.24, -8.96, sy + 0.15, cz, cMat, 20)
          : sph(scene, 0.13, -8.96, sy + 0.14, cz, cMat);
        if ((j + k + m) % 2 !== 0) piece.scale.set(1, 1.15, 1);
        piece.userData.baseColor = cMat.color.getHex();
        shelfItems.push(piece); shelfClick.push(piece);
      }
    }
  }

  /* ---- agents, visible ergonomic chairs & inward-facing monitors */
  const rigs = {}, labels = {}, agentMeta = {};
  const clickable = [];
  const deskTop = mat(0xfff9f0, 0.6), legM = mat(0xd4a987, 0.7), chromeM = mat(0xb8b2ba, 0.3, { metalness: 0.5 });

  function buildStudioChair(x, z, accent) {
    const chair = new THREE.Group();
    chair.position.set(x, 0, z - 0.68);
    const cMat = mat(accent, 0.65);
    const shell = mat(0xfffaf4, 0.45);
    // 5-star caster base
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const leg = box(chair, 0.04, 0.03, 0.30, Math.sin(a) * 0.15, 0.05, Math.cos(a) * 0.15, chromeM);
      leg.rotation.y = a;
      sph(chair, 0.032, Math.sin(a) * 0.27, 0.032, Math.cos(a) * 0.27, mat(0x4a444d));
    }
    cyl(chair, 0.042, 0.042, 0.28, 0, 0.19, 0, chromeM);
    // Cushion seat + tall sculpted wing-back + halo headrest clearly visible around/above character
    cyl(chair, 0.34, 0.32, 0.09, 0, 0.34, 0.02, cMat);
    box(chair, 0.68, 0.60, 0.08, 0, 0.70, -0.32, shell);
    box(chair, 0.60, 0.54, 0.07, 0, 0.70, -0.27, cMat);
    // Cute rounded headrest peeking above shoulders
    cyl(chair, 0.21, 0.21, 0.09, 0, 1.06, -0.27, clay(accent), 20).rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) sph(chair, 0.08, sx * 0.18, 1.19, -0.27, clay(accent)).scale.set(1, 1, 0.55);
    for (const sx of [-1, 1]) {
      box(chair, 0.06, 0.20, 0.06, sx * 0.35, 0.44, -0.02, chromeM);
      box(chair, 0.09, 0.05, 0.30, sx * 0.35, 0.54, -0.02, cMat);
    }
    scene.add(chair);
    return chair;
  }

  function desk(x, z, def, side) {
    // Stylish Glazeli Studio Desk: cream top + pastel accent edge + drawer pedestal + A-frame legs
    const pastelMat = clay(def.chair);
    box(scene, 1.66, 0.06, 0.88, x, 0.64, z, deskTop);
    box(scene, 1.68, 0.025, 0.90, x, 0.60, z, pastelMat);
    // Pastel side drawer cabinet (opposite monitor side)
    const cabX = x - side * 0.54;
    box(scene, 0.46, 0.56, 0.76, cabX, 0.29, z, mat(0xfff7ed, 0.7));
    for (const dy of [0.18, 0.42]) {
      box(scene, 0.40, 0.18, 0.04, cabX, dy, z - 0.38, pastelMat);
      sph(scene, 0.022, cabX, dy, z - 0.41, mat(0xf5c451));
    }
    // Sleek angled legs on the other side
    const legX = x + side * 0.66;
    for (const dz of [-0.30, 0.30]) {
      const l = box(scene, 0.06, 0.59, 0.06, legX, 0.30, z + dz, legM);
      l.rotation.z = side * -0.07;
    }
    box(scene, 0.05, 0.05, 0.64, legX, 0.18, z, legM);

    // Desk mat, keyboard & mouse
    box(scene, 0.78, 0.012, 0.38, x + side * 0.08, 0.675, z - 0.12, pastelMat);
    box(scene, 0.44, 0.022, 0.14, x + side * 0.06, 0.695, z - 0.12, mat(0xffffff));
    sph(scene, 0.036, x + side * 0.06 + 0.30, 0.705, z - 0.10, pastelMat).scale.set(1, 0.6, 1.4);

    // Monitor on FRONT edge (z + 0.24), FACING INWARD (-Z) toward character, with cute pastel back stripe
    const mon = new THREE.Group();
    mon.position.set(x + side * 0.22, 0.675, z + 0.24);
    mon.rotation.y = Math.PI - side * 0.22;
    scene.add(mon);
    box(mon, 0.68, 0.42, 0.045, 0, 0.30, 0, mat(0xffffff, 0.32));
    box(mon, 0.44, 0.09, 0.015, 0, 0.30, -0.025, clay(def.chair));
    for (const sx of [-1, 1]) sph(mon, 0.065, sx * 0.26, 0.52, 0, clay(def.chair)).scale.set(1, 1, 0.4);
    box(mon, 0.60, 0.34, 0.01, 0, 0.30, 0.026, makeScreenMat(def.screen));
    cyl(mon, 0.028, 0.028, 0.16, 0, 0.08, -0.02, chromeM);
    box(mon, 0.24, 0.02, 0.14, 0, 0, 0, chromeM);

    // Cute pastel desk lamp
    const lampX = x - side * 0.62, lampZ = z + 0.22;
    cyl(scene, 0.075, 0.085, 0.03, lampX, 0.685, lampZ, pastelMat);
    cyl(scene, 0.016, 0.016, 0.26, lampX, 0.82, lampZ, chromeM);
    cyl(scene, 0.05, 0.11, 0.11, lampX + side * 0.04, 0.95, lampZ - 0.04, glaze(def.mug)).rotation.x = 0.35;
    sph(scene, 0.038, lampX + side * 0.04, 0.90, lampZ - 0.06, mat(0xfff4c2, 0.2, { emissive: 0xffe28a, emissiveIntensity: 0.7 }));

    // Ceramic tulip vase & mug
    cyl(scene, 0.062, 0.052, 0.10, x - side * 0.46, 0.72, z - 0.02, glaze(def.mug));
    cyl(scene, 0.045, 0.058, 0.13, x - side * 0.64, 0.735, z - 0.18, glaze(def.chair));
    cyl(scene, 0.008, 0.008, 0.10, x - side * 0.64, 0.825, z - 0.18, mat(0x5ec47a));
    sph(scene, 0.042, x - side * 0.64, 0.885, z - 0.18, glaze(def.mug));

    buildStudioChair(x, z, def.chair);
    const rig = buildCharacter(def.id, { pose: 'sit' });
    const home = { x, z: z - 0.66, rotY: 0, pose: 'sit', sitY: 0.14 };
    rig.root.position.set(home.x, 0, home.z);
    scene.add(rig.root);
    register(def.id, rig, home);
  }

  const fx = {};
  let grandDeskZ = -5.75;
  function register(id, rig, home) {
    rigs[id] = rig;
    const isFounder = id === 'founder';
    if (!isFounder) fx[id] = createRigFx(rig, id);
    clickable.push(rig.root);
    const DEF_NAMES = { glia: 'Nga bún', lumi: 'Manka', pip: 'Bô la', zen: 'chanhh.pphm', vera: 'Chấu', kino: 'Naasm' };
    const label = isFounder ? makeLabel('LỈNH BAO', 'FOUNDER') : makeLabel(DEF_NAMES[id] || id.toUpperCase());
    label.position.set(home.x, rig.headTopY + 0.16, home.z);
    scene.add(label);
    labels[id] = label;
    clickable.push(label);
    if (isFounder) { label.userData.action = 'approvals'; rig.root.userData.action = 'approvals'; }
    else label.userData.agent = id;
    agentMeta[id] = { home, target: { ...home }, mode: 'home' };
  }

  const DEFS = {
    mira: { id: 'mira', chair: 0x82cf9a, mug: 0xffd166, screen: '#7bc79a' },
    kai:  { id: 'kai',  chair: 0xf5a86c, mug: 0x69c7b8, screen: '#e86a4a' },
    lumi: { id: 'lumi', chair: 0xf78fb3, mug: 0xffe082, screen: '#f78fb3' },
    pip:  { id: 'pip',  chair: 0xb49ae8, mug: 0xff8fab, screen: '#b49ae8' },
    nova: { id: 'nova', chair: 0x72c8e8, mug: 0xffffff, screen: '#67bde0' },
    founder: { id: 'founder', chair: 0xe0805e, mug: 0xffd166, screen: '#e0805e' },
    glia: { id: 'glia', chair: 0xf2a6be, mug: 0xffd166, screen: '#f28fb1' },
    zen:  { id: 'zen',  chair: 0xffd859, mug: 0xff8c6b, screen: '#ffd859' },
    vera: { id: 'vera', chair: 0x63d2b4, mug: 0xffffff, screen: '#36bfa3' },
    kino: { id: 'kino', chair: 0xff7b66, mug: 0xffcc4d, screen: '#ff7461' },
  };
  const placements = {
    mira: [-5, -1.4, 1], kai: [-2.7, 1.4, 1], lumi: [0, 1.8, 1], pip: [2.7, 1.4, -1], nova: [5, -1.4, -1],
    zen: [-3.4, 4.6, 1], vera: [0, 4.9, 1], kino: [3.4, 4.6, -1],
    glia: [3.4, -5.0, -1]            // GLIA = the Founder's assistant, sits beside the grand desk
  };
  for (const [id, [x, z, side]] of Object.entries(placements)) desk(x, z, DEFS[id], side);

  /* ---- Founder's grand desk — centre of the back wall, the biggest & prettiest in the studio */
  {
    const dz = -5.75;
    const goldM = glaze(0xf5c451, 0.22), pinkM = clay(0xf78fb3, 0.45), creamM = mat(0xfff9f0, 0.5);
    // layered rug under the desk
    cyl(scene, 2.75, 2.75, 0.03, 0, 0.02, dz + 0.35, mat(0xf9d5e2, 0.95), 64);
    cyl(scene, 2.35, 2.35, 0.035, 0, 0.03, dz + 0.35, mat(0xfff3d6, 0.95), 64);
    cyl(scene, 1.95, 1.95, 0.04, 0, 0.036, dz + 0.35, mat(0xfbe0ea, 0.95), 64);
    // desktop with pink underside and gold front trim
    box(scene, 3.5, 0.08, 1.2, 0, 0.70, dz, creamM);
    box(scene, 3.54, 0.03, 1.24, 0, 0.655, dz, pinkM);
    box(scene, 3.5, 0.025, 0.03, 0, 0.745, dz + 0.6, goldM);
    // two drawer pedestals + front modesty panel
    for (const sx of [-1, 1]) {
      const cx = sx * 1.3;
      box(scene, 0.72, 0.62, 1.0, cx, 0.31, dz, mat(0xfff7ed, 0.65));
      for (const dy of [0.14, 0.34, 0.52]) { box(scene, 0.6, 0.15, 0.03, cx, dy, dz + 0.5, pinkM); sph(scene, 0.025, cx, dy, dz + 0.53, goldM); }
    }
    box(scene, 1.9, 0.5, 0.04, 0, 0.36, dz + 0.5, pinkM);
    const plate = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const x = c.getContext('2d');
      x.fillStyle = '#f5c451'; rr(x, 4, 4, 504, 120, 22); x.fill();
      x.strokeStyle = '#fff3c4'; x.lineWidth = 5; rr(x, 14, 14, 484, 100, 16); x.stroke();
      x.fillStyle = '#5a4450'; x.textAlign = 'center'; x.font = 'bold 54px Georgia, serif'; x.fillText('LỈNH BAO', 256, 68);
      x.fillStyle = '#8a5a2c'; x.font = 'bold 22px Segoe UI, sans-serif'; x.fillText('★  FOUNDER  ★', 256, 102);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.15 });
    })();
    box(scene, 1.1, 0.275, 0.03, 0, 0.40, dz + 0.535, plate);

    // twin monitors flanking the centre so the Founder stays visible
    for (const sx of [-1, 1]) {
      const mon = new THREE.Group();
      mon.position.set(sx * 1.25, 0.745, dz + 0.22);
      mon.rotation.y = Math.PI + sx * 0.32;
      mon.scale.setScalar(1.15);
      scene.add(mon);
      box(mon, 0.68, 0.42, 0.045, 0, 0.30, 0, mat(0xffffff, 0.32));
      box(mon, 0.44, 0.09, 0.015, 0, 0.30, -0.025, pinkM);
      for (const bx of [-1, 1]) sph(mon, 0.065, bx * 0.26, 0.52, 0, pinkM).scale.set(1, 1, 0.4);
      box(mon, 0.60, 0.34, 0.01, 0, 0.30, 0.026, makeScreenMat(sx < 0 ? '#e0805e' : '#f28fb1'));
      cyl(mon, 0.028, 0.028, 0.16, 0, 0.08, -0.02, chromeM);
      box(mon, 0.24, 0.02, 0.14, 0, 0, 0, chromeM);
    }
    // keyboard mat, keyboard, mouse
    box(scene, 0.95, 0.012, 0.42, -0.08, 0.752, dz + 0.02, pinkM);
    box(scene, 0.50, 0.022, 0.16, -0.10, 0.77, dz + 0.02, mat(0xffffff));
    sph(scene, 0.04, 0.32, 0.775, dz + 0.04, pinkM).scale.set(1, 0.6, 1.4);
    // gold trophy star
    cyl(scene, 0.09, 0.11, 0.03, -0.78, 0.765, dz + 0.2, goldM);
    cyl(scene, 0.02, 0.02, 0.14, -0.78, 0.84, dz + 0.2, goldM);
    sph(scene, 0.07, -0.78, 0.97, dz + 0.2, goldM);
    // big glazed vase with blossoms (left end)
    const bigPts = [[0, 0], [0.12, 0], [0.2, 0.12], [0.21, 0.26], [0.13, 0.4], [0.09, 0.5], [0.12, 0.54]].map(([x, y]) => new THREE.Vector2(x, y));
    const bigVase = new THREE.Mesh(new THREE.LatheGeometry(bigPts, 28), glaze(0x7cc7d6));
    bigVase.position.set(-1.5, 0.745, dz - 0.2); bigVase.castShadow = true; scene.add(bigVase);
    for (const [fx, fy, fz, fc] of [[-0.06, 0.82, 0, 0xff7ca4], [0.07, 0.92, 0.02, 0xffd166], [0, 1.02, -0.03, 0xb99ce8], [-0.1, 0.96, 0.05, 0xffffff], [0.12, 0.8, -0.04, 0xff9e75]]) {
      cyl(scene, 0.01, 0.01, fy - 0.5, -1.5 + fx, 0.745 + 0.5 + (fy - 0.5) / 2, dz - 0.2 + fz, mat(0x5eb370));
      sph(scene, 0.07, -1.5 + fx, 0.745 + fy, dz - 0.2 + fz, glaze(fc));
    }
    // desk lamp (right end)
    cyl(scene, 0.1, 0.11, 0.03, 1.5, 0.76, dz - 0.25, goldM);
    cyl(scene, 0.018, 0.018, 0.4, 1.5, 0.96, dz - 0.25, chromeM);
    cyl(scene, 0.07, 0.15, 0.15, 1.46, 1.2, dz - 0.27, glaze(0xffe082)).rotation.x = 0.3;
    sph(scene, 0.05, 1.46, 1.14, dz - 0.29, mat(0xfff4c2, 0.2, { emissive: 0xffe28a, emissiveIntensity: 0.8 }));

    // statement chair + the Founder
    const throne = buildStudioChair(0, dz - 0.14, 0xe0805e);
    throne.scale.setScalar(1.18);
    throne.position.y = 0.08;
    const rig = buildCharacter('founder', { pose: 'sit' });
    rig.setPose('sit', 0.28);
    const home = { x: 0, z: dz - 0.82, rotY: 0, pose: 'sit', sitY: 0.28 };
    rig.root.position.set(home.x, 0, home.z);
    scene.add(rig.root);
    register('founder', rig, home);
    grandDeskZ = dz;
  }

  /* ---- Approval inbox tray (Founder desk) — paper stack = items waiting for Founder */
  function makeBadgeSprite(w = 384, h = 112, scale = [1.15, 0.336]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(scale[0], scale[1], 1); sp.renderOrder = 12; sp.userData = { canvas: c };
    return sp;
  }
  function drawPill(sp, text, sub, ring, textColor = '#4a3d46') {
    const c = sp.userData.canvas, ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(255,253,249,.97)'; ctx.strokeStyle = ring; ctx.lineWidth = 7;
    rr(ctx, 6, 6, c.width - 12, c.height - 12, 30); ctx.fill(); ctx.stroke();
    ctx.fillStyle = textColor; ctx.font = 'bold 44px Segoe UI, Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(text, c.width / 2, sub ? 54 : 72);
    if (sub) { ctx.fillStyle = '#8a7682'; ctx.font = '26px Segoe UI, Arial, sans-serif'; ctx.fillText(sub, c.width / 2, 92); }
    sp.material.map.needsUpdate = true;
  }

  const inbox = new THREE.Group();
  inbox.position.set(0.62, 0.745, grandDeskZ + 0.14);   // on the Founder's grand desk
  inbox.scale.setScalar(0.8);
  scene.add(inbox);
  const trayM = clay(0xf78fb3, 0.5);
  box(inbox, 0.62, 0.035, 0.44, 0, 0.018, 0, trayM);
  box(inbox, 0.62, 0.11, 0.03, 0, 0.07, -0.205, trayM);
  box(inbox, 0.03, 0.09, 0.44, -0.295, 0.06, 0, trayM);
  box(inbox, 0.03, 0.09, 0.44, 0.295, 0.06, 0, trayM);
  const MAX_PAPERS = 14, papers = [];
  for (let i = 0; i < MAX_PAPERS; i++) {
    const pm = mat(i % 3 === 0 ? 0xfffaf0 : 0xffffff, 0.7);
    const paper = box(inbox, 0.50, 0.012, 0.34, (Math.random() - 0.5) * 0.04, 0.045 + i * 0.013, (Math.random() - 0.5) * 0.03, pm);
    paper.rotation.y = (Math.random() - 0.5) * 0.16;
    paper.visible = false; papers.push(paper);
  }
  const inboxBadge = makeBadgeSprite(384, 112, [1.35, 0.4]);
  inboxBadge.position.set(0, 0.62, 0);
  inbox.add(inboxBadge);
  const inboxState = { n: 0, blocked: 0 };
  function paintInbox() {
    const { n, blocked } = inboxState;
    papers.forEach((p, i) => { p.visible = i < Math.min(n, MAX_PAPERS); });
    inboxBadge.position.set(0.85, -0.4, 0.4);   // floats over the right-hand drawer pedestal
    if (n === 0) drawPill(inboxBadge, 'Hộp duyệt · 0', null, '#cfe3d3', '#8a7682');
    else drawPill(inboxBadge, n + ' chờ duyệt', blocked ? blocked + ' bị VERA chặn' : 'Bấm để mở', blocked ? '#ef6f6c' : '#f29cb8');
  }
  paintInbox();
  inbox.traverse(o => { o.userData.action = 'approvals'; });
  clickable.push(inbox);
  function tickInbox(t) {
    if (inboxState.n > 0) {
      papers[Math.min(inboxState.n, MAX_PAPERS) - 1].position.y = 0.045 + (Math.min(inboxState.n, MAX_PAPERS) - 1) * 0.013 + Math.max(0, Math.sin(t * 3)) * 0.012;
      inboxBadge.scale.set(1.35 * (1 + Math.sin(t * 3) * 0.03), 0.4 * (1 + Math.sin(t * 3) * 0.03), 1);
    }
  }

  /* ---- Ceramic shelf = Catalog. verified pieces glow with ✔; unverified are greyed out */
  const checkTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#6ec488'; x.beginPath(); x.arc(32, 32, 29, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(18, 33); x.lineTo(28, 43); x.lineTo(47, 21); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const shelfTags = shelfItems.map(m => {
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTex, transparent: true }));
    tag.scale.set(0.13, 0.13, 1); tag.position.set(-8.74, m.position.y + 0.2, m.position.z);
    tag.visible = false; tag.userData.action = 'catalog'; scene.add(tag); shelfClick.push(tag); return tag;
  });
  const catalogSign = makeBadgeSprite(448, 112, [1.5, 0.375]);
  catalogSign.position.set(-8.6, 2.62, -0.3); catalogSign.userData.action = 'catalog';
  scene.add(catalogSign); shelfClick.push(catalogSign);
  drawPill(catalogSign, 'CATALOG', 'đang tải…', '#e3b8c8');
  shelfClick.forEach(o => { o.userData.action = 'catalog'; });
  clickable.push(...shelfClick);
  const grey = new THREE.Color(0xb9aeb2);

  function setCatalog(items) {
    if (!Array.isArray(items) || !items.length) return;
    const verified = items.filter(i => i.status === 'verified').length;
    shelfItems.forEach((m, i) => {
      const it = items[Math.min(items.length - 1, Math.floor((i * items.length) / shelfItems.length))];
      const ok = it.status === 'verified';
      m.material.color.setHex(m.userData.baseColor);
      if (!ok) m.material.color.lerp(grey, 0.72);
      m.material.emissive.setHex(ok ? m.userData.baseColor : 0x000000);
      m.material.emissiveIntensity = ok ? 0.22 : 0;
      shelfTags[i].visible = ok;
    });
    drawPill(catalogSign, 'CATALOG ' + verified + '/' + items.length, verified === items.length ? 'tất cả đã xác nhận' : 'bấm để xác nhận sản phẩm', verified ? '#6ec488' : '#e3b8c8');
  }

  /* ---- Autonomous movement & task-driven choreography */
  const roamSpots = [
    ...loungeSpots,
    { x: -7.5, z: -2.2, rotY: -Math.PI / 2, pose: 'stand' }, // inspect ceramic shelf
    { x: -7.5, z: 0.2,  rotY: -Math.PI / 2, pose: 'stand' }, // ceramic shelf lower
    { x: -4.8, z: -6.3, rotY: Math.PI,      pose: 'stand' }, // look out left window
    { x: 4.8,  z: -6.3, rotY: Math.PI,      pose: 'stand' }, // look out right window
    { x: 7.4,  z: -1.0, rotY: Math.PI / 2,  pose: 'stand' }, // check wall posters
  ];

  function isSpotTaken(spot, selfId) {
    for (const [oid, om] of Object.entries(agentMeta)) {
      if (oid === selfId) continue;
      const or = rigs[oid];
      if (Math.hypot(om.target.x - spot.x, om.target.z - spot.z) < 1.05) return true;
      if (or && Math.hypot(or.root.position.x - spot.x, or.root.position.z - spot.z) < 0.95) return true;
    }
    return false;
  }

  let huddleIndex = 0;
  function assignSpot(id, spot, mode) {
    const m = agentMeta[id];
    if (!m) return;
    if (mode !== 'home' && isSpotTaken(spot, id)) return false;
    m.target = { x: spot.x, z: spot.z, rotY: spot.rotY, pose: spot.pose || 'stand', sitY: spot.sitY ?? 0.14 };
    m.mode = mode;
    return true;
  }

  function pickFreeSpot(list, selfId) {
    const free = list.filter(s => !isSpotTaken(s, selfId));
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  // Calm startup: only 1 teammate starts at the lounge; others stagger gently
  assignSpot('lumi', loungeSpots[1], 'lounge');
  assignSpot('pip', loungeSpots[3], 'lounge');
  Object.entries(agentMeta).forEach(([id, m], i) => {
    m.nextMoveAt = id === 'lumi' ? 14 : (8 + i * 3.5);
  });

  agentMeta.founder.nextMoveAt = 3;
  let activePlayerId = null; // null = view-only; set on login
  let onLocalMove = null;    // callback(agentId, x, z, rotY, pose)
  const remoteControlled = new Set();

  // Optional WASD / Arrow-key walking for Lỉnh Bao (when not typing in a form field)
  const keysHeld = new Set();
  window.addEventListener('keydown', e => {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      keysHeld.add(e.code);
    }
  });
  window.addEventListener('keyup', e => keysHeld.delete(e.code));
  const pickTargets = clickable;

  /* ---- camera / input */
  const qs = new URLSearchParams(location.search);
  let theta = Number(qs.get('theta') ?? 0.25), phi = Number(qs.get('phi') ?? 0.68), dist = Number(qs.get('dist') ?? 14.8);
  const target = new THREE.Vector3(Number(qs.get('tx') ?? 0), Number(qs.get('ty') ?? 0.85), Number(qs.get('tz') ?? 0.1));
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const el = renderer.domElement;
  const pointers = new Map();
  let downAt = null, pinch0 = null, dist0 = 0;

  function pick(e) {
    const r = el.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(pickTargets, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.agent && !o.userData.action) o = o.parent;
      if (o) return o.userData.agent || 'action:' + o.userData.action;
    }
    return null;
  }
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downAt = pointers.size === 1 ? { x: e.clientX, y: e.clientY, moved: 0 } : null;
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = dist; }
  });
  el.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2 && pinch0) { const [a, b] = [...pointers.values()]; dist = Math.max(7, Math.min(26, dist0 * (pinch0 / Math.hypot(a.x - b.x, a.y - b.y)))); return; }
    if (downAt) downAt.moved += Math.abs(dx) + Math.abs(dy);
    theta -= dx * 0.006; phi = Math.max(0.25, Math.min(1.35, phi + dy * 0.004));
  });
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const floorHit = new THREE.Vector3();
  const up = e => {
    if (downAt && downAt.moved < 6 && e.type === 'pointerup') {
      const id = pick(e);
      if (id) {
        id.startsWith('action:') ? onAction?.(id.slice(7)) : onPick(id);
      } else if (activePlayerId && rigs[activePlayerId] && agentMeta[activePlayerId]) {
        const r = el.getBoundingClientRect();
        mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(mouse, camera);
        if (ray.ray.intersectPlane(floorPlane, floorHit)) {
          const tx = Math.max(-7.8, Math.min(7.8, floorHit.x));
          const tz = Math.max(-6.6, Math.min(6.6, floorHit.z));
          const pr = rigs[activePlayerId];
          const rotY = Math.atan2(tx - pr.root.position.x, tz - pr.root.position.z);
          agentMeta[activePlayerId].target = { x: tx, z: tz, rotY, pose: 'stand', sitY: 0 };
          agentMeta[activePlayerId].mode = 'manual';
          agentMeta[activePlayerId].nextMoveAt = clock.getElapsedTime() + 18;
          onLocalMove?.(activePlayerId, tx, tz, rotY, 'stand');
        }
      }
    }
    pointers.delete(e.pointerId); downAt = null; pinch0 = null;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !pointers.size) el.style.cursor = pick(e) ? 'pointer' : 'grab'; });
  el.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(7, Math.min(26, dist + e.deltaY * 0.012)); }, { passive: false });

  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  
  const YAP_LINES = {
    glia: ['Triển khai thôi team!', 'Mọi người ổn chứ?', 'Chốt deadline nhé~', 'Cố lên cả nhà!'],
    mira: ['Tìm thấy trend mới!', 'Check lại nguồn nhé', 'Đối thủ vừa ra mẫu mới', 'Để tớ soi kỹ hơn!'],
    kai: ['Kho còn đủ hàng nè', 'Men gốm đợt này đẹp!', 'Đã kiểm tra thông số!', 'Mẫu mới nung xong rồi~'],
    lumi: ['Lên lịch New Drop thôi!', 'Concept này siêu hợp!', 'Khách sẽ mê lắm đây', 'Chạy chiến dịch nào~'],
    pip: ['Viết caption xong rồi!', 'Ảnh này tone pastel xinh', 'Thử góc chụp mới nha', 'Bố cục ổn áp quá!'],
    zen: ['Khách inbox hỏi nhiều lắm', 'Đã rep hết DM rồi nè', 'Chốt đơn cho khách nha!', 'Feedback 5 sao luôn~'],
    vera: ['Đã đối chiếu catalog!', 'Câu chữ chuẩn rồi nè', 'Cần sửa lại giá chút', 'Duyệt! Chuẩn chỉnh!'],
    kino: ['Dựng reel 9:16 nè!', 'Nhạc này bắt tai quá', 'Cut cảnh mượt luôn~', 'Render xong liền đây!'],
    founder: ['Để tớ duyệt nhé!', 'Gốm hôm nay xinh quá~', 'Cả nhà giỏi quá!', 'Ai pha giúp tớ ly cà phê với?'],
    nova: ['Tương tác tuần này tăng!', 'Số liệu đẹp quá nè', 'Kênh này đang lên top', 'Tối ưu thêm chút nhé!'],
  };
  let nextYapAt = 2.0;

  const clock = new THREE.Clock();
  const labelTick = {};
  let lastT = 0;

  function loop() {
    requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - lastT);
    lastT = t;


    if (t > nextYapAt) {
      nextYapAt = t + 3.2 + Math.random() * 2.8;
      const pool = Object.keys(rigs).filter(k => !rigs[k].isWalking && !rigs[k].isYapping);
      // Prefer characters sitting at the brainstorm lounge or checking in
      const loungePool = pool.filter(k => agentMeta[k].mode === 'lounge' || agentMeta[k].mode === 'check');
      const pickList = loungePool.length ? loungePool : pool;
      if (pickList.length) {
        const yid = pickList[Math.floor(Math.random() * pickList.length)];
        const lines = YAP_LINES[yid] || ['Trao đổi chút nào!'];
        rigs[yid].say(lines[Math.floor(Math.random() * lines.length)], 3.5);
      }
    }

    // Manual WASD / Arrow-key movement ONLY for the logged-in character (activePlayerId)
    let playerManualMoving = false;
    if (activePlayerId && keysHeld.size && rigs[activePlayerId] && agentMeta[activePlayerId]) {
      let kx = 0, kz = 0;
      if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) kx -= 1;
      if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) kx += 1;
      if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) kz -= 1;
      if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) kz += 1;
      if (kx || kz) {
        playerManualMoving = true;
        const len = Math.hypot(kx, kz);
        const pr = rigs[activePlayerId];
        const pm = agentMeta[activePlayerId];
        const nx = Math.max(-7.8, Math.min(7.8, pr.root.position.x + (kx / len) * 2.8 * dt));
        const nz = Math.max(-6.6, Math.min(6.6, pr.root.position.z + (kz / len) * 2.8 * dt));
        pr.root.position.x = nx; pr.root.position.z = nz;
        pr.root.rotation.y = Math.atan2(kx, kz);
        pr.setPose('stand'); pr.isWalking = true;
        pm.target = { x: nx, z: nz, rotY: pr.root.rotation.y, pose: 'stand', sitY: 0 };
        pm.mode = 'manual';
        pm.nextMoveAt = t + 16;
        onLocalMove?.(activePlayerId, nx, nz, pr.root.rotation.y, 'stand');
      }
    }

    // Autonomous free-roaming & task-driven movement (calm frequency + collision avoidance)
    for (const [id, r] of Object.entries(rigs)) {
      const m = agentMeta[id];
      if (t > m.nextMoveAt && id !== activePlayerId && !remoteControlled.has(id)) {
        if (r.state === 'idle') {
          if (id === 'founder') {
            m.nextMoveAt = t + 8 + Math.random() * 6;
            const roll = Math.random();
            if (m.mode !== 'home' && roll < 0.25) {
              assignSpot('founder', m.home, 'home');
            } else if (roll < 0.78) {
              const team = Object.keys(rigs).filter(k => k !== 'founder');
              const targetId = team[Math.floor(Math.random() * team.length)];
              const wm = agentMeta[targetId].home;
              const sideX = wm.x >= 0 ? -0.95 : 0.95;
              const checkSpot = { x: wm.x + sideX, z: wm.z - 0.15, rotY: sideX > 0 ? Math.PI / 2 : -Math.PI / 2, pose: 'stand' };
              if (assignSpot('founder', checkSpot, 'check')) {
                const checkLines = [
                  `${targetId.toUpperCase()} ơi, tiến độ tới đâu rồi?`,
                  `Để tớ ngó qua task của ${targetId.toUpperCase()} chút nhé!`,
                  `Cần tớ duyệt bài nào không ${targetId.toUpperCase()}?`,
                  `Gốm hôm nay xinh quá, ${targetId.toUpperCase()} làm tốt lắm~`
                ];
                r.say(checkLines[Math.floor(Math.random() * checkLines.length)], 3.8);
              }
            } else {
              const sp = pickFreeSpot(loungeSpots, 'founder') || pickFreeSpot(roamSpots, 'founder');
              if (sp) assignSpot('founder', sp, 'lounge');
            }
          } else {
            m.nextMoveAt = t + 16 + Math.random() * 14;
            if (m.mode !== 'home' || Math.random() < 0.35) {
              if (m.mode !== 'home' && Math.random() < 0.65) {
                assignSpot(id, m.home, 'home');
              } else {
                const spot = pickFreeSpot(roamSpots, id);
                if (spot) assignSpot(id, spot, 'roam');
              }
            }
          }
        } else if (r.state === 'working') {
          m.nextMoveAt = t + 12 + Math.random() * 10;
          if (id === 'glia') {
            const workers = Object.keys(rigs).filter(k => k !== 'glia' && rigs[k].state === 'working');
            if (workers.length) {
              const targetId = workers[Math.floor(Math.random() * workers.length)];
              const wm = agentMeta[targetId].home;
              const sideX = wm.x >= 0 ? -0.95 : 0.95;
              const checkSpot = { x: wm.x + sideX, z: wm.z - 0.15, rotY: sideX > 0 ? -Math.PI / 2 : Math.PI / 2, pose: 'stand' };
              if (!assignSpot('glia', checkSpot, 'check')) assignSpot('glia', m.home, 'home');
            } else {
              const sp = pickFreeSpot(loungeSpots, 'glia');
              if (sp) assignSpot('glia', sp, 'lounge');
            }
          } else if (id === 'kai' && Math.random() < 0.25) {
            assignSpot('kai', { x: -7.5, z: -1.0, rotY: -Math.PI / 2, pose: 'stand' }, 'roam');
          } else if (Math.random() < 0.15) {
            const sp = pickFreeSpot(loungeSpots, id);
            if (sp) assignSpot(id, sp, 'lounge');
          } else {
            assignSpot(id, m.home, 'home');
          }
        }
      }

      // Smooth walking toward target + gentle separation steering so agents never overlap
      const dx = m.target.x - r.root.position.x;
      const dz = m.target.z - r.root.position.z;
      const distToTarget = Math.hypot(dx, dz);
      if (id === activePlayerId && playerManualMoving) {
        // manual movement already updated position & walking state
      } else if (distToTarget > 0.06) {
        r.isWalking = true;
        r.setPose('stand');
        let vx = dx / distToTarget;
        let vz = dz / distToTarget;
        for (const [oid, or] of Object.entries(rigs)) {
          if (oid === id) continue;
          const sx = r.root.position.x - or.root.position.x;
          const sz = r.root.position.z - or.root.position.z;
          const sd = Math.hypot(sx, sz);
          if (sd > 0.001 && sd < 0.95) {
            const push = (0.95 - sd) * 1.8;
            vx += (sx / sd) * push;
            vz += (sz / sd) * push;
          }
        }
        const vLen = Math.hypot(vx, vz) || 1;
        const step = Math.min(distToTarget, 2.3 * dt);
        r.root.position.x += (vx / vLen) * step;
        r.root.position.z += (vz / vLen) * step;
        r.root.rotation.y = Math.atan2(vx, vz);
      } else {
        r.isWalking = false;
        r.root.position.x = m.target.x;
        r.root.position.z = m.target.z;
        r.root.rotation.y = m.target.rotY;
        r.setPose(m.target.pose, m.target.sitY);
      }
      if (labels[id]) {
        labels[id].position.x = r.root.position.x;
        labels[id].position.z = r.root.position.z;
        labels[id].position.y = r.headTopY + (r.pose === 'sit' ? r.sitY - 0.02 : 0.16);
      }
      r.update(t);
      fx[id]?.update(t);
    }
    tickInbox(t);

    camera.position.set(target.x + Math.sin(theta) * dist, target.y + Math.sin(phi) * dist * 0.72, target.z + Math.cos(theta) * dist);
    camera.lookAt(target);
    renderer.render(scene, camera);
  }
  loop();

  return {
    rigs,
    setPlayer(id, moveCb) {
      activePlayerId = id || null;
      onLocalMove = moveCb || null;
    },
    applyRemoteMove(id, x, z, rotY, pose = 'stand') {
      if (!rigs[id] || !agentMeta[id] || id === activePlayerId) return;
      remoteControlled.add(id);
      agentMeta[id].target = { x, z, rotY, pose, sitY: 0 };
      agentMeta[id].mode = 'remote';
      agentMeta[id].nextMoveAt = clock.getElapsedTime() + 20;
    },
    applyRemoteSay(id, text) {
      if (rigs[id] && text) {
        rigs[id].face?.set('happy');
        rigs[id].say(String(text).slice(0, 90), 4.0);
      }
    },
    interactWith(actorId, targetId, actorLine, targetLine) {
      const tr = rigs[targetId], tm = agentMeta[targetId];
      if (!tr || !tm) return;
      if (actorId && actorId !== targetId && rigs[actorId] && agentMeta[actorId]) {
        const ar = rigs[actorId], am = agentMeta[actorId];
        const tx = tr.root.position.x, tz = tr.root.position.z;
        const ax = ar.root.position.x;
        const sideX = tx >= ax ? -0.92 : 0.92;
        const destX = Math.max(-7.8, Math.min(7.8, tx + sideX));
        const destZ = Math.max(-6.6, Math.min(6.6, tz + 0.08));
        const actorRot = Math.atan2(tx - destX, tz - destZ);
        const targetRot = Math.atan2(destX - tx, destZ - tz);
        am.target = { x: destX, z: destZ, rotY: actorRot, pose: 'stand', sitY: 0 };
        am.mode = 'manual';
        am.nextMoveAt = clock.getElapsedTime() + 14;
        tm.target = { ...tm.target, rotY: targetRot };
        tm.nextMoveAt = clock.getElapsedTime() + 10;
        ar.face?.set('happy');
        ar.say(actorLine, 4.2);
        onLocalMove?.(actorId, destX, destZ, actorRot, 'stand');
        setTimeout(() => {
          tr.face?.set('happy');
          tr.say(targetLine, 4.2);
        }, 650);
      } else {
        tr.face?.set('happy');
        tr.say(targetLine, 4.2);
      }
    },
    setApprovals(n, blocked = 0) {
      const prev = inboxState.n;
      inboxState.n = n | 0; inboxState.blocked = blocked | 0; paintInbox();
      if (inboxState.n > prev && prev >= 0 && rigs.founder) rigs.founder.say(`Có ${inboxState.n} bài chờ tớ duyệt!`, 4.5);
    },
    setCatalog,
    setAgentName(id, name) {
      const label = labels[id], rig = rigs[id];
      if (!label) return;
      label.userData.name = String(name || id).toUpperCase();
      delete labelTick[id];
      drawLabel(label, rig?.state || 'idle');
    },
    setAgentState(id, status, extra = '') {
      const rig = rigs[id], label = labels[id], meta = agentMeta[id];
      if (!rig) return;
      const prev = rig.state;
      rig.setState(status);
      fx[id]?.setState(status);
      // Automatic movement triggers on task state transitions!
      if (meta && prev !== status) {
        if (status === 'planning') {
          const sp = pickFreeSpot(loungeSpots, id) || loungeSpots[huddleIndex++ % loungeSpots.length];
          assignSpot(id, sp, 'lounge');
          meta.nextMoveAt = clock.getElapsedTime() + 12;
        } else if (status === 'working') {
          if (id === 'glia') {
            assignSpot('glia', loungeSpots[0], 'lounge');
          } else {
            assignSpot(id, meta.home, 'home');
          }
          meta.nextMoveAt = clock.getElapsedTime() + 5;
        } else if (status === 'completed') {
          meta.nextMoveAt = clock.getElapsedTime() + 4;
        }
      }
      const key = status + '|' + extra;
      if (label && labelTick[id] !== key) { labelTick[id] = key; drawLabel(label, status, extra); }
    },
  };
}
