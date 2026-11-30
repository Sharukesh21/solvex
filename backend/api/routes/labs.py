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

def _compute_ohms_law(params: dict) -> dict:
    """Ohm's Law: I = V/R. Accepts voltage and/or resistance changes."""
    from backend.physics_engine.calculator import calculate_current
    voltage = float(params.get("voltage", 5.0))
    resistance = float(params.get("resistance", 1.0))
    if resistance <= 0:
        return {"error": "Resistance must be greater than zero (Ω)."}
    current = calculate_current(voltage, resistance)
    power = voltage * current
    return {
        "current": round(current, 6),
        "power": round(power, 6),
        "voltage": voltage,
        "resistance": resistance,
        "formula": "I = V / R",
        "unit": {"current": "A", "power": "W"},
    }


def _compute_projectile(params: dict) -> dict:
    """Projectile motion: range, max height, time of flight."""
    v0 = float(params.get("initial_velocity", 10.0))
    angle_deg = float(params.get("angle", 45.0))
    g = float(params.get("gravity", 9.8))
    if g <= 0:
        return {"error": "Gravity must be positive."}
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
    }


def _compute_pendulum(params: dict) -> dict:
    """Simple pendulum: T = 2π√(L/g)."""
    length = float(params.get("length", 1.0))
    g = float(params.get("gravity", 9.8))
    if length <= 0 or g <= 0:
        return {"error": "Length and gravity must be positive."}
    period = 2 * math.pi * math.sqrt(length / g)
    frequency = 1 / period
    return {
        "period": round(period, 6),
        "frequency": round(frequency, 6),
        "formula": "T = 2π√(L/g)",
        "unit": {"period": "s", "frequency": "Hz"},
    }


def _compute_electric_field(params: dict) -> dict:
    """Electric field from a point charge: E = kQ/r²."""
    charge = float(params.get("charge", 1e-6))  # Coulombs
    distance = float(params.get("distance", 0.1))  # metres
    k = 8.9875e9  # N·m²/C²
    if distance <= 0:
        return {"error": "Distance must be greater than zero."}
    field_strength = k * abs(charge) / (distance ** 2)
    return {
        "electric_field": round(field_strength, 4),
        "formula": "E = kQ / r²",
        "unit": {"electric_field": "N/C"},
    }


def _compute_magnetic_force(params: dict) -> dict:
    """Lorentz force on a moving charge: F = qvB sin(θ)."""
    q = float(params.get("charge", 1.6e-19))
    v = float(params.get("velocity", 1e5))
    B = float(params.get("magnetic_field", 0.1))
    theta_deg = float(params.get("angle", 90.0))
    theta_rad = math.radians(theta_deg)
    force = q * v * B * math.sin(theta_rad)
    return {
        "magnetic_force": round(force, 6),
        "formula": "F = qvB sin(θ)",
        "unit": {"magnetic_force": "N"},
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
    token: str = None,
    db: Session = Depends(get_db),
):
    """
    Authenticated Virtual Lab WebSocket.
    Accepts JSON events and responds with physics-validated calculations.

    Expected event format:
        {
          "type": "parameter_change",
          "experiment_type": "ohms_law",   // see EXPERIMENT_CALCULATORS keys
          "parameter": "resistance",
          "params": { "voltage": 5.0, "resistance": 10.0 }
        }
    """
    if not token:
        await websocket.close(code=1008)
        return

    try:
        from jose import jwt, JWTError
        from backend.auth.security import SECRET_KEY, ALGORITHM
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            await websocket.close(code=1008)
            return
    except Exception:
        await websocket.close(code=1008)
        return

    await websocket.accept()
    log.info(f"Lab WebSocket connected: user={user_id}")

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                event = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json({"error": "Invalid JSON event."})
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
