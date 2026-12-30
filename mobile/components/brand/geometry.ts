import { getContourRings, type ContourOptions, type ContourRing } from '../../../shared/brand/patterns';

const LIMIT = 64;
const cache = new Map<string, ContourRing[]>();

/** Contour rings, shared between cards of the same size and across visits. */
export function cachedRings(o: ContourOptions): ContourRing[] {
  if (o.width <= 0 || o.height <= 0) return [];
  const key = [o.width, o.height, o.centerX, o.centerY, o.innerSize, o.spacing, o.rings, o.maxRings, o.strokeWidth, o.opacityRange?.join()].join('|');
  let rings = cache.get(key);
  if (!rings) {
    rings = getContourRings(o);
    if (cache.size >= LIMIT) cache.delete(cache.keys().next().value!);
    cache.set(key, rings);
  }
  return rings;
}
