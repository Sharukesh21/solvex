/**
 * Runge-Kutta 4th-Order (RK4) Numerical Integrator
 * Solves system of first-order ordinary differential equations:
 * dy/dt = f(t, y)
 */

export type DerivativeFunction = (t: number, y: number[]) => number[];

export function rk4Step(
  f: DerivativeFunction,
  t: number,
  y: number[],
  dt: number
): number[] {
  const n = y.length;
  const k1 = f(t, y);

  const yTemp1 = new Array(n);
  for (let i = 0; i < n; i++) {
    yTemp1[i] = y[i] + 0.5 * dt * k1[i];
  }
  const k2 = f(t + 0.5 * dt, yTemp1);

  const yTemp2 = new Array(n);
  for (let i = 0; i < n; i++) {
    yTemp2[i] = y[i] + 0.5 * dt * k2[i];
  }
  const k3 = f(t + 0.5 * dt, yTemp2);

  const yTemp3 = new Array(n);
  for (let i = 0; i < n; i++) {
    yTemp3[i] = y[i] + dt * k3[i];
  }
  const k4 = f(t + dt, yTemp3);

  const yNext = new Array(n);
  for (let i = 0; i < n; i++) {
    yNext[i] = y[i] + (dt / 6.0) * (k1[i] + 2.0 * k2[i] + 2.0 * k3[i] + k4[i]);
  }

  return yNext;
}

/**
 * Velocity-Verlet Symplectic Integrator
 * Ideal for conservative or weakly damped mechanical systems.
 * x(t + dt) = x(t) + v(t)*dt + 0.5*a(t)*dt^2
 * v(t + dt) = v(t) + 0.5*(a(t) + a(t+dt))*dt
 */
export function verletStep(
  x: number,
  v: number,
  dt: number,
  accelerationFn: (x: number, v: number) => number
): { x: number; v: number; a: number } {
  const a0 = accelerationFn(x, v);
  const xNext = x + v * dt + 0.5 * a0 * dt * dt;
  // Estimate mid velocity for velocity-dependent drag
  const vEstimated = v + a0 * dt;
  const aNext = accelerationFn(xNext, vEstimated);
  const vNext = v + 0.5 * (a0 + aNext) * dt;

  return { x: xNext, v: vNext, a: aNext };
}
