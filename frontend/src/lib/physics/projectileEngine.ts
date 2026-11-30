import { rk4Step } from './integrators';

export interface ProjectileParams {
  v0: number;            // initial velocity magnitude (m/s)
  angleDeg: number;      // launch angle in degrees
  y0: number;            // initial launch height (m)
  mass: number;          // kg
  dragCoefficient: number; // Cd (e.g. 0.47 for sphere, 0 for vacuum)
  crossSectionArea: number; // m^2
  airDensity: number;    // kg/m^3 (approx 1.225 at sea level)
  gravity: number;       // m/s^2 (default 9.81)
  windX: number;         // wind speed x (m/s)
}

export interface ProjectilePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  t: number;
  speed: number;
  kineticEnergy: number;
  potentialEnergy: number;
  totalEnergy: number;
}

/**
 * Computes the full projectile trajectory using RK4 until ground impact (y <= 0).
 */
export function computeTrajectoryRK4(
  params: ProjectileParams,
  dt: number = 0.01,
  maxTime: number = 60
): ProjectilePoint[] {
  const { v0, angleDeg, y0, mass, dragCoefficient, crossSectionArea, airDensity, gravity, windX } = params;
  const rad = (angleDeg * Math.PI) / 180;
  
  let t = 0;
  // state y = [x, y, vx, vy]
  let state = [0, Math.max(0, y0), v0 * Math.cos(rad), v0 * Math.sin(rad)];
  
  const points: ProjectilePoint[] = [];

  const deriv = (_time: number, s: number[]): number[] => {
    const vx = s[2];
    const vy = s[3];
    
    // Relative velocity with respect to wind
    const relVx = vx - windX;
    const relVy = vy;
    const vRel = Math.sqrt(relVx * relVx + relVy * relVy);
    
    // Drag force magnitude: Fd = 0.5 * rho * Cd * A * v^2
    const dragForce = 0.5 * airDensity * dragCoefficient * crossSectionArea * vRel * vRel;
    const dragAx = vRel > 0 ? -(dragForce / mass) * (relVx / vRel) : 0;
    const dragAy = vRel > 0 ? -(dragForce / mass) * (relVy / vRel) : 0;
    
    const ax = dragAx;
    const ay = -gravity + dragAy;

    return [vx, vy, ax, ay];
  };

  while (t <= maxTime) {
    const x = state[0];
    const y = state[1];
    const vx = state[2];
    const vy = state[3];
    const speed = Math.sqrt(vx * vx + vy * vy);
    const ke = 0.5 * mass * speed * speed;
    const pe = mass * gravity * Math.max(0, y);
    
    const d = deriv(t, state);

    points.push({
      x,
      y: Math.max(0, y),
      vx,
      vy,
      ax: d[2],
      ay: d[3],
      t,
      speed,
      kineticEnergy: ke,
      potentialEnergy: pe,
      totalEnergy: ke + pe,
    });

    if (y <= 0 && t > 0) {
      break; // impacted ground
    }

    state = rk4Step(deriv, t, state, dt);
    t += dt;
  }

  return points;
}

/**
 * Analytical vacuum range and flight time
 */
export function theoreticalVacuumMetrics(v0: number, angleDeg: number, y0: number, g: number) {
  const rad = (angleDeg * Math.PI) / 180;
  const vx = v0 * Math.cos(rad);
  const vy = v0 * Math.sin(rad);

  const timeOfFlight = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g;
  const maxRange = vx * timeOfFlight;
  const apexHeight = y0 + (vy * vy) / (2 * g);

  return { timeOfFlight, maxRange, apexHeight };
}
