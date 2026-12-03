import { HL, Pt2, Pt3, RingSample, TourStop, Tween } from './kernel';
import { RoleKind, seatRolesFor } from '../roleBalance';

const {
  Cam,
  clamp,
  facing,
  fillet,
  fit,
  hull,
  mk,
  open,
  place,
  pointer,
  poly,
  proj,
  rad,
  reflect,
  register,
  ringAt,
  rrect,
  run,
  seg,
  tdone,
  tour,
  tset,
  tval,
  tween,
  disposer,
  inject,
} = HL;

const W = 84;
const H = 54;
const TW = 22;
const TABS = [6, 31, 56] as const;
const TK = 1.4;
const REST = -12;
const BACK = -20;
const FWD = 16;
const LIFT = 17;
const REST_LIFT = 3.5;
const X0 = -5;
const X1 = W + 5;
const Y0 = -12;
const WH = 20;
const WR = 6;
const WT = 2.4;

const TRAY_LAYOUT: Record<number, { g: number; s: number }> = {
  4: { g: 18, s: 1.92 },
  6: { g: 14, s: 1.82 },
  8: { g: 11.5, s: 1.75 },
  10: { g: 9.5, s: 1.70 },
  12: { g: 8.2, s: 1.64 },
};

const ROLE_LABELS: Record<RoleKind, string> = {
  civilian: 'warga',
  undercover: 'penyamar',
  mrwhite: 'mr. white',
};

const LR = (pts: Pt2[]) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

function buildTrayPaths(
  P: (x: number, y: number, z: number) => Pt2,
  front: (q: RingSample) => boolean,
  outer: RingSample[],
  inner: RingSample[],
  y1: number
): { far: Array<[string, string]>; near: Array<[string, string]> } {
  const far: Array<[string, string]> = [
    [poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), 'sil'],
    [poly(ringAt(P, inner, WH)), 'nf'],
    [open(ringAt(P, run(inner, (q) => !front(q)), 2.5)), 'nf lo'],
  ];
  const iF = LR(ringAt(P, run(inner, front), WH));
  const oT = LR(ringAt(P, run(outer, front), WH));
  const oB = LR(ringAt(P, run(outer, front), 0));
  const hx = (X0 + X1) / 2;
  const onFront = (ring: RingSample[]) => ring.map((q) => P(q.u, y1, q.v));
  const near: Array<[string, string]> = [
    [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), 'fo'],
    [open(oT), 'nf lo'],
    [open(iF), 'nf'],
    [open([oT[0], ...oB, oT[oT.length - 1]]), 'nf sil'],
    [poly(onFront(rrect(hx - 11, 6.5, hx + 11, 12.5, 3, 5))), 'nf'],
    [poly(onFront(rrect(hx - 9.4, 8, hx + 9.4, 11, 1.5, 5))), 'nf lo'],
  ];
  return { far, near };
}

interface EnvelopeSpec {
  i: number;
  role: RoleKind;
  t0: number;
  th: number;
  shape: Pt2[];
}

function makeEnvelope(i: number, role: RoleKind, total: number): EnvelopeSpec {
  const th = role === 'undercover' ? 9.5 : role === 'mrwhite' ? 5.5 : 7;
  const t0 = TABS[(total - 1 - i) % 3];
  const shape = fillet(
    [
      [0, 0],
      [W, 0],
      [W, H],
      [t0 + TW, H],
      [t0 + TW, H + th],
      [t0, H + th],
      [t0, H],
      [0, H],
    ],
    [1, 1, 3.2, 1.8, 2.2, 2.2, 1.8, 3.2]
  );
  return { i, role, t0, th, shape };
}

