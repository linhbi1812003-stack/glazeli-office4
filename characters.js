// Glazeli Studio — Collectible Designer Vinyl-Toy Chibi Characters
// Procedural sculpted hair shells, pleated outfits, detailed faces, and live animations.
import * as THREE from 'three';

export const SPECS = {
  glia: {
    lashes: true, gender: 'f',
    skin: 0xffdfd0, hair: 0x8b5a3c, top: 0xf6a6b8, inner: 0xfff9f6, bottom: 0xf6a6b8,
    accent: 0xffd24c, bag: 0xf08ca4, strap: 0xf08ca4, boot: 0xf5c842, sole: 0xe6a82e,
    eye: 0x221512, blush: '#ff7d8d', style: 'dress', scale: 1.03,
  },
  mira: {
    lashes: true, gender: 'f',
    skin: 0xffdfd0, hair: 0xb5592a, top: 0x6fd1b8, inner: 0xffffff, bottom: 0x6fd1b8,
    accent: 0xef5a8b, bag: 0xb99ce6, strap: 0xb99ce6, boot: 0xf5c842, sole: 0xe6a82e,
    eye: 0x221512, blush: '#ff7d8d', style: 'pinafore', scale: 1.0,
  },
  kai: {
    lashes: false, gender: 'm',
    skin: 0xf8d3be, hair: 0xc45a2d, top: 0xf4ebd9, inner: 0xf4ebd9, bottom: 0xb36446,
    accent: 0xb36446, bag: 0x9c6b4e, strap: 0x9c6b4e, boot: 0x7a4b32, sole: 0x5c3622,
    eye: 0x221512, blush: '#ff8278', style: 'overalls', scale: 1.02,
  },
  lumi: {
    lashes: true, gender: 'f',
    skin: 0xffdfd0, hair: 0xf59ab0, top: 0xf7d452, inner: 0xfffaf0, bottom: 0xf7d452,
    accent: 0xf27999, bag: 0xf59ab0, strap: 0xf59ab0, boot: 0xf08c42, sole: 0xd9722b,
    eye: 0x221512, blush: '#ff7d8d', style: 'dress', scale: 0.99,
  },
  pip: {
    lashes: true, gender: 'f',
    skin: 0xffdfd0, hair: 0x8c5c40, top: 0xc7b2eb, inner: 0xf5ebd6, bottom: 0x4e5c8a,
    accent: 0xb99ce6, bag: 0xf5ebd6, strap: 0xe6d6b8, boot: 0x3e4b78, sole: 0x2c3659,
    eye: 0x221512, blush: '#ff7d8d', style: 'sweater_skirt', scale: 1.01,
  },
  zen: {
    lashes: false, gender: 'm',
    skin: 0xffdfd0, hair: 0x7a4b32, top: 0xf48484, inner: 0xfff8f5, bottom: 0xf5ebd6,
    accent: 0xe8dff5, bag: 0xf48484, strap: 0xf48484, boot: 0xf5c842, sole: 0xe6a82e,
    eye: 0x221512, blush: '#ff7d8d', style: 'tee_shorts', scale: 1.01,
  },
  vera: {
    lashes: true, gender: 'f',
    skin: 0xffdfd0, hair: 0x262428, top: 0x53a877, inner: 0xffffff, bottom: 0x3a7a56,
    accent: 0x53a877, bag: 0xb88b5e, strap: 0xb88b5e, boot: 0x7a4b32, sole: 0x5c3622,
    eye: 0x181518, blush: '#ff7d8d', style: 'tee_shorts', scale: 1.0,
  },
  kino: {
    lashes: false, gender: 'm',
    skin: 0xf8d3be, hair: 0x4a3228, top: 0xeb7868, inner: 0xf7efe2, bottom: 0x4d6c94,
    accent: 0xeeb844, bag: 0x4d6c94, strap: 0x4d6c94, boot: 0xf7f3eb, sole: 0x8c5a3c,
    eye: 0x221512, blush: '#ff8278', style: 'varsity', scale: 1.01,
  },
  founder: { // Lỉnh Bao — the Founder (not an AI agent). Black beret, oversized black leather jacket, wide-leg black pants & chunky black sneakers.
    lashes: true, gender: 'f',
    skin: 0xffdfd0, hair: 0x1d1b20, top: 0x1f1f24, inner: 0xf4f2ee, bottom: 0x18181c,
    accent: 0xd8c89e, bag: 0x141418, strap: 0x141418, boot: 0x1a1a1f, sole: 0x2b2b32,
    eye: 0x221512, blush: '#ff7d8d', style: 'leather_jacket', scale: 1.02,
  },
  nova: {
    lashes: false, gender: 'm',
    skin: 0xffdfd0, hair: 0xb3825c, top: 0x6ec6e6, inner: 0xffffff, bottom: 0x5b7da8,
    accent: 0x7be0d6, bag: 0x7be0d6, strap: 0x7be0d6, boot: 0xf5c842, sole: 0xe6a82e,
    eye: 0x221512, blush: '#ff7d8d', style: 'vest_shorts', scale: 1.0,
  },
};

const skinM = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.52, metalness: 0.0, clearcoat: 0.10, clearcoatRoughness: 0.52 });
const clayM = (c, r = 0.48) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0.0, clearcoat: 0.16, clearcoatRoughness: 0.45 });
const bootMat = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, metalness: 0.0, clearcoat: 0.24, clearcoatRoughness: 0.32 });
const glossM = (c, r = 0.10) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0.02, clearcoat: 0.88, clearcoatRoughness: 0.08 });
const flatM = (c, extra = {}) => new THREE.MeshBasicMaterial({ color: c, ...extra });

function mk(geo, mat, { pos, rot, scl, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scl) m.scale.set(...scl);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  return m;
}
const sph = (r, m, o) => mk(new THREE.SphereGeometry(r, 32, 24), m, o);
const cap = (r, l, m, o) => mk(new THREE.CapsuleGeometry(r, l, 12, 20), m, o);
const cyl = (rt, rb, h, m, o, seg = 28) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), m, o);
const box = (w, h, d, m, o) => mk(new THREE.BoxGeometry(w, h, d), m, o);
const tor = (r, t, m, o, arc = Math.PI * 2) => mk(new THREE.TorusGeometry(r, t, 12, 30, arc), m, o);

function strand(pts, r, m, seg = 20) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, seg, r, 14, false);
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

/* ------------------------------------------------------------------ pleated A-line skirt/dress geometry */
function makePleatedDressGeo(rt, rb, h, pleats = 14, depth = 0.012) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, pleats * 4, 8, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = Math.max(0, 0.5 - y / h); // 0 at top, 1 at bottom hem
    const ang = Math.atan2(z, x);
    const wave = 1 + (depth / Math.max(0.1, rb)) * Math.sin(ang * pleats) * t * t;
    pos.setX(i, x * wave);
    pos.setZ(i, z * wave);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ seamless sculpted vinyl-toy hair shell */
