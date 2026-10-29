import streamlit as st
import plotly.graph_objects as go
import numpy as np
import time
import urllib.request
import requests
from streamlit_lottie import st_lottie

# --- LOTTIE SUPPORT ---
@st.cache_resource(show_spinner=False)
def load_lottie(url):
    try:
        r = requests.get(url, timeout=2)
        if r.status_code == 200:
            return r.json()
    except:
        return None

# --- PROFESSIONAL LAB THEMES ---
LOTTIE_GRAVITY = load_lottie("https://assets2.lottiefiles.com/packages/lf20_tfb3estd.json")
LOTTIE_WAVE = load_lottie("https://assets9.lottiefiles.com/packages/lf20_jmBauI.json")
LOTTIE_ELECTRIC = load_lottie("https://assets1.lottiefiles.com/packages/lf20_qp1q7mct.json")
LOTTIE_AI = load_lottie("https://assets10.lottiefiles.com/packages/lf20_myejioos.json")
LOTTIE_SUCCESS = load_lottie("https://assets1.lottiefiles.com/packages/lf20_at6mwt7t.json")

# --- MASSIVE VISUAL IMPROVEMENT (CSS) ---
def inject_lab_css():
    st.markdown("""
    <style>
    .glass-lab {
        background: rgba(255,255,255,0.05);
        border:1px solid rgba(255,255,255,0.08);
        backdrop-filter: blur(25px);
        border-radius:24px;
        padding:2rem;
    }
    .stButton>button {
        border-radius:18px;
        height:55px;
        border:none;
        background:linear-gradient(135deg, #00F5FF, #6A5CFF);
        color:white;
        font-weight:700;
        transition:0.3s;
    }
    .stButton>button:hover{
        transform:translateY(-3px) scale(1.02);
        box-shadow:0 0 25px rgba(0,245,255,0.4);
    }
    </style>
    """, unsafe_allow_html=True)

# --- LAB INTRO SYSTEM ---
def render_lab_intro(title, subtitle, lottie):
    inject_lab_css()
    st.markdown(f"""
    <div style="
        padding:2rem;
        border-radius:25px;
        background:rgba(255,255,255,0.05);
        border:1px solid rgba(255,255,255,0.1);
        backdrop-filter:blur(20px);
        text-align:center;
        margin-bottom:2rem;
    ">
        <h1 style='font-size:3rem; margin-bottom: 10px; color:#fff;'>{title}</h1>
        <p style='font-size:1.2rem;color:#00F5FF;'>{subtitle}</p>
    </div>
    """, unsafe_allow_html=True)
    if lottie:
        st_lottie(lottie, height=260, key=title)

# --- ANTI-GRAVITY LOADING EXPERIENCE ---
def render_loading_sequence(lab_id):
    state_key = f"lab_loaded_{lab_id}"
    if state_key not in st.session_state:
        progress = st.progress(0)
        messages = [
            "⚛️ Initializing Quantum Field...",
            "🧠 Connecting AI Scientist...",
            "🚀 Loading Simulation Core...",
            "🌌 Stabilizing Anti-Gravity Environment...",
            "✅ Laboratory Ready"
        ]
        msg = st.empty()
        for i in range(100):
            progress.progress(i + 1)
            if i < 20: msg.info(messages[0])
            elif i < 40: msg.info(messages[1])
            elif i < 60: msg.info(messages[2])
            elif i < 80: msg.info(messages[3])
            else: msg.success(messages[4])
            time.sleep(0.015)
        time.sleep(0.5)
        msg.empty()
        progress.empty()
        st.session_state[state_key] = True

# --- LAB TESTING EXPERIENCE ---
def render_ai_challenge(lab_id, question, options, correct_answer, success_msg, error_msg):
    st.markdown("## 🧠 AI Lab Challenge")
    if "lab_score" not in st.session_state:
        st.session_state.lab_score = 0
        
    ans = st.radio(question, options, key=f"q_{lab_id}")
    if st.button("Submit Lab Answer", key=f"btn_{lab_id}"):
        if ans == correct_answer:
            st.success(f"✅ {success_msg} (+50 XP)")
            st.session_state.lab_score += 50
            st.balloons()
            if LOTTIE_SUCCESS:
                st_lottie(LOTTIE_SUCCESS, height=150, key=f"succ_{lab_id}")
        else:
            st.error(f"❌ {error_msg}")
            
# ==========================================
# MASTER LAB CHAMBERS
# ==========================================

