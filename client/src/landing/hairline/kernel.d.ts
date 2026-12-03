export type Pt2 = [number, number];
export type Pt3 = [number, number, number];

export interface Camera {
  az: number;
  k: number;
  S: number;
  ox: number;
  oy: number;
}

export interface RingSample {
  u: number;
  v: number;
  nu: number;
  nv: number;
}

export interface Tween {
  from: number;
  to: number;
  t0: number;
  dur: number;
}

export type TourStop = Pt2 | null;

export interface PointerHandlers {
  move: (point: Pt2, event: PointerEvent | { pointerType: string }) => void;
  down?: (point: Pt2, event: PointerEvent | { pointerType: string }) => void;
  leave: (event: PointerEvent | { pointerType: string }) => void;
}

export declare const HL: {
  Cam: (azDeg: number, k: number, S: number) => Camera;
  fit: (C: Camera, points: Pt3[], cx: number, cy: number) => void;
  proj: (C: Camera) => (x: number, y: number, z: number) => Pt2;
  unproj: (C: Camera, sx: number, sy: number, z: number) => Pt2;
  facing: (C: Camera) => (sample: RingSample) => boolean;
  rrect: (u0: number, v0: number, u1: number, v1: number, r: number, n?: number) => RingSample[];
  ringAt: (P: (x: number, y: number, z: number) => Pt2, ring: RingSample[], z: number) => Pt2[];
  run: (ring: RingSample[], keep: (sample: RingSample) => boolean) => RingSample[];
  hull: (points: Pt2[]) => Pt2[];
  fillet: (points: Pt2[], radii: number[], n?: number) => Pt2[];
  poly: (points: Pt2[]) => string;
  open: (points: Pt2[]) => string;
  seg: (a: Pt2, b: Pt2) => string;
  clamp: (v: number, a: number, b: number) => number;
  rad: (deg: number) => number;
  r2: (n: number) => number;
  tween: (v: number, dur?: number) => Tween;
  tset: (tw: Tween, to: number, now: number, delay: number) => void;
  tval: (tw: Tween, now: number) => number;
  tdone: (tw: Tween, now: number) => boolean;
  reducedMotion: () => boolean;
  mk: <K extends keyof SVGElementTagNameMap>(
    tag: K,
    attrs?: Record<string, string | number>,
    parent?: Element | null
  ) => SVGElementTagNameMap[K];
  place: (el: Element, point: Pt2) => void;
  reflect: (
    svg: SVGSVGElement,
    parent: Element,
    P: (x: number, y: number, z: number) => Pt2,
    front: (sample: RingSample) => boolean,
    ring: RingSample[],
    z0: number,
    depth: number
  ) => void;
  register: (
    stage: HTMLElement,
    tick: (dt: number, now: number) => boolean
  ) => { wake: () => void; unregister: () => void };
  pointer: (stage: HTMLElement, handlers: PointerHandlers) => () => void;
  tour: (
    stage: HTMLElement,
    stops: TourStop[],
    onStop?: (index: number) => void
  ) => { stop: () => void };
  disposer: () => {
    add: (fn: () => void) => void;
    dispose: () => void;
  };
  inject: (root: Document | ShadowRoot) => void;
};