function buildSculptedHairShell(R, mat, { bangs = 'full', backLen = 0.18, flare = 0.18 } = {}) {
  const segU = 60, segV = 20;
  const rBase = R * 1.095;
  const positions = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV;
    const isInnerBevel = iv === segV;
    const s = isInnerBevel ? 0.96 : Math.min(1, t / 0.92);

    for (let iu = 0; iu <= segU; iu++) {
      const az = (iu / segU) * Math.PI * 2;
      const a = Math.atan2(Math.sin(az), Math.cos(az)); // -PI..PI, 0 = front (+Z)
      const frontMask = Math.exp(-Math.pow(a / 0.88, 4));

      let yBangs = 0.145;
      if (bangs === 'full') {
        yBangs = 0.140 + 0.025 * Math.pow(a / 0.9, 2) + 0.008 * Math.cos(a * 10);
      } else if (bangs === 'part') {
        yBangs = 0.245 - 0.125 * Math.min(1, Math.abs(a) / 0.88) + 0.008 * Math.cos(a * 6);
      } else { // messy
        yBangs = 0.140 + 0.024 * Math.sin(a * 11) + 0.015 * Math.cos(a * 5);
      }

      const yEnd = frontMask * yBangs + (1 - frontMask) * (-backLen);
      const thetaEnd = Math.acos(Math.max(-0.96, Math.min(0.96, yEnd / rBase)));
      const theta = s * thetaEnd;

      const rSph = rBase * Math.sin(theta);
      const yRaw = rBase * Math.cos(theta);

      const strandWave = (0.006 + 0.006 * s) * Math.cos(a * 16) * Math.sin(s * Math.PI);
      const bottomFlare = Math.max(0, -yRaw) * flare * (1 - frontMask * 0.7);
      const bevelScale = isInnerBevel ? 0.89 : 1.0;

      const rFinal = (rSph + strandWave + bottomFlare) * bevelScale;
      const x = Math.sin(a) * rFinal * 1.04;
      const z = Math.cos(a) * rFinal * 1.01 - 0.014;
      const y = yRaw * 0.955 + 0.015;

      positions.push(x, y, z);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + segU + 1;
      indices.push(a, b, a + 1);
      indices.push(b, b + 1, a + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* ------------------------------------------------------------------ airbrushed vinyl-toy head texture */
function makeHeadSkinMat(S) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + S.skin.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle warm shading near chin & hairline
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(210,140,120,0.12)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.85, 'rgba(220,145,125,0.10)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  for (const dx of [-96, 96]) {
    const g = ctx.createRadialGradient(512 + dx, 316, 4, 512 + dx, 316, 58);
    g.addColorStop(0, S.blush + 'a8');
    g.addColorStop(0.55, S.blush + '3c');
    g.addColorStop(1, S.blush + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(512 + dx, 316, 62, 42, 0, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.52, metalness: 0.0, clearcoat: 0.10, clearcoatRoughness: 0.52 });
}

/* ------------------------------------------------------------------ clean tactile outfit texture */
function makeOutfitMat(S) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + S.top.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 512, 512);

  const sh = ctx.createLinearGradient(0, 0, 0, 512);
  sh.addColorStop(0, 'rgba(255,255,255,0.18)');
  sh.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, 512, 512);

  if (S.style === 'striped_sweater') {
    const sg = ctx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0.00, '#a9b8d9');
    sg.addColorStop(0.14, '#8d7e7a');
    sg.addColorStop(0.28, '#a9b8d9');
    sg.addColorStop(0.42, '#ece3b8');
    sg.addColorStop(0.56, '#8d7e7a');
    sg.addColorStop(0.70, '#a9b8d9');
    sg.addColorStop(0.84, '#ece3b8');
    sg.addColorStop(1.00, '#a9b8d9');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);
  }

  if (S.style === 'pinafore') {
    for (const cx of [128, 384]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(cx - 26, 200, 52, 42, 14); ctx.fill();
      ctx.fillStyle = '#3d2c2e';
      ctx.beginPath(); ctx.arc(cx - 9, 218, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 9, 218, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff85a6';
      ctx.beginPath(); ctx.arc(cx - 15, 224, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 15, 224, 3.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.50, metalness: 0.0, clearcoat: 0.12, clearcoatRoughness: 0.52 });
}

/* ------------------------------------------------------------------ detailed button-eye chibi face */
function buildFace(S, R) {
  const face = new THREE.Group();
  const eyeMat = glossM(S.eye, 0.06), white = flatM(0xffffff);
  const z = R * 0.96;
  const ex = 0.125, ey = -0.040;

  const browM = clayM(S.hair, 0.55);
  for (const sx of [-1, 1]) {
    const brow = tor(0.036, 0.007, browM, { shadow: false }, Math.PI * 0.72);
    brow.position.set(sx * ex, ey + 0.072, z + 0.002);
    brow.rotation.z = 0.38 + sx * -0.10;
    brow.lookAt(sx * ex * 2.2, (ey + 0.072) * 1.4, z * 2);
    face.add(brow);
  }

  // Cute tiny sculpted button nose
  face.add(sph(0.017, skinM(0xf2b5a0), { pos: [0, ey - 0.025, z + 0.022], scl: [1.15, 0.80, 0.75], shadow: false }));

  const eyesOpen = new THREE.Group(), pupils = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(sx * ex, ey, z);
    eye.lookAt(sx * ex * 2.2, ey * 1.4, z * 2);
    eye.add(
      sph(0.048, eyeMat, { scl: [0.96, 1.08, 0.52], shadow: false }),
      sph(0.016, white, { pos: [0.014, 0.018, 0.023], shadow: false }),
      sph(0.007, white, { pos: [-0.012, -0.014, 0.023], shadow: false })
    );
    if (S.lashes) {
      const lash = tor(0.050, 0.006, eyeMat, { pos: [0, 0.004, 0.004], rot: [0, 0, Math.PI * 0.15], shadow: false }, Math.PI * 0.7);
      eye.add(lash);
    }
    eyesOpen.add(eye);
    pupils.push(eye);
  }

  const eyesHappy = new THREE.Group();
  for (const sx of [-1, 1]) {
    const a = tor(0.040, 0.011, eyeMat, { shadow: false }, Math.PI);
    a.position.set(sx * ex, ey - 0.004, z + 0.006);
    a.lookAt(sx * ex * 2.2, ey * 1.4, z * 2);
    eyesHappy.add(a);
  }

  const my = -0.100, mz = z + 0.015, dark = flatM(0xc43b5a);
  const mouths = {
    smile: mk(new THREE.CircleGeometry(0.036, 22, Math.PI, Math.PI), dark, { shadow: false }),
    grin: mk(new THREE.CircleGeometry(0.046, 22, Math.PI, Math.PI), dark, { shadow: false }),
    o: tor(0.014, 0.007, dark, { shadow: false }),
    frown: tor(0.024, 0.008, dark, { shadow: false }, Math.PI),
  };
  mouths.smile.add(sph(0.015, flatM(0xff8ca4), { pos: [0, -0.018, 0.003], scl: [1.3, 0.65, 0.25], shadow: false }));
  mouths.grin.add(sph(0.019, flatM(0xff8ca4), { pos: [0, -0.022, 0.003], scl: [1.3, 0.65, 0.25], shadow: false }));
  for (const m of Object.values(mouths)) { m.position.set(0, my, mz); m.visible = false; face.add(m); }
  mouths.frown.position.y = my - 0.022;
  mouths.smile.visible = true;

  face.add(eyesOpen, eyesHappy);
  eyesHappy.visible = false;

  return {
    group: face, eyesOpen, pupils, mouths, expr: 'idle',
    set(expr) {
      this.expr = expr;
      eyesOpen.visible = expr !== 'happy';
      eyesHappy.visible = expr === 'happy';
      Object.values(mouths).forEach(m => { m.visible = false; m.scale.set(1, 1, 1); });
      mouths[{ idle: 'smile', focus: 'smile', think: 'o', happy: 'grin', error: 'frown' }[expr] || 'smile'].visible = true;
    },
    yap(t, active) {
      if (!active || this.expr === 'error') {
        const cur = mouths[{ idle: 'smile', focus: 'smile', think: 'o', happy: 'grin', error: 'frown' }[this.expr] || 'smile'];
        cur.scale.y = 1;
        return;
      }
      const open = 0.55 + Math.abs(Math.sin(t * 15)) * 0.95;
      mouths.smile.visible = false; mouths.o.visible = false; mouths.grin.visible = true;
      mouths.grin.scale.set(0.95, open, 1);
    },
    blink(k) { eyesOpen.scale.y = k; },
    look(x, y) {
      pupils.forEach(p => {
        if (p.userData.bx === undefined) { p.userData.bx = p.position.x; p.userData.by = p.position.y; }
        p.position.x = p.userData.bx + x; p.position.y = p.userData.by + y;
      });
    },
  };
}

