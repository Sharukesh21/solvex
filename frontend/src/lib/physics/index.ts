/**
 * PHYSIX LAB — Physics Engine Index
 * Central export for all numerical simulation modules
 */

// Numerical integrators
export { rk4Step, verletStep } from './integrators';
export type { DerivativeFunction } from './integrators';

// Pendulum mechanics
export {
  stepPendulumRK4,
  theoreticalPeriod,
} from './pendulumEngine';
export type { PendulumParams, PendulumState } from './pendulumEngine';

// Projectile ballistics
export {
  computeTrajectoryRK4,
  theoreticalVacuumMetrics,
} from './projectileEngine';
export type { ProjectileParams, ProjectilePoint } from './projectileEngine';

// Physical constants (SI)
export const PHYSICS_CONSTANTS = {
  G: 6.674e-11,       // Gravitational constant (N·m²/kg²)
  g_earth: 9.81,      // Surface gravity Earth (m/s²)
  g_moon: 1.62,       // Surface gravity Moon (m/s²)
  g_mars: 3.72,       // Surface gravity Mars (m/s²)
  g_jupiter: 24.79,   // Surface gravity Jupiter (m/s²)
  k_e: 8.99e9,        // Coulomb constant (N·m²/C²)
  epsilon_0: 8.854e-12, // Permittivity of free space (C²/N·m²)
  mu_0: 1.257e-6,     // Permeability of free space (T·m/A)
  c_light: 2.998e8,   // Speed of light (m/s)
  h_planck: 6.626e-34, // Planck constant (J·s)
  k_boltzmann: 1.38e-23, // Boltzmann constant (J/K)
  R_gas: 8.314,       // Universal gas constant (J/mol·K)
  N_avogadro: 6.022e23, // Avogadro's number (mol⁻¹)
  e_charge: 1.602e-19, // Elementary charge (C)
  m_electron: 9.109e-31, // Electron mass (kg)
  m_proton: 1.673e-27, // Proton mass (kg)
} as const;

// Resistivity and temperature coefficients for common materials
export const WIRE_MATERIALS = {
  nichrome: {
    name: 'Nichrome',
    resistivity: 1.1e-6,  // Ω·m
    tempCoeff: 0.00017,   // /°C
    color: '#94a3b8',
  },
  copper: {
    name: 'Copper',
    resistivity: 1.7e-8,
    tempCoeff: 0.00393,
    color: '#f59e0b',
  },
  constantan: {
    name: 'Constantan',
    resistivity: 4.9e-7,
    tempCoeff: 0.000008,
    color: '#a855f7',
  },
  aluminium: {
    name: 'Aluminium',
    resistivity: 2.82e-8,
    tempCoeff: 0.0039,
    color: '#e2e8f0',
  },
} as const;

/** Ohm's Law derived values */
export function ohmsDerivedValues(voltage: number, resistance: number, internalR: number = 0) {
  const totalR = Math.max(0.001, resistance + internalR);
  const current = voltage / totalR;
  const terminalVoltage = voltage - current * internalR;
  const power = current * current * resistance;
  return { current, terminalVoltage, power, totalR };
}

/** Wire resistance from material properties */
export function wireResistance(
  resistivity: number,
  length: number,
  radiusMm: number,
  tempCelsius: number,
  tempCoeff: number,
  refTemp: number = 20
): number {
  const area = Math.PI * (radiusMm * 0.001) ** 2;
  const R0 = resistivity * length / area;
  return R0 * (1 + tempCoeff * (tempCelsius - refTemp));
}

/** Metre bridge balance condition */
export function metreBridgeBalance(rKnown: number, l1Cm: number): number {
  const safeL = Math.max(0.1, Math.min(99.9, l1Cm));
  return rKnown * safeL / (100 - safeL);
}

/** Coulomb force between two point charges */
export function coulombForce(
  q1Micro: number,
  q2Micro: number,
  distanceM: number,
  epsilonR: number = 1
): { force: number; type: 'attractive' | 'repulsive'; fieldAtMidpoint: number; potential: number } {
  const k = PHYSICS_CONSTANTS.k_e / epsilonR;
  const q1 = q1Micro * 1e-6;
  const q2 = q2Micro * 1e-6;
  const r2 = Math.max(0.01, distanceM) ** 2;
  const force = k * Math.abs(q1 * q2) / r2;
  const type = q1 * q2 < 0 ? 'attractive' : 'repulsive';
  const fieldAtMidpoint = k * Math.abs(q1) / (distanceM / 2) ** 2;
  const potential = k * q1 * q2 / Math.max(0.01, distanceM);
  return { force, type, fieldAtMidpoint, potential };
}

/** Snell's law refracted angle */
export function snellRefraction(angleIncidentDeg: number, n1: number, n2: number): number | null {
  const sinR = (n1 * Math.sin((angleIncidentDeg * Math.PI) / 180)) / n2;
  if (Math.abs(sinR) > 1) return null; // Total internal reflection
  return (Math.asin(sinR) * 180) / Math.PI;
}

/** Thin lens equation */
export function thinLensFormula(u: number, f: number): {
  v: number;
  magnification: number;
  imageType: 'real' | 'virtual';
} {
  // 1/v - 1/u = 1/f  (using sign convention: u negative for real object)
  const v = 1 / (1 / f + 1 / u);
  const m = -v / u;
  return {
    v,
    magnification: m,
    imageType: v > 0 ? 'real' : 'virtual',
  };
}
