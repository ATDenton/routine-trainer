// Turns choreography.json into poses. The body model and pose solver come from starter/trainer/dance.js; new here: many athletes, shared parts,
// mirroring, timing warps, a raised platform for flyers, and separate foot tracks so planted feet do not slide.
// Axes: x = audience right, y = up, z = towards the audience, metres. Time is counts from the start of the section; .5 is the "and".
const ENGINE = (() => {
  const B = { thigh: .41, shin: .40, ankle: .075, hipX: .09, lumbar: .21, chest: .27, shX: .175, upper: .275, fore: .245, neck: .1, head: .115 }, D = Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function frame(yaw, pitch = 0, roll = 0) {
    const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D), cp = Math.cos(pitch * D), sp = Math.sin(pitch * D), cr = Math.cos(roll * D), sr = Math.sin(roll * D);
    const x = [cy, 0, -sy], y = [sy * sp, cp, cy * sp], z = [sy * cp, -sp, cy * cp];
    return { x: sub(mul(x, cr), mul(y, sr)), y: add(mul(y, cr), mul(x, sr)), z };
  }
  const turn = (R, F) => ({ x: to(R, F.x), y: to(R, F.y), z: to(R, F.z) });
  const to = (F, v) => add(add(mul(F.x, v[0]), mul(F.y, v[1])), mul(F.z, v[2])), from = (F, v) => [dot(F.x, v), dot(F.y, v), dot(F.z, v)], flip = v => [-v[0], v[1], v[2]];
  const A0 = {
    down: [[-.07, -.5, .03], [-.4, 0, -1]], hip: ['hip', [-1, .1, -.45]], head: ['head', [-1, .35, .1]], foldR: [[.24, -.2, .2], [-.6, -.8, .1]], foldL: [[.2, -.26, .15], [-.6, -.8, .1]],
    stack: [[.17, -.08, .24], [-.8, -.5, .2]], fwd: [[.03, -.03, .5], [-.4, -1, 0]], belly: [[.2, -.33, .15], [-1, -.3, -.2]], pull: [[.02, -.15, .16], [-.6, -.4, -1]], palms: [[.03, -.1, .3], [-.4, -1, -.2]],
    v: [[-.2, .47, .04], [-1, 0, .1]], reach: [[.12, .46, .16], [-.6, .2, .6]], lowOut: [[-.36, -.36, .07], [-.2, .3, -1]], bentUp: [[-.2, .17, .13], [-1, -.9, 0]], waist: [[.19, -.31, .2], [-1, -.3, .1]],
    low: [[.15, -.42, .18], [-1, -.1, 0]], goal: [[-.36, .16, .08], [-.5, -1, 0]], ears: [[-.1, .33, .12], [-1, -.4, .2]], clap: [[.15, .24, .27], [-.35, -1, .2]], crown: [[.12, .34, .02], [-1, .35, .2]]
  };
  // legs that are off the floor: [ankle from own hip (inward, up, forward) in the body's own frame, knee direction], written for a right leg
  const G0 = {
    straight: [[0, -.8, .01], [-.1, .1, 1]], apart: [[-.3, -.73, 0], [-.2, .1, 1]], soft: [[-.02, -.72, .04], [-.1, .1, 1]], tuck: [[-.02, -.32, .3], [-.15, .8, 1]], sit: [[-.02, -.42, .42], [-.1, .8, 1]], pike: [[0, -.12, .78], [0, 1, .2]],
    straddle: [[-.62, .12, .42], [-.2, 1, .2]], split: [[-.74, -.22, .08], [-.1, 1, .3]], stretch: [[-.16, .74, .14], [-1, .2, .3]], lib: [[.09, -.42, .2], [-.25, .1, 1]], passe: [[.1, -.38, .22], [-.2, .2, 1]], kneeUp: [[.02, -.38, .32], [0, .6, 1]],
    back: [[0, -.42, -.42], [0, -.6, .8]], kick: [[-.1, .25, .75], [0, 1, .1]], front: [[.02, -.35, .7], [0, 1, .4]], arab: [[-.02, -.2, -.76], [-.4, .3, .2]], side: [[-.78, .05, .1], [-.1, .6, .6]], stag: [[.1, -.3, .24], [-.6, .1, 1]]
  };
  const pal = { push: [0, 1, .35, 1], floor: [0, -.15, 1, 1], none: [0, 0, 1, 0] };
  function torso(q) {
    let pel, ch, flat, root, hd; const lean = q.rx || q.rz;
    if (lean) { root = frame(q.y, q.rx, q.rz); pel = turn(root, frame(0, q.b * .6, q.s * .5)); ch = turn(root, frame(q.t, q.b, q.s)); flat = turn(root, frame(q.t)); hd = turn(root, frame(q.t + q.hy, q.b * .55 + q.hp, q.s)); }
    else { pel = frame(q.y, q.b * .6, q.s * .5); ch = frame(q.y + q.t, q.b, q.s); flat = frame(q.y + q.t); root = frame(q.y); hd = frame(q.y + q.t + q.hy, q.b * .55 + q.hp, q.s); }
    const P = [q.p[0], q.h + q.up, q.p[1]];
    const waist = add(P, mul(pel.y, B.lumbar)), top = add(waist, mul(ch.y, B.chest)), neck = add(top, mul(ch.y, .05)), headC = add(neck, mul(hd.y, B.neck + .06));
    return { P, pel, ch, flat, root, waist, top, hd, neck, headC, shR: add(top, mul(ch.x, -B.shX)), shL: add(top, mul(ch.x, B.shX)) };
  }
  // ---------- mirroring ----------
  const mArm = a => typeof a === 'string' ? (a.startsWith('floor:') ? 'floor:' + a.slice(6).split(',').map((v, i) => i ? v : -v).join(',') : a) : [flip(a[0]), flip(a[1])];
  const mFoot = f => typeof f === 'string' ? f : [-f[0], f[1], f[2] || 0, -(f[3] || 0), f[4] || 0];
  const mLeg = g => Array.isArray(g) ? [flip(g[0]), flip(g[1])] : g;
  const mirror = k => ({ ...k, y: -k.y, s: -k.s, t: -k.t, hy: -k.hy, R: mArm(k.L), L: mArm(k.R), Rp: k.Lp, Lp: k.Rp, RF: mFoot(k.LF), LF: mFoot(k.RF), RG: mLeg(k.LG), LG: mLeg(k.RG), rz: -(k.rz || 0), nR: mFoot(k.nL), nL: mFoot(k.nR) });
  const swap = s => s.replace(/\b(left|right)\b/gi, w => { const o = w.toLowerCase() === 'left' ? 'right' : 'left'; return w[0] === w[0].toUpperCase() ? o[0].toUpperCase() + o.slice(1) : o; });
  function resolve(part) { // fill in everything a key leaves out
    let cur = { h: .885, y: 0, b: 0, s: 0, t: 0, hp: 0, hy: 0, up: 0, rx: 0, rz: 0, RG: 0, LG: 0, R: 'down', L: 'down', Rp: 'none', Lp: 'none' }, nR = [-.1, 0, 0, 0, 0], nL = [.1, 0, 0, 0, 0];
    return part.keys.map(([c, d, cue]) => {
      if ('G' in d) { d = { RG: d.G, LG: d.G, ...d }; delete d.G; } cur = { ...cur, ...d }; cur.RF = 'RF' in d ? d.RF : '='; cur.LF = 'LF' in d ? d.LF : '=';
      if (Array.isArray(cur.RF)) nR = cur.RF; else if (cur.RF === 'step') nR = [-.1, .05]; if (Array.isArray(cur.LF)) nL = cur.LF; else if (cur.LF === 'step') nL = [.1, .05];
      return { ...cur, nR, nL, c, cue };
    });
  }
  const N = 49, IR = 9, IL = 20, IG = 34, IH = 42; // legs in the air: weight, direction 3, length, knee 3 each | channels: x z h y b s t hp hy | 11 per arm
  function tangents(ks) {
    ks.forEach((k, i) => { const a = ks[i - 1], b = ks[i + 1]; k.m = k.v.map((v, j) => { if (!a || !b) return 0; const s0 = (v - a.v[j]) / (k.c - a.c), s1 = (b.v[j] - v) / (b.c - k.c); return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1); }); });
  }
  const hermite = (a, b, c, j) => { const dt = b.c - a.c, u = clamp((c - a.c) / dt, 0, 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a.v[j] + (u3 - 2 * u2 + u) * dt * a.m[j] + (3 * u2 - 2 * u3) * b.v[j] + (u3 - u2) * dt * b.m[j]; };
  const find = (ks, c, i) => { if (i === undefined || i > ks.length - 2) i = 0; if (ks[i].c > c) i = 0; while (i < ks.length - 2 && ks[i + 1].c <= c) i++; return i; };

  const whole = d => Math.abs(d) > 200 ? Math.round(d / 360) * 360 : 0;
  function compile(ch, res, who, def) {
    const arms = { ...A0, ...ch.arms }, legs = { ...G0, ...ch.legs }, pathK = def.path.map(([c, x, z]) => ({ c, v: [x, z] })); tangents(pathK); let pc = 0;
    const pos = c => { const i = pc = find(pathK, c, pc); return [hermite(pathK[i], pathK[i + 1], c, 0), hermite(pathK[i], pathK[i + 1], c, 1)]; }, vel = c => { const a = pos(c - .1), b = pos(c + .1); return [(b[0] - a[0]) / .2, (b[1] - a[1]) / .2]; };
    let K = [], cues = [], lastY = 0, lean0 = [0, 0];
    for (const s of def.segments) {
      const w = s.warp, inv = t => { if (!w) return t + (s.at || 0); let i = 0; while (i < w.length - 2 && w[i + 1][1] < t) i++; return w[i][0] + (t - w[i][1]) * (w[i + 1][0] - w[i][0]) / (w[i + 1][1] - w[i][1]); };
      let shift = null, sx = 0, sz = 0;
      for (const k0 of res[s.part]) {
        const c = Math.round(inv(k0.c) * 1000) / 1000; if (c < s.from - 1e-6 || c > s.to + 1e-6) continue;
        if (K.length && c <= K[K.length - 1].c + .02) continue;
        const k = s.mirror ? mirror(k0) : { ...k0 }; if (shift === null) { shift = Math.round((lastY - k.y) / 360) * 360; sx = whole(lean0[0] - k.rx); sz = whole(lean0[1] - k.rz); } k.y += shift; lastY = k.y; k.rx += sx; k.rz += sz; lean0 = [k.rx, k.rz]; k.c = c; // whole turns carry over, so a flip never unwinds
        const h = K[K.length - 1]; if (h && h.hold && c - h.c < .8) { const g = K[K.length - 2]; h.c = Math.max(c - .8, g ? g.c + .1 : 0); h.p = pos(h.c); if (h.c >= c - .3) K.pop(); } k.first = !K.length || K[K.length - 1].seg !== s; k.seg = s; k.p = pos(c); K.push(k);
        if (k0.cue) { let [n, r, l, b] = k0.cue; if (s.mirror) [n, r, l, b] = [swap(n), swap(l), swap(r), swap(b)]; cues.push({ c, n, r, l, b, part: s.part }); }
      }
      const z = K[K.length - 1]; if (z && z.seg === s && s.to - z.c > .4) K.push({ ...z, RF: '=', LF: '=', c: s.to, p: pos(s.to), first: false, cue: null, hold: true }); // hold the last pose to the end of the segment
    }
    // body and arm channels
    const body = K.map(q => {
      const T = torso(q), v = [q.p[0], q.p[1], q.h, q.y, q.b, q.s, q.t, q.hp, q.hy];
      for (const S of ['R', 'L']) {
        const sg = S === 'R', m = x => sg ? x : flip(x), sh = sg ? T.shR : T.shL, spec = q[S]; let off, pole, palm = pal[q[S + 'p'] || 'none'];
        if (typeof spec === 'string' && spec.startsWith('floor')) { const [sx, fz] = spec.slice(6).split(',').map(Number); off = from(T.flat, sub(add([q.p[0], .05, q.p[1]], to(frame(q.y), [sx, 0, fz])), sh)); pole = m([-.8, .3, -.6]); palm = pal.floor; }
        else {
          const named = typeof spec === 'string', a = named ? arms[spec] : spec; if (!a) throw new Error(who + ' unknown arm ' + spec); pole = named ? m(a[1]) : a[1];
          if (a[0] === 'hip') off = from(T.flat, sub(add(T.P, to(T.pel, m([-.155, .09, .03]))), sh)); else if (a[0] === 'head') off = from(T.flat, sub(add(T.headC, to(T.hd, m([-.075, 0, -.12]))), sh)); else off = named ? m(a[0]) : a[0];
        }
        v.push(...norm(off), clamp(len(off), .12, (B.upper + B.fore) * .995), ...norm(pole), ...palm);
      }
      v.push(q.up, q.rx, q.rz);
      for (const S of ['R', 'L']) { const g = q[S + 'G'], sg = S === 'R', m = x => sg ? x : flip(x); if (!g) { v.push(0, 0, -1, 0, .8, 0, 0, 1); continue; } const named = typeof g === 'string', a = named ? legs[g] : g; if (!a) throw new Error(who + ' unknown leg ' + g); const o = named ? m(a[0]) : a[0], p = named ? m(a[1]) : a[1]; v.push(1, ...norm(o), clamp(len(o), .12, .805), ...norm(p)); }
      return { c: q.c, v };
    });
    for (let i = 0; i + 1 < body.length; i++) for (const [k, sg] of [[IR, -1], [IL, 1]]) {
      const a = body[i], b = body[i + 1]; if (b.c - a.c < .12 || a.via || b.via || a.v[k] * b.v[k] + a.v[k + 1] * b.v[k + 1] + a.v[k + 2] * b.v[k + 2] > .2) continue;
      const v = a.v.map((x, j) => (x + b.v[j]) / 2), o = a.v[k] * b.v[k] + a.v[k + 1] * b.v[k + 1] + a.v[k + 2] * b.v[k + 2] < -.3 ? 1 : 0, d = norm([v[k] + sg * .5 * o, v[k + 1], v[k + 2] + .55 * o]); v[k] = d[0]; v[k + 1] = d[1]; v[k + 2] = d[2]; const pl = norm([v[k + 4], v[k + 5] - .3, v[k + 6] - .3]); v[k + 4] = pl[0]; v[k + 5] = pl[1]; v[k + 6] = pl[2];
      body.splice(i + 1, 0, { c: (a.c + b.c) / 2, v, via: true }); i++; break;
    }
    for (const g of [IG, IH]) for (let i = 0; i < body.length; i++) if (!body[i].v[g]) { const o = body[i - 1] && body[i - 1].v[g] ? body[i - 1] : body[i + 1] && body[i + 1].v[g] ? body[i + 1] : null; if (o) for (let j = 1; j < 8; j++) body[i].v[g + j] = o.v[g + j]; }
    tangents(body); let bi = 0; const bodyAt = (c, j) => { const i = bi = find(body, c, bi); return hermite(body[i], body[i + 1], c, j); };
    // feet: each foot is a list of landings {c, d (time spent moving), x, z, yaw, kneel, lift}
    const foot = { R: [], L: [] }, base = S => S === 'R' ? -1 : 1;
    const place = (S, c, f, y, p, lead) => { const F = frame(y), w = to(F, [f[0], 0, f[1]]), v = lead ? vel(c) : [0, 0], l = Math.hypot(v[0], v[1]), k = l ? Math.min(.24, l * .22) / l : 0; return { c, x: p[0] + w[0] + v[0] * k, z: p[1] + w[2] + v[1] * k, yaw: y + (f[3] || 0), kneel: f[2] || 0, lift: f[4] || 0, natural: f }; };
    const put = (S, e, d) => { const t = foot[S], a = t[t.length - 1]; e.d = a ? Math.min(d, e.c - a.c) : 0; if (a && e.c - a.c < .04) t.pop(); while (e.yaw - (a ? a.yaw : 0) > 180) e.yaw -= 360; while (e.yaw - (a ? a.yaw : 0) < -180) e.yaw += 360; t.push(e); };
    let last = 'L'; const T1 = K[K.length - 1].c;
    const quick = c => c < (ch.quickUntil || 0) && Math.hypot(...vel(c)) > .9; // running: smaller, faster steps (metres per count)
    const fix = (c, y, q) => { // step a planted foot that has been left behind
      const p = pos(c), h = bodyAt(c, 2), F = frame(y), err = {};
      for (const S of ['R', 'L']) { const e = foot[S][foot[S].length - 1]; if (!e || e.kneel > .5 && h < .55) { err[S] = 0; continue; } const hip = add([p[0], 0, p[1]], mul(F.x, base(S) * B.hipX)), d = Math.hypot(e.x - hip[0], e.z - hip[2]), lim = Math.sqrt(Math.max(.02, .64 - (h - .12) ** 2)) + .06; let a = Math.abs(((y - e.yaw) % 360 + 540) % 360 - 180); a = 180 - Math.abs(180 - a); err[S] = Math.max(d / Math.max(lim, .2), a / 80); }
      const S = err.R === err.L ? (last === 'R' ? 'L' : 'R') : err.R > err.L ? 'R' : 'L', O = S === 'R' ? 'L' : 'R';
      if (err[S] > 1) { const e = foot[S][foot[S].length - 1]; if (c - e.c > .2) { put(S, place(S, c, [base(S) * Math.min(.16, Math.abs(q['n' + S][0])), 0], y, p, true), quick(c) ? .3 : .45); last = S; if (err[O] > 2.2) put(O, place(O, c, [base(O) * .11, 0], y, p, true), .45); } }
    };
    for (let i = 0; i < K.length; i++) {
      const q = K[i];
      for (const S of ['R', 'L']) { let f = q[S + 'F']; if (q[S + 'G']) { foot[S].air = true; if (!foot[S].length) put(S, place(S, q.c, q['n' + S], q.y, q.p), .1); continue; } if (foot[S].air) { foot[S].air = false; const n = Array.isArray(f) ? f : q['n' + S], e = place(S, q.c, n, q.y, q.p); e.c = i ? K[i - 1].c + .05 : q.c; put(S, e, 0); continue; } if (!foot[S].length || (q.first && f === '=')) { const n = q['n' + S]; put(S, place(S, q.c, n, q.y, q.p), .45); } else if (f === 'step') { put(S, place(S, q.c, [base(S) * .09, 0], q.y, q.p, true), .48); last = S; } else if (f !== '=') put(S, place(S, q.c, f, q.y, q.p), .48); }
      const e = i + 1 < K.length ? K[i + 1].c : q.c; if (!q.RG && !q.LG && !(i + 1 < K.length && (K[i + 1].RG || K[i + 1].LG))) for (let c = Math.floor(q.c * 2 + 1e-6) / 2 + (q.c % .5 < 1e-6 ? 0 : .5); c < e - .12; c += quick(c) ? .25 : .5) fix(c, bodyAt(c, 3), q);
    }
    const J = { x: 0, z: 1, yaw: 2, kneel: 3, lift: 4 };
    const footAt = (S, c, o) => { const t = foot[S]; let i = o['f' + S]; if (i === undefined || !t[i] || t[i].c - t[i].d > c) i = 0; while (i < t.length - 1 && t[i + 1].c - t[i + 1].d <= c) i++; o['f' + S] = i; const b = t[i], a = t[i - 1]; if (!a || c >= b.c || !b.d) return [b.x, b.z, b.yaw, b.kneel, b.lift, 0]; const u = clamp((c - (b.c - b.d)) / b.d, 0, 1), s = u * u * (3 - 2 * u), dist = Math.hypot(b.x - a.x, b.z - a.z), hop = a.kneel < .6 && b.kneel < .6 ? Math.sin(Math.PI * u) * Math.min(.1, dist * .22) : 0; return [a.x + (b.x - a.x) * s, a.z + (b.z - a.z) * s, a.yaw + (b.yaw - a.yaw) * s, a.kneel + (b.kneel - a.kneel) * s, a.lift + (b.lift - a.lift) * s + hop, 1]; };
    // how far the hips must drop so both feet can reach, eased in and out so nobody pops up or down
    const n = Math.ceil(T1 / .05) + 1, raw = new Float32Array(n), o = {};
    for (let i = 0; i < n; i++) { const c = i * .05, h = bodyAt(c, 2), y = bodyAt(c, 3) * D, p = pos(c), sx = Math.cos(y) * B.hipX, sz = -Math.sin(y) * B.hipX; let lim = 9; for (const [S, s] of [['R', -1], ['L', 1]]) { const f = footAt(S, c, o), d = Math.hypot(f[0] - p[0] - s * sx, f[1] - p[1] - s * sz); lim = Math.min(lim, Math.sqrt(Math.max(.05, .64 - d * d)) + B.ankle + .035 + f[4]); } const air = Math.max(bodyAt(c, IG), bodyAt(c, IH)); raw[i] = air > .02 ? 0 : clamp(h - lim, 0, .14); }
    const wide = raw.map((_, i) => { let m = 0; for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) m = Math.max(m, raw[j]); return m; }), dip = wide.map((_, i) => { let m = 0, k = 0; for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) { m += wide[j]; k++; } return m / k; });
    return { who, body, foot, footAt, cues, pos, T1, dip, cache: {} };
  }
  function ik(a, target, l1, l2, pole) {
    const d = sub(target, a), n = norm(d), L = clamp(len(d), Math.abs(l1 - l2) + .02, (l1 + l2) * .999), e = add(a, mul(n, L)), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hgt = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    let p = sub(pole, mul(n, dot(pole, n))); if (len(p) < 1e-3) p = cross(n, [1, 0, 0]); return { mid: add(add(a, mul(n, x)), mul(norm(p), hgt)), end: e };
  }
  const dipAt = (tr, c) => { const x = c / .05, i = Math.min(tr.dip.length - 1, Math.floor(x)), j = Math.min(tr.dip.length - 1, i + 1); return tr.dip[i] + (tr.dip[j] - tr.dip[i]) * (x - i); };
  const V = new Float64Array(N + 1);
  function pose(tr, c) {
    c = clamp(c, tr.body[0].c, tr.T1); const o = tr.cache, i = o.b = find(tr.body, c, o.b), a = tr.body[i], b = tr.body[i + 1]; for (let j = 0; j <= N; j++) V[j] = a.v.length > j ? hermite(a, b, c, j) : 0;
    const v = V, up = v[31], fR = tr.footAt('R', c, o), fL = tr.footAt('L', c, o), q = { p: tr.pos(c), h: v[2], y: v[3], b: v[4], s: v[5], t: v[6], hp: v[7], hy: v[8], up, rx: v[32], rz: v[33] }, sx = Math.cos(q.y * D) * B.hipX, sz = -Math.sin(q.y * D) * B.hipX;
    q.h -= dipAt(tr, c);
    const T = torso(q), out = { T, q, c };
    for (const [S, k] of [['R', IR], ['L', IL]]) {
      const sh = S === 'R' ? T.shR : T.shL, w = add(sh, to(T.flat, mul(norm([v[k], v[k + 1], v[k + 2]]), v[k + 3]))); if (w[1] < .05) w[1] = .05;
      const r = ik(sh, w, B.upper, B.fore, to(T.flat, [v[k + 4], v[k + 5], v[k + 6]])); if (r.mid[1] < .05) r.mid[1] = .05; const fd = norm(sub(r.end, r.mid)), hd = norm(mix(fd, norm(to(T.flat, [v[k + 7], v[k + 8], v[k + 9]])), clamp(v[k + 10], 0, 1))); if (r.end[1] < .09 && hd[1] < -.1) { hd[1] = -.1; } out[S + 'A'] = { sh, el: r.mid, wr: r.end, hand: norm(hd) };
    }
    for (const [S, f] of [['R', fR], ['L', fL]]) {
      const hip = add(T.P, to(T.pel, [S === 'R' ? -B.hipX : B.hipX, -.02, 0])), kn = clamp(f[3], 0, 1), fF = frame(f[2]), side = S === 'R' ? -.18 : .18, upv = add(fF.z, mul(fF.x, side)), dn = add([0, -1, 0], mul(fF.z, .45)), low = clamp((.46 - q.h) / .14, 0, 1);
      const pole = add(add(mix(upv, dn, kn), [0, 1.6 * low * (1 - kn), 0]), mul(fF.x, (S === 'R' ? -1 : 1) * low * (.12 + 3 * kn * (1 - kn)))), r = ik(hip, [f[0], B.ankle + f[4] + up, f[1]], B.thigh, B.shin, pole); if (r.mid[1] < .055) r.mid[1] = .055;
      const g = S === 'R' ? IG : IH, gw = clamp(v[g], 0, 1);
      if (gw > .001) { // off the floor
        const an = add(hip, to(T.root, mul(norm([v[g + 1], v[g + 2], v[g + 3]]), v[g + 4]))), tgt = mix(r.end, an, gw), pk = norm(mix(norm(pole), to(T.root, norm([v[g + 5], v[g + 6], v[g + 7]])), gw)), z = ik(hip, tgt, B.thigh, B.shin, pk); if (z.mid[1] < .055) z.mid[1] = .055; if (z.end[1] < .05) z.end[1] = .05;
        const sh = norm(sub(z.end, z.mid)); out[S + 'L'] = { hip, kn: z.mid, an: z.end, foot: norm(mix(fF.z, norm(add(sh, mul(T.root.z, .35))), gw)), k: kn * (1 - gw), moving: 1, target: z.end }; continue;
      }
      const shin = norm(sub(r.end, r.mid)), air = clamp(f[4] * 4, 0, 1); out[S + 'L'] = { hip, kn: r.mid, an: r.end, foot: norm(mix(mix(fF.z, add(fF.z, [0, -.8, 0]), air * (1 - kn)), norm(add(shin, [0, -.25, 0])), kn)), k: kn, moving: f[5], target: [f[0], B.ankle + f[4] + up, f[1]] };
    }
    return out;
  }
  // hands that stay on another person: the arm is re-solved so the wrist lands on the contact point
  const POINT = { RF: p => under(p, 'R'), LF: p => under(p, 'L'), RA: p => p.RL.an, LA: p => p.LL.an, RK: p => p.RL.kn, LK: p => p.LL.kn, RT: p => mix(p.RL.hip, p.RL.kn, .6), LT: p => mix(p.LL.hip, p.LL.kn, .6), RC: p => mix(p.RL.kn, p.RL.an, .5), LC: p => mix(p.LL.kn, p.LL.an, .5), RH: p => p.RA.wr, LH: p => p.LA.wr, RS: p => p.T.shR, LS: p => p.T.shL,
    RW: p => add(p.T.P, add(mul(p.T.pel.x, -.17), mul(p.T.pel.y, .12))), LW: p => add(p.T.P, add(mul(p.T.pel.x, .17), mul(p.T.pel.y, .12))), SEAT: p => add(p.T.P, mul(p.T.pel.y, -.12)), BK: p => add(p.T.waist, add(mul(p.T.ch.z, -.13), mul(p.T.ch.y, .14))), BL: p => add(p.T.P, add(mul(p.T.pel.z, -.13), mul(p.T.pel.y, .05))) };
  const under = (p, S) => { const l = p[S + 'L']; return add(l.an, add(mul(l.foot, .03), [0, -.05, 0])); };
  function touch(P, list, c, film) {
    for (const k of list) {
      if (film ? k.full : k.film) continue; // this grip belongs to the other version
      if (c < k.from - .45 || c > k.to + .45) continue; const a = P[k.who], b = P[k.on]; if (!a || !b) continue;
      const u = Math.min(clamp((c - k.from) / .45 + 1, 0, 1), clamp((k.to - c) / .45 + 1, 0, 1)), w = u * u * (3 - 2 * u), A = a[k.hand + 'A'], t = POINT[k.point](b); if (k.off) t[0] += k.off[0], t[1] += k.off[1], t[2] += k.off[2];
      const d = sub(t, A.sh), L = len(d), goal = L > (B.upper + B.fore) * .995 ? add(A.sh, mul(d, (B.upper + B.fore) * .995 / L)) : t, wr = mix(A.wr, goal, w), out = a.T.flat.x.map(v => v * (k.hand === 'R' ? -1 : 1)), pole = norm(add(add(mul(sub(A.el, mix(A.sh, A.wr, .5)), 1.5 * (1 - w)), mul(out, .8 * w + .05)), [0, -.45 * w, 0])), r = ik(A.sh, wr, B.upper, B.fore, pole);
      A.el = r.mid; A.wr = r.end; A.miss = w > .98 ? Math.max(0, L - (B.upper + B.fore)) : 0; A.hand = norm(mix(A.hand, norm(add(norm(sub(r.end, r.mid)), [0, .3, 0])), w));
    }
  }
  const cut = (list, a, b) => list.flatMap(s => s.to <= a || s.from >= b ? [s] : [s.from < a ? { ...s, to: a - .05 } : null, s.to > b ? { ...s, from: b + .05 } : null].filter(Boolean));
  function load(ch) {
    const res = Object.fromEntries(Object.entries(ch.parts).map(([k, p]) => [k, resolve(p)])), full = {}, filmed = {}, ids = Object.keys(ch.athletes), hands = ch.contacts || [];
    for (const id of ids) {
      const a = ch.athletes[id]; full[id] = compile(ch, res, id, a); let d = a;
      for (const f of a.filmed || []) d = { segments: [...cut(d.segments, f.from, f.to), ...f.segments].sort((x, y) => x.from - y.from), path: f.path ? [...d.path.filter(p => p[0] < f.from || p[0] > f.to), ...f.path].sort((x, y) => x[0] - y[0]) : d.path };
      filmed[id] = d === a ? full[id] : compile(ch, res, id, d);
    }
    const pick = (id, f) => (f ? filmed : full)[id], memo = { c: NaN, f: null, P: null };
    const team = (c, f) => { f = !!f; if (memo.c === c && memo.f === f) return memo.P; const P = {}; for (const id of ids) P[id] = pose(pick(id, f), c); touch(P, hands, c, f); memo.c = c; memo.f = f; memo.P = P; return P; };
    return { ids, ch, track: pick, team, pose: (id, c, f) => team(c, f)[id], pos: (id, c, f) => pick(id, f).pos(c),
      cue: (id, c, f) => { const q = pick(id, f).cues; let r = q[0]; for (const k of q) if (k.c <= c + .02) r = k; else break; return r; },
      confidence: (id, c) => { let r = { level: 'unknown', src: '' }; for (const k of ch.athletes[id].confidence) if (c >= k.from - 1e-6 && c <= k.to + (k.to >= ch.counts ? 9 : 0)) r = k; return r; },
      version: (id, c) => (ch.athletes[id].filmed || []).find(f => c >= f.from - .5 && c <= f.to + .5) };
  }
  return { load, B, frame };
})();
if (typeof module !== 'undefined') module.exports = ENGINE;
