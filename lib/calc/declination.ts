/* Magnetic declination: the angle from true north to magnetic north (east is
   positive), worked out on the device from the World Magnetic Model. A phone
   compass reads magnetic north; the qibla bearing is from true north. */
import { WMM_COF, WMM_EPOCH } from './wmm2025';

const DEG = Math.PI / 180;
const N = 12;
// WGS 84 and the model's reference radius, km
const A = 6378.137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const RE = 6371.2;

export const decimalYear = (d: Date) => {
  const y = d.getUTCFullYear();
  const from = Date.UTC(y, 0, 1);
  return y + (d.getTime() - from) / (Date.UTC(y + 1, 0, 1) - from);
};

/** Degrees at that place and time, or null outside the model's five years. */
export function declination(lat: number, lon: number, year: number, heightKm = 0): number | null {
  if (!(year >= WMM_EPOCH && year < WMM_EPOCH + 5)) return null;
  // geodetic to geocentric; a hair off the pole, where east has no meaning
  const phi = Math.max(-89.999, Math.min(89.999, lat)) * DEG;
  const rc = A / Math.sqrt(1 - E2 * Math.sin(phi) ** 2);
  const p = (rc + heightKm) * Math.cos(phi);
  const z = (rc * (1 - E2) + heightKm) * Math.sin(phi);
  const r = Math.hypot(p, z);
  const gc = Math.asin(z / r);
  const x = Math.sin(gc);
  const s = Math.cos(gc);

  // Schmidt semi-normalised Legendre functions and their derivative in latitude
  const P = Array.from({ length: N + 1 }, () => new Array<number>(N + 1).fill(0));
  const dP = Array.from({ length: N + 1 }, () => new Array<number>(N + 1).fill(0));
  P[0][0] = 1;
  for (let n = 1; n <= N; n++) {
    for (let m = 0; m <= n; m++) {
      if (m === n) {
        const k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n));
        P[n][n] = k * s * P[n - 1][n - 1];
        dP[n][n] = k * (s * dP[n - 1][n - 1] - x * P[n - 1][n - 1]);
      } else {
        const a = Math.sqrt(n * n - m * m);
        const b = n > 1 && m < n - 1 ? Math.sqrt((n - 1) ** 2 - m * m) : 0;
        const p2 = b ? P[n - 2][m] : 0;
        const d2 = b ? dP[n - 2][m] : 0;
        P[n][m] = ((2 * n - 1) * x * P[n - 1][m] - b * p2) / a;
        dP[n][m] = ((2 * n - 1) * (s * P[n - 1][m] + x * dP[n - 1][m]) - b * d2) / a;
      }
    }
  }

  const t = year - WMM_EPOCH;
  const lam = lon * DEG;
  let north = 0;
  let east = 0;
  let down = 0;
  for (const [n, m, g0, h0, dg, dh] of WMM_COF) {
    const g = g0 + t * dg;
    const h = h0 + t * dh;
    const k = (RE / r) ** (n + 2);
    const c = g * Math.cos(m * lam) + h * Math.sin(m * lam);
    north -= k * c * dP[n][m];
    east += (k * m * (g * Math.sin(m * lam) - h * Math.cos(m * lam)) * P[n][m]) / s;
    down -= (n + 1) * k * c * P[n][m];
  }
  const turn = gc - phi;
  const X = north * Math.cos(turn) - down * Math.sin(turn);
  return Math.atan2(east, X) / DEG;
}