/* ------------------------------------------------------------------ 9 sculpted vinyl-toy hairstyles & accessories */
function buildHair(id, S, R, head) {
  const hair = clayM(S.hair, 0.44);

  const addHeadphones = (bandColor, cupColor) => {
    head.add(tor(R * 1.09, 0.027, clayM(bandColor, 0.40), { pos: [0, 0.05, 0.01] }, Math.PI));
    for (const sx of [-1, 1]) {
      head.add(cyl(0.088, 0.088, 0.068, clayM(cupColor, 0.36), { pos: [sx * R * 1.09, -0.03, 0.01], rot: [0, 0, Math.PI / 2] }));
      head.add(tor(0.078, 0.017, clayM(0xffffff, 0.5), { pos: [sx * R * 1.03, -0.03, 0.01], rot: [0, Math.PI / 2, 0] }));
    }
  };

  switch (id) {
    case 'glia': { // Warm brown sculpted bob + 5-point golden star clip
      head.add(buildSculptedHairShell(R, hair, { bangs: 'part', backLen: 0.21, flare: 0.22 }));
      const starM = glossM(S.accent, 0.18);
      const star = new THREE.Group();
      star.position.set(-0.20, 0.23, 0.30);
      star.rotation.set(-0.28, -0.36, 0.22);
      star.add(sph(0.030, starM, { scl: [1, 1, 0.45] }));
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + Math.PI / 2;
        star.add(mk(new THREE.ConeGeometry(0.019, 0.044, 8), starM, {
          pos: [Math.cos(a) * 0.034, Math.sin(a) * 0.034, 0],
          rot: [0, 0, a - Math.PI / 2],
        }));
      }
      head.add(star);
      break;
    }
    case 'mira': { // Ginger sculpted hair + twin low pigtails + rose-pink round glasses
      head.add(buildSculptedHairShell(R, hair, { bangs: 'full', backLen: 0.10, flare: 0.08 }));
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 6; i++) { // braid: overlapping tilted links
          head.add(sph(0.056 - i * 0.0035, hair, { pos: [sx * (0.335 + i * 0.012), -0.03 - i * 0.062, -0.05 + i * 0.004], scl: [1.0, 1.22, 0.95], rot: [0, 0, sx * (i % 2 ? 0.38 : -0.38)] }));
        }
        head.add(sph(0.036, clayM(S.accent), { pos: [sx * 0.405, -0.405, -0.03], scl: [1.2, 0.8, 1] }));
        head.add(sph(0.042, clayM(S.accent), { pos: [sx * 0.325, -0.0, -0.05] }));
        const g = tor(0.088, 0.016, glossM(S.accent, 0.18), { shadow: false });
        g.position.set(sx * 0.125, -0.040, R * 1.03);
        g.lookAt(sx * 0.28, -0.045, 2);
        head.add(g);
        head.add(cap(0.008, 0.14, glossM(S.accent, 0.18), { pos: [sx * 0.21, -0.035, R * 0.85], rot: [Math.PI / 2, 0, 0], shadow: false }));
      }
      head.add(cap(0.009, 0.055, glossM(S.accent, 0.18), { pos: [0, -0.036, R * 1.04], rot: [0, 0, Math.PI / 2], shadow: false }));
      break;
    }
    case 'kai': { // Boyish tousled auburn short hair + crown tufts
      head.add(buildSculptedHairShell(R, hair, { bangs: 'messy', backLen: 0.05, flare: 0.04 }));
      for (const [x, y, z, rx, rz] of [[-0.12, 0.37, 0.04, 0.22, 0.38], [0.02, 0.39, 0.02, 0.12, -0.15], [0.15, 0.36, 0.05, 0.22, -0.42]]) {
        head.add(mk(new THREE.ConeGeometry(0.062, 0.13, 12), hair, { pos: [x, y, z], rot: [rx, 0, rz] }));
      }
      for (const [x, y, z, rx, rz] of [[-0.24, 0.30, -0.02, 0.0, 0.85], [0.25, 0.30, -0.02, 0.0, -0.85], [0.0, 0.33, -0.17, -0.7, 0.0]]) {
        head.add(mk(new THREE.ConeGeometry(0.055, 0.115, 12), hair, { pos: [x, y, z], rot: [rx, 0, rz] }));
      }
      head.add(strand([[0.03, 0.40, 0.10], [0.05, 0.49, 0.13], [0.13, 0.54, 0.10]], 0.016, hair));
      head.add(sph(0.016, hair, { pos: [0.13, 0.54, 0.10] }));
      break;
    }
    case 'lumi': { // Pastel sakura-pink sculpted hair + twin high pigtails with bow ties
      head.add(buildSculptedHairShell(R, hair, { bangs: 'full', backLen: 0.09, flare: 0.06 }));
      for (const sx of [-1, 1]) {
        head.add(sph(0.118, hair, { pos: [sx * 0.19, 0.335, -0.04] }));
        head.add(tor(0.09, 0.022, clayM(S.accent, 0.55), { pos: [sx * 0.19, 0.265, -0.04], rot: [Math.PI / 2 - 0.1, 0, sx * 0.5], scl: [1, 1, 1.2] }));
        head.add(sph(0.03, clayM(S.accent), { pos: [sx * 0.265, 0.30, 0.03], scl: [1.3, 0.8, 0.6], rot: [0, 0, sx * 0.5] }));
      }
      break;
    }
    case 'pip': { // Long wavy chestnut hair + tilted lavender beret
      head.add(buildSculptedHairShell(R, hair, { bangs: 'part', backLen: 0.30, flare: 0.24 }));
      const beretM = clayM(S.accent, 0.54);
      head.add(sph(0.36, beretM, { pos: [0.02, 0.30, -0.02], rot: [0.08, 0, -0.14], scl: [1.10, 0.44, 1.08] }));
      head.add(tor(0.28, 0.032, clayM(0xa585d8, 0.56), { pos: [0.01, 0.22, -0.02], rot: [Math.PI / 2 - 0.08, -0.14, 0] }));
      head.add(cap(0.016, 0.04, beretM, { pos: [0.03, 0.45, -0.02], rot: [0, 0, -0.18] }));
      [[-0.14, 0.054], [-0.21, 0.051], [-0.28, 0.048], [-0.35, 0.045], [-0.42, 0.04]].forEach(([y, r], i) => {
        head.add(sph(r, hair, { pos: [-0.35 + i * 0.004, y, 0.07 - i * 0.012], scl: [1.12, 1.0, 1.0], rot: [0, 0, i % 2 ? 0.3 : -0.3] }));
      });
      head.add(sph(0.032, clayM(S.accent, 0.5), { pos: [-0.334, -0.47, 0.02], scl: [1.2, 0.8, 0.9] }));
      break;
    }
    case 'zen': { // Boyish tousled chocolate-brown short hair + chunky pastel headphones
      head.add(buildSculptedHairShell(R, hair, { bangs: 'messy', backLen: 0.05, flare: 0.04 }));
      for (const [th, ph, r] of [[0.0, 0, 0.075], [0.45, 0.0, 0.07], [0.45, 1.3, 0.07], [0.45, -1.3, 0.07], [0.45, 2.6, 0.07], [0.45, -2.6, 0.07], [0.85, 0.35, 0.065], [0.85, -0.35, 0.065], [0.85, 1.35, 0.065], [0.85, -1.35, 0.065], [0.85, 2.3, 0.065], [0.85, -2.3, 0.065], [0.85, 3.14, 0.065]]) {
        head.add(sph(r, hair, { pos: [Math.sin(th) * Math.sin(ph) * 0.37, Math.cos(th) * 0.355 + 0.035, Math.sin(th) * Math.cos(ph) * 0.36 - 0.014] }));
      }
      addHeadphones(0xffffff, S.accent);
      break;
    }
    case 'founder': { // Trendy layered black wolfcut, wispy bangs, thin round metal glasses + tiny golden crown pin
      head.add(buildSculptedHairShell(R, hair, { bangs: 'part', backLen: 0.32, flare: 0.24 }));
      // Full, thick, voluminous layered wolfcut (dense overlapping back & side locks + curtain bangs)
      // 1) Dense back hair curtain (7 overlapping thick sculpted locks wrapping the back & sides)
      for (let i = -3; i <= 3; i++) {
        const ang = i * 0.38; // -1.14 .. +1.14 rad around the back (-Z)
        const bx = Math.sin(ang) * 0.34;
        const bz = -Math.cos(ang) * 0.33 - 0.02;
        const flareX = Math.sin(ang) * 0.44;
        const flareZ = -Math.cos(ang) * 0.43 - 0.02;
        // Upper-mid thick lock
        head.add(sph(0.115, hair, { pos: [bx, -0.10, bz], scl: [1.08, 1.35, 0.95] }));
        // Lower flared wolfcut lock
        head.add(sph(0.105, hair, { pos: [bx * 1.12, -0.24, bz * 1.10], scl: [1.05, 1.32, 0.92], rot: [0.18, ang, 0] }));
        // Soft tapered wolfcut end flicking slightly outward
        head.add(sph(0.072, hair, { pos: [flareX * 0.92, -0.35, flareZ * 0.92], scl: [0.95, 1.45, 0.85], rot: [0.35, ang, 0] }));
      }
      // 2) Thick face-framing wolfcut side layers (both cheeks/jawline -> chest)
      for (const sx of [-1, 1]) {
        head.add(sph(0.092, hair, { pos: [sx * 0.33, -0.06, 0.08], scl: [0.92, 1.45, 1.05], rot: [0.05, 0, sx * -0.10] }));
        head.add(sph(0.082, hair, { pos: [sx * 0.35, -0.21, 0.10], scl: [0.90, 1.35, 1.02], rot: [0.08, 0, sx * 0.12] }));
        head.add(sph(0.064, hair, { pos: [sx * 0.31, -0.33, 0.14], scl: [0.85, 1.35, 0.95], rot: [0.12, 0, sx * -0.22] }));
        // Soft wispy curtain bangs tucked under the beret
        head.add(strand([[sx * 0.03, 0.22, 0.34], [sx * 0.16, 0.12, 0.34], [sx * 0.26, -0.02, 0.27]], 0.038, hair));
      }
      const frameM = glossM(S.accent, 0.16);
      for (const sx of [-1, 1]) {
        const g = tor(0.088, 0.009, frameM, { shadow: false });
        g.position.set(sx * 0.125, -0.040, R * 1.03);
        g.lookAt(sx * 0.28, -0.045, 2);
        head.add(g);
        head.add(cap(0.005, 0.14, frameM, { pos: [sx * 0.21, -0.035, R * 0.85], rot: [Math.PI / 2, 0, 0], shadow: false }));
      }
      head.add(cap(0.006, 0.055, frameM, { pos: [0, -0.036, R * 1.04], rot: [0, 0, Math.PI / 2], shadow: false }));
      // Black beret tilted stylishly + tiny gold crown pin on the beret
      const beretM = clayM(0x1b1b20, 0.58);
      head.add(sph(0.365, beretM, { pos: [0.02, 0.30, -0.02], rot: [0.08, 0, -0.14], scl: [1.12, 0.44, 1.10] }));
      head.add(tor(0.285, 0.032, clayM(0x141418, 0.60), { pos: [0.01, 0.22, -0.02], rot: [Math.PI / 2 - 0.08, -0.14, 0] }));
      head.add(cap(0.015, 0.035, beretM, { pos: [0.03, 0.45, -0.02], rot: [0, 0, -0.18] }));
      const gold = glossM(0xf5c842, 0.18);
      const crown = new THREE.Group();
      crown.position.set(0.20, 0.31, 0.24); crown.rotation.set(-0.25, 0.35, -0.25);
      crown.add(cyl(0.042, 0.046, 0.020, gold));
      for (let i = -1; i <= 1; i++) crown.add(mk(new THREE.ConeGeometry(0.016, 0.040, 8), gold, { pos: [i * 0.032, 0.032, 0] }));
      head.add(crown);
      break;
    }
    case 'vera': { // Sleek jet-black blunt bob + subtle hairclip
      head.add(buildSculptedHairShell(R, hair, { bangs: 'full', backLen: 0.22, flare: 0.14 }));
      head.add(cap(0.012, 0.055, glossM(0xd8f3e5), { pos: [0.19, 0.21, 0.29], rot: [0, 0, -0.3] }));
      break;
    }
    case 'kino': { // Boyish short dark-brown hair + ribbed mustard-yellow knit beanie
      head.add(buildSculptedHairShell(R, hair, { bangs: 'messy', backLen: 0.04, flare: 0.02 }));
      const beanieM = clayM(S.accent, 0.62);
      head.add(mk(new THREE.SphereGeometry(R * 1.10, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.48), beanieM, { pos: [0, 0.09, -0.02] }));
      head.add(tor(R * 1.00, 0.052, clayM(0xdca432, 0.64), { pos: [0, 0.21, -0.01], rot: [Math.PI / 2 + 0.06, 0, 0], scl: [1.02, 1.04, 0.85] }));
      break;
    }
    case 'nova': { // Boyish fluffy wavy ash-caramel hair + mint-cyan headphones
      head.add(buildSculptedHairShell(R, hair, { bangs: 'part', backLen: 0.08, flare: 0.16 }));
      head.add(sph(0.125, hair, { pos: [0.04, 0.385, 0.13], scl: [1.35, 0.78, 1.05], rot: [0.25, 0, -0.18] }));
      head.add(sph(0.085, hair, { pos: [0.17, 0.39, 0.08], scl: [1.25, 0.8, 0.95], rot: [0.2, 0, -0.35] }));
      addHeadphones(S.accent, S.accent);
      break;
    }
  }
}

