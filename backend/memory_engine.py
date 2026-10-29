import json
import os
import random
from datetime import datetime, timedelta
from backend.spaced_repetition_engine import SpacedRepetitionEngine
from backend.forgetting_engine import ForgettingEngine
from backend.adaptive_engine import AdaptiveEngine
from backend.mistake_intelligence import MistakeIntelligence

class MemoryEngine:
    @staticmethod
    def initialize_profile(username, users_db):
        """
        Initializes a default cognitive profile for a user if not present, including
        advanced Adaptive Learning trackers (Weakness, Forgetting, Difficulty, Readiness).
        """
        user_data = users_db.setdefault(username, {})
        stats = user_data.setdefault("stats", {})
        
        # Ensure cognitive profile structure exists
        if "cognitive_profile" not in stats:
            stats["cognitive_profile"] = {
                "confidence_score": 50,
                "learning_style": "Practice",
                "stress_level": 20,
                "focus_hours": ["7PM-9PM"],
                "attention_span": "Medium",
                "preferred_mentor": "Friendly Mentor",
                "updated_at": datetime.now().isoformat(),
                "mistake_patterns": [],
                "revision_tracker": [],
                "episodic_memory": [],
                "study_dna": "Aspiring Scholar starting their journey",
                "burnout_risk": 10,
                "failure_risk": 30,
                "active_mode": "Standard",
                "solving_speed_history": {},  # topic -> list of solving speeds in seconds
                "attention_tracking": {
                    "explanations_read": 0,
                    "explanations_skipped": 0,
                    "lab_clicks": 0,
                    "formula_clicks": 0,
                    "quick_revision_toggles": 0
                },
                # --- NEW ADAPTIVE ENGINE STATES ---
                "weakness_scores": {},       # chapter -> dict of weaknesses (conceptual, numerical, memory, confidence)
                "adaptive_quiz_state": {},   # chapter -> difficulty scaling data
                "exam_readiness": 0,
                "predicted_marks": 0
            }
        return users_db

    @staticmethod
    def get_profile(username, users_db):
        users_db = MemoryEngine.initialize_profile(username, users_db)
        return users_db[username]["stats"]["cognitive_profile"]

    # ==========================================
    # 1. DYNAMIC DIFFICULTY & SOLVING TRACKER
    # ==========================================
    @staticmethod
    def log_solving_speed(username, users_db, topic, seconds_taken, is_correct, question_difficulty="Medium", confidence=50):
        """
        Academic & Solving Speed Tracking. Implements the Dynamic Difficulty Engine,
        Weakness Detection, and mistake clustering Cognitive Error DNA.
        """
        users_db = MemoryEngine.initialize_profile(username, users_db)
        profile = users_db[username]["stats"]["cognitive_profile"]
        
        speed_history = profile.setdefault("solving_speed_history", {})
        topic_speeds = speed_history.setdefault(topic, [])
        topic_speeds.append(seconds_taken)
        if len(topic_speeds) > 10:
            topic_speeds.pop(0)
            
        # 1. Detect Weakness Types & Cognitive Error DNA
        weaknesses = profile.setdefault("weakness_scores", {}).setdefault(topic, {
            "conceptual": 0, "numerical": 0, "memory": 0, "confidence": 0, "total_score": 0
        })
        
        avg_speed = sum(topic_speeds) / len(topic_speeds) if topic_speeds else 30.0
        
        if not is_correct:
            error_dna_tag = MistakeIntelligence.identify_error_dna(seconds_taken, avg_speed, confidence, is_correct)
            if not error_dna_tag:
                error_dna_tag = "numerical" if seconds_taken > avg_speed * 1.5 else "conceptual"
                
            weaknesses[error_dna_tag if error_dna_tag in weaknesses else "conceptual"] = min(100, weaknesses.get(error_dna_tag, 0) + 15)
            weaknesses["total_score"] = min(100, weaknesses["total_score"] + 10)
            
            # Misconception analysis: incorrect but high confidence
            if confidence > 70:
                weaknesses["conceptual"] = min(100, weaknesses["conceptual"] + 15)
            else:
                weaknesses["confidence"] = min(100, weaknesses["confidence"] + 10)
            
            # Update mistake patterns
            mistake_patterns = profile.setdefault("mistake_patterns", [])
            found = False
            for m in mistake_patterns:
                if m["chapter"] == topic and m["mistake_type"] == error_dna_tag:
                    m["frequency"] += 1
                    m["last_seen"] = datetime.now().isoformat()
                    found = True; break
            if not found:
                mistake_patterns.append({"chapter": topic, "mistake_type": error_dna_tag, "frequency": 1, "last_seen": datetime.now().isoformat()})
        else:
            # Correct answer reduces weakness slowly
            weaknesses["total_score"] = max(0, weaknesses["total_score"] - 5)
            # Lucky guess check: correct but low confidence
            if confidence < 40:
                weaknesses["confidence"] = min(100, weaknesses["confidence"] + 15)
                weaknesses["conceptual"] = min(100, weaknesses["conceptual"] + 5)
            else:
                weaknesses["confidence"] = max(0, weaknesses["confidence"] - 10)
                weaknesses["conceptual"] = max(0, weaknesses["conceptual"] - 8)
                
            if seconds_taken < avg_speed:
                # Fast correct answer boosts retention directly
                MemoryEngine.boost_retention(username, users_db, topic, amount=10)
 
        # Confidence Weakness (excessive hesitation)
        if seconds_taken > 120 and not is_correct:
            weaknesses["confidence"] = min(100, weaknesses["confidence"] + 20)
 
        # 2. Dynamic Difficulty Engine (Maintains ~70% Success Rate)
        quiz_state = profile.setdefault("adaptive_quiz_state", {}).setdefault(topic, {
            "current_difficulty": "Medium",
            "consecutive_correct": 0,
            "consecutive_wrong": 0
        })
        
        # Calculate next difficulty using AdaptiveEngine
        AdaptiveEngine.determine_difficulty(quiz_state, is_correct)
 
        # Penalty for wrong answer on memory retention
        if not is_correct:
            MemoryEngine.boost_retention(username, users_db, topic, amount=-15)
 
        MemoryEngine.recalculate_intelligence(username, users_db)
        return users_db

    @staticmethod
    def get_adaptive_difficulty(username, users_db, topic):
        """Returns the current dynamically adapted difficulty level for a topic."""
        profile = MemoryEngine.get_profile(username, users_db)
        quiz_state = profile.setdefault("adaptive_quiz_state", {}).setdefault(topic, {"current_difficulty": "Medium"})
        return quiz_state.get("current_difficulty", "Medium")

    # ==========================================
    # 2. FORGETTING AI & RETENTION ENGINE
    # ==========================================
    @staticmethod
    def log_revision(username, users_db, chapter):
        """Logs a revision event for the Forgetting AI."""
        users_db = MemoryEngine.initialize_profile(username, users_db)
        profile = users_db[username]["stats"]["cognitive_profile"]
        tracker = profile.setdefault("revision_tracker", [])
        
        found = False
        for r in tracker:
            if r["chapter"] == chapter:
                r["last_revised"] = datetime.now().isoformat()
                r["retention_score"] = min(100, r.get("retention_score", 50) + 40) # Massive boost
                r["forgetting_risk"] = 0
                found = True; break
        if not found:
            tracker.append({
                "chapter": chapter,
                "last_revised": datetime.now().isoformat(),
                "retention_score": 100,
                "forgetting_risk": 0,
                "decay_rate": 1.2
            })
            
        MemoryEngine.recalculate_spaced_repetition(username, users_db)
        return users_db

    @staticmethod
    def boost_retention(username, users_db, chapter, amount):
        """Directly modifies retention score (e.g. fast correct answers or wrong answers)."""
        profile = MemoryEngine.get_profile(username, users_db)
        tracker = profile.setdefault("revision_tracker", [])
        for r in tracker:
            if r["chapter"] == chapter:
                r["retention_score"] = min(100, max(0, r.get("retention_score", 50) + amount))
                break

    @staticmethod
    def recalculate_spaced_repetition(username, users_db):
        """
        FORGETTING AI: Simulates human memory decay dynamically.
        Updates retention scores, forgetting risks, and memory strength using the SM-2 algorithm.
        """
        from backend.spaced_repetition import SpacedRepetitionSM2
        return SpacedRepetitionSM2.recalculate_spaced_repetition(username, users_db)

    # ==========================================
    # 3. REVISION INTELLIGENCE ENGINE
    # ==========================================
    @staticmethod
    def generate_smart_revision_plan(username, users_db):
        """
        Creates personalized daily & weekly auto revision plans based on priority.
        """
        profile = MemoryEngine.get_profile(username, users_db)
        tracker = profile.get("revision_tracker", [])
        
        if not tracker: return {"today_plan": ["Start studying to generate plan!"], "critical_warnings": []}
        
        # High priority chapters
        top_priorities = tracker[:3]
        plan = []
        warnings = []
        
        for idx, r in enumerate(top_priorities):
            ch = r["chapter"]
            risk = r.get("forgetting_risk", 0)
            if risk > 80:
                warnings.append(f"🚨 Critical: {ch} is almost forgotten. Emergency revision activated.")
                plan.append(f"Emergency Recall: {ch}")
            elif risk > 50:
                warnings.append(f"⚠️ {ch} retention dropped to {100-risk}%. Revise today to avoid memory decay.")
                plan.append(f"Formula Drill: {ch}")
            else:
                plan.append(f"Micro Revision: {ch} (5 mins)")
                
        return {"today_plan": plan, "critical_warnings": warnings}

    # ==========================================
    # 4. EXAM READINESS & PREDICTION AI
    # ==========================================
    @staticmethod
    def predict_exam_readiness(username, users_db):
        """
        Predicts probable marks and exam readiness based on retention, speed, and weakness.
        """
        profile = MemoryEngine.get_profile(username, users_db)
        tracker = profile.get("revision_tracker", [])
        weaknesses = profile.get("weakness_scores", {})
        
        if not tracker: return {"exam_readiness": 0, "predicted_marks": 0, "risky_chapters": []}
        
        avg_retention = sum(r.get("retention_score", 0) for r in tracker) / len(tracker)
        avg_weakness = sum(w.get("total_score", 50) for w in weaknesses.values()) / max(1, len(weaknesses))
        
        confidence = profile.get("confidence_score", 50)
        
        # Readiness Formula
        readiness = (avg_retention * 0.5) + ((100 - avg_weakness) * 0.3) + (confidence * 0.2)
        readiness = min(100, max(0, int(readiness)))
        
        profile["exam_readiness"] = readiness
        profile["predicted_marks"] = int((readiness / 100) * 300) # Assuming 300 mark max (JEE style)
        
        risky_chapters = [r["chapter"] for r in tracker if r.get("forgetting_risk", 0) > 70 or weaknesses.get(r["chapter"], {}).get("total_score", 0) > 60]
        
        return {
            "exam_readiness": readiness,
            "predicted_marks": profile["predicted_marks"],
            "risky_chapters": risky_chapters
        }

    # ==========================================
    # 5. COGNITIVE & BEHAVIORAL AI
    # ==========================================
    @staticmethod
    def recalculate_intelligence(username, users_db):
        """
        Master calculation function to update emotional profiles, failure risk, 
        burnout risk, exam readiness, and active mentor state.
        """
        profile = users_db[username]["stats"]["cognitive_profile"]
        stats = users_db[username]["stats"]
        quiz_hist = stats.get("quiz_history", [])
        
        # 1. Confidence Score
        streak = stats.get("streak", 1)
        recent_accuracies = [q.get("accuracy", 50) for q in quiz_hist[-5:]] if quiz_hist else [50]
        avg_recent = sum(recent_accuracies) / len(recent_accuracies)
        confidence = int(avg_recent * 0.8 + streak * 2.0)
        profile["confidence_score"] = min(100, max(0, confidence))
        
        # 2. Stress & Exam Pressure Detection
        stress = 10
        days_left = 60
        target_date_str = stats.get("planner", {}).get("target_exam_date", "")
        if target_date_str:
            try:
                days_left = (datetime.strptime(target_date_str, "%Y-%m-%d").date() - datetime.now().date()).days
                if days_left <= 7: stress += 50
                elif days_left <= 30: stress += 25
            except Exception as e:
                import logging
                logging.warning(f"Could not parse target_exam_date {target_date_str}: {e}")
                
        recent_fails = sum(1 for acc in recent_accuracies if acc < 50)
        stress += recent_fails * 15
        profile["stress_level"] = min(100, stress)
        
        # 3. Burnout Risk
        today_str = datetime.now().date().isoformat()
        today_mins = sum(log["duration"] for log in stats.get("study_logs", []) if log["date"] == today_str)
        burnout = 5
        if today_mins > 120: burnout += 40
        if len(recent_accuracies) >= 3 and all(recent_accuracies[i] < recent_accuracies[i-1] for i in range(1, len(recent_accuracies))):
            burnout += 30
        profile["burnout_risk"] = min(100, burnout)
        
        # 4. Determine Active Cognitive Mode
        if profile["stress_level"] > 75: profile["active_mode"] = "Pre-Exam Emergency"
        elif profile["confidence_score"] < 40 and len(quiz_hist) >= 2: profile["active_mode"] = "Confidence Rebuild"
        else: profile["active_mode"] = "Standard"
            
        MemoryEngine.auto_switch_mentor(username, users_db, days_left)
        MemoryEngine.generate_study_dna(username, users_db)
        MemoryEngine.recalculate_spaced_repetition(username, users_db)
        MemoryEngine.predict_exam_readiness(username, users_db)

    @staticmethod
    def auto_switch_mentor(username, users_db, days_left=60):
        """Auto-switches the AI Mentor personality based on cognitive & stress indicators."""
        profile = users_db[username]["stats"]["cognitive_profile"]
        stats = users_db[username]["stats"]
        
        if days_left <= 7: mentor = "Fast Revision Mentor"
        elif profile["stress_level"] > 60 or profile["confidence_score"] < 45: mentor = "Friendly Mentor"
        elif stats.get("streak", 1) < 2: mentor = "Strict Teacher"
        else: mentor = "Exam Coach"
            
        profile["preferred_mentor"] = mentor
        return mentor

    @staticmethod
    def generate_study_dna(username, users_db):
        profile = users_db[username]["stats"]["cognitive_profile"]
        style = profile.get("learning_style", "Practice")
        span = profile.get("attention_span", "Medium")
        confidence = profile.get("confidence_score", 50)
        
        weak_topics = [ch for ch, w in profile.get("weakness_scores", {}).items() if w.get("total_score", 0) > 60]
        
        adjective = "Highly Analytical" if confidence > 75 else "Steady & Focused" if confidence > 50 else "Resilient"
        style_desc = f"{style}-focused"
        span_desc = "Intense" if span == "High" else "Bite-sized" if span == "Low" else "Balanced"
        weakness = f"working to bridge gaps in {weak_topics[0]}" if weak_topics else "mastering the core mechanics"
        
        dna = f"{adjective} {style_desc} Learner with {span_desc} Attention Span, {weakness}."
        profile["study_dna"] = dna
        return dna

    # ── ATTENTION TRACKING ──
    @staticmethod
    def track_attention(username, users_db, action_type):
        """Attention & Interactive Action Tracking."""
        users_db = MemoryEngine.initialize_profile(username, users_db)
        profile = users_db[username]["stats"]["cognitive_profile"]
        att = profile.setdefault("attention_tracking", {"explanations_read": 0, "explanations_skipped": 0, "lab_clicks": 0, "formula_clicks": 0, "quick_revision_toggles": 0})
        
        if action_type in att: att[action_type] += 1
            
        total = att["explanations_read"] + att["explanations_skipped"]
        if total > 3:
            ratio = att["explanations_read"] / total
            if ratio < 0.3: profile["attention_span"] = "Low"
            elif ratio < 0.7: profile["attention_span"] = "Medium"
            else: profile["attention_span"] = "High"
                
        MemoryEngine.detect_learning_style(username, users_db)
        return users_db

    @staticmethod
    def detect_learning_style(username, users_db):
        profile = users_db[username]["stats"]["cognitive_profile"]
        att = profile.setdefault("attention_tracking", {"explanations_read": 0, "explanations_skipped": 0, "lab_clicks": 0, "formula_clicks": 0, "quick_revision_toggles": 0})
        
        visual_score = att.get("lab_clicks", 0) * 4
        text_score = att.get("explanations_read", 0) * 3 + att.get("formula_clicks", 0) * 2
        practice_score = len(users_db[username]["stats"].get("quiz_history", [])) * 4 + att.get("explanations_skipped", 0) * 2
        
        scores = {"Visual": visual_score, "Text": text_score, "Practice": practice_score, "Audio": 0}
        best_style = max(scores, key=scores.get)
        if scores[best_style] > 0: profile["learning_style"] = best_style
        return best_style

    @staticmethod
    def log_episodic_event(username, users_db, event_desc):
        users_db = MemoryEngine.initialize_profile(username, users_db)
        profile = users_db[username]["stats"]["cognitive_profile"]
        episodic = profile.setdefault("episodic_memory", [])
        
        today = datetime.now().date().isoformat()
        if not any(e["event"] == event_desc and e["date"].startswith(today) for e in episodic):
            episodic.append({"event": event_desc, "date": datetime.now().isoformat()})
            if len(episodic) > 10: episodic.pop(0)
        return users_db
