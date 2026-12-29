// Everyone who is not selected: plain, simple figures drawn with shared shapes, so 21 people cost about as much as one.
function makeCrowd(THREE, max) {
  const B = ENGINE.B, Y = new THREE.Vector3(0, 1, 0), cap = (l, r0, r1) => { const p = []; for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i / 3 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r0), Math.sin(a) * r0)); } for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r1), l + Math.sin(a) * r1)); } return new THREE.LatheGeometry(p, 9); };
  const ball = new THREE.SphereGeometry(1, 12, 9);
  const G = { upper: [cap(B.upper, .05, .04), 2, 'shirt'], fore: [cap(B.fore, .038, .028), 2, 'skin'], hand: [ball, 2, 'skin'], thigh: [cap(B.thigh, .088, .055), 2, 'dark'], shin: [cap(B.shin, .054, .036), 2, 'skin'], shoe: [ball, 2, 'shoe'], hips: [ball, 1, 'dark'], belly: [cap(B.lumbar - .07, .125, .13), 1, 'shirt'], chest: [cap(B.chest * .86, .13, .12), 1, 'shirt'], neck: [cap(.12, .045, .042), 1, 'skin'], head: [ball, 1, 'skin'], hair: [ball, 1, 'hair'], nose: [ball, 1, 'skin'] };
  const root = new THREE.Group(), sets = {}, tone = { skin: new THREE.Color(0xd9b49c), dark: new THREE.Color(0x1c2030), shoe: new THREE.Color(0xf4f4f6), hair: new THREE.Color(0x3a2a22) };
  for (const k of ['solid', 'faded']) {
    const m = new THREE.MeshLambertMaterial(k === 'solid' ? {} : { transparent: true, opacity: .3, depthWrite: true }); sets[k] = { n: 0, m };
    for (const [p, [g, c]] of Object.entries(G)) { const o = new THREE.InstancedMesh(g, m, max * c); o.frustumCulled = false; o.castShadow = k === 'solid'; o.count = 0; o.setColorAt(0, tone.skin); sets[k][p] = o; root.add(o); }
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), D = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const set = (o, i, col) => { M.compose(P, Q, S); o.setMatrixAt(i, M); o.setColorAt(i, col); };
  const bone = (o, i, p, q, col) => { P.fromArray(p); D.fromArray(q).sub(P).normalize(); Q.setFromUnitVectors(Y, D); S.set(1, 1, 1); set(o, i, col); };
  const box = (o, i, p, F, x, y, z, col) => { P.fromArray(p); a.fromArray(F.x); b.fromArray(F.y); c.fromArray(F.z); M.makeBasis(a, b, c); Q.setFromRotationMatrix(M); S.set(x, y, z); set(o, i, col); };
  const off = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
  return {
    root, begin() { sets.solid.n = sets.faded.n = 0; },
    add(p, shirt, faded) {
      const s = sets[faded ? 'faded' : 'solid'], i = s.n++, T = p.T;
      ['R', 'L'].forEach((k, j) => { const n = i * 2 + j, A = p[k + 'A'], L = p[k + 'L']; bone(s.upper, n, A.sh, A.el, shirt); bone(s.fore, n, A.el, A.wr, tone.skin);
        P.fromArray(A.wr); D.fromArray(A.hand); P.addScaledVector(D, .05); Q.setFromUnitVectors(Y, D.normalize()); S.set(.034, .07, .022); set(s.hand, n, tone.skin);
        bone(s.thigh, n, L.hip, L.kn, tone.dark); bone(s.shin, n, L.kn, L.an, tone.skin); P.fromArray(L.an); D.fromArray(L.foot); P.addScaledVector(D, .055); P.y = Math.max(.04, P.y - .03); Q.setFromUnitVectors(Z, D.normalize()); S.set(.045, .045, .12); set(s.shoe, n, tone.shoe); });
      box(s.hips, i, T.P, T.pel, .155, .12, .12, tone.dark); box(s.belly, i, off(T.P, T.pel.y, .07), T.pel, 1.16, 1, .8, shirt); box(s.chest, i, T.waist, T.ch, 1.16, 1, .76, shirt);
      bone(s.neck, i, off(T.top, T.ch.y, -.03), T.headC, tone.skin); box(s.head, i, T.headC, T.hd, .09, .117, .1, tone.skin); box(s.hair, i, off(off(T.headC, T.hd.z, -.03), T.hd.y, .03), T.hd, .097, .108, .1, tone.hair); box(s.nose, i, off(T.headC, T.hd.z, .1), T.hd, .017, .017, .02, tone.skin);
    },
    end() { for (const k in sets) for (const p in G) { const o = sets[k][p]; o.count = sets[k].n * G[p][1]; o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } }
  };
}