/* ------------------------------------------------------------------ props */
function buildProp(id, S) {
  const g = new THREE.Group();
  switch (id) {
    case 'glia': g.add(box(0.16, 0.21, 0.022, clayM(0xfffaf3, 0.4)), box(0.13, 0.17, 0.006, flatM(0x88dfd1), { pos: [0, 0, 0.013] })); break;
    case 'mira': g.add(tor(0.068, 0.014, glossM(S.accent), { pos: [0, 0.07, 0] }), cap(0.015, 0.08, clayM(0x8b6f52), { pos: [0, -0.04, 0] })); break;
    case 'kai': {
      const pts = [[0, 0], [0.04, 0], [0.065, 0.04], [0.07, 0.09], [0.05, 0.14], [0.032, 0.17], [0.04, 0.19]].map(([x, y]) => new THREE.Vector2(x, y));
      g.add(mk(new THREE.LatheGeometry(pts, 20), clayM(0x69c7b8, 0.42), { pos: [0, -0.07, 0] }));
      break;
    }
    case 'lumi': {
      g.add(cap(0.010, 0.16, clayM(0x63b86d), { pos: [0, 0.04, 0] }));
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        g.add(sph(0.022, clayM(0xffffff), { pos: [Math.cos(a) * 0.032, 0.14 + Math.sin(a) * 0.032, 0.01] }));
      }
      g.add(sph(0.022, clayM(0xffd24c), { pos: [0, 0.14, 0.016] }));
      break;
    }
    case 'pip': {
      const pal = cyl(0.11, 0.11, 0.018, clayM(0xf5dcb4), { rot: [Math.PI / 2, 0, 0] }); pal.scale.set(1, 1, 0.8); g.add(pal);
      [0xff6e9c, 0xffcc4d, 0x67d4a4, 0x67b3ff].forEach((c, i) => g.add(sph(0.022, clayM(c, 0.35), { pos: [-0.05 + (i % 2) * 0.07, 0.045 - Math.floor(i / 2) * 0.07, 0.014], scl: [1, 1, 0.5] })));
      break;
    }
    case 'zen':
      g.add(sph(0.088, clayM(0xffffff, 0.42), { scl: [1.3, 0.95, 0.3] }));
      for (let i = 0; i < 3; i++) g.add(sph(0.014, flatM(0xf48484), { pos: [-0.036 + i * 0.036, 0, 0.032] }));
      break;
    case 'founder': { // small glazed mug
      g.add(cyl(0.052, 0.045, 0.085, glossM(0xe0805e), { pos: [0, 0, 0] }), tor(0.03, 0.01, glossM(0xe0805e), { pos: [0.06, 0, 0], rot: [0, 0, 0] }, Math.PI));
      break;
    }
    case 'vera':
      g.add(box(0.16, 0.21, 0.020, clayM(0xc9a27a)), box(0.13, 0.17, 0.01, clayM(0xffffff), { pos: [0, -0.005, 0.012] }), cyl(0.026, 0.026, 0.04, clayM(0x53a877, 0.35), { pos: [0.07, -0.08, 0.04], rot: [Math.PI / 2, 0, 0] }));
      break;
    case 'kino':
      g.add(box(0.20, 0.14, 0.020, clayM(0x2e2e36)), box(0.20, 0.036, 0.022, clayM(0xffffff), { pos: [0, 0.09, 0], rot: [0, 0, 0.18] }));
      break;
    case 'nova':
      g.add(box(0.20, 0.15, 0.020, clayM(0xfffaf3, 0.4)));
      [[0.045, 0xff6e9c], [0.08, 0xffcc4d], [0.115, 0x3bd4f2]].forEach(([h, c], i) => g.add(box(0.028, h, 0.01, clayM(c, 0.35), { pos: [-0.045 + i * 0.045, -0.055 + h / 2, 0.014] })));
      break;
  }
  return g;
}

