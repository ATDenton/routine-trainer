// Builds the dancer from simple solids and moves it to a pose from engine.js.
// The dancer's RIGHT arm and leg are orange, the LEFT are yellow, from every angle.
function makeFigure(THREE) {
  const V = a => new THREE.Vector3(a[0], a[1], a[2]);
  const C = { right: 0xff6a2b, left: 0xffe04a, skin: 0xe9b796, shirt: 0xffffff, shorts: 0x14161f, hair: 0x3a2218, shoe: 0xffffff };
  const mat = (color, rough = .75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  const M = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, mat(v)]));
  const root = new THREE.Group(), parts = [];
  const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = false; root.add(o); parts.push(o); return o; };
  // tapered limb with rounded ends, unit length along +y, profile = [[t, radius], ...]
  const limb = (L, prof) => {
    const pts = [], r0 = prof[0][1], r1 = prof[prof.length - 1][1];
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r0), Math.sin(a) * r0)); }
    for (let i = 1; i < 14; i++) { const t = i / 14; let k = 0; while (k < prof.length - 2 && prof[k + 1][0] < t) k++; const a = prof[k], b = prof[k + 1], u = (t - a[0]) / (b[0] - a[0]), s = u * u * (3 - 2 * u); pts.push(new THREE.Vector2(a[1] + (b[1] - a[1]) * s, t * L)); }
    for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r1), L + Math.sin(a) * r1)); }
    return new THREE.LatheGeometry(pts, 20);
  };
  const B = ENGINE.B, side = {};
  for (const S of ['R', 'L']) {
    const m = S === 'R' ? M.right : M.left, o = {};
    o.upper = mesh(limb(B.upper, [[0, .05], [.35, .05], [1, .038]]), m);
    o.sleeve = mesh(limb(B.upper * .5, [[0, .056], [.5, .058], [1, .062]]), M.shirt);
    o.fore = mesh(limb(B.fore, [[0, .038], [.3, .042], [1, .026]]), m);
    o.hand = mesh(new THREE.SphereGeometry(1, 16, 12), m); o.hand.scale.set(.036, .078, .02);
    o.thigh = mesh(limb(B.thigh, [[0, .085], [.3, .08], [1, .052]]), m);
    o.short = mesh(limb(B.thigh * .32, [[0, .096], [.5, .098], [1, .096]]), M.shorts);
    o.shin = mesh(limb(B.shin, [[0, .052], [.28, .056], [1, .034]]), m);
    o.shoe = mesh(new THREE.SphereGeometry(1, 18, 12), M.shoe); o.shoe.scale.set(.047, .045, .125);
    side[S] = o;
  }
  const hips = mesh(new THREE.SphereGeometry(1, 24, 16), M.shorts); hips.scale.set(.158, .12, .122);
  const belly = mesh(limb(B.lumbar - .07, [[0, .125], [.6, .122], [1, .13]]), M.shirt);
  const chest = mesh(limb(B.chest * .86, [[0, .13], [.55, .148], [1, .118]]), M.shirt);
  const neck = mesh(limb(.12, [[0, .045], [1, .042]]), M.skin);
  const head = mesh(new THREE.SphereGeometry(1, 28, 20), M.skin); head.scale.set(.092, .118, .102);
  const hair = mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * .5), M.hair); hair.scale.set(.105, .13, .119);
  const nose = mesh(new THREE.SphereGeometry(.017, 10, 8), M.skin);
  const eyes = [-1, 1].map(() => mesh(new THREE.SphereGeometry(.0125, 10, 8), M.shorts, false));
  const tail = [0, 1, 2, 3].map(i => mesh(new THREE.SphereGeometry([.034, .038, .034, .022][i], 14, 10), M.hair));
  const print = mesh(new THREE.PlaneGeometry(.12, .13, 6, 1), new THREE.MeshStandardMaterial({ color: 0x8d93a5, roughness: .8, side: THREE.DoubleSide }), false);

  const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
  const along = (o, a, b) => { o.position.copy(a); o.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); };
  const basis = (o, F) => { m4.makeBasis(V(F.x), V(F.y), V(F.z)); o.quaternion.setFromRotationMatrix(m4); };
  const at = (o, p, F, v) => o.position.copy(p).addScaledVector(V(F.x), v[0]).addScaledVector(V(F.y), v[1]).addScaledVector(V(F.z), v[2]);
  let hang = null;
  function update(p, snap) {
    const T = p.T;
    for (const S of ['R', 'L']) {
      const o = side[S], a = p[S + 'A'], l = p[S + 'L'];
      const sh = V(a.sh), el = V(a.el), wr = V(a.wr), hd = V(a.hand);
      along(o.upper, sh, el); along(o.sleeve, sh, el); along(o.fore, el, wr);
      o.hand.position.copy(wr).addScaledVector(hd, .055);
      // flat of the hand faces across the elbow bend
      const n = new THREE.Vector3().crossVectors(el.clone().sub(sh), wr.clone().sub(el)); if (n.lengthSq() < 1e-6) n.copy(V(T.flat.x)); n.normalize();
      const w = new THREE.Vector3().crossVectors(n, hd).normalize(), n2 = new THREE.Vector3().crossVectors(hd, w).normalize();
      m4.makeBasis(n2, hd, w.clone()); const alt = new THREE.Matrix4().makeBasis(w, hd, n2.clone().negate()); q.setFromRotationMatrix(alt); o.hand.quaternion.copy(q);
      const hp = V(l.hip), kn = V(l.kn), an = V(l.an), ft = V(l.foot);
      along(o.thigh, hp, kn); along(o.short, hp, kn); along(o.shin, kn, an);
      o.shoe.position.copy(an).addScaledVector(ft, .055); o.shoe.position.y = Math.max(.04, o.shoe.position.y - .03);
      o.shoe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ft.clone().normalize());
    }
    hips.position.copy(V(T.P)); basis(hips, T.pel);
    const P = V(T.P), Wa = V(T.waist), To = V(T.top);
    const lay = (o, a, F, sx, sz) => { o.position.copy(a); basis(o, F); o.scale.set(sx, 1, sz); };
    lay(belly, P.clone().addScaledVector(V(T.pel.y), .07), T.pel, 1.16, .8); lay(chest, Wa, T.ch, 1.16, .76);
    along(neck, To.clone().addScaledVector(V(T.ch.y), -.03), V(T.headC));
    head.position.copy(V(T.headC)); basis(head, T.hd);
    hair.position.copy(V(T.headC)).addScaledVector(V(T.hd.z), -.014).addScaledVector(V(T.hd.y), .008);
    m4.makeBasis(V(T.hd.x), V(T.hd.y).multiplyScalar(Math.cos(.7)).addScaledVector(V(T.hd.z), -Math.sin(.7)), V(T.hd.z).multiplyScalar(Math.cos(.7)).addScaledVector(V(T.hd.y), Math.sin(.7))); hair.quaternion.setFromRotationMatrix(m4);
    at(nose, V(T.headC), T.hd, [0, -.012, .103]); eyes.forEach((e, i) => at(e, V(T.headC), T.hd, [i ? .034 : -.034, .016, .09]));
    at(print, Wa, T.ch, [0, .1, .121]); basis(print, T.ch);
    // ponytail hangs from the back of the head and lags a little
    const base = V(T.headC).addScaledVector(V(T.hd.z), -.108).addScaledVector(V(T.hd.y), .045);
    const want = V(T.hd.z).multiplyScalar(-.55).add(new THREE.Vector3(0, -1, 0)).normalize();
    if (!hang || snap) hang = want.clone(); else hang.lerp(want, .22).normalize();
    tail.forEach((t, i) => { t.position.copy(base).addScaledVector(hang, .025 + i * .062); if (t.position.y < .03) t.position.y = .03; });
  }
  return { root, update, colors: C, dispose() { parts.forEach(p => p.geometry.dispose()); } };
}
