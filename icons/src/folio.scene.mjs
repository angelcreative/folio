// Folio app icon: a typewriter platen with a sheet feeding from behind and rising in front,
// the F typed in Courier Prime and the red caret after it. Rendered with golden-era-icon-studio:
//   node render3d.js folio.scene.mjs folio-3d-1024.png
function ribbon(THREE, profile, width) {
  const pos = [], uv = [], idx = [], n = profile.length, len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  profile.forEach(([y, z, x = 0], i) => { for (const s of [0, 1]) { pos.push((s - .5) * width + x * (s - .5), y, z); uv.push(s, len[i] / len[n - 1]); } });
  for (let i = 0; i < n - 1; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.length = len[n - 1]; return g;
}
export default async function (st, THREE) {
  const { M } = st, F = await fetch('/files/F.json').then(r => r.json());
  const R = 1.05, Y = -1.15, L = 5.2, hero = new THREE.Group();
  st.tile('#f7f2e6', '#e3d6bb', { z: -1.1, shadow: .2 });

  // platen: ground rubber with chrome collars, axle and knurled bakelite knobs
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 128), M.rubber({ color: '#1a1b1c' })); roll.rotation.z = Math.PI / 2; roll.position.y = Y; hero.add(roll);
  for (const s of [-1, 1]) {
    const x = s * L / 2, at = (m, dx) => { m.rotation.z = Math.PI / 2; m.position.set(x + s * dx, Y, 0); hero.add(m); return m; };
    at(new THREE.Mesh(st.lathe([[0, -.1], [R + .02, -.1], [R + .07, -.06], [R + .07, .06], [R + .02, .1], [0, .1]], 128), M.chrome({})), .08);
    at(new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .55, 48), M.chrome({ rough: .08 })), .42);
    // fluted grip: a real scalloped profile, extruded, so every flute catches its own highlight
    const grip = new THREE.Shape(), N = 30;
    for (let i = 0; i <= N * 8; i++) { const a = i / (N * 8) * Math.PI * 2, rr = .86 - .07 * Math.pow(Math.abs(Math.sin(a * N / 2)), 3); i ? grip.lineTo(rr * Math.cos(a), rr * Math.sin(a)) : grip.moveTo(rr, 0); }
    const gg = new THREE.ExtrudeGeometry(grip, { depth: .7, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 4, curveSegments: 1 }); gg.translate(0, 0, -.35);
    const knob = new THREE.Mesh(gg, M.bakelite({})); knob.rotation.y = Math.PI / 2; knob.position.set(x + s * 1.0, Y, 0); hero.add(knob);
    const cap = at(new THREE.Mesh(st.lathe([[0, .0], [.62, .0], [.8, -.04], [.86, -.1]], 96), M.bakelite({})), 1.39);
    cap.rotation.z = -s * Math.PI / 2;
  }

  // one sheet: leaning back behind the roller (still to be typed), wrapped under it, rising in front
  const W = 4.1, r = R + .015, top = Y + 2.75, pts = [[Y + 3.95, -2.25], [Y + 3.1, -1.75]];
  for (let i = 0; i <= 64; i++) { const t = THREE.MathUtils.degToRad(140 + i * 220 / 64); pts.push([Y + r * Math.sin(t), r * Math.cos(t)]); }
  for (let i = 1; i <= 12; i++) { const y = Y + (top - Y) * i / 12, k = i / 12; pts.push([y, r + .05 * k * k]); } // tiny curl toward the viewer at the top
  const geo = ribbon(THREE, pts, W), len = geo.userData.length, uvAt = y => 1 - (top - y) / len;

  // ink: the real glyph, with a soft bleed and uneven pressure, the way a typebar leaves it
  const ppu = 1024 / W, ch = Math.round(ppu * len);
  const map = st.canvasTexture((x, w, h) => {
    x.fillStyle = '#f9f3e6'; x.fillRect(0, 0, w, h);
    // light falloff painted where the paper meets the roller: occlusion the light rig alone won't give
    const yf = h * (1 - uvAt(Y)), yb = h * (1 - uvAt(Y + .4) ) , g1 = x.createLinearGradient(0, yf - .9 * ppu, 0, yf + .4 * ppu);
    g1.addColorStop(0, 'rgba(120,96,60,0)'); g1.addColorStop(1, 'rgba(120,96,60,.22)'); x.fillStyle = g1; x.fillRect(0, yf - .9 * ppu, w, 1.3 * ppu);
    // the part still to be typed, behind the roller: it sits in the front sheet's shade.
    // (canvas rows run against uv.v, so the start of the sheet — its back top — is the canvas bottom)
    const vis = 1.62 / len, row = v => h * (1 - v), g2 = x.createLinearGradient(0, row(0), 0, row(vis));
    g2.addColorStop(0, 'rgba(92,70,40,.30)'); g2.addColorStop(1, 'rgba(70,52,30,.5)'); x.fillStyle = g2; x.fillRect(0, row(3.6 / len), w, h - row(3.6 / len));
    const g3 = x.createLinearGradient(0, row(vis - .5 / len), 0, row(vis));
    g3.addColorStop(0, 'rgba(60,44,24,0)'); g3.addColorStop(1, 'rgba(60,44,24,.32)'); x.fillStyle = g3; x.fillRect(0, row(vis), w, row(vis - .5 / len) - row(vis));
    const base = h * (1 - uvAt(Y + .02)), cap = 2.05 * ppu, s = cap / 1187, gw = F.width * s, g = new Path2D(F.d);
    const left = w / 2 - gw / 2 - .18 * ppu;
    x.save(); x.translate(left, base - 1600 * s); x.scale(s, s);
    x.shadowColor = 'rgba(30,26,24,.55)'; x.shadowBlur = 6 / s * .5; x.fillStyle = '#25211f'; x.fill(g);
    x.shadowBlur = 0; x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(247,241,227,${Math.random() * .07})`; x.beginPath(); x.arc(Math.random() * F.width, 413 + Math.random() * 1187, 6 + Math.random() * 18, 0, 7); x.fill(); }
    x.restore();
    x.fillStyle = '#a8261d'; x.fillRect(left + gw + .32 * ppu, base - .62 * ppu, .11 * ppu, .62 * ppu);
  }, 1024, ch);
  hero.add(new THREE.Mesh(geo, M.paper({ color: '#fff4de', map, fiber: .22 })));

  st.add(hero);
  st.rig({ key: 3.0, fill: .5, rim: .7, env: .42, extent: 7, shadowSoft: 16 });
  st.frame(hero, { yaw: 0, pitch: 9, fill: .9, fov: 26 });
}
