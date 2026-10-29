import streamlit as st
from datetime import datetime
from pages.dashboard.dashboard_api import DashboardAI
from pages.dashboard.prediction_engine import PredictionEngine

def render_hero_section(user):
    name = st.session_state.get("username", "Student")
    stats = user.get("stats", {})
    xp = stats.get("xp", 0)
    streak = stats.get("streak", 0)

    hour = datetime.now().hour
    if hour < 12:
        greeting = "Good Morning"
    elif hour < 17:
        greeting = "Good Afternoon"
    else:
        greeting = "Good Evening"

    # AI Stats
    focus_score = DashboardAI.get_focus_score(user)
    predicted_score = PredictionEngine.predict_exam_score(user)

    st.markdown(f"""
    <div class="hero-container">
        <div class="hero-left">
            <h1>{greeting}, {name} ⚡</h1>
            <p class="hero-sub">
                Your cognitive performance increased by 18% this week. Focus Score: {focus_score} | Predicted Exam Score: {predicted_score}%
            </p>
            <div class="hero-stats">
                <div class="hero-card">
                    <h2>{xp}</h2>
                    <span>Total XP</span>
                </div>
                <div class="hero-card">
                    <h2>{streak}</h2>
                    <span>Day Streak</span>
                </div>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)
