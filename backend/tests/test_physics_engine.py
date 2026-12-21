import math
import pytest

from backend.physics_engine.calculator import (
    STANDARD_GRAVITY,
    calculate_buoyancy_force,
    calculate_current,
    calculate_cyclotron_radius,
    calculate_electric_field,
    calculate_pendulum_period,
    calculate_projectile_motion,
)


def test_ohms_law():
    assert calculate_current(12.0, 4.0) == pytest.approx(3.0)
    with pytest.raises(ValueError):
        calculate_current(12.0, 0.0)


def test_electric_field_uses_coulomb_constant():
    field = calculate_electric_field(1e-6, 0.0, 2.0, 0.0)
    # r1 = |0 + 1.0| + 0.1 = 1.1 m -> E = k * 1e-6 / 1.21
    expected = 8.9875517923e9 * 1e-6 / (1.1 ** 2)
    assert field == pytest.approx(expected, rel=1e-6)


def test_cyclotron_radius():
    r = calculate_cyclotron_radius(velocity=1e6, b_field=0.5)
    expected = (1.67262192e-27 * 1e6) / (1.60217663e-19 * 0.5)
    assert r == pytest.approx(expected, rel=1e-6)
    with pytest.raises(ValueError):
        calculate_cyclotron_radius(velocity=1e6, b_field=0.0)


def test_buoyancy_force_reference():
    # 1000 kg/m^3 water, 0.002 m^3 displaced, 1.5 kg object -> F_b = 19.6133 N > W = 14.709975 N
    res = calculate_buoyancy_force(1000.0, 0.002, object_mass=1.5)
    assert res["buoyant_force_n"] == pytest.approx(1000.0 * STANDARD_GRAVITY * 0.002)
    assert res["floats"] is True
    assert res["net_force_n"] > 0


def test_pendulum_period_reference():
    # L = 1.0 m -> T ~ 2.0064 s
    t = calculate_pendulum_period(1.0)
    assert t == pytest.approx(2.0 * math.pi * math.sqrt(1.0 / STANDARD_GRAVITY), rel=1e-6)


def test_projectile_motion_45_deg():
    res = calculate_projectile_motion(20.0, 45.0)
    expected_range = (20.0 ** 2) / STANDARD_GRAVITY
    assert res["range_m"] == pytest.approx(expected_range, rel=1e-6)
