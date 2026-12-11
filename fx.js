// Per-character status FX: role-specific "working" props, ✔ / ! badges, and a floor status ring.
// Purely visual — driven by rig state from office.js (setAgentState). No backend dependency.
import * as THREE from 'three';

const std = (color, rough = 0.55, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const glow = (color, k = 0.35) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity: k });

function add(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  parent.add(m);
  return m;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 20) => new THREE.CylinderGeometry(rt, rb, h, s);
const S = (r) => new THREE.SphereGeometry(r, 16, 12);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ role props (≈ 0.3 units tall, origin at centre) */
const ROLE = {
  glia() { // clipboard with ticking checklist
    const g = new THREE.Group(), tick = [];
    add(g, B(0.30, 0.38, 0.03), std(0xe9b27a, 0.6));
    add(g, B(0.25, 0.32, 0.035), std(0xfffaf2, 0.7), 0, -0.005, 0.004);
    add(g, B(0.10, 0.045, 0.045), std(0xb8b2ba, 0.3, { metalness: 0.5 }), 0, 0.19, 0.01);
    for (let i = 0; i < 3; i++) {
      add(g, B(0.15, 0.022, 0.01), std(0xd9cfc6), 0.03, 0.08 - i * 0.09, 0.024);
      const ck = add(g, S(0.024), glow(0x5fc27f, 0.5), -0.085, 0.08 - i * 0.09, 0.026);
      ck.scale.set(1, 1, 0.4); tick.push(ck);
    }
    return { g, update(t) { g.rotation.z = Math.sin(t * 1.4) * 0.08; tick.forEach((k, i) => k.visible = ((t * 0.8) % 3.2) > i * 0.9 + 0.2); } };
  },
  mira() { // magnifying glass sweeping over floating "tabs"
    const g = new THREE.Group();
    const lens = new THREE.Group(); g.add(lens);
    add(lens, new THREE.TorusGeometry(0.13, 0.024, 12, 28), std(0xf29cb8, 0.35));
    add(lens, new THREE.CircleGeometry(0.12, 24), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 0, 0.003);
    const h = add(lens, C(0.022, 0.026, 0.19), std(0xc9824a, 0.6), 0.115, -0.115, 0); h.rotation.z = Math.PI / 4;
    const tabs = [];
    [[-0.21, 0.17, 0xffd166], [0.03, 0.27, 0x80d4a4], [0.22, 0.12, 0xb99ce8]].forEach(([x, y, c]) => {
      const m = add(g, B(0.15, 0.10, 0.015), std(c, 0.5), x, y, -0.05); m.userData.y0 = y; tabs.push(m);
      add(m, B(0.10, 0.012, 0.01), std(0xffffff), 0, 0.01, 0.01);
    });
    return { g, update(t) { lens.position.set(Math.sin(t * 1.3) * 0.17, -0.05 + Math.cos(t * 1.9) * 0.04, 0.04); tabs.forEach((m, i) => { m.position.y = m.userData.y0 + Math.sin(t * 2 + i) * 0.015; }); } };
  },
  kai() { // glazed vase being inspected, with spinning sparkle
    const g = new THREE.Group();
    const pts = [[0, 0], [0.07, 0], [0.12, 0.07], [0.13, 0.15], [0.08, 0.23], [0.05, 0.3], [0.07, 0.33]].map(([x, y]) => new THREE.Vector2(x, y));
    const vase = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshPhysicalMaterial({ color: 0x69c7b8, roughness: 0.15, clearcoat: 1 }));
    vase.position.y = -0.17; g.add(vase);
    add(g, C(0.135, 0.135, 0.02), std(0xffd166, 0.4), 0, -0.18, 0);
    const spark = add(g, new THREE.OctahedronGeometry(0.05), glow(0xfff3b0, 0.9), 0.18, 0.12, 0);
    return { g, update(t) { vase.rotation.y = t * 1.2; spark.rotation.y = t * 3; spark.rotation.x = t * 2; const s = 0.8 + Math.sin(t * 4) * 0.25; spark.scale.setScalar(s); } };
  },
  lumi() { // calendar with date cells lighting up
    const g = new THREE.Group(), cells = [];
    add(g, B(0.34, 0.32, 0.03), std(0xfffaf2, 0.6));
    add(g, B(0.34, 0.08, 0.035), std(0xf78fb3, 0.5), 0, 0.12, 0.002);
    for (const x of [-0.09, 0.09]) add(g, C(0.012, 0.012, 0.07), std(0xb8b2ba, 0.3, { metalness: 0.5 }), x, 0.17, 0);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) cells.push(add(g, B(0.055, 0.055, 0.012), std(0xe6dccf), -0.115 + c * 0.077, 0.03 - r * 0.075, 0.022));
    return { g, update(t) { const k = Math.floor(t * 1.6) % cells.length; cells.forEach((m, i) => m.material.color.setHex(i === k ? 0xf78fb3 : i < k ? 0xfcd0de : 0xe6dccf)); g.rotation.z = Math.sin(t * 1.1) * 0.06; } };
  },
  pip() { // paint palette + brush strokes
    const g = new THREE.Group(), blobs = [];
    const pal = add(g, C(0.20, 0.20, 0.03, 28), std(0xf1d3a8, 0.6)); pal.rotation.x = Math.PI / 2;
    add(g, C(0.055, 0.055, 0.04, 16), std(0xfcefe4), 0.08, -0.07, 0).rotation.x = Math.PI / 2;
    [[-0.09, 0.07, 0xff8fab], [0.01, 0.11, 0xffd166], [0.1, 0.05, 0x80d4a4], [-0.11, -0.04, 0x7ec8e3]].forEach(([x, y, c]) => blobs.push(add(g, S(0.04), glow(c, 0.3), x, y, 0.025)));
    const brush = new THREE.Group();
    add(brush, C(0.012, 0.012, 0.26), std(0xc9824a), 0, 0.13, 0);
    add(brush, C(0.02, 0.012, 0.06), std(0xb8b2ba, 0.3, { metalness: 0.5 }), 0, 0.01, 0);
    add(brush, S(0.022), glow(0xb49ae8, 0.5), 0, -0.03, 0);
    brush.position.set(0.22, -0.05, 0.04); g.add(brush);
    return { g, update(t) { g.rotation.y = Math.sin(t * 0.9) * 0.5; brush.rotation.z = 0.5 + Math.sin(t * 5) * 0.18; blobs.forEach((b, i) => b.scale.setScalar(0.9 + Math.sin(t * 2.4 + i) * 0.15)); } };
  },
  zen() { // three chat bubbles popping one after another
    const g = new THREE.Group(), bubs = [];
    [[-0.12, 0.12, 0xffd859], [0.1, 0.02, 0xff8c6b], [-0.06, -0.12, 0xfff2c8]].forEach(([x, y, c], i) => {
      const b = new THREE.Group(); b.position.set(x, y, 0);
      add(b, S(0.11), std(c, 0.5)).scale.set(1.35, 0.95, 0.5);
      add(b, S(0.025), std(c, 0.5), -0.07, -0.1, 0);
      for (let d = -1; d <= 1; d++) add(b, S(0.014), std(0xffffff), d * 0.05, 0, 0.06);
      g.add(b); bubs.push(b);
    });
    return { g, update(t) { bubs.forEach((b, i) => { const ph = (t * 0.9 - i * 0.45) % 1.8; const s = ph < 0 ? 0.001 : Math.min(1, ph * 3) * (ph > 1.5 ? 1 - (ph - 1.5) * 3 : 1); b.scale.setScalar(Math.max(0.001, s)); }); } };
  },
  vera() { // rubber stamp thumping a green check
    const g = new THREE.Group();
    add(g, B(0.30, 0.012, 0.22), std(0xfffaf2, 0.6), 0, -0.17, 0);
    const mark = add(g, new THREE.TorusGeometry(0.05, 0.012, 8, 16, Math.PI * 1.55), glow(0x36bfa3, 0.7), 0, -0.162, 0); mark.rotation.x = -Math.PI / 2;
    const st = new THREE.Group(); g.add(st);
    add(st, C(0.075, 0.085, 0.04), std(0x36bfa3, 0.4), 0, 0.0, 0);
    add(st, C(0.03, 0.04, 0.12), std(0xfffaf2, 0.4), 0, 0.09, 0);
    add(st, S(0.05), std(0xfffaf2, 0.4), 0, 0.17, 0);
    return { g, update(t) { const p = (t * 0.9) % 1; const down = p < 0.2 ? p / 0.2 : p < 0.35 ? 1 : Math.max(0, 1 - (p - 0.35) / 0.4); st.position.y = -0.04 + 0.19 * (1 - down); mark.visible = p > 0.2; mark.material.emissiveIntensity = 0.7 + Math.sin(t * 6) * 0.2; } };
  },
  kino() { // clapperboard clapping
    const g = new THREE.Group();
    add(g, B(0.34, 0.24, 0.03), std(0x3b3540, 0.6), 0, -0.04, 0);
    add(g, B(0.30, 0.03, 0.035), std(0xffffff), 0, -0.02, 0.003);
    add(g, B(0.22, 0.03, 0.035), std(0xffffff), -0.02, -0.08, 0.003);
    const clap = new THREE.Group(); clap.position.set(-0.17, 0.09, 0); g.add(clap);
    const top = add(clap, B(0.34, 0.06, 0.035), std(0x3b3540, 0.6), 0.17, 0.03, 0);
    for (let i = 0; i < 4; i++) add(clap, B(0.04, 0.062, 0.038), std(0xffcc4d), 0.05 + i * 0.075, 0.03, 0.001).rotation.z = 0.5;
    return { g, update(t) { const p = (t * 0.8) % 1; clap.rotation.z = p < 0.25 ? 0.65 * (1 - p / 0.25) : p < 0.4 ? 0 : 0.65 * Math.min(1, (p - 0.4) / 0.2); } };
  },
  nova() { // bar chart whose bars keep growing
    const g = new THREE.Group(), bars = [];
    add(g, B(0.34, 0.025, 0.05), std(0xe6dccf), 0, -0.16, 0);
    [0x72c8e8, 0x80d4a4, 0xffd166, 0xf78fb3].forEach((c, i) => {
      const b = add(g, B(0.055, 1, 0.05), glow(c, 0.25), -0.12 + i * 0.08, -0.15, 0); bars.push(b);
    });
    const arrow = add(g, new THREE.ConeGeometry(0.04, 0.08, 3), glow(0x6ec488, 0.6), 0.17, 0.12, 0);
    return { g, update(t) { bars.forEach((b, i) => { const h = 0.07 + (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.3)) * 0.2; b.scale.y = h; b.position.y = -0.15 + h / 2; }); arrow.position.y = 0.1 + Math.sin(t * 3) * 0.02; } };
  },
};

