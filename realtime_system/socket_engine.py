import streamlit as st
import time
from realtime_system.stream_engine import StreamEngine

class SocketEngine:
    @staticmethod
    def heartbeat():
        """Updates the session's heartbeat timestamp to stay alive."""
        st.session_state.last_heartbeat = time.time()

    @staticmethod
    def is_online():
        """Checks if the user's connection is active within 30 seconds."""
        last = st.session_state.get("last_heartbeat", 0)
        return (time.time() - last) < 30

@st.fragment(run_every=5)
def realtime_updates():
    """Simulates a WebSocket loop for Streamlit. Auto-refreshes every 5 seconds."""
    SocketEngine.heartbeat()
    
    # Consume global messages and broadcast via Toast
    events = StreamEngine.consume()
    for event in events:
        if isinstance(event, dict):
            msg = event.get("message", "")
            icon = "⚡" if event.get("type") == "achievement" else "🔔"
            st.toast(msg, icon=icon)
