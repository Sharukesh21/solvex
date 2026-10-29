# pages/digital_twin.py
import streamlit as st
import logging
from utils.state import get_users, mark_dirty
from backend.clone_engine import DigitalTwinEngine
from backend.prediction_engine import AIOperatingSystem

def render_digital_twin():
    uname = st.session_state.username
    users = get_users()
    st.markdown("<h1 style='text-align: center; color: var(--neon);'>🧬 AI Study Clone (Digital Twin)</h1>", unsafe_allow_html=True)
    st.markdown("<div class='glass-card' style='text-align:center;'><h4>A live psychological and cognitive simulation of how you learn.</h4></div>", unsafe_allow_html=True)
    
    try:
        twin = DigitalTwinEngine.initialize_twin(uname)
    except Exception as e:
        st.error(f"Clone Engine Offline: {e}")
        return
        
    genome = twin.get("learning_genome", {})
    error_dna = twin.get("error_dna", {})
    decay_models = twin.get("memory_decay_models", {})
    
    # Simulate a fake memory decay if empty for demonstration
    if not decay_models:
        DigitalTwinEngine.simulate_memory_decay(uname, "Electrostatics")
        twin = DigitalTwinEngine.initialize_twin(uname)
        decay_models = twin.get("memory_decay_models", {})
    
    # ── Learning Genome ──
    st.markdown("### 🧬 Personal Learning DNA")
    g1, g2, g3 = st.columns(3)
    with g1:
        st.markdown(f"<div class='glass-card'><h5>Optimal Mode</h5><p style='color:var(--neon); font-weight:800;'>{genome.get('best_learning_mode', 'Unknown')}</p></div>", unsafe_allow_html=True)
    with g2:
        st.markdown(f"<div class='glass-card'><h5>Peak Focus Hours</h5><p style='color:#00FF94; font-weight:800;'>{', '.join(genome.get('peak_focus_hours', []))}</p></div>", unsafe_allow_html=True)
    with g3:
        st.markdown(f"<div class='glass-card'><h5>Solving Speed Type</h5><p style='color:#A06BFF; font-weight:800;'>{genome.get('speed_type', 'Unknown')}</p></div>", unsafe_allow_html=True)
        
    # ── Error DNA & Memory ──
    e1, e2 = st.columns(2)
    with e1:
        st.markdown("### 🦠 Error DNA")
        st.markdown("<div class='glass-card'>", unsafe_allow_html=True)
        for error, count in error_dna.items():
            bar_w = min(100, count * 2)
            color = "#FF3131" if count > 30 else "#FFD700" if count > 15 else "#32D6FF"
            st.markdown(f"""
            <div style='margin-bottom:10px;'>
                <div style='display:flex; justify-content:space-between;'><span>{error}</span><span>{count} errors</span></div>
                <div style='background:rgba(255,255,255,0.1); height:6px; border-radius:3px;'><div style='background:{color}; width:{bar_w}%; height:100%; border-radius:3px;'></div></div>
            </div>
            """, unsafe_allow_html=True)
        st.markdown("</div>", unsafe_allow_html=True)
        
    with e2:
        st.markdown("### 📉 Memory Decay Simulation")
        st.markdown("<div class='glass-card'>", unsafe_allow_html=True)
        if not decay_models:
            st.info("No decay models active. AI requires more study data.")
        else:
            for topic, retention in decay_models.items():
                st.markdown(f"**{topic}**")
                st.markdown(f"""
                <div style='display:flex; justify-content:space-between; text-align:center;'>
                    <div><h4 style='color:#00FF94; margin:0;'>{retention.get('today', 0)}%</h4><small>Today</small></div>
                    <div><h4 style='color:#FFD700; margin:0;'>{retention.get('after_3_days', 0)}%</h4><small>In 3 Days</small></div>
                    <div><h4 style='color:#FF3131; margin:0;'>{retention.get('after_7_days', 0)}%</h4><small>In 7 Days</small></div>
                </div>
                """, unsafe_allow_html=True)
                st.divider()
        st.markdown("</div>", unsafe_allow_html=True)
        
    # ── Shadow Prediction ──
    st.markdown("### 🔮 Future Self Simulation (Shadow Engine)")
    shadow = DigitalTwinEngine.get_shadow_prediction(uname)
    st.markdown(f"""
    <div class='glass-card' style='border:1px solid rgba(160, 107, 255, 0.4); box-shadow: 0 0 20px rgba(160, 107, 255, 0.2);'>
        <h4 style='margin-top:0;'>Prediction: If you take the exam tomorrow, you will likely score <span style='color:var(--neon);'>{shadow.get('predicted_score', 0)}%</span>.</h4>
        <p><b>High Risk Mistake:</b> {shadow.get('next_likely_mistake', 'Unknown')} ({shadow.get('confidence_drop_risk', 0)}% probability of panic drop).</p>
        <div style='background:rgba(160, 107, 255, 0.1); padding:1rem; border-radius:8px; border-left:3px solid var(--neon-purple);'>
            <b>🤖 AI Clone Intervention:</b> {shadow.get('ai_intervention', '')}
        </div>
    </div>
    """, unsafe_allow_html=True)

