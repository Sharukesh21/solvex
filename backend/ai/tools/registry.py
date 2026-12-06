"""Typed Pydantic Tool Registry for EV 2.0 AI Orchestrator."""
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class PhysicsCalcInput(BaseModel):
    expression: str = Field(..., min_length=1, max_length=300)


class UnitConvertInput(BaseModel):
    value: float
    from_unit: str
    to_unit: str


_UNIT_FACTORS = {
    ("km/h", "m/s"): 1000.0 / 3600.0,
    ("m/s", "km/h"): 3600.0 / 1000.0,
    ("cm", "m"): 0.01,
    ("m", "cm"): 100.0,
    ("g", "kg"): 0.001,
    ("kg", "g"): 1000.0,
    ("mm", "m"): 0.001,
    ("m", "mm"): 1000.0,
}


def run_physics_calculator(payload: PhysicsCalcInput) -> Dict[str, Any]:
    from backend.ai.physics_calc import physics_calc
    res = physics_calc.extract_and_compute(payload.expression)
    return res or {"computed_result": None}


def run_unit_converter(payload: UnitConvertInput) -> Dict[str, Any]:
    key = (payload.from_unit.strip().lower(), payload.to_unit.strip().lower())
    factor = _UNIT_FACTORS.get(key)
    if factor is None:
        return {"error": f"Unsupported conversion: {payload.from_unit} -> {payload.to_unit}"}
    return {"value": round(payload.value * factor, 6), "unit": payload.to_unit}


TOOL_REGISTRY = {
    "physics_calculator": (PhysicsCalcInput, run_physics_calculator),
    "unit_converter": (UnitConvertInput, run_unit_converter),
}


def execute_tool(name: str, args: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    entry = TOOL_REGISTRY.get(name)
    if not entry:
        return None
    schema_cls, fn = entry
    validated = schema_cls(**args)
    return fn(validated)