def lab_electrostatics():
    render_lab_intro("⚡ Electrostatics Chamber", "Coulomb Force & Fields", LOTTIE_ELECTRIC)
    render_loading_sequence("elec")
    
    st.markdown("### 🧪 Charge Configuration")
    col1, col2 = st.columns(2)
    with col1: q1 = st.slider("Positive Charge (μC)", 1, 20, 5, key="q1_el")
    with col2: q2 = st.slider("Negative Charge (μC)", -20, -1, -5, key="q2_el")
    distance = st.slider("Distance (cm)", 1.0, 20.0, 5.0, key="d_el")
    
    graph_placeholder = st.empty()
    x = np.linspace(-10, 10, 200)
    # Avoid division by zero
    y = q1 / (np.abs(x + distance/2) + 0.1)**2 + q2 / (np.abs(x - distance/2) + 0.1)**2
    
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=x, y=y, mode='lines', fill='tozeroy', line=dict(color='#00F5FF', width=3)))
    fig.update_layout(template="plotly_dark", height=400, title="Electric Field Intensity", margin=dict(l=0, r=0, t=40, b=0))
    graph_placeholder.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge(
        "elec",
        "What happens to the electric field intensity if charge increases?",
        ["Field intensity decreases", "Field intensity increases", "No change"],
        "Field intensity increases",
        "Correct! Coulomb's force is directly proportional to charge.",
        "Recheck Coulomb's Law."
    )

def lab_current_electricity():
    render_lab_intro("🔋 Current Electricity Reactor", "Ohm's Law & Circuits", LOTTIE_AI)
    render_loading_sequence("curr")
    
    st.markdown("### ⚙️ Circuit Controls")
    c1, c2 = st.columns(2)
    with c1: voltage = st.slider("Voltage (V)", 1.0, 240.0, 12.0)
    with c2: resistance = st.slider("Resistance (Ω)", 1.0, 100.0, 10.0)
    current = voltage / resistance
    
    if current > 15:
        st.error("⚠️ WARNING: REACTOR OVERLOAD! Current exceeded safe limits.")
    
    graph_placeholder = st.empty()
    t = np.linspace(0, 10, 100)
    i_flow = np.sin(t) * current
    
    fig = go.Figure()
    color = '#FF3333' if current > 15 else '#00FF94'
    fig.add_trace(go.Scatter(x=t, y=i_flow, mode='lines', line=dict(color=color, width=4)))
    fig.update_layout(template="plotly_dark", height=400, title=f"Current Flow: {current:.2f} A", margin=dict(l=0, r=0, t=40, b=0))
    graph_placeholder.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge(
        "curr",
        "If you double the resistance while keeping voltage constant, what happens to the current?",
        ["It doubles", "It halves", "It stays the same"],
        "It halves",
        "Correct! Current is inversely proportional to resistance (Ohm's Law).",
        "Incorrect. V = IR."
    )

def lab_magnetism():
    render_lab_intro("🧲 Magnetism Core", "Lorentz Force", LOTTIE_ELECTRIC)
    render_loading_sequence("mag")
    
    c1, c2 = st.columns(2)
    with c1: b_field = st.slider("Magnetic Field (T)", 1, 50, 10)
    with c2: velocity = st.slider("Particle Velocity (m/s)", 10, 500, 100)
    
    st.markdown("### 🌀 Cyclotron Motion")
    graph_placeholder = st.empty()
    theta = np.linspace(0, 4*np.pi, 200)
    radius = velocity / (b_field + 0.1)
    x = radius * np.cos(theta)
    y = radius * np.sin(theta)
    
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=x, y=y, mode='lines', line=dict(color='#FF00FF', width=3)))
    fig.update_layout(template="plotly_dark", height=400, title=f"Orbit Radius: {radius:.2f} m", yaxis=dict(scaleanchor="x", scaleratio=1), margin=dict(l=0, r=0, t=40, b=0))
    graph_placeholder.plotly_chart(fig, use_container_width=True)

    render_ai_challenge("mag", "What provides the centripetal force for cyclotron motion?", ["Electric Force", "Lorentz Magnetic Force", "Gravity"], "Lorentz Magnetic Force", "Correct!", "Try again.")

