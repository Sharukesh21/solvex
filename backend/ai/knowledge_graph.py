"""
SOLVEX Physics Knowledge Graph Engine
======================================
Builds deterministic relationships between:
  - Chapters
  - Concepts and Subtopics
  - Formulas and Mathematical Models
  - Prerequisites (what a student must know before learning this concept)
  - Common Misconceptions
  - Numerical problem patterns

Provides:
  - Prerequisite chain traversal: trace what foundational concepts a student lacks
  - Concept dependency graph
  - Knowledge graph queries by class, topic, or keyword
"""

import os
import json
import logging
from typing import Dict, List, Optional, Any

log = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Curriculum Prerequisite Mappings (Tamil Nadu State Board Physics)
# ─────────────────────────────────────────────────────────────────────────────
CORE_PREREQUISITES: Dict[str, List[str]] = {
    # Class 9 & 10 Mechanics
    "newton_laws": ["force_and_motion", "inertia", "vectors_basics"],
    "momentum": ["mass_and_velocity", "scalars_and_vectors"],
    "conservation_of_momentum": ["newton_laws", "momentum", "impulse"],
    "gravitation": ["newton_laws", "circular_motion", "inverse_square_law"],
    "work_energy_power": ["force", "displacement", "kinetic_potential_energy"],

    # Optics
    "refraction": ["rectilinear_propagation_of_light", "speed_of_light"],
    "total_internal_reflection": ["refraction", "critical_angle", "snell_law"],
    "lenses": ["refraction", "spherical_surfaces", "focal_length"],
    "optical_instruments": ["lenses", "magnification", "human_eye"],

    # Electricity & Magnetism
    "current_electricity": ["electric_charge", "potential_difference", "free_electrons"],
    "ohms_law": ["current_electricity", "resistance", "potential_difference"],
    "resistors_combination": ["ohms_law", "kirchhoff_laws_basics"],
    "magnetic_effects_of_current": ["current_electricity", "magnetic_field_lines"],
    "electromagnetic_induction": ["magnetic_flux", "magnetic_effects_of_current"],
    "alternating_current": ["electromagnetic_induction", "sinusoidal_functions"],

    # Thermodynamics & Waves
    "thermal_physics": ["temperature", "heat_transfer", "kinetic_theory_basics"],
    "sound_waves": ["longitudinal_transverse_waves", "frequency_wavelength", "medium_elasticity"],
    "wave_optics": ["superposition_principle", "interference", "diffraction"],

    # Class 12 Advanced
    "electrostatics": ["coulomb_law", "electric_field", "electric_potential"],
    "capacitance": ["electrostatics", "potential_difference", "dielectric_properties"],
    "magnetism_and_matter": ["magnetic_dipole", "lorentz_force", "biot_savart_law"],
    "dual_nature_of_radiation": ["photoelectric_effect", "photon_concept", "wave_particle_duality"],
    "atomic_and_nuclear_physics": ["rutherford_bohr_model", "mass_defect", "radioactivity"],
    "semiconductor_electronics": ["energy_bands", "pn_junction", "diodes_transistors"],
}