/* ------------------------------------------------------------------ character rig */
export function buildCharacter(id, { pose = 'sit' } = {}) {
  const S = SPECS[id];
  const R = 0.345;
  const HS = 1.18;
  const root = new THREE.Group();
  root.userData.agent = id;
  const body = new THREE.Group();
  root.add(body);

  const skin = skinM(S.skin);
  const outfitM = makeOutfitMat(S);
  const innerM = clayM(S.inner);
  const botM = clayM(S.bottom);
  const bMat = bootMat(S.boot);
  const soleM = clayM(S.sole);
  const hipY = pose === 'sit' ? 0.30 : 0.36;
  const isDress = S.style === 'dress' || S.style === 'pinafore';

  if (isDress) {
    body.add(mk(makePleatedDressGeo(0.14, 0.255, 0.31, 14, 0.012), outfitM, { pos: [0, hipY + 0.155, 0] }));
    body.add(tor(0.11, 0.018, innerM, { pos: [0, hipY + 0.30, 0], rot: [Math.PI / 2, 0, 0] }));
    if (S.style === 'pinafore') {
      body.add(cyl(0.135, 0.145, 0.05, innerM, { pos: [0, hipY + 0.29, 0] }));
    }
  } else if (S.style === 'sweater_skirt') {
    body.add(cap(0.165, 0.12, outfitM, { pos: [0, hipY + 0.23, 0], scl: [1.08, 1, 0.92] }));
    body.add(mk(makePleatedDressGeo(0.17, 0.23, 0.13, 14, 0.010), botM, { pos: [0, hipY + 0.06, 0] }));
  } else if (S.style === 'overalls') {
    body.add(cap(0.16, 0.12, innerM, { pos: [0, hipY + 0.22, 0], scl: [1.06, 1, 0.9] }));
    body.add(cyl(0.165, 0.175, 0.11, botM, { pos: [0, hipY + 0.05, 0] }));
    body.add(box(0.22, 0.22, 0.04, botM, { pos: [0, hipY + 0.20, 0.15] }));
    body.add(box(0.13, 0.09, 0.02, clayM(0x9b5237), { pos: [0, hipY + 0.17, 0.17] }));
    for (const sx of [-1, 1]) {
      body.add(box(0.04, 0.18, 0.26, botM, { pos: [sx * 0.085, hipY + 0.29, 0.01] }));
      body.add(sph(0.018, glossM(0xf5c842), { pos: [sx * 0.085, hipY + 0.27, 0.165] }));
    }
  } else if (S.style === 'varsity') {
    body.add(cap(0.165, 0.12, outfitM, { pos: [0, hipY + 0.22, 0], scl: [1.08, 1, 0.92] }));
    body.add(box(0.065, 0.22, 0.03, innerM, { pos: [0, hipY + 0.22, 0.15] }));
    body.add(tor(0.115, 0.018, innerM, { pos: [0, hipY + 0.30, 0], rot: [Math.PI / 2, 0, 0] }));
    body.add(cyl(0.165, 0.175, 0.10, botM, { pos: [0, hipY + 0.05, 0] }));
  } else if (S.style === 'leather_jacket') {
    const leatherM = new THREE.MeshPhysicalMaterial({ color: S.top, roughness: 0.28, metalness: 0.08, clearcoat: 0.38, clearcoatRoughness: 0.26 });
    body.add(cap(0.175, 0.12, leatherM, { pos: [0, hipY + 0.22, 0], scl: [1.12, 1, 0.96] }));
    body.add(box(0.028, 0.20, 0.02, glossM(0xd4d4d8, 0.25), { pos: [0, hipY + 0.21, 0.165] }));
    body.add(tor(0.125, 0.024, leatherM, { pos: [0, hipY + 0.30, 0], rot: [Math.PI / 2, 0, 0] }));
    body.add(cyl(0.17, 0.185, 0.12, botM, { pos: [0, hipY + 0.05, 0] }));
    // Black crossbody bag + diagonal strap
    body.add(box(0.14, 0.15, 0.08, leatherM, { pos: [-0.19, hipY + 0.07, 0.03], rot: [0, 0, 0.10] }));
    body.add(tor(0.19, 0.012, clayM(S.strap, 0.38), { pos: [-0.01, hipY + 0.19, 0.01], rot: [0.15, 0.35, 0.65], scl: [1.05, 1.15, 0.95] }));
  } else if (S.style === 'striped_sweater') {
    body.add(cap(0.168, 0.12, outfitM, { pos: [0, hipY + 0.22, 0], scl: [1.08, 1, 0.92] }));
    body.add(tor(0.115, 0.020, outfitM, { pos: [0, hipY + 0.30, 0], rot: [Math.PI / 2, 0, 0] }));
    body.add(cyl(0.165, 0.175, 0.11, botM, { pos: [0, hipY + 0.05, 0] }));
    // Black crossbody bag + diagonal strap
    body.add(box(0.14, 0.15, 0.08, clayM(S.bag, 0.36), { pos: [-0.185, hipY + 0.07, 0.03], rot: [0, 0, 0.10] }));
    body.add(tor(0.185, 0.012, clayM(S.strap, 0.38), { pos: [-0.01, hipY + 0.19, 0.01], rot: [0.15, 0.35, 0.65], scl: [1.05, 1.15, 0.95] }));
  } else if (S.style === 'vest_shorts') {
    body.add(cap(0.155, 0.12, innerM, { pos: [0, hipY + 0.22, 0], scl: [1.04, 1, 0.88] }));
    body.add(cyl(0.17, 0.178, 0.21, outfitM, { pos: [0, hipY + 0.22, 0] }));
    for (const dy of [0.16, 0.22, 0.28]) body.add(tor(0.168, 0.016, outfitM, { pos: [0, hipY + dy, 0], rot: [Math.PI / 2, 0, 0] }));
    body.add(cyl(0.165, 0.175, 0.10, botM, { pos: [0, hipY + 0.05, 0] }));
  } else { // tee_shorts
    body.add(cap(0.16, 0.12, outfitM, { pos: [0, hipY + 0.22, 0], scl: [1.06, 1, 0.9] }));
    body.add(tor(0.11, 0.016, innerM, { pos: [0, hipY + 0.30, 0], rot: [Math.PI / 2, 0, 0] }));
    body.add(cyl(0.165, 0.175, 0.10, botM, { pos: [0, hipY + 0.05, 0] }));
  }

  // Mini backpack + matching straps
  if (['glia', 'mira', 'pip', 'vera', 'nova'].includes(id)) {
    body.add(box(0.22, 0.23, 0.12, clayM(S.bag), { pos: [0, hipY + 0.21, -0.19] }));
    for (const sx of [-1, 1]) body.add(tor(0.07, 0.016, clayM(S.strap), { pos: [sx * 0.105, hipY + 0.26, -0.05], rot: [0, Math.PI / 2, 0] }));
  }

  // Plump short legs + chunky rounded rain/chelsea boots with cuff rim
  const legs = {};
  const bareLegs = isDress || S.style === 'sweater_skirt' || S.style === 'tee_shorts' || S.style === 'vest_shorts';
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? -1 : 1;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.092, hipY, 0);
    const thigh = cap(0.068, 0.075, bareLegs ? skin : botM, { pos: [0, -0.06, 0] });
    const knee = new THREE.Group();
    knee.position.set(0, -0.11, 0);
    const shin = cap(0.062, 0.07, bareLegs ? skin : botM, { pos: [0, -0.055, 0] });
    const cuff = cyl(0.076, 0.080, 0.085, bMat, { pos: [0, -0.115, 0.01] });
    const cuffRim = tor(0.077, 0.010, bMat, { pos: [0, -0.072, 0.01], rot: [Math.PI / 2, 0, 0] });
    const isChunky = id === 'founder';
    const foot = sph(0.098, bMat, { pos: [0, -0.162, 0.048], scl: isChunky ? [1.14, 0.80, 1.44] : [0.96, 0.72, 1.30] });
    const sole = sph(0.099, soleM, { pos: [0, isChunky ? -0.198 : -0.195, 0.048], scl: isChunky ? [1.18, 0.42, 1.48] : [0.98, 0.28, 1.32] });
    knee.add(shin, cuff, cuffRim, foot, sole);
    if (isChunky) {
      knee.add(sph(0.056, clayM(0x2a2a30, 0.38), { pos: [0, -0.105, 0.075], scl: [1.05, 0.75, 0.55] }));
      knee.add(tor(0.084, 0.014, clayM(0xf5c842, 0.35), { pos: [0, -0.180, 0.048], rot: [Math.PI / 2, 0, 0], scl: [1.14, 1.44, 0.65] }));
    }
    hip.add(thigh, knee);
    body.add(hip);
    legs[side] = { hip, knee };
  }

  // Short Neck + Airbrushed Chubby Head + Soft Ears
  const neckY = hipY + 0.30;
  body.add(cyl(0.06, 0.07, 0.06, skin, { pos: [0, neckY, 0] }));
  const head = new THREE.Group();
  head.position.set(0, neckY + R * HS * 0.78, 0);
  head.scale.setScalar(HS);
  body.add(head);
  head.add(sph(R, makeHeadSkinMat(S), { rot: [0, -Math.PI / 2, 0], scl: [1.00, 0.94, 1.04] }));
  for (const sx of [-1, 1]) head.add(sph(0.068, skin, { pos: [sx * (R * 1.04), -0.04, -0.01], scl: [0.60, 0.96, 0.72] }));
  const face = buildFace(S, R);
  head.add(face.group);
  buildHair(id, S, R, head);

  // Plump Short Arms with cute puff shoulder & mitten-thumb hands
  const sleeveColor = S.style === 'varsity' ? S.inner : (isDress || S.style === 'vest_shorts') ? (S.style === 'pinafore' || S.style === 'vest_shorts' ? S.inner : S.skin) : S.top;
  const sleeveMat = (S.style === 'striped_sweater' || S.style === 'leather_jacket') ? (S.style === 'leather_jacket' ? new THREE.MeshPhysicalMaterial({ color: S.top, roughness: 0.28, metalness: 0.08, clearcoat: 0.38, clearcoatRoughness: 0.26 }) : outfitM) : (sleeveColor === S.skin ? skin : clayM(sleeveColor));
  const arms = {};
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.20, hipY + 0.30, 0.01);
    const puff = sph(0.056, sleeveMat, { pos: [0, -0.02, 0] });
    const upper = cap(0.050, 0.080, sleeveMat, { pos: [0, -0.07, 0] });
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.135, 0);
    const fore = cap(0.046, 0.070, (S.style === 'tee_shorts' || S.style === 'vest_shorts' || S.style === 'dress') ? skin : sleeveMat, { pos: [0, -0.055, 0] });
    const hand = new THREE.Group();
    hand.position.set(0, -0.13, 0);
    hand.add(sph(0.052, skin), sph(0.022, skin, { pos: [-sx * 0.036, 0.01, 0.022] }));
    elbow.add(fore, hand);
    shoulder.add(puff, upper, elbow);
    body.add(shoulder);
    arms[side] = { shoulder, elbow, hand };
  }
  const prop = buildProp(id, S);
  prop.position.set(0, 0.01, 0.085);
  arms.L.hand.add(prop);

  const bubble = makeBubble();
  bubble.position.set(0.50, neckY + R * HS * 0.78 + 0.50, 0);
  bubble.visible = false;
  body.add(bubble);

  root.scale.setScalar(S.scale);

  const yapBubble = makeYapBubble();
  yapBubble.position.set(0.58, neckY + R * HS * 0.78 + 0.42, 0);
  yapBubble.visible = false;
  body.add(yapBubble);

  const rig = {
    id, root, body, head, face, arms, legs, prop, bubble, yapBubble,
    state: 'idle', stateSince: 0, t0: Math.random() * 10,
    pose, sitY: 0.14, isWalking: false, isYapping: false, yapUntil: 0, hipY, neckY,
    say(text, duration = 3.6) {
      drawYapBubble(yapBubble, text);
      yapBubble.visible = !!text;
      rig.isYapping = !!text;
      rig.yapUntil = (rig.lastT || 0) + duration;
    },
  };
  rig.headTopY = (neckY + R * HS * 0.78 + R * HS + 0.28) * S.scale;
  rig.setPose = (newPose, sitY = rig.sitY) => {
    rig.pose = newPose;
    if (sitY !== undefined) rig.sitY = sitY;
    rig.body.position.y = newPose === 'sit' ? rig.sitY : 0;
  };
  rig.setPose(pose);
  rig.setState = (state) => {
    if (rig.state === state) return;
    rig.state = state;
    rig.stateSince = rig.lastT || 0;
    face.set({ idle: 'idle', planning: 'think', working: 'focus', completed: 'happy', failed: 'error' }[state] || 'idle');
    bubble.visible = state === 'planning';
  };
  rig.update = (t) => animate(rig, t);
  rig.setState('idle');
  animate(rig, 0);
  return rig;
}

