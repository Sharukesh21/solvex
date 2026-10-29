import streamlit as st

def render_command_center():
    st.markdown("""
    <div class='dashboard-glass' style='border-left: 3px solid #38BDF8;'>
        <h3 style='margin-top:0; color:#38BDF8;'>⚡ Command Center</h3>
        <p style='font-size:0.85rem; color:#94A3B8;'>Mini AI hub directly in your dashboard.</p>
    </div>
    """, unsafe_allow_html=True)
    
    prompt = st.text_input("Ask Dashboard AI...", key="command_center_input")
    
    if prompt:
        with st.spinner("AI is thinking..."):
            try:
                from services.ai_service import AIService
                response = AIService.safe_generate(f"You are a dashboard AI assistant. The user asks: {prompt}", client_id=st.session_state.username)
                st.markdown(f"<div class='dashboard-glass' style='padding: 15px;'>{response}</div>", unsafe_allow_html=True)
            except Exception as e:
                st.warning("AI Service unavailable right now.")