def render_intelligence_center():
    uname = st.session_state.username
    users = get_users()
    
    st.markdown("<div class='battle-header'>🧠 AI OS INTELLIGENCE</div>", unsafe_allow_html=True)
    
    try:
        report = AIOperatingSystem.generate_intelligence_report(uname, users)
    except Exception as e:
        st.error(f"Prediction Engine Offline: {e}")
        return
        
    f_score = report.get("focus_score", 0)
    pred = report.get("prediction", {})
    burnout = report.get("burnout", {})
    
    # ── Focus & Burnout Meters ──
    c1, c2 = st.columns(2)
    with c1:
        st.markdown(f"""
        <div class='glass-card'>
            <h4>🧠 Real-Time Focus Score</h4>
            <h1 style='color:var(--neon); margin:0;'>{f_score}/100</h1>
            <p style='color:var(--t2);'>Peak Focus Hours: {', '.join(report.get('peak_hours', []))}</p>
        </div>
        """, unsafe_allow_html=True)
    with c2:
        b_color = "#00FF94" if burnout['risk_score'] < 50 else "#FFD700" if burnout['risk_score'] < 75 else "#FF3131"
        st.markdown(f"""
        <div class='glass-card'>
            <h4>🔥 Burnout Detection</h4>
            <h1 style='color:{b_color}; margin:0;'>{burnout.get('risk_score', 0)}% Risk</h1>
            <p style='color:var(--t2);'>{burnout.get('status', 'Healthy')}</p>
            <p style='font-size:0.85rem; font-style:italic;'>AI Suggestion: {burnout.get('recommendation', '')}</p>
        </div>
        """, unsafe_allow_html=True)
        
    # ── Board Score Prediction ──
    st.markdown("### 📈 Predictive Board Analytics")
    p1, p2, p3 = st.columns(3)
    with p1:
        st.markdown(f"<div class='glass-card' style='text-align:center;'><h4>Expected Score</h4><h1 style='color:#32D6FF; margin:0;'>{pred.get('predicted_score', 0)}%</h1><p>Range: {pred.get('range', '')}</p></div>", unsafe_allow_html=True)
    with p2:
        st.markdown(f"<div class='glass-card' style='text-align:center;'><h4>Growth Trajectory</h4><h2 style='color:#A06BFF; margin:0;'>{pred.get('trajectory', 'Unknown')}</h2></div>", unsafe_allow_html=True)
    with p3:
        st.markdown(f"<div class='glass-card' style='text-align:center;'><h4>Chance of 95+</h4><h1 style='color:#FFD700; margin:0;'>{pred.get('chance_95', 0)}%</h1><p>Probability</p></div>", unsafe_allow_html=True)
        
    # ── AI Interventions ──
    st.markdown("### 🚨 AI Strategic Interventions")
    failing = report.get("failing_chapters", [])
    if failing:
        for ch in failing:
            st.error(f"⚠️ **High Failure Risk Detected:** {ch}. Please complete the Practice Arena for this chapter to avoid a score drop.")
    else:
        st.success("✅ No high-risk chapters detected! Keep pushing your limits.")
        
    if burnout.get('risk_score', 0) > 75:
        st.warning("🛡️ **System Intervention:** You are entering Recovery Mode. Study sessions should be limited to 15 minutes max.")