def lab_ac_dc():
    render_lab_intro("⚡ AC/DC Energy Grid", "Resonance & Reactance", LOTTIE_WAVE)
    render_loading_sequence("ac")
    
    c1, c2 = st.columns(2)
    with c1: ind = st.slider("Inductance (L) mH", 1.0, 100.0, 50.0)
    with c2: cap = st.slider("Capacitance (C) μF", 1.0, 100.0, 50.0)
    
    res_freq = 1 / (2 * np.pi * np.sqrt((ind*1e-3) * (cap*1e-6)))
    st.metric("Resonant Frequency", f"{res_freq:.2f} Hz")
    
    freq_range = np.linspace(10, max(200, res_freq*2), 200)
    xl = 2 * np.pi * freq_range * (ind*1e-3)
    xc = 1 / (2 * np.pi * freq_range * (cap*1e-6) + 1e-9)
    current = 100 / np.sqrt((xl - xc)**2 + 25) # assumed R=5
    
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=freq_range, y=current, mode='lines', fill='tozeroy', line=dict(color='#FFFF00', width=3)))
    fig.update_layout(template="plotly_dark", height=400, title="LCR Resonance Curve", margin=dict(l=0, r=0, t=40, b=0))
    st.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge("ac", "At resonance, the circuit acts as purely:", ["Resistive", "Inductive", "Capacitive"], "Resistive", "Correct! XL = XC.", "Incorrect.")

def lab_em_waves():
    render_lab_intro("📡 EM Wave Observatory", "Electromagnetic Spectrum", LOTTIE_WAVE)
    render_loading_sequence("em")
    
    wavelength = st.slider("Wavelength (nm)", 100, 1000, 500)
    color = f'hsl({(700-wavelength)*0.8}, 100%, 50%)' if 380 <= wavelength <= 750 else '#FFFFFF'
    
    st.markdown(f"<div style='height:50px; background-color:{color}; border-radius:10px;'></div>", unsafe_allow_html=True)
    
    x = np.linspace(0, 10, 500)
    yE = np.sin(2 * np.pi * x / (wavelength/100))
    
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=x, y=yE, mode='lines', line=dict(color='#00FFFF', width=2), name="Electric Field"))
    fig.update_layout(template="plotly_dark", height=300, title="EM Wave Propagation", margin=dict(l=0, r=0, t=40, b=0))
    st.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge("em", "Which EM wave has the highest frequency?", ["Radio waves", "Visible light", "Gamma rays"], "Gamma rays", "Correct! Highest frequency = shortest wavelength.", "Try again.")

def lab_optics():
    render_lab_intro("🔭 Optics Simulation Dome", "Ray Tracing & Interference", LOTTIE_WAVE)
    render_loading_sequence("optics")
    
    c1, c2 = st.columns(2)
    with c1: focal = st.slider("Focal Length (f)", 10.0, 100.0, 20.0)
    with c2: u = st.slider("Object Distance (u)", 11.0, 100.0, 30.0)
    
    v = (focal * u) / (u - focal) if u != focal else 9999
    
    st.markdown("### 🪞 Lens Ray Tracing")
    fig = go.Figure()
    # Principal axis
    fig.add_trace(go.Scatter(x=[-100, 100], y=[0, 0], mode='lines', line=dict(color='gray', dash='dash')))
    # Lens
    fig.add_trace(go.Scatter(x=[0,0], y=[-20, 20], mode='lines', line=dict(color='#00F5FF', width=5)))
    # Object
    fig.add_trace(go.Scatter(x=[-u, -u], y=[0, 10], mode='lines', line=dict(color='red', width=4)))
    # Image
    fig.add_trace(go.Scatter(x=[v, v], y=[0, -10*(v/u)], mode='lines', line=dict(color='orange', width=4)))
    # Rays
    fig.add_trace(go.Scatter(x=[-u, 0, v], y=[10, 10, -10*(v/u)], mode='lines', line=dict(color='yellow')))
    fig.add_trace(go.Scatter(x=[-u, 0, v], y=[10, 0, -10*(v/u)], mode='lines', line=dict(color='yellow')))
    
    fig.update_layout(template="plotly_dark", height=400, title=f"Image Distance: {v:.2f}", margin=dict(l=0, r=0, t=40, b=0))
    st.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge("optics", "For a convex lens, if object is placed at focus, image forms at:", ["Focus", "Infinity", "Center of curvature"], "Infinity", "Correct!", "Incorrect.")

