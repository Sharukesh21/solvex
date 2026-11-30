import { rk4Step } from './integrators';

export interface PendulumParams {
  length: number;       // meters (L)
  mass: number;         // kg (m)
  gravity: number;      // m/s^2 (g)
  damping: number;      // damping coefficient b (N s / m)
}

export interface PendulumState {
  theta: number;        // radians
  omega: number;        // angular velocity (rad/s)
  alpha: number;        // angular acceleration (rad/s^2)
  t: number;            // seconds
  kineticEnergy: number;
  potentialEnergy: number;
  totalEnergy: number;
  tangentialVelocity: number;
  tension: number;
}

/**
 * Calculates simple/nonlinear pendulum state using RK4 integration.
 * d(theta)/dt = omega
 * d(omega)/dt = -(g/L)*sin(theta) - (damping / (m * L))*omega
 */
export function stepPendulumRK4(
  current: { theta: number; omega: number; t: number },
  params: PendulumParams,
  dt: number
): PendulumState {
  const { length, mass, gravity, damping } = params;
  const safeLength = Math.max(0.05, length);
  const safeMass = Math.max(0.01, mass);

  const deriv = (_t: number, y: number[]): number[] => {
    const theta = y[0];
    const omega = y[1];
    // Exact nonlinear equation of motion with viscous damping
    const alpha = -(gravity / safeLength) * Math.sin(theta) - (damping / (safeMass * safeLength)) * omega;
    return [omega, alpha];
  };

  const nextY = rk4Step(deriv, current.t, [current.theta, current.omega], dt);
  const theta = nextY[0];
  const omega = nextY[1];
  const alpha = -(gravity / safeLength) * Math.sin(theta) - (damping / (safeMass * safeLength)) * omega;
  const t = current.t + dt;

  // Physical quantities
  const tangentialVelocity = safeLength * omega;
  const kineticEnergy = 0.5 * safeMass * tangentialVelocity * tangentialVelocity;
  // Potential energy relative to lowest point (y = 0 when theta = 0)
  // h = L * (1 - cos(theta))
  const height = safeLength * (1 - Math.cos(theta));
  const potentialEnergy = safeMass * gravity * height;
  const totalEnergy = kineticEnergy + potentialEnergy;
  
  // String tension: T = m * g * cos(theta) + m * v^2 / L
  const tension = safeMass * (gravity * Math.cos(theta) + (tangentialVelocity * tangentialVelocity) / safeLength);

  return {
    theta,
    omega,
    alpha,
    t,
    kineticEnergy,
    potentialEnergy,
    totalEnergy,
    tangentialVelocity,
    tension,
  };
}

/**
 * Theoretical small-angle period
 */
export function theoreticalPeriod(length: number, gravity: number): number {
  if (gravity <= 0 || length <= 0) return 0;
  return 2 * Math.PI * Math.sqrt(length / gravity);
}
