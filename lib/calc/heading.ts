/* What a device orientation event says about where the top of the screen points.
   Both kinds of phone report it from magnetic north. */
import { norm } from './qibla';

export type OrientationLike = {
  alpha: number | null;
  absolute?: boolean;
  type?: string;
  /** Safari only */
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
};

export type Reading =
  | { kind: 'heading'; magnetic: number; accuracy: number | null }
  /** the compass answered but says it cannot be trusted */
  | { kind: 'uncalibrated' }
  /** an orientation with no north in it: not a compass reading */
  | null;

export function readHeading(e: OrientationLike, screenAngle = 0): Reading {
  const ios = e.webkitCompassHeading;
  if (typeof ios === 'number' && Number.isFinite(ios)) {
    const acc = e.webkitCompassAccuracy;
    if (ios < 0 || (typeof acc === 'number' && acc < 0)) return { kind: 'uncalibrated' };
    return { kind: 'heading', magnetic: norm(ios + screenAngle), accuracy: typeof acc === 'number' ? acc : null };
  }
  const absolute = e.absolute === true || e.type === 'deviceorientationabsolute';
  if (!absolute || typeof e.alpha !== 'number' || !Number.isFinite(e.alpha)) return null;
  return { kind: 'heading', magnetic: norm(360 - e.alpha + screenAngle), accuracy: null };
}

/** How far to turn: positive is clockwise, in (-180, 180]. */
export function turnTo(target: number, heading: number) {
  const d = norm(target - heading);
  return d > 180 ? d - 360 : d;
}

/** Above this many degrees the phone itself says the reading is rough. */
export const ROUGH_DEG = 20;
