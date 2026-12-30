import { createTurbulence, getContourRings, getShieldPoints, SHIELD_BOX, type ContourRing } from "@shared/brand/patterns";
import { Palette, withAlpha } from "@shared/constants/colors";
import { clamp01, lerp, smoothstep } from "./scroll";

const N = 160;

export const PHASES = { terrain: [0.16, 0.45], shield: [0.45, 0.7], release: 0.86 } as const;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** A sideways sample series with sharp swings that ends near where it began. */
function buildSeries() {
  const rand = seeded(20261);
  const raw: number[] = [];
  let v = 0;
  for (let i = 0; i < N; i++) {
    const shock = rand() < 0.12 ? 3.2 : 1;
    v += (rand() - 0.5) * 2 * shock;
    raw.push(v);
  }
  const drift = raw[N - 1] - raw[0];
  const flat = raw.map((x, i) => {
    const t = i / (N - 1);
    return x - drift * t + Math.sin(t * Math.PI * 3) * 5 + Math.sin(t * Math.PI * 7 + 1) * 2;
  });
  const max = Math.max(...flat.map(Math.abs));
  return flat.map((x) => x / max);
}

export const SERIES = buildSeries();

function blur(values: number[], radius: number) {
  return values.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let j = -radius; j <= radius; j++) {
      sum += values[Math.min(N - 1, Math.max(0, i + j))];
      n++;
    }
    return sum / n;
  });
}

const SMOOTH = blur(blur(SERIES, 5), 5);

/**
 * Shield points ordered from the bottom tip, up the left side, across the top
 * and down the right, so an open ridgeline wraps around without crossing.
 */
const SHIELD = (() => {
  const pts = getShieldPoints(N).map((p) => ({ x: p.x - SHIELD_BOX.cx, y: p.y - SHIELD_BOX.cy }));
  const tip = pts.reduce((best, p, i) => (p.y > pts[best].y ? i : best), 0);
  const ordered = pts.map((_, i) => pts[(tip + i) % N]);
  return ordered[Math.floor(N / 4)].x > 0 ? [ordered[0], ...ordered.slice(1).reverse()] : ordered;
})();

export interface FieldLayout {
  width: number;
  height: number;
  rings: number;
  compact: boolean;
}

interface FieldRing {
  ring: ContourRing;
  line: Float32Array;
  terrain: Float32Array;
  shield: Float32Array;
  out: Float32Array;
}

export function buildField({ width, height, rings, compact }: FieldLayout) {
  const areaW = width;
  const size = Math.min(areaW, height);
  const inner = size * (compact ? 0.3 : 0.26);
  const contours = getContourRings({
    width: areaW,
    height,
    centerX: compact ? 0.5 : 0.52,
    centerY: compact ? 0.48 : 0.5,
    innerSize: inner,
    spacing: inner * 0.375,
    rings,
    opacityRange: [0.95, 0.4],
  });

  const cx = areaW * 0.5;
  const field: FieldRing[] = contours.map((ring, i) => {
    const depth = i / (rings - 1); // 0 front, 1 back
    const line = new Float32Array(N * 2);
    const terrain = new Float32Array(N * 2);
    const shield = new Float32Array(N * 2);
    const persp = Math.pow(depth, 0.8);
    const rowY = height * lerp(compact ? 0.8 : 0.82, compact ? 0.26 : 0.24, persp);
    const rowW = areaW * lerp(1.25, compact ? 0.9 : 0.7, persp);
    const amp = height * lerp(0.2, 0.07, persp);
    const shift = Math.round(i * 5);
    for (let j = 0; j < N; j++) {
      const t = j / (N - 1);
      line[j * 2] = areaW * (0.06 + 0.88 * t);
      line[j * 2 + 1] = height * 0.5 - SERIES[j] * height * 0.24;

      const k = (j + shift) % (2 * N - 2);
      const s = SMOOTH[k < N ? k : 2 * N - 2 - k];
      const envelope = Math.sin(Math.PI * t) * 0.7 + 0.3;
      const swell = Math.sin(t * 7 + i * 0.45) * 0.35;
      terrain[j * 2] = cx + (t - 0.5) * rowW;
      terrain[j * 2 + 1] = rowY - (s * 1.5 + swell) * amp * envelope;

      shield[j * 2] = ring.cx + SHIELD[j].x * ring.scale;
      shield[j * 2 + 1] = ring.cy + SHIELD[j].y * ring.scale;
    }
    return { ring, line, terrain, shield, out: new Float32Array(N * 2) };
  });

  return { field, scratch: new Float32Array(N * 2), layout: { width, height, rings, compact }, size, cx: contours[0].cx, cy: contours[0].cy };
}

