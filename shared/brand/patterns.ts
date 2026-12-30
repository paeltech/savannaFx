/**
 * Geometry for the nested shield contours and the crest repeat.
 * Defaults reproduce the master patterns in `shared/brand/svg/`.
 */
import { Palette, type ThemeName } from '../constants/colors';
import { KUDU_OUTLINE, SHIELD_OUTLINE } from './paths';

/** Master symbol artboard and the pivot the contour rings scale around. */
export const SHIELD_BOX = { width: 280, height: 303, cx: 140, cy: 151 } as const;

/** Line colour for patterns on a given surface. */
export function getPatternColor(background: ThemeName = 'dark'): string {
  return background === 'dark' ? Palette.copper : Palette.obsidian;
}

export interface Point {
  x: number;
  y: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Flattens the master outline (M, C and Z commands) into a dense polyline. */
function flattenOutline(stepsPerCurve = 24): Point[] {
  const nums = (SHIELD_OUTLINE.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  let [x0, y0] = nums;
  const points: Point[] = [{ x: x0, y: y0 }];
  for (let i = 2; i + 5 < nums.length; i += 6) {
    const [x1, y1, x2, y2, x3, y3] = nums.slice(i, i + 6);
    for (let s = 1; s <= stepsPerCurve; s++) {
      const t = s / stepsPerCurve;
      const u = 1 - t;
      const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      points.push({ x: a * x0 + b * x1 + c * x2 + d * x3, y: a * y0 + b * y1 + c * y2 + d * y3 });
    }
    x0 = x3;
    y0 = y3;
  }
  return points;
}

const sampleCache = new Map<number, Point[]>();

/**
 * Returns `count` points evenly spaced along the shield outline, in master
 * symbol space. Use these to draw contours on canvas or to deform them.
 */
export function getShieldPoints(count = 160): Point[] {
  const cached = sampleCache.get(count);
  if (cached) return cached;

  const dense = flattenOutline();
  const lengths = [0];
  for (let i = 1; i < dense.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
  }
  const total = lengths[lengths.length - 1];
  const points: Point[] = [];
  let j = 1;
  for (let i = 0; i < count; i++) {
    const target = (total * i) / count;
    while (j < dense.length - 1 && lengths[j] < target) j++;
    const span = lengths[j] - lengths[j - 1] || 1;
    const t = (target - lengths[j - 1]) / span;
    points.push({
      x: dense[j - 1].x + (dense[j].x - dense[j - 1].x) * t,
      y: dense[j - 1].y + (dense[j].y - dense[j - 1].y) * t,
    });
  }
  sampleCache.set(count, points);
  return points;
}

export interface ContourOptions {
  /** Size of the area to fill, in px. */
  width: number;
  height: number;
  /** Centre of the rings as fractions of width and height. Default 0.5, 0.5. */
  centerX?: number;
  centerY?: number;
  /** Width in px of the innermost ring. Defaults to 40% of the shorter side. */
  innerSize?: number;
  /** Growth in width between neighbouring rings, in px. Defaults to 37.5% of innerSize. */
  spacing?: number;
  /** Fixed number of rings. Omit to generate enough rings to fill the area. */
  rings?: number;
  /** Upper limit when filling automatically. Default 40. */
  maxRings?: number;
  /** Rendered stroke width in px. Default 1.65. */
  strokeWidth?: number;
  /** Opacity of the innermost and outermost rings. Default [0.22, 0.74]. */
  opacityRange?: [number, number];
}

export interface ContourRing {
  index: number;
  /** Position from 0 (innermost) to 1 (outermost). */
  progress: number;
  /** Scale applied to the master outline. */
  scale: number;
  /** Centre of the ring in px. */
  cx: number;
  cy: number;
  /** SVG transform that places `SHIELD_OUTLINE`. */
  transform: string;
  /** Stroke width in master units, so every ring renders equally thick. */
  strokeWidth: number;
  opacity: number;
}

/** Smallest scale at which the shield outline encloses the offset (dx, dy). */
function coverScale(dx: number, dy: number): number {
  const pts = getShieldPoints(96);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ax = a.x - SHIELD_BOX.cx, ay = a.y - SHIELD_BOX.cy;
    const ex = b.x - a.x, ey = b.y - a.y;
    const denom = dx * ey - dy * ex;
    if (Math.abs(denom) < 1e-9) continue;
    const t = (ax * ey - ay * ex) / denom;
    const u = (ax * dy - ay * dx) / denom;
    if (t > 0 && u >= 0 && u <= 1) return 1 / t;
  }
  return 0;
}

/** Generates nested rings of the shield outline for an area of any size. */
export function getContourRings({
  width,
  height,
  centerX = 0.5,
  centerY = 0.5,
  innerSize,
  spacing,
  rings,
  maxRings = 40,
  strokeWidth = 1.65,
  opacityRange = [0.22, 0.74],
}: ContourOptions): ContourRing[] {
  if (width <= 0 || height <= 0) return [];

  const cx = width * centerX;
  const cy = height * centerY;
  const inner = Math.max(innerSize ?? Math.min(width, height) * 0.4, 1);
  const step = Math.max(spacing ?? inner * 0.375, 1);

  let count = rings;
  if (count === undefined) {
    const corners = [[0, 0], [width, 0], [0, height], [width, height], [width / 2, 0], [width / 2, height]];
    const needed = Math.max(...corners.map(([x, y]) => coverScale(x - cx, y - cy))) * SHIELD_BOX.width;
    count = Math.min(maxRings, Math.max(1, Math.ceil((needed - inner) / step) + 1));
  }

  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, index) => {
    const progress = count > 1 ? index / (count - 1) : 1;
    const scale = (inner + step * index) / SHIELD_BOX.width;
    const tx = cx - SHIELD_BOX.cx * scale;
    const ty = cy - SHIELD_BOX.cy * scale;
    return {
      index,
      progress,
      scale,
      cx,
      cy,
      transform: `translate(${round(tx)} ${round(ty)}) scale(${Math.round(scale * 10000) / 10000})`,
      strokeWidth: strokeWidth / scale,
      opacity: opacityRange[0] + (opacityRange[1] - opacityRange[0]) * progress,
    };
  });
}

