import math
import pytest
from backend.api.routes.labs import (
    _compute_ohms_law,
    _compute_projectile,
    _compute_pendulum,
    _compute_electric_field,
    _compute_magnetic_force,
)


def test_ohms_law_valid_and_invalid():
    res = _compute_ohms_law({"voltage": 12.0, "resistance": 4.0})
    assert res["current"] == 3.0
    assert res["power"] == 36.0
    assert "assumptions" in res

    assert "error" in _compute_ohms_law({"voltage": 5.0, "resistance": 0.0})
    with pytest.raises(ValueError):
        _compute_ohms_law({"voltage": float("nan"), "resistance": 1.0})
    with pytest.raises(ValueError):
        _compute_ohms_law({"voltage": 5.0, "resistance": float("inf")})


def test_projectile_valid_and_invalid():
    res = _compute_projectile({"initial_velocity": 20.0, "angle": 45.0, "gravity": 10.0})
    assert res["max_range"] == 40.0
    assert res["max_height"] == 10.0
    assert "air resistance" in res["assumptions"].lower()

    assert "error" in _compute_projectile({"initial_velocity": 10.0, "angle": 120.0, "gravity": 9.8})
    assert "error" in _compute_projectile({"initial_velocity": 10.0, "angle": 45.0, "gravity": 0.0})
    with pytest.raises(ValueError):
        _compute_projectile({"initial_velocity": float("inf"), "angle": 45.0, "gravity": 9.8})


def test_pendulum_valid_and_invalid():
    res = _compute_pendulum({"length": 1.0, "gravity": math.pi ** 2})
    assert pytest.approx(res["period"], rel=1e-4) == 2.0
    assert "small-angle" in res["assumptions"].lower()

    assert "error" in _compute_pendulum({"length": -1.0, "gravity": 9.8})
    with pytest.raises(ValueError):
        _compute_pendulum({"length": float("nan"), "gravity": 9.8})


def test_electric_field_valid_and_invalid():
    res = _compute_electric_field({"charge": 1e-6, "distance": 1.0})
    assert res["electric_field"] > 0
    assert "error" in _compute_electric_field({"charge": 1e-6, "distance": 0.0})
    with pytest.raises(ValueError):
        _compute_electric_field({"charge": float("inf"), "distance": 1.0})


def test_magnetic_force_valid_and_invalid():
    res = _compute_magnetic_force({"charge": 1.0, "velocity": 2.0, "magnetic_field": 3.0, "angle": 90.0})
    assert res["magnetic_force"] == 6.0
    assert "error" in _compute_magnetic_force({"charge": 1.0, "velocity": 4e8, "magnetic_field": 1.0, "angle": 90.0})
    assert "error" in _compute_magnetic_force({"charge": 1.0, "velocity": 10.0, "magnetic_field": 1.0, "angle": 400.0})
    with pytest.raises(ValueError):
        _compute_magnetic_force({"charge": float("nan"), "velocity": 10.0, "magnetic_field": 1.0, "angle": 90.0})