export type Field = ReturnType<typeof buildField>;

const staggered = (t: number, i: number, n: number, spread = 0.35) =>
  smoothstep(0, 1, (t - (i / (n - 1)) * spread) / (1 - spread));

export function drawField(ctx: CanvasRenderingContext2D, f: Field, p: number, d: number, phase: number) {
  const { width, height, rings, compact } = f.layout;
  const toTerrain = clamp01((p - PHASES.terrain[0]) / (PHASES.terrain[1] - PHASES.terrain[0]));
  const toShield = clamp01((p - PHASES.shield[0]) / (PHASES.shield[1] - PHASES.shield[0]));
  const release = smoothstep(PHASES.release, 1, p);
  const zoom = 1 - release * 0.07;
  const noise = d > 0.002 ? createTurbulence(d, phase, f.size * 0.045) : null;

  const drawn = f.scratch;

  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.save();
  ctx.translate(f.cx, f.cy);
  ctx.scale(zoom, zoom);
  ctx.translate(-f.cx, -f.cy);

  // Back to front, so nearer ridges cover those behind.
  for (let i = rings - 1; i >= 0; i--) {
    const { ring, line, terrain, shield, out } = f.field[i];
    const a = staggered(toTerrain, i, rings);
    const b = staggered(toShield, i, rings, 0.3);
    const appear = i === 0 ? 1 : smoothstep(0, 0.25, a);
    if (appear <= 0) continue;

    for (let j = 0; j < N; j++) {
      const x = j * 2;
      out[x] = lerp(lerp(line[x], terrain[x], a), shield[x], b);
      out[x + 1] = lerp(lerp(line[x + 1], terrain[x + 1], a), shield[x + 1], b);
    }

    const closed = b > 0.995;
    if (noise) {
      for (let j = 0; j < N; j++) {
        const prev = (j === 0 ? (closed ? N - 1 : 0) : j - 1) * 2;
        const next = (j === N - 1 ? (closed ? 0 : N - 1) : j + 1) * 2;
        const tx = out[next] - out[prev];
        const ty = out[next + 1] - out[prev + 1];
        const len = Math.hypot(tx, ty) || 1;
        const o = noise(j / N, ring);
        drawn[j * 2] = out[j * 2] - (ty / len) * o;
        drawn[j * 2 + 1] = out[j * 2 + 1] + (tx / len) * o;
      }
    }
    const pts = noise ? drawn : out;
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let j = 1; j < N; j++) ctx.lineTo(pts[j * 2], pts[j * 2 + 1]);
    };
    const end = (N - 1) * 2;

    const occlude = a * (1 - smoothstep(0, 0.5, b));
    if (occlude > 0.01) {
      trace();
      ctx.lineTo(pts[end], height * 1.2);
      ctx.lineTo(pts[0], height * 1.2);
      ctx.closePath();
      ctx.fillStyle = withAlpha(Palette.obsidian, 0.72 * occlude);
      ctx.fill();
    }

    trace();
    if (closed) ctx.closePath();
    else if (b > 0.8) {
      const c = (b - 0.8) / 0.2;
      ctx.lineTo(lerp(pts[end], pts[0], c), lerp(pts[end + 1], pts[1], c));
    }

    const ridge = lerp(1, 0.45, ring.progress);
    const alpha = lerp(lerp(1, ridge, a), ring.opacity, b) * appear * (1 - release * 0.35);
    ctx.strokeStyle = withAlpha(Palette.copper, alpha);
    ctx.lineWidth = lerp(compact ? 1.75 : 2, 1.25, a);
    ctx.stroke();
  }
  ctx.restore();
}

/** SVG path of the sample series for the static layout. */
export function seriesPath(w: number, h: number) {
  return SERIES.map((v, i) => `${i ? "L" : "M"}${((i / (N - 1)) * w).toFixed(1)} ${(h / 2 - v * h * 0.45).toFixed(1)}`).join("");
}
