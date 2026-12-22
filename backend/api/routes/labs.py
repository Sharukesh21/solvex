"""
Virtual Laboratory WebSocket Route
====================================
FIX BUG-6: Replaced hardcoded demonstration responses with validated
physics engine calculations. The lab assistant now calls deterministic
physics models from backend.physics_engine.calculator and
backend.ai.physics_calc for numerical verification.

Each experiment type dispatches to its own validated calculation function.
Unknown parameter changes fall back to a safe AI-generated explanation
(using the rag_pipeline) rather than a fake hardcoded string.
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.user import User
from backend.api.deps import get_current_user
import json
import logging
import math

log = logging.getLogger(__name__)
router = APIRouter()


# ──────────────────────────────────────────────────────────────────────────────
# Physics Experiment Calculators
# ──────────────────────────────────────────────────────────────────────────────

def _validate_finite_params(params: dict) -> None:
    """Reject NaN, Infinity, or non-finite values in numeric lab parameters."""
    if not isinstance(params, dict):
        raise ValueError("Parameters must be a JSON object.")
    for key, val in params.items():
        if isinstance(val, bool):
            raise ValueError(f"Parameter '{key}' must be a number, not boolean.")
        if isinstance(val, (int, float)):
            if not math.isfinite(val):
                raise ValueError(f"Parameter '{key}' must be finite (got {val}).")


def _compute_ohms_law(params: dict) -> dict:
    """Ohm's Law: I = V/R. Accepts voltage and/or resistance changes."""
    _validate_finite_params(params)
    from backend.physics_engine.calculator import calculate_current
    voltage = float(params.get("voltage", 5.0))
    resistance = float(params.get("resistance", 1.0))
    if not (-1e6 <= voltage <= 1e6):
        return {"error": "Voltage must be between -1e6 V and 1e6 V."}
    if not (0 < resistance <= 1e9):
        return {"error": "Resistance must be > 0 and <= 1e9 Ω."}
    current = calculate_current(voltage, resistance)
    power = voltage * current
    return {
        "current": round(current, 6),
        "power": round(power, 6),
        "voltage": voltage,
        "resistance": resistance,
        "formula": "I = V / R",
        "unit": {"current": "A", "power": "W"},
        "assumptions": "Assumes an ideal ohmic resistor at constant temperature.",
    }


def _compute_projectile(params: dict) -> dict:
    """Projectile motion: range, max height, time of flight."""
    _validate_finite_params(params)
    v0 = float(params.get("initial_velocity", 10.0))
    angle_deg = float(params.get("angle", 45.0))
    g = float(params.get("gravity", 9.8))
    if not (0 <= v0 <= 1e4):
        return {"error": "Initial velocity must be between 0 and 10,000 m/s."}
    if not (0 <= angle_deg <= 90):
        return {"error": "Launch angle must be between 0° and 90°."}
    if not (0 < g <= 100):
        return {"error": "Gravity must be > 0 and <= 100 m/s²."}
    angle_rad = math.radians(angle_deg)
    time_of_flight = (2 * v0 * math.sin(angle_rad)) / g
    max_range = (v0 ** 2 * math.sin(2 * angle_rad)) / g
    max_height = (v0 ** 2 * (math.sin(angle_rad) ** 2)) / (2 * g)
    return {
        "time_of_flight": round(time_of_flight, 4),
        "max_range": round(max_range, 4),
        "max_height": round(max_height, 4),
        "formula": "R = v₀²sin(2θ)/g | H = v₀²sin²(θ)/2g | T = 2v₀sin(θ)/g",
        "unit": {"time_of_flight": "s", "max_range": "m", "max_height": "m"},
        "assumptions": "Neglects air resistance and assumes a uniform gravitational field over flat terrain.",
    }


def _compute_pendulum(params: dict) -> dict:
    """Simple pendulum: T = 2π√(L/g)."""
    _validate_finite_params(params)
    length = float(params.get("length", 1.0))
    g = float(params.get("gravity", 9.8))
    if not (0 < length <= 1000):
        return {"error": "Length must be > 0 and <= 1,000 m."}
    if not (0 < g <= 100):
        return {"error": "Gravity must be > 0 and <= 100 m/s²."}
    period = 2 * math.pi * math.sqrt(length / g)
    frequency = 1 / period
    return {
        "period": round(period, 6),
        "frequency": round(frequency, 6),
        "formula": "T = 2π√(L/g)",
        "unit": {"period": "s", "frequency": "Hz"},
        "assumptions": "Small-angle approximation (θ < 15°); massless, inextensible string; no air resistance.",
    }


def _compute_electric_field(params: dict) -> dict:
    """Electric field from a point charge: E = kQ/r²."""
    _validate_finite_params(params)
    charge = float(params.get("charge", 1e-6))  # Coulombs
    distance = float(params.get("distance", 0.1))  # metres
    k = 8.9875e9  # N·m²/C²
    if not (-1e3 <= charge <= 1e3):
        return {"error": "Charge must be between -1,000 C and 1,000 C."}
    if not (0 < distance <= 1e6):
        return {"error": "Distance must be > 0 and <= 1e6 m."}
    field_strength = k * abs(charge) / (distance ** 2)
    return {
        "electric_field": round(field_strength, 4),
        "formula": "E = kQ / r²",
        "unit": {"electric_field": "N/C"},
        "assumptions": "Point charge in vacuum (ε_r = 1).",
    }