/* ------------------------------------------------------------------ status badges */
function badgeTexture(kind) {
  return canvasTex(128, 128, (ctx) => {
    const ok = kind === 'done';
    ctx.fillStyle = ok ? '#6ec488' : '#ef6f6c';
    ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (ok) { ctx.moveTo(36, 66); ctx.lineTo(56, 86); ctx.lineTo(94, 44); }
    else { ctx.moveTo(64, 32); ctx.lineTo(64, 70); ctx.stroke(); ctx.beginPath(); ctx.moveTo(64, 92); ctx.lineTo(64, 93); }
    ctx.stroke();
  });
}
const badgeTex = {};

const RING = { idle: null, planning: 0xb388eb, working: 0xf28b50, completed: 0x6ec488, failed: 0xef6f6c };

/** Attach FX to a character rig. Returns { setState(status), update(t) }. */
export function createRigFx(rig, id) {
  const root = rig.root;
  const slot = new THREE.Group();                 // floats beside the head, left of speech bubbles
  slot.position.set(-0.62, rig.headTopY / root.scale.x - 0.05, 0.05);
  slot.scale.setScalar(1.2);
  slot.visible = false;
  root.add(slot);

  // role prop floats ABOVE the name label (labels render on top of the scene, so keep clear of them)
  const propSlot = new THREE.Group();
  propSlot.position.set(0, rig.headTopY / root.scale.x + 0.62, 0.05);
  propSlot.visible = false;
  root.add(propSlot);
  const role = (ROLE[id] || ROLE.glia)();
  role.g.scale.setScalar(1.15);
  propSlot.add(role.g);

  badgeTex.done ||= badgeTexture('done'); badgeTex.fail ||= badgeTexture('fail');
  const mkBadge = (tex) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    s.scale.set(0.3, 0.3, 1); s.renderOrder = 12; s.visible = false; slot.add(s); return s;
  };
  const done = mkBadge(badgeTex.done), fail = mkBadge(badgeTex.fail);

  // soft glow ring on the floor
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xf28b50, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 48), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.visible = false;
  root.add(ring);

  // tiny confetti burst for completed
  const conf = [];
  const confGroup = new THREE.Group(); confGroup.visible = false; slot.add(confGroup);
  [0xff8fab, 0xffd166, 0x80d4a4, 0x7ec8e3, 0xb99ce8, 0xff9e75].forEach((c, i) => {
    const m = add(confGroup, B(0.04, 0.04, 0.012), glow(c, 0.4)); conf.push({ m, a: (i / 6) * Math.PI * 2 });
  });

  let state = 'idle', since = 0, lastT = 0;
  return {
    setState(status) {
      state = status; since = lastT;
      propSlot.visible = status === 'working';
      done.visible = status === 'completed';
      fail.visible = status === 'failed';
      confGroup.visible = status === 'completed';
      slot.visible = status === 'completed' || status === 'failed';
      const rc = RING[status];
      ring.visible = rc != null;
      if (rc != null) ringMat.color.setHex(rc);
    },
    update(t) {
      lastT = t;
      if (propSlot.visible) propSlot.position.y = rig.headTopY / root.scale.x + 0.62 + (rig.pose === 'sit' ? rig.sitY : 0) + Math.sin(t * 2.2) * 0.02;
      if (slot.visible) slot.position.y = rig.headTopY / root.scale.x - 0.05 + (rig.pose === 'sit' ? rig.sitY : 0) + Math.sin(t * 2.2) * 0.02;
      if (state === 'working') role.update(t);
      if (state === 'completed') {
        const k = Math.min(1, (t - since) / 1.4);
        done.scale.setScalar(0.28 * (1 + Math.sin(Math.min(1, (t - since) * 3) * Math.PI) * 0.35));
        conf.forEach(({ m, a }) => { const r = 0.12 + k * 0.28; m.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.8 - k * 0.12, 0); m.rotation.z = a + t * 3; m.visible = k < 1; });
      }
      if (state === 'failed') fail.scale.setScalar(0.3 * (1 + Math.sin(t * 8) * 0.07));
      if (ring.visible) {
        const pulse = state === 'working' || state === 'planning' ? 0.5 + Math.sin(t * 4) * 0.2 : 0.45;
        ringMat.opacity = pulse;
        ring.scale.setScalar(state === 'working' ? 1 + Math.sin(t * 4) * 0.05 : 1);
      }
    },
  };
}
