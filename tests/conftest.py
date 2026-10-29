# tests/conftest.py
import os
import sys
import pytest

# Ensure workspace root is in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

@pytest.fixture
def empty_db():
    """Returns an empty starting database structured for users."""
    return {}

@pytest.fixture
def mock_users_db():
    """Returns a pre-populated users database for state-driven tests."""
    return {
        "sharu": {
            "password": "hashed_password",
            "stats": {
                "xp": 4200,
                "coins": 350,
                "streak": 5,
                "gamification": {
                    "xp": 4200,
                    "coins": 350,
                    "gems": 10,
                    "level": 3,
                    "level_title": "Physics Warrior",
                    "rank_tier": "Bronze",
                    "achievements": [],
                    "daily_quests": [],
                    "last_quest_gen_date": "",
                    "boss_battles_won": 1,
                    "accuracy_streak": 2,
                    "max_accuracy_streak": 5
                },
                "cognitive_profile": {
                    "confidence_score": 75,
                    "learning_style": "Practice",
                    "stress_level": 35,
                    "focus_hours": ["7PM-9PM"],
                    "attention_span": "Medium",
                    "preferred_mentor": "Exam Coach",
                    "updated_at": "2026-05-20T00:00:00",
                    "mistake_patterns": [],
                    "revision_tracker": [],
                    "episodic_memory": [],
                    "study_dna": "Aspiring scholar",
                    "burnout_risk": 15,
                    "failure_risk": 20,
                    "active_mode": "Standard",
                    "solving_speed_history": {},
                    "attention_tracking": {
                        "explanations_read": 5,
                        "explanations_skipped": 1,
                        "lab_clicks": 3,
                        "formula_clicks": 8,
                        "quick_revision_toggles": 2
                    },
                    "weakness_scores": {
                        "Electrostatics": {
                            "conceptual": 20, "numerical": 65, "memory": 10, "confidence": 15, "total_score": 70
                        }
                    },
                    "adaptive_quiz_state": {},
                    "exam_readiness": 65,
                    "predicted_marks": 78
                }
            }
        }
    }