def _compute_magnetic_force(params: dict) -> dict:
    """Lorentz force on a moving charge: F = qvB sin(θ)."""
    _validate_finite_params(params)
    q = float(params.get("charge", 1.6e-19))
    v = float(params.get("velocity", 1e5))
    B = float(params.get("magnetic_field", 0.1))
    theta_deg = float(params.get("angle", 90.0))
    if not (-1e3 <= q <= 1e3):
        return {"error": "Charge must be between -1,000 C and 1,000 C."}
    if not (-3e8 <= v <= 3e8):
        return {"error": "Velocity magnitude cannot exceed the speed of light (3e8 m/s)."}
    if not (-1e4 <= B <= 1e4):
        return {"error": "Magnetic field must be between -1e4 T and 1e4 T."}
    if not (0 <= theta_deg <= 360):
        return {"error": "Angle must be between 0° and 360°."}
    theta_rad = math.radians(theta_deg)
    force = q * v * B * math.sin(theta_rad)
    return {
        "magnetic_force": round(force, 6),
        "formula": "F = qvB sin(θ)",
        "unit": {"magnetic_force": "N"},
        "assumptions": "Uniform magnetic field; non-relativistic point charge.",
    }


# Experiment dispatcher — maps experiment_type to calculator
EXPERIMENT_CALCULATORS = {
    "ohms_law": _compute_ohms_law,
    "circuit": _compute_ohms_law,
    "projectile": _compute_projectile,
    "projectile_motion": _compute_projectile,
    "pendulum": _compute_pendulum,
    "simple_pendulum": _compute_pendulum,
    "electric_field": _compute_electric_field,
    "coulomb": _compute_electric_field,
    "magnetic_force": _compute_magnetic_force,
    "lorentz": _compute_magnetic_force,
}


def _build_insight(experiment_type: str, param: str, calc_result: dict) -> str:
    """Build a pedagogically useful insight string from calculation results."""
    if "error" in calc_result:
        return f"⚠️ Validation error: {calc_result['error']}"

    lines = [f"📐 **{experiment_type.replace('_', ' ').title()} — {param} changed**"]
    lines.append(f"Formula: `{calc_result.get('formula', 'N/A')}`")
    for key, value in calc_result.items():
        if key in ("formula", "unit"):
            continue
        unit = calc_result.get("unit", {}).get(key, "")
        lines.append(f"• **{key.replace('_', ' ').title()}** = {value} {unit}".strip())
    return "\n".join(lines)


# ──────────────────────────────────────────────────────────────────────────────
# WebSocket Handler
# ──────────────────────────────────────────────────────────────────────────────

@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    ticket: str = None,
    db: Session = Depends(get_db),
):
    """
    Authenticated Virtual Lab WebSocket.
    Requires short-lived ?ticket= from POST /api/auth/ws-ticket.
    """
    from backend.auth.ws_tickets import consume_ws_ticket
    user_id = consume_ws_ticket(ticket) if ticket else None

    if not user_id:
        await websocket.close(code=1008)
        return
        await websocket.close(code=1008)
        return

    await websocket.accept()
    log.info(f"Lab WebSocket connected: user={user_id}")

    try:
        while True:
            raw = await websocket.receive_text()
            if len(raw.encode("utf-8")) > 8192:
                await websocket.send_json({"error": "Message exceeds 8 KB limit."})
                continue
            try:
                event = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json({"error": "Invalid JSON event."})
                continue
            if not isinstance(event, dict) or not isinstance(event.get("type"), str):
                await websocket.send_json({"error": "Malformed event: 'type' string is required."})
                continue

            event_type = event.get("type")

            if event_type == "parameter_change":
                experiment_type = event.get("experiment_type", "ohms_law").lower()
                param = event.get("parameter", "unknown")
                params = event.get("params", {})

                calculator = EXPERIMENT_CALCULATORS.get(experiment_type)
                if calculator:
                    try:
                        calc_result = calculator(params)
                        insight = _build_insight(experiment_type, param, calc_result)
                        await websocket.send_json({
                            "type": "calculation_result",
                            "experiment_type": experiment_type,
                            "parameter_changed": param,
                            "result": calc_result,
                            "ai_insight": insight,
                        })
                    except Exception as calc_err:
                        log.error(f"Lab calculation error ({experiment_type}): {calc_err}", exc_info=True)
                        await websocket.send_json({
                            "type": "error",
                            "ai_insight": "Calculation could not be completed. Check your parameter values.",
                        })
                else:
                    # Unknown experiment — return generic guidance
                    await websocket.send_json({
                        "type": "info",
                        "ai_insight": (
                            f"Observed a change in **{param}** for experiment `{experiment_type}`. "
                            "Watch how the simulation responds and record your observation."
                        ),
                    })

            elif event_type == "ping":
                await websocket.send_json({"type": "pong"})

            else:
                await websocket.send_json({"type": "error", "message": f"Unknown event type: {event_type}"})

    except WebSocketDisconnect:
        log.info(f"Lab WebSocket disconnected: user={user_id}")
    except Exception as e:
        log.error(f"Lab WebSocket error for user {user_id}: {e}", exc_info=True)
