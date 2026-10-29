import streamlit as st

def push_notification(message, level="info"):
    if "live_notifications" not in st.session_state:
        st.session_state.live_notifications = []
    
    st.session_state.live_notifications.insert(0, {
        "message": message,
        "level": level
    })

@st.fragment
def render_notifications():
    st.markdown("### 🔔 Live Alerts")
    
    if "live_notifications" not in st.session_state:
        st.session_state.live_notifications = []
        
    notifications = st.session_state.live_notifications

    if not notifications:
        st.markdown("<div style='color: #64748B; font-size:0.9rem;'>No new alerts. Your learning path is clear!</div>", unsafe_allow_html=True)
        return

    for note in notifications[:5]:
        color = "#38BDF8"
        if note['level'] == "warning": color = "#FF9F43"
        elif note['level'] == "success": color = "#00FF94"
        elif note['level'] == "error": color = "#FF3131"
        
        st.markdown(f"""
        <div class='notify-card' style='border-left-color: {color};'>
            {note['message']}
        </div>
        """, unsafe_allow_html=True)