# ─────────────────────────────────────────────────────────────────────────────
# Common Physics Misconception Registry
# ─────────────────────────────────────────────────────────────────────────────
CORE_MISCONCEPTIONS: Dict[str, Dict[str, Any]] = {
    "force_and_motion": {
        "misconception": "A constant force is required to keep an object moving at constant velocity (Aristotelian view).",
        "correction": "According to Newton's First Law, an object continues in its state of rest or uniform motion unless acted on by an external net force. Friction causes deceleration, not the absence of force.",
        "concept_key": "newton_laws",
    },
    "action_reaction": {
        "misconception": "Action and reaction forces act on the same body and cancel each other out.",
        "correction": "Newton's Third Law forces act on two distinct, interacting objects. They never act on the same object and therefore never cancel each other.",
        "concept_key": "newton_laws",
    },
    "gravity_in_space": {
        "misconception": "There is zero gravity in orbit/space around Earth.",
        "correction": "Earth's gravity at the ISS orbit is ~90% of surface gravity. Astronauts experience apparent weightlessness because they and the station are in perpetual free fall.",
        "concept_key": "gravitation",
    },
    "current_consumption": {
        "misconception": "Current gets 'consumed' or 'used up' as it flows through a resistor.",
        "correction": "Electric current is the rate of flow of charge, and charge is conserved. Current entering a resistor equals current leaving it. Energy is transferred, not charge.",
        "concept_key": "ohms_law",
    },
    "mass_vs_weight": {
        "misconception": "Mass and weight are the exact same physical quantity.",
        "correction": "Mass is the intrinsic amount of matter (in kg, scalar). Weight is the gravitational force acting on that mass (W = mg, in Newtons, vector).",
        "concept_key": "gravitation",
    },
    "centrifugal_force": {
        "misconception": "Centrifugal force is a real outward force pulling objects away from the center in circular motion.",
        "correction": "In an inertial frame of reference, only centripetal force acts towards the center. The outward tendency is the object's own inertia attempting to move along the tangent line.",
        "concept_key": "circular_motion",
    },
}