def lab_quantum():
    render_lab_intro("🌌 Quantum Radiation Lab", "Photoelectric Effect", LOTTIE_AI)
    render_loading_sequence("quant")
    
    c1, c2 = st.columns(2)
    with c1: freq = st.slider("Photon Energy (eV)", 1.0, 10.0, 5.0)
    with c2: work = st.slider("Work Function (eV)", 1.0, 10.0, 2.0)
    
    ke = freq - work
    if ke > 0:
        st.success(f"⚡ Electrons Emitted! Kinetic Energy: {ke:.2f} eV")
    else:
        st.error("🛑 No emission. Energy is below work function.")
        
    x = np.linspace(0, 10, 100)
    y = np.maximum(0, x - work)
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=x, y=y, mode='lines', fill='tozeroy', line=dict(color='#FF00FF', width=3)))
    fig.add_vline(x=freq, line=dict(color='white', dash='dash'))
    fig.update_layout(template="plotly_dark", height=300, title="KE vs Incident Energy", margin=dict(l=0, r=0, t=40, b=0))
    st.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge("quant", "Einstein's photoelectric equation is based on:", ["Conservation of momentum", "Conservation of energy", "Conservation of mass"], "Conservation of energy", "Correct!", "Incorrect.")

def lab_nuclear():
    render_lab_intro("☢️ Nuclear Reactor Center", "Chain Reaction", LOTTIE_GRAVITY)
    render_loading_sequence("nuke")
    
    neutron_flow = st.slider("Neutron Multiplication Factor (k)", 0.5, 2.0, 1.0)
    time_steps = np.arange(0, 10, 1)
    neutrons = 100 * (neutron_flow ** time_steps)
    
    if neutron_flow > 1.2:
        st.error("🚨 MELTDOWN IMMINENT! Reactor supercritical.")
    elif neutron_flow < 1.0:
        st.info("📉 Reactor shutting down (subcritical).")
    else:
        st.success("✅ Reactor stable (critical).")
        
    fig = go.Figure()
    color = 'red' if neutron_flow > 1.2 else ('#00FF94' if neutron_flow == 1.0 else 'blue')
    fig.add_trace(go.Scatter(x=time_steps, y=neutrons, mode='lines+markers', line=dict(color=color, width=3)))
    fig.update_layout(template="plotly_dark", height=300, title="Neutron Population over Time", margin=dict(l=0, r=0, t=40, b=0))
    st.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge("nuke", "Control rods in a nuclear reactor are used to:", ["Absorb neutrons", "Emit neutrons", "Cool the reactor"], "Absorb neutrons", "Correct! They control the multiplication factor.", "Incorrect.")

def lab_semiconductor():
    render_lab_intro("💻 Semiconductor AI Chip Lab", "Logic Gates", LOTTIE_AI)
    render_loading_sequence("semi")
    
    gate = st.selectbox("Select Logic Gate", ["AND", "OR", "NAND", "NOR", "XOR"])
    c1, c2 = st.columns(2)
    with c1: in_a = st.toggle("Input A")
    with c2: in_b = st.toggle("Input B")
    
    a, b = int(in_a), int(in_b)
    if gate == "AND": out = a & b
    elif gate == "OR": out = a | b
    elif gate == "NAND": out = int(not (a & b))
    elif gate == "NOR": out = int(not (a | b))
    elif gate == "XOR": out = a ^ b
    
    color = '#00FF94' if out else '#FF3333'
    st.markdown(f"<div style='text-align:center; padding:2rem; background:{color}; color:black; border-radius:15px; font-size:2rem; font-weight:bold;'>OUTPUT: {out}</div>", unsafe_allow_html=True)
    
    render_ai_challenge("semi", "Which gate is called the universal gate?", ["AND", "OR", "NAND"], "NAND", "Correct! NAND and NOR are universal gates.", "Incorrect.")

def lab_communication():
    render_lab_intro("📡 Communication Satellite Station", "Signal Modulation", LOTTIE_GRAVITY)
    render_loading_sequence("comm")
    
    c1, c2 = st.columns(2)
    with c1: carrier_freq = st.slider("Carrier Frequency", 10, 100, 50)
    with c2: message_freq = st.slider("Message Frequency", 1, 20, 5)
    
    t = np.linspace(0, 1, 1000)
    carrier = np.sin(2 * np.pi * carrier_freq * t)
    message = np.sin(2 * np.pi * message_freq * t)
    am_signal = (1 + message) * carrier
    
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=t, y=am_signal, mode='lines', line=dict(color='#00F5FF', width=1)))
    fig.update_layout(template="plotly_dark", height=300, title="Amplitude Modulation (AM)", margin=dict(l=0, r=0, t=40, b=0))
    st.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge("comm", "The process of superimposing a low-frequency signal onto a high-frequency carrier is called:", ["Demodulation", "Modulation", "Attenuation"], "Modulation", "Correct!", "Incorrect.")

