import streamlit as st

def init_dashboard_state():
    defaults = {
        "dashboard_loaded": False,
        "selected_goal": None,
        "focus_session_active": False,
        "live_notifications": [],
        "dashboard_refresh_time": 0,
        "ai_prediction_cache": {},
        "performance_cache": {},
        # Some defaults might already exist in st.session_state via stdbot.py
    }

    for key, value in defaults.items():
        if key not in st.session_state:
            st.session_state[key] = value