function poseEnvelope(
  P: (x: number, y: number, z: number) => Pt2,
  env: EnvelopeSpec,
  gap: number,
  th: number,
  lift: number
) {
  const yb = env.i * gap;
  const s = Math.sin(rad(th));
  const c = Math.cos(rad(th));
  const w = (u: number, v: number) => P(u, yb + v * s, v * c + lift);
  const wb = (u: number, v: number) => P(u, yb + v * s - TK * c, v * c + TK * s + lift);
  const apexV = env.role === 'mrwhite' ? H - 19 : H - 22;
  const seal = w(W / 2, apexV);
  const flap = open([w(0, H - 3.5), seal, w(W, H - 3.5)]);

  let clue = '';
  if (env.role === 'civilian') {
    clue = seg(w(12, H - 31), w(W - 12, H - 31)) + seg(w(18, H - 39), w(W - 18, H - 39));
  } else if (env.role === 'undercover') {
    clue =
      seg(w(12, H - 31), w(W / 2 - 5, H - 31)) +
      seg(w(W / 2 + 5, H - 31), w(W - 12, H - 31)) +
      seg(w(16, H - 39), w(W - 22, H - 39));
  } else {
    clue = seg(w(20, H - 33), w(W - 20, H - 33));
  }

  const dots: Pt2[] = [seal];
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

export interface DossierMountOptions {
  stage: HTMLElement;
  svg: SVGSVGElement;
  players: number;
  withMrWhite: boolean;
  stagger?: number;
  onReadChange: (text: string, role: RoleKind | null) => void;
}

export interface DossierHandle {
  setStagger: (value: number) => void;
  startTour: () => void;
  stopTour: () => void;
  destroy: () => void;
}

export function mountDossier({
  stage,
  svg,
  players,
  withMrWhite,
  stagger = 38,
  onReadChange,
}: DossierMountOptions): DossierHandle {
  inject(document);

  const roles = seatRolesFor(players, withMrWhite);
  const count = roles.length;
  const layout = TRAY_LAYOUT[count] ?? {
    g: Math.max(7.5, Math.min(18, 92 / Math.max(1, count - 1))),
    s: Math.max(1.58, Math.min(1.95, 2.04 - count * 0.032)),
  };
  const gap = layout.g;
  const y1 = (count - 1) * gap + 12;
  const focusIdx = Math.max(0, roles.indexOf('undercover'));

  const bag = disposer();
  let stag = stagger;
  let activeTour: { stop: () => void } | null = null;

  const C = Cam(45, 0.5, layout.s);
  const fitPts: Pt3[] = [
    [X0, Y0, 0],
    [X1, y1, -10],
    [X1, Y0, 0],
    [X0, y1, 0],
    [X0, Y0, 64 + LIFT],
    [X1, Y0, 64 + LIFT],
  ];
  fit(C, fitPts, 200, 166);
  const P = proj(C);
  const front = facing(C);

  const outer = rrect(X0, Y0, X1, y1, WR, 6);
  const inner = rrect(X0 + WT, Y0 + WT, X1 - WT, y1 - WT, WR - WT, 6);
  const paths = buildTrayPaths(P, front, outer, inner, y1);

  const g = mk('g', {}, svg);
  reflect(svg, g, P, front, outer, 0, 14);
  for (const [d, cls] of paths.far) mk('path', { d, class: cls }, g);

  interface RenderedEnvelope {
    env: EnvelopeSpec;
    back: SVGPathElement;
    face: SVGPathElement;
    flap: SVGPathElement;
    clue: SVGPathElement;
    seal: SVGCircleElement;
    tabDots: [SVGCircleElement, SVGCircleElement];
    baseCls: string;
    a: Tween;
    z: Tween;
  }

  const envs: RenderedEnvelope[] = roles.map((role, i) => {
    const env = makeEnvelope(i, role, count);
    const grp = mk('g', {}, g);
    const back = mk('path', { class: 'lo' }, grp);
    const face = mk('path', { class: i === focusIdx ? 'sil hi' : 'sil' }, grp);
    const flap = mk('path', { class: i === focusIdx ? 'nf hi' : 'nf' }, grp);
    const clue = mk('path', { class: role === 'mrwhite' ? 'nf lo dash' : 'nf lo' }, grp);
    const baseCls = role === 'civilian' ? 'dot off' : 'dot m';
    const seal = mk('circle', { r: 1.3, class: i === focusIdx ? 'dot' : baseCls }, grp);
    const tabDots: [SVGCircleElement, SVGCircleElement] = [
      mk('circle', { r: 0.95, class: role === 'civilian' ? 'dot off' : 'dot m' }, grp),
      mk(
        'circle',
        { r: 0.95, class: role === 'mrwhite' ? 'dot off' : role === 'undercover' ? 'dot m' : 'dot off' },
        grp
      ),
    ];
    return {
      env,
      back,
      face,
      flap,
      clue,
      seal,
      tabDots,
      baseCls,
      a: tween(REST),
      z: tween(i === focusIdx ? REST_LIFT : 0),
    };
  });

  for (const [d, cls] of paths.near) mk('path', { d, class: cls }, g);

  const top = (i: number): Pt2 => P(W / 2, i * gap + H * Math.sin(rad(REST)), H * Math.cos(rad(REST)));
  const c0 = top(0);
  const c1 = top(1);
  const dir: Pt2 = [c1[0] - c0[0], c1[1] - c0[1]];
  const px0 = P(0, 0, 0);
  const px1 = P(1, 0, 0);
  const ex: Pt2 = [px1[0] - px0[0], px1[1] - px0[1]];
  const half = W / 2 + 6;
  const det = dir[0] * ex[1] - dir[1] * ex[0];

  function hit([x, y]: Pt2): number {
    if (Math.abs(det) < 1e-6) return -1;
    const qx = x - c0[0];
    const qy = y - c0[1];
    const s = (qx * ex[1] - qy * ex[0]) / det;
    const r = (dir[0] * qy - dir[1] * qx) / det;
    if (Math.abs(r) > half || s < -0.5 || s > count + 0.8) return -1;
    return clamp(Math.round(s), 0, count - 1);
  }

  function drawItem(item: RenderedEnvelope, th: number, lift: number) {
    const q = poseEnvelope(P, item.env, gap, th, lift);
    item.back.setAttribute('d', q.back);
    item.face.setAttribute('d', q.face);
    item.flap.setAttribute('d', q.flap);
    item.clue.setAttribute('d', q.clue);
    place(item.seal, q.dots[0]);
    place(item.tabDots[0], q.dots[1]);
    place(item.tabDots[1], q.dots[2]);
  }

  const board = register(stage, (_dt, now) => {
    let moving = false;
    envs.forEach((item) => {
      drawItem(item, tval(item.a, now), tval(item.z, now));
      if (!tdone(item.a, now) || !tdone(item.z, now)) moving = true;
    });
    return moving;
  });
  bag.add(board.unregister);

  let act = -1;
  const caption = (a: number): { text: string; role: RoleKind | null } => {
    if (a < 0) return { text: 'rest', role: null };
    const role = roles[a] ?? 'civilian';
    return {
      text: `${String(a + 1).padStart(2, '0')} · ${ROLE_LABELS[role]}`,
      role,
    };
  };

  function setActive(a: number) {
    if (a === act) return;
    const now = performance.now();
    const from = a >= 0 ? a : act;
    const hiIdx = a >= 0 ? a : focusIdx;
    act = a;

    envs.forEach((item, i) => {
      const delay = Math.abs(i - from) * stag;
      const th = a < 0 ? REST : i < a ? BACK : i > a ? FWD : 0;
      const z = a === i ? LIFT : a < 0 && i === focusIdx ? REST_LIFT : 0;
      tset(item.a, th, now, delay);
      tset(item.z, z, now, delay);
      item.face.classList.toggle('hi', i === hiIdx);
      item.flap.classList.toggle('hi', i === hiIdx);
      item.seal.setAttribute('class', i === hiIdx ? 'dot' : item.baseCls);
    });

    const next = caption(a);
    onReadChange(next.text, next.role);
    board.wake();
  }

  onReadChange('rest', null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));

  const stopIndices: number[] = [];
  const firstCiv = roles.indexOf('civilian');
  const firstUc = roles.indexOf('undercover');
  const firstMw = roles.indexOf('mrwhite');
  const lastCiv = roles.lastIndexOf('civilian');
  for (const idx of [firstCiv, firstUc, firstMw >= 0 ? firstMw : lastCiv]) {
    if (idx >= 0 && !stopIndices.includes(idx)) stopIndices.push(idx);
  }
  const stops: TourStop[] = [
    ...stopIndices.map((idx): Pt2 => {
      const pt = top(idx);
      return [Math.round(clamp(pt[0], 12, 388)), Math.round(clamp(pt[1], 12, 308))];
    }),
    null,
  ];

  const stopTour = () => {
    if (activeTour) {
      activeTour.stop();
      activeTour = null;
    }
  };

  const startTour = () => {
    stopTour();
    activeTour = tour(stage, stops);
  };

  bag.add(stopTour);
  bag.add(() => svg.replaceChildren());

  return {
    setStagger: (value: number) => {
      stag = value;
    },
    startTour,
    stopTour,
    destroy: bag.dispose,
  };
}