function makeBubble() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.96)'; x.strokeStyle = '#d8c2c8'; x.lineWidth = 5;
  x.beginPath(); x.arc(64, 54, 40, 0, Math.PI * 2); x.fill(); x.stroke();
  x.beginPath(); x.arc(28, 106, 9, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#9a7f8b';
  [38, 64, 90].forEach(px => { x.beginPath(); x.arc(px, 56, 7, 0, Math.PI * 2); x.fill(); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(0.46, 0.46, 1); s.renderOrder = 10;
  return s;
}

/* ------------------------------------------------------------------ animation */
function makeYapBubble() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(1.35, 0.42, 1); s.renderOrder = 12;
  s.userData = { canvas: c };
  return s;
}
function drawYapBubble(sprite, text) {
  const c = sprite.userData.canvas, ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  if (!text) return;
  ctx.fillStyle = 'rgba(255,253,249,0.96)';
  ctx.strokeStyle = '#e8b4c8';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(14, 10, 484, 112, 34); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(76, 138, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a3d46';
  ctx.font = 'bold 34px Segoe UI, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  sprite.material.map.needsUpdate = true;
}

function animate(rig, t) {
  rig.lastT = t;
  const T = t + rig.t0, st = rig.state, { head, body, arms, legs, face } = rig;
  const since = t - rig.stateSince;
  const R = arms.R, L = arms.L;

  if (rig.isYapping && t > rig.yapUntil) {
    rig.isYapping = false;
    rig.yapBubble.visible = false;
  }

  body.scale.y = 1 + Math.sin(T * 1.8) * 0.012;
  const phase = (T % 4.2);
  face.blink(phase > 4.05 && st !== 'completed' ? 0.12 : 1);
  face.look(st === 'planning' ? 0.007 : Math.sin(T * 0.5) * 0.004, st === 'working' ? -0.007 : 0);
  face.yap(T, rig.isYapping);

  if (rig.isWalking) {
    const sw = Math.sin(t * 7.5);
    legs.L.hip.rotation.x = sw * 0.50;
    legs.R.hip.rotation.x = -sw * 0.50;
    legs.L.knee.rotation.x = Math.max(0, -sw) * 0.35;
    legs.R.knee.rotation.x = Math.max(0, sw) * 0.35;
    body.position.y = Math.abs(Math.sin(t * 7.5)) * 0.035;
  } else if (rig.pose === 'sit') {
    legs.L.hip.rotation.x = -Math.PI / 2 + 0.08;
    legs.R.hip.rotation.x = -Math.PI / 2 + 0.08;
    legs.L.knee.rotation.x = Math.PI / 2 - 0.08;
    legs.R.knee.rotation.x = Math.PI / 2 - 0.08;
    body.position.y = rig.sitY;
  } else {
    legs.L.hip.rotation.x = 0; legs.R.hip.rotation.x = 0;
    legs.L.knee.rotation.x = 0; legs.R.knee.rotation.x = 0;
    body.position.y = st === 'completed' ? Math.abs(Math.sin(since * 7)) * Math.max(0, 1 - since * 0.35) * 0.09 : 0;
  }

  head.rotation.set(0, Math.sin(T * 0.6) * 0.1, Math.sin(T * 0.9) * 0.03);

  let r = { s: -0.5, e: -0.9, z: 0.15 }, l = { s: -0.65, e: -1.1, z: -0.15 };
  if (rig.isWalking) {
    const sw = Math.sin(t * 7.5);
    r = { s: sw * 0.45, e: -0.25, z: 0.15 };
    l = { s: -sw * 0.45, e: -0.35, z: -0.15 };
  } else if (rig.pose === 'stand') {
    r = { s: -0.08, e: -0.15, z: 0.24 };
    l = { s: -0.12, e: -0.20, z: -0.24 };
  }

  if (!rig.isWalking) {
    if (rig.isYapping && st !== 'working') {
      const yw = Math.sin(T * 10);
      head.rotation.z = Math.sin(T * 4.5) * 0.08;
      head.rotation.x = Math.sin(T * 6) * 0.05;
      r = { s: -0.65 + yw * 0.25, e: -0.85 + Math.cos(T * 10) * 0.2, z: 0.35 };
      l = { s: -0.45 - yw * 0.2, e: -0.7, z: -0.25 };
    } else if (st === 'working') {
      const k = Math.sin(T * 16);
      r = { s: -0.75 + 0.06 * k, e: -0.85 + 0.12 * Math.sin(T * 16 + 1.2), z: 0.08 };
      l = { s: -0.75 - 0.05 * k, e: -0.85 + 0.1 * Math.cos(T * 16), z: -0.08 };
      head.rotation.x = 0.08 + Math.sin(T * 3) * 0.02;
    } else if (st === 'planning') {
      head.rotation.z = 0.14 + Math.sin(T * 1.5) * 0.03;
      r = { s: -1.85, e: -2.0, z: 0.0 };
      rig.bubble.position.y = rig.neckY + 0.3 + 0.55 + Math.sin(T * 2.5) * 0.04;
    } else if (st === 'completed') {
      r = { s: -2.5, e: -0.35 + Math.sin(T * 11) * 0.4, z: 0.65 };
      head.rotation.z = Math.sin(T * 5) * 0.06;
    } else if (st === 'failed') {
      head.rotation.x = 0.15;
      r = { s: -0.2, e: -0.2, z: 0.15 }; l = { s: -0.2, e: -0.2, z: -0.15 };
    }
  }
  setArm(R, r, 1); setArm(L, l, -1);
}

function setArm(arm, p, sx) {
  const k = 0.18;
  arm.shoulder.rotation.x += (p.s - arm.shoulder.rotation.x) * k;
  arm.shoulder.rotation.z += (sx * p.z - arm.shoulder.rotation.z) * k;
  arm.elbow.rotation.x += (p.e - arm.elbow.rotation.x) * k;
}

export function renderPortrait(id, size = 192, bg = null) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff8ed, 0xb9aaa0, 2.3));
  const sun = new THREE.DirectionalLight(0xfff1df, 1.9); sun.position.set(2, 4, 5); scene.add(sun);
  const rig = buildCharacter(id, { pose: 'stand' });
  rig.root.scale.setScalar(1); rig.setState('completed'); rig.update(0.3);
  rig.arms.R.shoulder.rotation.x = -0.1; rig.arms.R.elbow.rotation.x = -0.1;
  rig.root.rotation.y = -0.18;
  scene.add(rig.root);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  const hy = rig.head.position.y;
  cam.position.set(0.15, hy + 0.1, 4.0);
  cam.lookAt(0, hy - 0.1, 0);
  if (bg) scene.background = new THREE.Color(bg);
  renderer.render(scene, cam);
  const url = canvas.toDataURL('image/png');
  renderer.dispose(); renderer.forceContextLoss?.();
  return url;
}
