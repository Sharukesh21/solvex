import math

COULOMB_K = 8.9875517923e9  # N·m²/C² (SI)
STANDARD_GRAVITY = 9.80665  # m/s² (SI)


def calculate_electric_field(q1: float, q2: float, distance: float, x_pos: float) -> float:
    """Calculates net electric field intensity (N/C) along x-axis for two point charges."""
    if distance < 0:
        raise ValueError("Distance between charges must be non-negative.")
    r1 = abs(x_pos + distance / 2.0) + 0.1
    r2 = abs(x_pos - distance / 2.0) + 0.1
    e1 = COULOMB_K * q1 / (r1 ** 2)
    e2 = COULOMB_K * q2 / (r2 ** 2)
    return e1 + e2


def calculate_current(voltage: float, resistance: float) -> float:
    """Ohm's Law: I = V / R (Amperes)."""
    if resistance <= 0:
        raise ValueError("Resistance must be greater than zero.")
    return voltage / resistance


def calculate_cyclotron_radius(
    velocity: float,
    b_field: float,
    mass: float = 1.67262192e-27,
    charge: float = 1.60217663e-19,
) -> float:
    """Radius of a charged particle in a uniform magnetic field: r = mv / (|q|B) (meters)."""
    if velocity < 0:
        raise ValueError("Velocity must be non-negative.")
    if b_field <= 0:
        raise ValueError("Magnetic field must be greater than zero.")
    if mass <= 0:
        raise ValueError("Mass must be greater than zero.")
    if charge == 0:
        raise ValueError("Charge must be non-zero.")
    return (mass * velocity) / (abs(charge) * b_field)


def calculate_buoyancy_force(
    fluid_density: float,
    displaced_volume: float,
    object_mass: float | None = None,
    gravity: float = STANDARD_GRAVITY,
) -> dict:
    """Archimedes' principle: F_b = rho_fluid * g * V_displaced (Newtons)."""
    if fluid_density <= 0:
        raise ValueError("Fluid density must be greater than zero.")
    if displaced_volume < 0:
        raise ValueError("Displaced volume must be non-negative.")
    if gravity <= 0:
        raise ValueError("Gravity must be greater than zero.")

    buoyant_force = fluid_density * gravity * displaced_volume
    result = {
        "buoyant_force_n": buoyant_force,
        "fluid_density_kg_m3": fluid_density,
        "displaced_volume_m3": displaced_volume,
        "gravity_m_s2": gravity,
    }
    if object_mass is not None:
        if object_mass < 0:
            raise ValueError("Object mass must be non-negative.")
        weight = object_mass * gravity
        result["weight_n"] = weight
        result["net_force_n"] = buoyant_force - weight
        result["floats"] = buoyant_force >= weight
    return result


def calculate_pendulum_period(length: float, gravity: float = STANDARD_GRAVITY) -> float:
    """Simple pendulum period (small-angle): T = 2*pi*sqrt(L/g) (seconds)."""
    if length <= 0:
        raise ValueError("Pendulum length must be greater than zero.")
    if gravity <= 0:
        raise ValueError("Gravity must be greater than zero.")
    return 2.0 * math.pi * math.sqrt(length / gravity)


def calculate_projectile_motion(
    initial_velocity: float,
    angle_deg: float,
    gravity: float = STANDARD_GRAVITY,
) -> dict:
    """Ideal projectile motion over flat ground (SI units)."""
    if initial_velocity < 0:
        raise ValueError("Initial velocity must be non-negative.")
    if not (0.0 <= angle_deg <= 90.0):
        raise ValueError("Launch angle must be between 0 and 90 degrees.")
    if gravity <= 0:
        raise ValueError("Gravity must be greater than zero.")

    theta = math.radians(angle_deg)
    vx = initial_velocity * math.cos(theta)
    vy = initial_velocity * math.sin(theta)
    time_of_flight = (2.0 * vy) / gravity
    max_height = (vy ** 2) / (2.0 * gravity)
    horizontal_range = vx * time_of_flight
    return {
        "time_of_flight_s": time_of_flight,
        "max_height_m": max_height,
        "range_m": horizontal_range,
        "vx_m_s": vx,
        "vy_m_s": vy,
    }
