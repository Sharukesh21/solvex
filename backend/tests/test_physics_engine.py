import pytest
from backend.physics_engine.calculator import calculate_current, calculate_cyclotron_radius

def test_calculate_current():
    assert calculate_current(voltage=12, resistance=4) == 3.0
    assert calculate_current(voltage=24, resistance=10) == 2.4

def test_calculate_current_zero_resistance():
    with pytest.raises(ValueError):
        calculate_current(voltage=12, resistance=0)

def test_calculate_cyclotron_radius():
    radius = calculate_cyclotron_radius(velocity=1000, b_field=2.0)
    assert radius > 0
    # Expected: (1.67e-27 * 1000) / (1.6e-19 * 2.0) = 5.21875e-06
    assert abs(radius - 5.21875e-06) < 1e-10

def test_calculate_cyclotron_zero_field():
    with pytest.raises(ValueError):
        calculate_cyclotron_radius(velocity=1000, b_field=0)
