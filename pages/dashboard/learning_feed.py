import streamlit as st

def render_continue_learning(last_topic="Electrostatics"):
    st.markdown(f"""
    <div class='continue-card'>
        <h2>Continue Learning</h2>
        <h3>{last_topic}</h3>
        <p style="color: #94A3B8; font-size: 0.9rem;">
        You stopped at {last_topic} derivation.<br>
        Estimated completion: 18 mins
        </p>
    </div>
    """, unsafe_allow_html=True)
    
    if st.button("Resume Session ⚡", use_container_width=True, type="primary"):
        st.session_state.current_view = "learn"
        st.session_state.selected_chapter = last_topic
        st.rerun()
