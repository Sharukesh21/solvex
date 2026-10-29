import math

def calculate_electric_field(q1: float, q2: float, distance: float, x_pos: float) -> float:
    """Calculates electric field intensity at a given position x for two charges."""
    # Simplified simulation logic
    k = 8.99e9 # Coulomb constant approximation
    # To prevent division by zero in UI simulation
    e1 = q1 / ((abs(x_pos + distance/2) + 0.1)**2)
    e2 = q2 / ((abs(x_pos - distance/2) + 0.1)**2)
    return e1 + e2

def calculate_current(voltage: float, resistance: float) -> float:
    """Ohm's Law: I = V/R"""
    if resistance <= 0:
        raise ValueError("Resistance must be greater than zero.")
    return voltage / resistance

def calculate_cyclotron_radius(velocity: float, b_field: float, mass: float = 1.67e-27, charge: float = 1.6e-19) -> float:
    """Radius of a charged particle in a magnetic field: r = mv/qB"""
    if b_field <= 0:
        raise ValueError("Magnetic field must be greater than zero.")
    return (mass * velocity) / (charge * b_field)