def lab_gravitation():
    render_lab_intro("🪐 Gravitation Chamber", "Planetary Motion", LOTTIE_GRAVITY)
    render_loading_sequence("grav")
    
    mass = st.slider("Planet Mass", 1, 100, 10)
    radius = st.slider("Orbit Radius", 1, 50, 10)
    
    theta = np.linspace(0, 2*np.pi, 500)
    x = radius * np.cos(theta)
    y = radius * np.sin(theta)
    
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=x, y=y, mode='lines', line=dict(color='#00FF94', width=3)))
    fig.update_layout(template="plotly_dark", title="Orbital Simulation", height=550, paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)', yaxis=dict(scaleanchor="x", scaleratio=1))
    st.plotly_chart(fig, use_container_width=True)
    
    render_ai_challenge("grav", "Kepler's second law states that the areal velocity of a planet is:", ["Constant", "Variable", "Zero"], "Constant", "Correct!", "Incorrect.")

# ==========================================
# CORE ROUTER
# ==========================================

@st.cache_data(ttl=5, show_spinner=False)
def _react_lab_frontend_available(route):
    # Now that React Next.js Labs are built, force True to load them via iframe
    return True

def _render_native_lab_fallback(chapter):
    # Map the syllabus chapters to our 10 Master Labs
    if "Electrostatics" in chapter: lab_electrostatics()
    elif "Current Electricity" in chapter: lab_current_electricity()
    elif "Magnetism" in chapter: lab_magnetism()
    elif "Induction" in chapter or "Alternating" in chapter or "EMI" in chapter: lab_ac_dc()
    elif "Waves" in chapter: lab_em_waves()
    elif "Optics" in chapter: lab_optics()
    elif "Dual Nature" in chapter or "Radiation" in chapter: lab_quantum()
    elif "Atoms" in chapter or "Nuclei" in chapter: lab_nuclear()
    elif "Electronic Devices" in chapter or "Semiconductor" in chapter: lab_semiconductor()
    elif "Communication" in chapter: lab_communication()
    elif "Gravitation" in chapter: lab_gravitation()
    else:
        render_lab_intro("⚛️ Quantum Physics Research Facility", "Master Lab Hub", LOTTIE_AI)
        st.warning("Please select a specific sector from the navigation to enter the simulation.")

def render_interactive_lab(chapter):
    try:
        from backend.memory_engine import MemoryEngine
        from utils.state import get_users, mark_dirty
        users = get_users()
        users = MemoryEngine.track_attention(st.session_state.get("username", "global_user"), users, 'lab_click')
        mark_dirty()
    except Exception:
        pass
        
    routes = {
        "Electrostatics": "electrostatics",
        "Current Electricity": "current",
        "Magnetic Effects of Current and Magnetism": "magnetism",
        "Electromagnetic Induction and Alternating Currents": "emi",
        "Electromagnetic Induction": "emi",
        "Alternating Current": "emi",
        "Electromagnetic Waves": "emwaves",
        "Ray Optics and Optical Instruments": "optics",
        "Wave Optics": "optics",
        "Dual Nature of Radiation and Matter": "dualnature",
        "Atoms and Nuclei": "atoms",
        "Atoms": "atoms",
        "Nuclei": "atoms",
        "Electronic Devices": "electronics",
        "Communication Systems": "communication",
        "Gravitation": "gravitation"
    }
    
    # Generic matching logic
    route = ""
    for k, v in routes.items():
        if k in chapter:
            route = v
            break
            
    if not route:
        if "Optics" in chapter: route = "optics"
        elif "Wave" in chapter: route = "emwaves"
        elif "Electric" in chapter: route = "current"
        elif "Magnet" in chapter: route = "magnetism"
        else: route = "electrostatics" # Fallback
    
    if route and _react_lab_frontend_available(route):
        url = f"http://127.0.0.1:3000/labs/{route}"
        st.components.v1.html(
            f'<iframe src="{url}" width="100%" height="800" style="border:none; border-radius:12px; background:#050816;"></iframe>',
            height=820
        )
    else:
        _render_native_lab_fallback(chapter)
