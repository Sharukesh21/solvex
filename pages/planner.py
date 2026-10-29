# pages/planner.py
import streamlit as st
import time
import logging
from datetime import datetime, timedelta
from utils.state import get_users, mark_dirty
from backend.memory_engine import MemoryEngine
from services.ai_service import AIService

def detect_weak_topics(stats):
    weak = []
    scores = stats.get("quiz_scores", {})
    for topic, vals in scores.items():
        if not vals: continue
        avg = sum(vals) / len(vals)
        if avg < 60: weak.append(topic)
    return weak

@st.cache_data(show_spinner=False)
def get_ai_timetable(weak_topics, days_left, study_hours):
    uname = st.session_state.get("username", "global_user")
    return AIService.get_ai_timetable(weak_topics, days_left, study_hours, username=uname)

def render_planner(add_xp_fn=None):
    st.markdown("<h1 style='text-align: center; color: var(--neon);'>🗓️ Spaced Repetition Study Planner</h1>", unsafe_allow_html=True)
    
    uname = st.session_state.username
    users = get_users()
    stats = users[uname]["stats"]
    
    # Load or initialize planner settings
    planner_data = stats.setdefault("planner", {})
    
    # Initialize default values if not present
    default_exam_date = datetime.now() + timedelta(days=60)
    try:
        stored_exam_date = datetime.strptime(planner_data.get("target_exam_date", ""), "%Y-%m-%d").date()
    except Exception as e:
        logging.warning(f"Could not parse stored exam date: {e}")
        stored_exam_date = default_exam_date.date()
        
    study_hours = planner_data.get("study_hours", 2)
    
    # ── Setup Area ──────────────────────────────────────────
    st.markdown("<div class='glass-card' style='padding: 1.5rem; margin-bottom: 2rem;'>", unsafe_allow_html=True)
    st.markdown("<h3>⚙️ Study Settings</h3>", unsafe_allow_html=True)
    c1, c2 = st.columns(2)
    with c1:
        exam_date = st.date_input("Target Exam Date", stored_exam_date)
    with c2:
        hours = st.slider("Daily Planned Study Hours", 1, 8, study_hours)
        
    if st.button("🔄 Save & Re-Optimize Revision Cycles", use_container_width=True):
        users = get_users()
        users[uname]["stats"]["planner"] = {
            "target_exam_date": str(exam_date),
            "study_hours": hours
        }
        # Force re-evaluation
        users = MemoryEngine.initialize_profile(uname, users)
        MemoryEngine.recalculate_spaced_repetition(uname, users)
        MemoryEngine.recalculate_intelligence(uname, users)
        mark_dirty()
        st.success("🎯 Revision intervals recalibrated!")
        time.sleep(1)
        st.rerun()
    st.markdown("</div>", unsafe_allow_html=True)
        
    # ── Spaced Repetition Priorities ──────────────────────────
    st.markdown("### 🧠 Priority Revision Queue (Spaced Repetition)")
    profile = MemoryEngine.get_profile(uname, get_users())
    revisions = profile.get("revision_tracker", [])
    
    if revisions:
        for rev in revisions:
            chapter = rev.get("chapter", "Unknown Chapter")
            forgetting = rev.get("forgetting_risk", rev.get("forgetting_score", 0))
            priority = rev.get("priority_score", 0)
            last_revised_str = rev.get("last_revised")
            if last_revised_str:
                try:
                    last_revised = datetime.fromisoformat(last_revised_str).strftime("%b %d, %Y")
                except Exception:
                    last_revised = "Never"
            else:
                last_revised = "Never"
            
            # Dynamic priority badge styling
            if priority > 70:
                badge_color = "#FF3131"
                status = "CRITICAL REVISION"
            elif priority > 40:
                badge_color = "#FFD700"
                status = "DUE"
            else:
                badge_color = "#32D6FF"
                status = "RETAINED"
                
            st.markdown(f"""
            <div style='background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255,255,255,0.06); padding: 15px; border-radius: 14px; margin-bottom: 12px; border-left: 5px solid {badge_color};'>
                <div style='display: flex; justify-content: space-between; align-items: center;'>
                    <h4 style='margin: 0; color: white;'>📚 {chapter}</h4>
                    <span style='background: {badge_color}; color: #0A0B1E; padding: 2px 10px; border-radius: 20px; font-size: 0.72rem; font-weight: 800;'>{status} ({priority} pts)</span>
                </div>
                <div style='margin-top: 8px; font-size: 0.8rem; color: var(--t2);'>
                    Last Revised: <b>{last_revised}</b> | Memory Decay Risk: <b style='color: {badge_color};'>{forgetting}%</b>
                </div>
            </div>
            """, unsafe_allow_html=True)
            
            # Interactive revision logger
            btn_cols = st.columns([5, 1])
            with btn_cols[1]:
                if st.button("✅ Mark as Revised", key=f"rev_btn_{chapter}"):
                    users = get_users()
                    users = MemoryEngine.log_revision(uname, users, chapter)
                    users = MemoryEngine.log_episodic_event(uname, users, f"Successfully revised {chapter}")
                    mark_dirty()
                    
                    # Emit REVISION_COMPLETED Event thread-safely
                    from backend.event_broker import EventBroker, EventTypes
                    EventBroker.emit(EventTypes.REVISION_COMPLETED, {
                        "username": uname,
                        "users_db": users,
                        "chapter": chapter
                    })
                    
                    st.toast(f"🎉 Chapter {chapter} revised! +100 XP awarded via Event Bus", icon="🧠")
                    time.sleep(1)
                    st.rerun()
    else:
        st.info("No study modules are active. Start quiz challenges to unlock tracking.")
        
    # ── AI Study Timetable Generation ─────────────────────────
    days_left = (exam_date - datetime.now().date()).days
    if days_left <= 0:
        days_left = 1
        
    st.markdown("<br>### 📋 AI-Generated Revision Schedule", unsafe_allow_html=True)
    with st.expander("✨ View Personalized Daily Study Plan", expanded=True):
        with st.spinner("Analyzing performance gaps to generate plan..."):
            weak_topics = detect_weak_topics(stats)
            timetable = get_ai_timetable(weak_topics, days_left, hours)
            st.markdown(timetable)
