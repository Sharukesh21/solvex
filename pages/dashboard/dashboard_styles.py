import streamlit as st

def inject_dashboard_css():
    st.markdown("""
    <style>
    /* Clean soft cards */
    .premium-card {
        background: rgba(255,255,255,0.04);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 24px;
        padding: 24px;
        backdrop-filter: blur(20px);
        transition: 0.3s ease;
    }
    .premium-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 6px 28px rgba(0, 0, 0, 0.2);
    }
    
    .hero-container {
        background: linear-gradient(135deg, rgba(0,255,200,0.15), rgba(120,0,255,0.15));
        border-radius: 30px;
        padding: 40px;
        margin-bottom: 2rem;
    }

    .hero-left h1 {
        margin: 0.5rem 0; 
        color: white; 
        font-size: 2.4rem; 
        font-weight: 800; 
        font-family: -apple-system, BlinkMacSystemFont, sans-serif; 
        letter-spacing: -0.02em;
    }

    .hero-sub {
        color: #38BDF8; 
        font-size: 0.95rem; 
        margin-top: 0; 
        margin-bottom: 1.8rem; 
        font-weight: 500;
    }

    .hero-stats {
        display: flex;
        gap: 1.5rem;
    }

    .hero-card {
        background: rgba(0,0,0,0.2);
        padding: 1rem 1.5rem;
        border-radius: 15px;
        border: 1px solid rgba(255,255,255,0.1);
        text-align: center;
    }

    .hero-card h2 {
        margin: 0;
        font-size: 1.8rem;
        color: #00FF94;
    }

    .hero-card span {
        font-size: 0.8rem;
        color: #94A3B8;
        text-transform: uppercase;
        font-weight: bold;
    }

    .notify-card {
        background: rgba(255, 255, 255, 0.03);
        border-left: 3px solid #38BDF8;
        padding: 1rem;
        margin-bottom: 0.8rem;
        border-radius: 8px;
        font-size: 0.9rem;
    }

    .continue-card {
        background: rgba(30, 41, 59, 0.45);
        border: 1px solid rgba(255, 255, 255, 0.05);
        border-radius: 16px;
        padding: 1.5rem;
        margin-bottom: 1.2rem;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    }
    
    .continue-card h2 {
        font-size: 1.1rem;
        color: #94A3B8;
        margin-bottom: 0.5rem;
    }

    .continue-card h3 {
        font-size: 1.4rem;
        color: white;
        margin-top: 0;
    }
    
    .dashboard-glass {
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.08);
        backdrop-filter: blur(25px);
        border-radius: 28px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        padding: 20px;
        margin-bottom: 20px;
        transition: all 0.3s ease;
    }

    .dashboard-glass:hover {
        transform: translateY(-6px);
    }
    
    .recommend-card {
        background: rgba(30, 41, 59, 0.45);
        border-left: 3px solid #A06BFF;
        border-radius: 12px;
        padding: 1rem;
        margin-bottom: 0.8rem;
    }
    
    .recommend-card h3 {
        font-size: 1rem;
        color: #A06BFF;
        margin-bottom: 0.2rem;
        margin-top: 0;
    }
    
    .ai-brief-card {
        background: rgba(0, 255, 148, 0.05);
        border-left: 2px solid #00FF94;
        padding: 10px;
        margin-bottom: 8px;
        font-size: 0.85rem;
        border-radius: 4px;
    }
    </style>
    """, unsafe_allow_html=True)
