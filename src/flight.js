// The path a camera takes from one subject to another: it pulls back until both fit, crosses, and closes in again, so the
// picture always moves at the same apparent speed (van Wijk and Nuij, "Smooth and efficient zooming and panning", 2003).
// w0, w1: distance from the subject at each end. u1: how far apart the subjects are.
const RHO = 1.25;
export function flight(w0, w1, u1) {
  if (u1 < 1) { const L = Math.log(w1 / w0); return { S: Math.abs(L) / RHO, at: k => ({ u: k, w: w0 * Math.exp(L * k) }) }; }
  const r2 = RHO * RHO, b = (w, sign) => (w1 * w1 - w0 * w0 + sign * r2 * r2 * u1 * u1) / (2 * w * r2 * u1);
  const r0 = -Math.asinh(b(w0, 1)), r1 = -Math.asinh(b(w1, -1)), S = (r1 - r0) / RHO;
  return { S, at: k => { const r = RHO * S * k + r0, c = Math.cosh(r0);
    return { u: Math.min(1, Math.max(0, w0 * (c * Math.tanh(r) - Math.sinh(r0)) / r2 / u1)), w: w0 * c / Math.cosh(r) }; } };
}
