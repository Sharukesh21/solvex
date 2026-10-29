import streamlit as st
from services.gamification_service import GamificationService

def render_analytics_cards(user):
    stats = user.get("stats", {})
    
    # Defaults in case these aren't filled
    accuracy = stats.get("accuracy", 0)
    questions = stats.get("total_questions", 0)
    study_time = stats.get("study_time", 0)
    
    xp = stats.get("xp", 0)
    rank, _, _ = GamificationService.get_rank_info(xp)

    cards = [
        ("Accuracy", f"{accuracy}%"),
        ("Questions Solved", str(questions)),
        ("Study Hours", f"{study_time}h"),
        ("Rank", rank),
    ]

    cols = st.columns(4)

    for col, card in zip(cols, cards):
        title, value = card
        with col:
            st.markdown(f"""
            <div class='premium-card'>
                <h3 style="margin:0; font-size:1.8rem; color:white;">{value}</h3>
                <p style="margin:0; font-size:0.9rem; color:#94A3B8;">{title}</p>
            </div>
            """, unsafe_allow_html=True)