/**
 * Returns a radial offset in px for one point of a ring.
 * `t` runs from 0 to 1 around the outline.
 */
export type ContourDisplacement = (t: number, ring: ContourRing) => number;

/** Builds a ring path in area coordinates, optionally displaced per point. */
export function getContourPath(ring: ContourRing, displace?: ContourDisplacement, samples = 160): string {
  const pts = getShieldPoints(samples);
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    let x = (pts[i].x - SHIELD_BOX.cx) * ring.scale;
    let y = (pts[i].y - SHIELD_BOX.cy) * ring.scale;
    if (displace) {
      const len = Math.hypot(x, y) || 1;
      const k = 1 + displace(i / pts.length, ring) / len;
      x *= k;
      y *= k;
    }
    d += `${i === 0 ? 'M' : 'L'}${round(ring.cx + x)} ${round(ring.cy + y)}`;
  }
  return `${d}Z`;
}

/**
 * Jagged, price-chart-like displacement. `amount` is 0 (settled) to 1 (fully
 * unsettled); advance `phase` over time to keep it moving.
 */
export function createTurbulence(amount: number, phase = 0, amplitude = 12): ContourDisplacement {
  return (t, ring) => {
    const a = t * Math.PI * 2;
    const seed = ring.index * 1.7;
    const wave =
      Math.sin(a * 5 + phase + seed) * 0.5 +
      Math.sin(a * 13 - phase * 1.3 + seed * 2.1) * 0.3 +
      (Math.abs(((((t * 29 + phase * 0.05 + seed) % 1) + 1) % 1) - 0.5) * 4 - 1) * 0.35;
    return wave * amount * amplitude * (0.6 + ring.progress * 0.8);
  };
}

/** Seamless crest repeat tile, in master pattern px. */
export const CREST_TILE = {
  width: 170,
  height: 280,
  /** Crest outline and kudu in master symbol space. */
  d: `${SHIELD_OUTLINE} ${KUDU_OUTLINE}`,
  /** Stroke width in master symbol units. */
  strokeWidth: 3,
  opacity: 0.75,
  /** Placements inside the tile, including the copy that wraps across the edge. */
  transforms: [
    [0, 0],
    [85, 140],
    [-85, 140],
  ].map(([x, y]) => `translate(${x + 25} ${y + 5}) scale(0.43)`),
} as const;