class PhysicsKnowledgeGraph:
    """
    In-memory, indexed Knowledge Graph for Tamil Nadu State Board Physics.
    """
    _instance = None

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super(PhysicsKnowledgeGraph, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if getattr(self, "_initialized", False):
            return

        self.nodes: Dict[str, Dict[str, Any]] = {}
        self.edges: List[Dict[str, Any]] = []
        self.prerequisites = CORE_PREREQUISITES
        self.misconceptions = CORE_MISCONCEPTIONS
        self._load_curriculum_nodes()
        self._build_graph_relationships()
        self._initialized = True
        log.info(f"Physics Knowledge Graph initialized with {len(self.nodes)} nodes and {len(self.edges)} edges.")

    def _load_curriculum_nodes(self):
        """Index all chapters and topics from TN curriculum JSON files."""
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        files = [
            ("class-6-physics.json", 6),
            ("class-7-physics.json", 7),
            ("class-8-physics.json", 8),
            ("class-9-physics.json", 9),
            ("class-10-physics.json", 10),
            ("class-11-physics.json", 11),
            ("class-12-physics1.json", 12),
            ("class-12-physics2.json", 12),
        ]

        for filename, student_class in files:
            file_path = os.path.join(base_dir, filename)
            if not os.path.exists(file_path):
                continue
            try:
                with open(file_path, "r", encoding="utf-8") as f:
                    data = json.load(f)

                chapters = data if isinstance(data, list) else data.get("chapters", [])
                for ch in chapters:
                    ch_name = ch.get("chapter_name") or ch.get("name") or "Unknown Chapter"
                    ch_num = ch.get("chapter_number") or ch.get("unit") or 1
                    node_id = f"c{student_class}_ch{ch_num}"

                    formulas_list = ch.get("formulae") or ch.get("formulas") or []
                    numericals_list = ch.get("numericals") or []

                    self.nodes[node_id] = {
                        "id": node_id,
                        "type": "chapter",
                        "name": ch_name,
                        "student_class": student_class,
                        "chapter_number": ch_num,
                        "topics": [t.get("name") if isinstance(t, dict) else str(t) for t in ch.get("topics", [])],
                        "formula_count": len(formulas_list),
                        "numerical_count": len(numericals_list),
                        "prerequisites": [],
                        "misconceptions": [],
                    }
            except Exception as e:
                log.warning(f"Could not index curriculum file {filename}: {e}")

    def _build_graph_relationships(self):
        """Build dependency edges between prerequisite nodes and chapters."""
        for concept, prereqs in self.prerequisites.items():
            for p in prereqs:
                self.edges.append({
                    "source": p,
                    "target": concept,
                    "relation": "PREREQUISITE_FOR"
                })

        # Attach registered misconceptions to relevant nodes
        for m_key, m_data in self.misconceptions.items():
            concept_key = m_data.get("concept_key")
            if concept_key:
                self.edges.append({
                    "source": m_key,
                    "target": concept_key,
                    "relation": "MISCONCEPTION_IN"
                })

    def get_prerequisite_chain(self, concept_key: str) -> List[str]:
        """
        Traverse the graph backwards to find all prerequisite concepts
        that a student must understand before tackling concept_key.
        """
        visited = []
        stack = [concept_key]

        while stack:
            curr = stack.pop()
            if curr in self.prerequisites:
                for prereq in self.prerequisites[curr]:
                    if prereq not in visited:
                        visited.append(prereq)
                        stack.append(prereq)
        return visited

    def diagnose_misconception(self, text: str) -> Optional[Dict[str, Any]]:
        """
        Inspect student query or solution text for common physics misunderstandings.
        Uses enhanced pattern matching (keyword combinations and semantic indicators).
        """
        import re
        text_lower = text.lower()

        # Force & Motion / Inertia check
        if re.search(r'\b(force\s+is\s+needed|need(?:s)?\s+force|require(?:s)?\s+force|must\s+have\s+force)\b.*\b(keep|continue|maintain|move|motion)\b', text_lower) or \
           re.search(r'\bno\s+force\s+(?:means\s+)?stop', text_lower):
            return self.misconceptions.get("force_and_motion")

        # Newton's 3rd Law Action/Reaction cancellation
        if re.search(r'\b(action\s+and\s+reaction|action-reaction|third\s+law)\b.*\b(cancel|cancels|cancelling|neutralize)\b', text_lower) or \
           re.search(r'\b(cancel|cancels)\b.*\b(action|reaction)\b', text_lower):
            return self.misconceptions.get("action_reaction")

        # Current consumption / conservation of charge
        if re.search(r'\b(current|charge)\b.*\b(consumed|used\s+up|lost\s+in|decreases\s+after|reduced\s+after)\s+(?:the\s+)?(?:resistor|bulb|circuit)', text_lower) or \
           re.search(r'\b(resistor|bulb)\s+consumes\s+(?:the\s+)?current\b', text_lower):
            return self.misconceptions.get("current_consumption")

        # Mass vs Weight distinction
        if re.search(r'\bweight\s+is\s+(?:measured\s+in\s+)?kg\b', text_lower) or \
           re.search(r'\bweight\s+(?:and|=)\s+mass\b', text_lower) or \
           re.search(r'\bmass\s+is\s+(?:gravity|gravitational\s+force)\b', text_lower):
            return self.misconceptions.get("mass_vs_weight")

        # Gravity in space / free fall vs weightlessness
        if re.search(r'\b(no|zero|without)\s+gravity\s+in\s+(?:space|orbit|iss|satellite)\b', text_lower) or \
           re.search(r'\bgravity\s+doesn\'?t\s+exist\s+in\s+space\b', text_lower):
            return self.misconceptions.get("gravity_in_space")

        # Centrifugal vs Centripetal
        if re.search(r'\bcentrifugal\s+force\s+(?:pulls|acts|is\s+a\s+real\s+force)\b', text_lower):
            return self.misconceptions.get("centrifugal_force")

        return None

    def query_concept_map(self, student_class: Optional[int] = None, keyword: Optional[str] = None) -> List[Dict[str, Any]]:
        """Return nodes filtered by class and/or keyword."""
        results = []
        for node in self.nodes.values():
            if student_class and node.get("student_class") != student_class:
                continue
            if keyword:
                kw = keyword.lower()
                name_match = kw in node.get("name", "").lower()
                topic_match = any(kw in t.lower() for t in node.get("topics", []))
                if not (name_match or topic_match):
                    continue
            results.append(node)
        return results


# Global singleton instance
physics_knowledge_graph = PhysicsKnowledgeGraph()
