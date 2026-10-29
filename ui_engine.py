# ui_engine.py
# Dedicated Futuristic Visual UI System for PhysicsAI (Next Gen Operating System Experience)

def get_futuristic_ui(t):
    """
    Generates the premium Cyber Luxury Holographic Visual UI block.
    t: dict containing 'bg' and 'neon' hex codes.
    """
    try:
        with open("static/css/theme.css", "r") as f:
            css = f.read()
    except Exception:
        css = ""
    return f"<style>{css}</style>"

def get_futuristic_js():
    try:
        with open("static/js/engine.js", "r") as f:
            js = f.read()
    except Exception:
        js = ""
    return f"<script>{js}</script>"

# ── Reusable Component System for PhysicsAI ──
import streamlit as st

def render_stat_card(title: str, value: str, icon: str, color: str = "#32D6FF"):
    """
    Renders a premium, hardware-accelerated stat card.
    """
    st.markdown(f"""
    <div class='glass-card' style='padding: 1.2rem; text-align: center; margin-bottom: 1rem; border-top: 3px solid {color};'>
        <span style='font-size: 1.5rem;'>{icon}</span>
        <h3 style='margin: 5px 0 0 0; font-size:1.6rem; color:white;'>{value}</h3>
        <p style='margin:0; font-size:0.7rem; color:#94A3B8; text-transform:uppercase; font-weight:600;'>{title}</p>
    </div>
    """, unsafe_allow_html=True)

def render_misconception_card(type_name: str, topic: str, frequency: int):
    """
    Renders a premium misconception card.
    """
    st.markdown(f"""
    <div class='glass-card' style='padding: 0.9rem; border-left: 3px solid #EF4444; background: rgba(239,68,68,0.02); margin-bottom: 0.8rem;'>
        <span style='font-size: 0.62rem; color: #EF4444; font-weight: 800;'>🧬 {type_name.upper()}</span><br>
        <span style='font-size: 0.8rem; font-weight: 700; color: white;'>{topic}</span><br>
        <span style='font-size: 0.7rem; color: #64748B;'>Frequency: {frequency} times</span>
    </div>
    """, unsafe_allow_html=True)

def render_memory_decay_card(chapter: str, retention: float, badge_color: str, badge_text: str, bg_col: str):
    """
    Renders a premium spaced memory decay tracker card.
    """
    st.markdown(f"""
    <div class='glass-card' style='padding: 0.8rem 1.2rem; display:flex; justify-content:space-between; align-items:center; border-top:none; border-left: 3px solid {badge_color}; background: {bg_col}; margin-bottom: 0.6rem;'>
        <div>
            <span style='font-size: 0.65rem; color: #94A3B8; font-weight: 800; text-transform:uppercase;'>{chapter}</span><br>
            <span style='font-size: 0.62rem; color: {badge_color}; font-weight: 800;'>{badge_text}</span>
        </div>
        <h3 style='margin: 0; color: white; font-size:1.3rem; font-weight:800;'>{retention}%</h3>
    </div>
    """, unsafe_allow_html=True)

def render_stress_banner(stress_score: int):
    """
    Renders a dynamic stress-calming alert.
    """
    st.markdown(f"""
    <div style='background: rgba(56, 189, 248, 0.05); border: 1px solid rgba(56, 189, 248, 0.15); padding: 1.2rem; border-radius: 16px; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 12px;'>
        <div style='font-size: 1.8rem;'>🧘</div>
        <div>
            <b style='color: #38BDF8; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.8px;'>Stress Mitigation Protocol Active</b>
            <p style='color: #E2E8F0; margin: 3px 0 0 0; font-size: 0.8rem;'>Your cognitive feedback indicates elevated fatigue ({stress_score}/100). All non-essential telemetry and flashing decorations are hidden. Take a slow breath, recruit.</p>
        </div>
    </div>
    """, unsafe_allow_html=True)
