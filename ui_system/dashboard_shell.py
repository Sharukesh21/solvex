import streamlit as st

def render_dashboard_shell():
    # We use a context manager pattern via st.container if needed,
    # but the user requested:
    # content()
    # Let's define inject_shell_css that wraps the main layout
    st.markdown("""
    <style>
    /* Reset and set dashboard shell */
    /* Reset and set dashboard shell */
    
    .dashboard-shell {
        min-height: 100vh;
        padding: 24px;
    }
    
    /* Global Smooth Entry (Page Fade) */
    .main {
        animation: pageFade 0.5s ease;
    }
    
    @keyframes pageFade {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }
    </style>
    """, unsafe_allow_html=True)
    
    # We will wrap everything inside a dashboard shell div in dashboard.py
