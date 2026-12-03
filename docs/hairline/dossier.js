/**
 * Dossier: six secret-word envelopes in a rounded tray. The one under the
 * pointer stands upright and lifts; neighbours lean away in turn on the 700ms
 * lift curve. Flap geometry and tab height tell Warga, Penyamar and Mr. White
 * apart without words; the seat and role go to the read-out.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, proj, rad, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, place, pointer, reflect, register,
} = HL;

const ROLES = ["warga", "warga", "penyamar", "warga", "mr. white", "warga"];
const N = ROLES.length, FOCUS = 2, W = 84, H = 54, G = 14, TW = 22, TABS = [6, 31, 56], TK = 1.4;
const REST = -12, BACK = -20, FWD = 16, LIFT = 17, REST_LIFT = 3.5;
const X0 = -5, X1 = W + 5, Y0 = -12, Y1 = (N - 1) * G + 12, WH = 20, WR = 6, WT = 2.4;

const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

function tray(P, front, outer, inner) {
  const far = [
    [poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), "sil"],
    [poly(ringAt(P, inner, WH)), "nf"],
    [open(ringAt(P, run(inner, (q) => !front(q)), 2.5)), "nf lo"],
  ];
  const iF = LR(ringAt(P, run(inner, front), WH));
  const oT = LR(ringAt(P, run(outer, front), WH));
  const oB = LR(ringAt(P, run(outer, front), 0));
  const hx = (X0 + X1) / 2, onFront = (ring) => ring.map((q) => P(q.u, Y1, q.v));
  const near = [
    [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), "fo"],
    [open(oT), "nf lo"],
    [open(iF), "nf"],
    [open([oT[0], ...oB, oT[oT.length - 1]]), "nf sil"],
    [poly(onFront(rrect(hx - 11, 6.5, hx + 11, 12.5, 3, 5))), "nf"],
    [poly(onFront(rrect(hx - 9.4, 8, hx + 9.4, 11, 1.5, 5))), "nf lo"],
  ];
  return { far, near };
}

function envelope(i, role) {
  const th = role === "penyamar" ? 9.5 : role === "mr. white" ? 5.5 : 7;
  const t0 = TABS[(N - 1 - i) % 3];
  const shape = fillet(
    [[0, 0], [W, 0], [W, H], [t0 + TW, H], [t0 + TW, H + th], [t0, H + th], [t0, H], [0, H]],
    [1, 1, 3.2, 1.8, 2.2, 2.2, 1.8, 3.2],
  );
  return { i, role, t0, th, shape };
}

function pose(P, env, th, lift) {
  const yb = env.i * G, s = Math.sin(rad(th)), c = Math.cos(rad(th));
  const w = (u, v) => P(u, yb + v * s, v * c + lift);
  const wb = (u, v) => P(u, yb + v * s - TK * c, v * c + TK * s + lift);
  const apexV = env.role === "mr. white" ? H - 19 : H - 22;
  const seal = w(W / 2, apexV);
  const flap = open([w(0, H - 3.5), seal, w(W, H - 3.5)]);
  let clue = "";
  if (env.role === "warga") {
    clue = seg(w(12, H - 31), w(W - 12, H - 31)) + seg(w(18, H - 39), w(W - 18, H - 39));
  } else if (env.role === "penyamar") {
    clue = seg(w(12, H - 31), w(W / 2 - 5, H - 31))
      + seg(w(W / 2 + 5, H - 31), w(W - 12, H - 31))
      + seg(w(16, H - 39), w(W - 22, H - 39));
  } else {
    clue = seg(w(20, H - 33), w(W - 20, H - 33));
  }
  const dots = [seal];
  for (let k = 0; k < 2; k++) {
    dots.push(w(env.t0 + TW / 2 + (k - 0.5) * 5.2, H + env.th / 2));
  }
  return {
    back: poly(env.shape.map((p) => wb(p[0], p[1]))),
    face: poly(env.shape.map((p) => w(p[0], p[1]))),
    flap,
    clue,
    dots,
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 1.85);
  fit(C, [[X0, Y0, 0], [X1, Y1, -10], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, 64 + LIFT], [X1, Y0, 64 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = rrect(X0, Y0, X1, Y1, WR, 6);
  const inner = rrect(X0 + WT, Y0 + WT, X1 - WT, Y1 - WT, WR - WT, 6);
  const paths = tray(P, front, outer, inner);

  const g = mk("g", {}, svg);
  reflect(svg, g, P, front, outer, 0, 14);
  for (const [d, cls] of paths.far) mk("path", { d, class: cls }, g);

  const envs = ROLES.map((role, i) => {
    const env = envelope(i, role);
    const grp = mk("g", {}, g);
    const back = mk("path", { class: "lo" }, grp);
    const face = mk("path", { class: i === FOCUS ? "sil hi" : "sil" }, grp);
    const flap = mk("path", { class: i === FOCUS ? "nf hi" : "nf" }, grp);
    const clue = mk("path", { class: role === "mr. white" ? "nf lo dash" : "nf lo" }, grp);
    const baseCls = role === "warga" ? "dot off" : "dot m";
    const seal = mk("circle", { r: 1.3, class: i === FOCUS ? "dot" : baseCls }, grp);
    const tabDots = [
      mk("circle", { r: 0.95, class: role === "warga" ? "dot off" : "dot m" }, grp),
      mk("circle", { r: 0.95, class: role === "mr. white" ? "dot off" : role === "penyamar" ? "dot m" : "dot off" }, grp),
    ];
    return {
      env, back, face, flap, clue, seal, tabDots, baseCls,
      a: tween(REST),
      z: tween(i === FOCUS ? REST_LIFT : 0),
    };
  });

  for (const [d, cls] of paths.near) mk("path", { d, class: cls }, g);

  const top = (i) => P(W / 2, i * G + H * Math.sin(rad(REST)), H * Math.cos(rad(REST)));
  const c0 = top(0), c1 = top(1), d = [c1[0] - c0[0], c1[1] - c0[1]];
  const px0 = P(0, 0, 0), px1 = P(1, 0, 0), ex = [px1[0] - px0[0], px1[1] - px0[1]];
  const HALF = W / 2 + 6, det = d[0] * ex[1] - d[1] * ex[0];

  function hit([x, y]) {
    const qx = x - c0[0], qy = y - c0[1];
    const s = (qx * ex[1] - qy * ex[0]) / det, r = (d[0] * qy - d[1] * qx) / det;
    if (Math.abs(r) > HALF || s < -0.5 || s > N + 0.8) return -1;
    return clamp(Math.round(s), 0, N - 1);
  }

  function draw(item, th, lift) {
    const q = pose(P, item.env, th, lift);
    item.back.setAttribute("d", q.back);
    item.face.setAttribute("d", q.face);
    item.flap.setAttribute("d", q.flap);
    item.clue.setAttribute("d", q.clue);
    place(item.seal, q.dots[0]);
    place(item.tabDots[0], q.dots[1]);
    place(item.tabDots[1], q.dots[2]);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    envs.forEach((item) => {
      draw(item, tval(item.a, now), tval(item.z, now));
      if (!tdone(item.a, now) || !tdone(item.z, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  let act = -1;
  const caption = (a) => (a < 0 ? "rest" : `${String(a + 1).padStart(2, "0")} · ${ROLES[a]}`);

  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    const hiIdx = a >= 0 ? a : FOCUS;
    act = a;
    envs.forEach((item, i) => {
      const delay = Math.abs(i - from) * stag;
      const th = a < 0 ? REST : i < a ? BACK : i > a ? FWD : 0;
      const z = a === i ? LIFT : a < 0 && i === FOCUS ? REST_LIFT : 0;
      tset(item.a, th, now, delay);
      tset(item.z, z, now, delay);
      item.face.classList.toggle("hi", i === hiIdx);
      item.flap.classList.toggle("hi", i === hiIdx);
      item.seal.setAttribute("class", i === hiIdx ? "dot" : item.baseCls);
    });
    read.textContent = caption(a);
    B.wake();
  }

  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "dossier",
  means: "Six secret-word envelopes in a tray: the one under the pointer lifts upright while neighbours part in turn.",
  rules: [1, 2, 4, 5, 8, 10],
  range: [0, 38, 85],
  tour: [[260, 106], [224, 118], [187, 142], null],
  mount,
});
