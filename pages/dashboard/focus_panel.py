import streamlit as st
import time

class FocusEngine:
    @staticmethod
    def start_session(duration):
        st.session_state.focus_session_active = True
        st.session_state.focus_end_time = time.time() + duration
        st.session_state.focus_duration = duration

    @staticmethod
    def end_session():
        st.session_state.focus_session_active = False

@st.fragment
def render_focus_panel():
    st.markdown("### 👁️ Focus Launcher")
    
    if st.session_state.get("focus_session_active", False):
        end_time = st.session_state.get("focus_end_time", 0)
        remaining = max(0, int(end_time - time.time()))
        mins, secs = divmod(remaining, 60)
        
        st.markdown(f"""
        <div class='premium-card' style='text-align: center; border-color: #00FF94;'>
            <h4 style='color: #00FF94;'>Session Active</h4>
            <h1 style='font-size: 3rem; margin:0;'>{mins:02d}:{secs:02d}</h1>
        </div>
        """, unsafe_allow_html=True)
        
        if st.button("End Session", use_container_width=True):
            FocusEngine.end_session()
            st.rerun()
            
        if remaining == 0:
            FocusEngine.end_session()
            st.balloons()
            st.rerun()
    else:
        st.markdown("""
        <div class='premium-card' style='text-align:center;'>
            <h4 style='margin-top:0;'>Deep Work Protocol</h4>
            <p style='font-size: 0.85rem; color:#94A3B8;'>Eliminate distractions and start a Pomodoro timer.</p>
        </div>
        """, unsafe_allow_html=True)
        
        cols = st.columns(3)
        if cols[0].button("15m", use_container_width=True):
            FocusEngine.start_session(15 * 60)
            st.rerun()
        if cols[1].button("25m", use_container_width=True):
            FocusEngine.start_session(25 * 60)
            st.rerun()
        if cols[2].button("50m", use_container_width=True):
            FocusEngine.start_session(50 * 60)
            st.rerun()
