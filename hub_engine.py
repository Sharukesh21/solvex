import streamlit as st
import os
import json
import random
import time
import logging
import google.generativeai as genai
from pydantic import BaseModel, ValidationError
from backend.memory_engine import MemoryEngine
import labs_engine

from utils.state import get_users, mark_dirty
load_users = get_users
def save_users(db):
    mark_dirty()

# --- AI Response Cache (Redis Mock) ---
# In production, connect this to actual Redis
redis_ai_cache = {}

class QuizQuestion(BaseModel):
    question: str
    options: list[str]
    answer: str
    explanation: str

class SmartFormula(BaseModel):
    name: str
    latex: str
    meaning: str
    derivation: list[str]
    shortcut: str
    trap: str


@st.cache_resource(show_spinner=False)
def get_gemini_model(system_instruction=None):
    """
    Returns a cached Gemini model resource to prevent duplicate initializations
    and maintain high-speed request piping.
    """
    import google.generativeai as genai
    return genai.GenerativeModel("gemini-2.5-flash", system_instruction=system_instruction)

def load_chapters():
    if os.path.exists("data/chapters.json"):
        with open("data/chapters.json", "r", encoding="utf-8") as f: 
            return json.load(f)
    return {
        "Electrostatics": {"status": "active"},
        "Current Electricity": {"status": "locked"},
        "Magnetic Effects of Current and Magnetism": {"status": "locked"},
        "Electromagnetic Induction and Alternating Currents": {"status": "locked"},
        "Electromagnetic Waves": {"status": "locked"},
        "Optics": {"status": "locked"}
    }

def add_xp(amount):
    users = load_users(); uname = st.session_state.username
    stats = users[uname]["stats"]
    old_xp = stats.get("xp", 0)
    new_xp = old_xp + amount
    stats["xp"] = new_xp
    stats["coins"] = stats.get("coins", 0) + (amount // 2)
    stats["level"] = (new_xp // 500) + 1
    save_users(users)

def log_activity(activity):
    try:
        users = load_users(); uname = st.session_state.username
        stats = users[uname]["stats"]
        history = stats.setdefault("activity_log", [])
        history.insert(0, {"time": str(time.time()), "text": activity})
        if len(history) > 10: history.pop()
        save_users(users)
    except Exception as e:
        logging.exception(f"Failed to log activity: {activity}")

# ── Dynamic AI Generators for Real Learning Hub ─────────────────
@st.cache_data(show_spinner=False)
def generate_dynamic_note(ch_name, concept, style, username):
    try:
        prompt = f"""
        Generate premium educational study notes for the Physics concept: '{concept}' in the chapter '{ch_name}'.
        Note Style Requested: {style}
        
        Style Requirements:
        1. Beginner Mode: Use extremely simple English, zero assumptions, clear step-by-step logic, and a relatable analogy (e.g., relating static shock to a cozy sweater). Highlight basics and warn about common beginner slip-ups.
        2. Topper Mode: Deliver concise Rank-oriented insights, advanced derivations, JEE/NEET shortcut tricks, and high-level traps/edge cases.
        3. Visual Mode: Construct a conceptual roadmap/flowchart representation in markdown. Describe an interactive visual representation of field vectors or charge placements.
        4. Quick Revision Mode: Return an ultra-condensed outline of key formula lists, 2-minute memory triggers, and major pitfalls to avoid on exams.
        
        Write in clear GitHub Flavored Markdown with sleek headers.
        """
        model = get_gemini_model()
        res = model.generate_content(prompt)
        return res.text
    except Exception as e:
        return f"💡 Notes are loading for **{concept}**. Re-try in a second!"

@st.cache_data(show_spinner=False)
def generate_micro_lesson_script(concept, duration, username):
    try:
        prompt = f"""
        Create an engaging, fast-paced educational script (TikTok/Shorts style) to explain the Physics concept: '{concept}'.
        Target Duration: {duration}
        
        Format the response in these clear blocks:
        🎬 **HOOK** (3s): Start with a catchy attention-grabber.
        💡 **THE CORE IDEA** (10s-30s): Explain the physics concept clearly with zero fluff.
        🧠 **RANK TRICK**: One high-yield memory shortcut or trap warning.
        🎥 **VISUAL SUGGESTION**: What kind of interactive vectors or field animations should be shown on-screen in our WebGL engine.
        """
        model = get_gemini_model()
        res = model.generate_content(prompt)
        return res.text
    except Exception as e:
        return f"ERROR: {e}"

def generate_arena_question(concept, mode, difficulty, username):
    cache_key = f"arena_q_{concept}_{mode}_{difficulty}"
    if cache_key in redis_ai_cache:
        return redis_ai_cache[cache_key]

    try:
        prompt = f"""
        Generate one conceptual Multiple Choice Question for the Physics concept '{concept}'.
        Arena Mode: {mode} (e.g., Conceptual, Numerical, Speed, AI Duel, or Boss Battle)
        Difficulty level: {difficulty} (e.g., Easy, Medium, Hard, or JEE Advanced)
        
        IMPORTANT: Return ONLY a valid JSON string containing:
        {{
            "question": "A clear multiple-choice question",
            "options": ["A) opt1", "B) opt2", "C) opt3", "D) opt4"],
            "answer": "The exact correct option string (e.g., A) opt1)",
            "explanation": "A highly intuitive, detailed step-by-step physical explanation of the correct choice."
        }}
        """
        model = get_gemini_model()
        res = model.generate_content(prompt)
        clean_text = res.text.replace("```json", "").replace("```", "").strip()
        
        try:
            parsed_data = QuizQuestion.parse_raw(clean_text).model_dump()
        except ValidationError:
            # Auto-repair JSON fallback
            parsed_data = json.loads(clean_text)
            
        redis_ai_cache[cache_key] = parsed_data
        return parsed_data
    except Exception as e:
        # Fallback question
        return {
            "question": f"Which parameter directly scales the electrostatic intensity of {concept} under {mode} conditions?",
            "options": ["A) Spatial charge distribution density", "B) Dielectric susceptibility constant", "C) Permittivity threshold ratio", "D) Radial distance squared reciprocal"],
            "answer": "A) Spatial charge distribution density",
            "explanation": "The quantity of charge per unit area directly governs field strength vectors."
        }

def generate_smart_formula(concept):
    cache_key = f"smart_formula_{concept}"
    if cache_key in redis_ai_cache:
        return redis_ai_cache[cache_key]

    try:
        prompt = f"""
        Provide the key formulation for the concept: '{concept}'.
        IMPORTANT: Return ONLY a valid JSON string containing:
        {{
            "name": "Formula Name",
            "latex": "LaTeX format equation e.g. F = k \\\\frac{{q_1q_2}}{{r^2}}",
            "meaning": "Physical explanation of each term",
            "derivation": ["Step 1...", "Step 2..."],
            "shortcut": "High-speed mental trick",
            "trap": "Common examiner trap"
        }}
        """
        model = get_gemini_model()
        res = model.generate_content(prompt)
        clean_text = res.text.replace("```json", "").replace("```", "").strip()
        
        try:
            parsed_data = SmartFormula.parse_raw(clean_text).model_dump()
        except ValidationError:
            parsed_data = json.loads(clean_text)
            
        redis_ai_cache[cache_key] = parsed_data
        return parsed_data
    except Exception as e:
        logging.exception(f"Failed to generate smart formula for concept: {concept}")
        return {
            "name": f"{concept} Constant Ratio",
            "latex": "E = \\\\frac{{F}}{{q}}",
            "meaning": "Intensity corresponds to the electro-force per unit test charge.",
            "derivation": ["Establish test boundary", "Evaluate Coulomb interaction", "Divide by source magnitude"],
            "shortcut": "Scale directly with charge magnitude and inversely with square of radius.",
            "trap": "Never confuse electric field vectors with scalar potential values!"
        }

# ── Dynamic Chapters & Concepts Matrix ──────────────────────────
chapter_episodes = {
    "Electrostatics": [
        {"name": "Electric Charge & Properties", "desc": "Explore quantization, conservation, and basic electrostatic charge phenomena."},
        {"name": "Coulomb's Law", "desc": "Calculate mutual electrostatic force between stationary point charges."},
        {"name": "Electric Field & Lines", "desc": "Visualize forces through continuous electric fields and field line densities."},
        {"name": "Electric Potential & Dipole", "desc": "Master axial/equatorial fields, potential energy, and equipotential surfaces."},
        {"name": "Capacitors & Capacitance", "desc": "Deduce series/parallel combinations, parallel plate capacitors, and dielectric constants."},
        {"name": "Final Boss Battle", "desc": "Attempt a high-yield JEE Advanced challenge covering all Electrostatics modules."}
    ],
    "Current Electricity": [
        {"name": "Current & Drift Velocity", "desc": "Derive conventional current, average relaxations, and electronic drift velocities."},
        {"name": "Ohm's Law & Resistance", "desc": "Define resistivity, conductivity, and the influence of stretching metallic wires."},
        {"name": "Kirchhoff's Laws", "desc": "Master circuit loops and junction nodes to resolve complex electrical networks."},
        {"name": "Potentiometer & Wheatstone", "desc": "Determine unknown resistances and cell EMFs using balance configurations."},
        {"name": "Heating Effect & Power", "desc": "Analyze Joule heating dissipation rates, terminal voltage, and internal resistance."},
        {"name": "Final Boss Challenge", "desc": "Resolve high-level JEE numericals covering circuit elements."}
    ],
    "Magnetic Effects of Current and Magnetism": [
        {"name": "Biot-Savart & Ampere", "desc": "Calculate field strengths near straight wires, circular loops, and solenoids."},
        {"name": "Lorentz Force", "desc": "Evaluate vectors and trajectories of moving charges within uniform magnetic fields."},
        {"name": "Force on Conductors", "desc": "Resolve mutual attractions between parallel wires and Fleming's left-hand rule."},
        {"name": "Torque & Galvanometer", "desc": "Master magnetic dipole moments, torque on current loops, and coil sensitivity."},
        {"name": "Earth's Magnetism", "desc": "Analyze declinations, dip angles, and classifications of magnetic materials."},
        {"name": "Final Boss Battle", "desc": "Conquer a high-intensity JEE challenge covering electromagnetic forces."}
    ],
    "Electromagnetic Induction and Alternating Currents": [
        {"name": "Faraday & Lenz Laws", "desc": "Understand magnetic flux changes, induced EMF, and Lenz's conservation of energy."},
        {"name": "Motional EMF & Inductance", "desc": "Derive self-induction, mutual induction, and motional conductor voltages."},
        {"name": "AC Generator & RMS", "desc": "Evaluate sinusoidal alternating voltage, peak values, and root mean squares."},
        {"name": "LCR Series Circuit", "desc": "Resolve inductive and capacitive reactances, impedance vectors, and phase differences."},
        {"name": "Resonance & Transformers", "desc": "Master resonant frequencies, stepping up/down voltage, and power factor dissipation."},
        {"name": "Final Boss Challenge", "desc": "Attempt extreme JEE numericals on AC networks and mutual inducements."}
    ],
    "Electromagnetic Waves": [
        {"name": "Maxwell's Equations", "desc": "Analyze displacement current, Gauss's laws, and Maxwell's electromagnetic unification."},
        {"name": "Propagation & Nature", "desc": "Understand the transverse oscillation of electric and magnetic fields."},
        {"name": "Speed & Wave Energy", "desc": "Evaluate speeds of propagation in vacuums and mediums using dielectric values."},
        {"name": "EM Spectrum Overview", "desc": "Categorize radio waves, infrared, visible, ultraviolet, X-rays, and gamma rays."},
        {"name": "High-Yield Applications", "desc": "Deduce practical uses, frequency limits, and exam traps for different EM spectrum zones."},
        {"name": "Final Boss Exam", "desc": "Complete the final assessment covering all electromagnetic wave equations."}
    ],
    "Optics": [
        {"name": "Mirrors & Reflection", "desc": "Apply mirror formulas, Cartesian sign conventions, and focal magnification."},
        {"name": "Refraction & TIR", "desc": "Analyze Snell's law, refractive indices, and total internal reflection critical angles."},
        {"name": "Lenses & Instruments", "desc": "Master lens maker's equations, combination of powers, microscopes, and telescopes."},
        {"name": "YDSE Interference", "desc": "Derive Young's double-slit fringe widths, coherent sources, and path differences."},
        {"name": "Diffraction & Polarization", "desc": "Master single-slit minima, Brewster's laws, and polarized light filters."},
        {"name": "Final Boss Challenge", "desc": "Conquer a master JEE level Optics assessment covering ray and wave optics."}
    ]
}


def _render_smart_notes_tab(active_concept, ch_name, stats, uname, users, completed_topics, active_ep):
    st.markdown("### 📚 Smart Notes Engine")
    
    # Difficulty adaptation checking
    stress = stats.get("cognitive_profile", {}).get("stress_level", 20)
    confidence = stats.get("cognitive_profile", {}).get("confidence_score", 70)
    active_mode = stats.get("cognitive_profile", {}).get("active_mode", "Standard")
    current_r, _, _ = MemoryEngine.get_rank_info(stats.get("xp", 0)) if hasattr(MemoryEngine, "get_rank_info") else ("Beginner", None, 0)
    
    # Auto-Adapt notes difficulty
    default_style = "Beginner Mode"
    if active_mode == "Confidence Rebuild" or stress > 55 or confidence < 65:
        default_style = "Beginner Mode"
        st.info("🛡️ **Cognitive Adaptor Active:** Memory engine detected high challenge/stress. Notes default to **Beginner Mode** with simple explanations and sweater analogies!")
    elif current_r in ["Master", "Legend"] and stress < 30:
        default_style = "Topper Mode"
        st.success("🏆 **Cognitive Adaptor Active:** Notes default to **Topper Mode** with JEE rank insights!")
    else:
        default_style = "Visual Mode"
        
    note_style = st.radio("Choose Notes Style:", ["Beginner Mode", "Topper Mode", "Visual Mode", "Quick Revision Mode"], index=["Beginner Mode", "Topper Mode", "Visual Mode", "Quick Revision Mode"].index(default_style), horizontal=True)
    
    with st.spinner("Generating dynamic notes in the requested format..."):
        note_content = generate_dynamic_note(ch_name, active_concept, note_style, uname)
        st.markdown(f"<div class='glass-card' style='padding: 2rem; border-top: 1px solid var(--neon)33;'>{note_content}</div>", unsafe_allow_html=True)
        
    if st.checkbox(f"✅ Mark '{active_concept}' as Mastered", key=f"mark_mastered_{active_ep}"):
        if active_concept not in completed_topics:
            completed_topics.append(active_concept)
            stats["completed_topics"][ch_name] = completed_topics
            save_users(users)
            add_xp(100)
            st.toast("🎉 Mastery Unlocked! +100 XP", icon="🧠")
            time.sleep(1)
            st.rerun()
# ── TAB 2: AI Micro Lessons ──────────────────────────────────

def _render_micro_lessons_tab(active_concept, uname):
    st.markdown("### 🎥 AI Micro Lessons")
    
    # 1. Fetch / Generate Script first to ensure variables are defined
    duration_opt = st.selectbox("Select Lesson Duration:", ["15 seconds", "30 seconds", "60 seconds"], index=1)
    script_key = f"micro_script_{active_concept}_{duration_opt}"
    
    if script_key not in st.session_state:
        with st.spinner("🤖 AI is writing your script..."):
            res = generate_micro_lesson_script(active_concept, duration_opt, uname)
            if res.startswith("ERROR:"):
                st.error(f"⚠️ Gemini API Request failed: {res[6:]}")
                st.info("💡 Using high-fidelity local simulation fallback script...")
                st.session_state[script_key] = f"""🎬 **HOOK** (3s):
r wondered why static shock feels like a sudden electric strike? Let's master {active_concept} in just {duration_opt}!"
THE CORE IDEA** (20s):
trostatic fields describe the force experienced per unit test charge in space. As you move farther from a point charge, the field strength scales down quadratically!
RANK TRICK**:
ys recall that electric fields are vector quantities while potential is scalar. Never add field directions like plain numbers on your JEE sheets!
VISUAL SUGGESTION**:
er radiating positive charge vectors with interactive spatial field decay colors on-screen in our WebGL engine."""
            else:
                st.session_state[script_key] = res
    
    script = st.session_state[script_key]
    
    # Extract Hook for live TikTok Captions
    import re
    hook_match = re.search(r"🎬 \*\*HOOK\*\*.*?\n(.*?)(?=\n\n|\n💡|\Z)", script, re.DOTALL | re.IGNORECASE)
    hook_text = hook_match.group(1).strip() if hook_match else f"Let's master {active_concept} in {duration_opt}!"
    hook_text = re.sub(r"\*\*|\*", "", hook_text)
    
    c_les1, c_les2 = st.columns([1, 2])
    
    with c_les1:
        st.markdown(f"""
        <div class='tiktok-container'>
            <div style='padding:1.2rem; display:flex; justify-content:space-between; align-items:center; background:rgba(0,0,0,0.4); border-bottom:1px solid rgba(255,255,255,0.05);'>
                <span style='color:var(--neon); font-size:0.75rem; font-weight:800; letter-spacing:1px;'>AI SHORTS • LIVE</span>
                <span style='background:#FF3131; color:white; font-size:0.6rem; padding:2px 6px; border-radius:4px; font-weight:800;'>1080P</span>
            </div>
            <div style='display:flex; justify-content:center; align-items:center; flex-grow:1; flex-direction:column;'>
                <div class='equalizer-container'>
                    <div class='eq-bar eq-bar-1'></div>
                    <div class='eq-bar eq-bar-2'></div>
                    <div class='eq-bar eq-bar-3'></div>
                    <div class='eq-bar eq-bar-4'></div>
                    <div class='eq-bar eq-bar-5'></div>
                </div>
                <span style='color:rgba(255,255,255,0.6); font-size:0.8rem; font-style:italic;'>Voice Narration Synthesized...</span>
            </div>
            <div style='padding:1.2rem;'>
                <div class='tiktok-captions'>
                    🔊 "{hook_text}"
                </div>
            </div>
        </div>
        """, unsafe_allow_html=True)
        
    with c_les2:
        col_regen, col_play = st.columns(2)
        with col_regen:
            if st.button("🔄 Regenerate Script", use_container_width=True):
                if script_key in st.session_state:
                    del st.session_state[script_key]
                audio_bytes_key = f"audio_bytes_{active_concept}_{duration_opt}"
                if audio_bytes_key in st.session_state:
                    del st.session_state[audio_bytes_key]
                generate_micro_lesson_script.clear()
                st.rerun()
        
        audio_bytes_key = f"audio_bytes_{active_concept}_{duration_opt}"
        
        with col_play:
            if st.button("🔊 Play Voice Narration", use_container_width=True):
                with st.spinner("🔊 Synthesizing live voice lesson..."):
                    try:
                        from gtts import gTTS
                        import io
                        import re
                        
                        # Clean script text to be spoken naturally
                        clean_text = re.sub(r"\*\*|\*", "", script)
                        clean_text = clean_text.replace("🎬 HOOK", "Hook:").replace("💡 THE CORE IDEA", "The core idea:").replace("🧠 RANK TRICK", "Rank trick:").replace("🎥 VISUAL SUGGESTION", "Visual suggestion:")
                        
                        tts = gTTS(text=clean_text[:1000], lang="en", slow=False)
                        fp = io.BytesIO()
                        tts.write_to_fp(fp)
                        st.session_state[audio_bytes_key] = fp.getvalue()
                        st.toast("Voice synthesized! Playing now...", icon="🎵")
                        st.rerun()
                    except Exception as e:
                        logging.exception("Voice synthesis failed in hub_engine script narration")
                        st.error(f"❌ Voice synthesis failed: {e}")
        
        st.markdown(f"""
        <div class='glass-card' style='padding:1.5rem; border-top: 2px solid var(--neon);'>
            <h4 style='margin-top:0; color:var(--neon);'>🎙️ AI Script Teleprompter</h4>
            <p style='color:var(--t2); font-size:0.8rem; margin-bottom:1rem;'>
                Here's your {duration_opt} TikTok/Shorts script on <b style='color:white;'>{active_concept}</b>!
            </p>
        </div>
        """, unsafe_allow_html=True)
        
        st.markdown(script)
        
        if audio_bytes_key in st.session_state:
            st.markdown("<br><b style='color:var(--neon);'>🎵 Voice Narration Player:</b>", unsafe_allow_html=True)
            st.audio(st.session_state[audio_bytes_key], format="audio/mp3", autoplay=True)
# ── TAB 3: Smart Formula Hub ─────────────────────────────────

def _render_formula_hub_tab(active_concept):
    st.markdown("### 📐 Smart Formula Hub")
    with st.spinner("Deriving math equations..."):
        formula_data = generate_smart_formula(active_concept)
        st.markdown(f"""
        <div class='formula-card'>
            <h2>⚡ {formula_data.get('name', 'Concept Formula')}</h2>
            <div style='text-align:center; padding:1.5rem 0;'>
        """, unsafe_allow_html=True)
        st.latex(formula_data.get("latex", "F = k"))
        st.markdown(f"""
            </div>
            <div style='border-top:1px solid rgba(255,255,255,0.08); padding-top:1rem; margin-top:1rem;'>
                <b>📖 Meaning:</b> {formula_data.get('meaning', 'Physical constant relations')}<br><br>
                <b>🧠 Shortcut Trick:</b> <span style='color:#00FF94;'>{formula_data.get('shortcut', 'Boundary scaling holds proportional.')}</span><br><br>
                <b>⚠️ Examiner Trap:</b> <span style='color:#FF3131;'>{formula_data.get('trap', 'Never confuse vector forces with scalar potentials!')}</span>
            </div>
        </div>
        """, unsafe_allow_html=True)
        
        with st.expander("📘 Derivation Logic Steps"):
            for step in formula_data.get("derivation", []):
                st.markdown(f"- ✅ {step}")
# ── TAB 4: Practice Arena ────────────────────────────────────

def _render_practice_arena_tab(active_concept, ch_name, stats, uname, users):
    st.markdown("### ⚔️ Practice Arena")
    practice_mode = st.radio("Select Practice Arena Mode:", ["Conceptual", "Numerical", "Speed Mode", "AI Duel", "Boss Battle"], horizontal=True)
    
    acc_score = stats.get("cognitive_profile", {}).get("confidence_score", 70)
    if acc_score > 80: difficulty_level = "JEE Advanced"
    elif acc_score > 60: difficulty_level = "Hard"
    else: difficulty_level = "Medium"
    
    st.write(f"🎮 **Mode:** {practice_mode} | ⚙️ **AI Target Difficulty:** {difficulty_level}")
    
    q_key = f"arena_q_{active_concept}_{practice_mode}"
    if q_key not in st.session_state:
        with st.spinner("AI Mentor is creating your challenge question..."):
            st.session_state[q_key] = generate_arena_question(active_concept, practice_mode, difficulty_level, uname)
            st.session_state[f"ans_submitted_{q_key}"] = False
            st.session_state[f"start_time_{q_key}"] = time.time()
    
    q_data = st.session_state[q_key]
    st.markdown(f"<div class='glass-card' style='padding: 1.5rem;'><h4>{q_data['question']}</h4></div>", unsafe_allow_html=True)
    
    ans_choice = st.radio("Choose the correct option:", q_data["options"], key=f"radio_{q_key}")
    
    st.markdown("<div style='margin-top: 15px; margin-bottom: 15px;'>", unsafe_allow_html=True)
    confidence = st.slider("How confident are you in this answer?", 0, 100, 50, key=f"conf_slider_{q_key}", help="High confidence correct = Mastery | High confidence incorrect = Misconception")
    st.markdown("</div>", unsafe_allow_html=True)
    
    c_ans1, c_ans2 = st.columns(2)
    with c_ans1:
        submit_disabled = st.session_state.get(f"ans_submitted_{q_key}", False)
        if st.button("Submit Response", use_container_width=True, disabled=submit_disabled):
            st.session_state[f"ans_submitted_{q_key}"] = True
            is_correct = (ans_choice == q_data["answer"])
            
            # Calculate duration
            start_time = st.session_state.get(f"start_time_{q_key}", time.time())
            duration = int(time.time() - start_time)
            
            # Log to MemoryEngine
            users = load_users()
            users = MemoryEngine.log_solving_speed(
                username=st.session_state.username,
                users_db=users,
                topic=ch_name,
                seconds_taken=duration,
                is_correct=is_correct,
                question_difficulty=difficulty_level,
                confidence=confidence
            )
            save_users(users)
            
            if is_correct:
                st.balloons()
                st.success(f"🎯 Correct! Solved in {duration} seconds. You earned +40 XP.")
                add_xp(40)
            else:
                st.error(f"❌ Incorrect. Solved in {duration} seconds. Let's study the explanation below.")
    with c_ans2:
        if st.button("🔄 Request Next Challenge", use_container_width=True):
            if q_key in st.session_state: del st.session_state[q_key]
            if f"start_time_{q_key}" in st.session_state: del st.session_state[f"start_time_{q_key}"]
            st.rerun()
    
    if st.session_state[f"ans_submitted_{q_key}"]:
        st.markdown(f"""
        <div style='background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); padding:1.2rem; border-radius:14px; margin-top:1.5rem; border-left:3px solid var(--neon);'>
            <b>💡 Detailed Explanation:</b><br>{q_data['explanation']}
        </div>
        """, unsafe_allow_html=True)
# ── TAB 5: AI Revision Zone ──────────────────────────────────

def _render_revision_zone_tab(active_concept, ch_data, users):
    st.markdown("### 🧠 AI Revision Zone")
    st.markdown("<div class='glass-card'>", unsafe_allow_html=True)
    st.markdown("<h4>⚡ Spaced Repetition Spaced Cards</h4>", unsafe_allow_html=True)
    
    flashcards = ch_data.get("flashcards", [])
    if flashcards:
        f_idx = st.session_state.setdefault(f"rev_card_idx_{active_concept}", 0) % len(flashcards)
        card = flashcards[f_idx]
        c_side = st.session_state.setdefault(f"rev_card_side_{active_concept}", "front")
        
        if c_side == "front":
            st.markdown(f"<div style='background:rgba(255,255,255,0.03); padding:2rem; border-radius:12px; text-align:center; border:1px dashed var(--neon); min-height:120px; display:flex; align-items:center; justify-content:center;'><h3>{card['front']}</h3></div>", unsafe_allow_html=True)
        else:
            st.markdown(f"<div style='background:rgba(0,255,148,0.05); padding:2rem; border-radius:12px; text-align:center; border:1px solid #00FF94; min-height:120px; display:flex; align-items:center; justify-content:center;'><h4>{card['back']}</h4></div>", unsafe_allow_html=True)
        
        c_fc1, c_fc2 = st.columns(2)
        if c_fc1.button("🔄 Flip Card", use_container_width=True):
            st.session_state[f"rev_card_side_{active_concept}"] = "back" if c_side == "front" else "front"
            st.rerun()
        if c_fc2.button("➡️ Next Flashcard", use_container_width=True):
            st.session_state[f"rev_card_idx_{active_concept}"] += 1
            st.session_state[f"rev_card_side_{active_concept}"] = "front"
            st.rerun()
    else:
        st.info("Flashcards are being calculated for this concept node...")
    
    st.markdown("</div>", unsafe_allow_html=True)
    
    if st.button("Mark as Active Spaced Revision Done", use_container_width=True):
        users = load_users()
        users = MemoryEngine.log_revision(uname, users, ch_name)
        save_users(users)
        add_xp(25)
        st.toast("🎯 Spaced Repetition queue updated! +25 XP", icon="🧠")
# ── TAB 6: Visual Simulation (WebGL Lab) ─────────────────────

def _render_visual_simulation_tab(active_concept):
    st.markdown("### 🔬 WebGL Cinematic Laboratory")
    st.markdown("<div class='glass-card' style='padding:0;'>", unsafe_allow_html=True)
    labs_engine.render_interactive_lab(ch_name)
    st.markdown("</div>", unsafe_allow_html=True)
st.markdown("</div>", unsafe_allow_html=True)

def render_learning_hub():
    # ── Inject Netflix Luxury CSS ───────────────────────────────
    st.markdown("""
    <style>
        .netflix-banner {
            background: linear-gradient(135deg, rgba(15, 17, 45, 0.9) 0%, rgba(30, 20, 70, 0.9) 100%);
            border: 1px solid rgba(157, 80, 255, 0.3);
            border-radius: 24px;
            padding: 2.5rem;
            position: relative;
            overflow: hidden;
            box-shadow: 0 15px 35px rgba(157, 80, 255, 0.15);
            margin-bottom: 2rem;
            animation: pageFade 0.5s ease-out;
        }
        .netflix-badge {
            background: linear-gradient(90deg, #FF3131, #A06BFF);
            color: white;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 1px;
            text-transform: uppercase;
            display: inline-block;
            margin-bottom: 0.8rem;
        }
        .concept-graph-container {
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 20px;
            padding: 1.5rem;
            margin-bottom: 2.5rem;
        }
        .concept-node-card {
            background: rgba(10, 12, 35, 0.8);
            border: 2px solid rgba(255, 255, 255, 0.08);
            border-radius: 16px;
            padding: 1rem;
            min-width: 140px;
            text-align: center;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
        }
        .node-mastered {
            border-color: #00FF94 !important;
            box-shadow: 0 0 15px rgba(0, 255, 148, 0.2);
        }
        .node-revision {
            border-color: #FFD700 !important;
            box-shadow: 0 0 15px rgba(255, 215, 0, 0.2);
        }
        .node-weak {
            border-color: #FF3131 !important;
            box-shadow: 0 0 15px rgba(255, 49, 49, 0.2);
        }
        .node-locked {
            border-color: rgba(255, 255, 255, 0.05) !important;
            background: rgba(255, 255, 255, 0.01) !important;
            opacity: 0.5;
        }
        .tiktok-container {
            width: 100%;
            max-width: 320px;
            height: 500px;
            border-radius: 28px;
            border: 4px solid #1e1e2d;
            background: linear-gradient(180deg, #000 0%, #151522 100%);
            box-shadow: 0 15px 40px rgba(0,0,0,0.8);
            position: relative;
            overflow: hidden;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        .tiktok-captions {
            background: rgba(0, 0, 0, 0.6);
            border-radius: 12px;
            padding: 10px;
            color: white;
            font-size: 0.82rem;
            text-align: center;
            margin-bottom: 2rem;
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .equalizer-container {
            display: flex;
            justify-content: center;
            align-items: flex-end;
            height: 40px;
            gap: 4px;
            margin: 1rem 0;
        }
        .eq-bar {
            width: 4px;
            background: #A06BFF;
            border-radius: 2px;
            animation: bounceEq 1s ease-in-out infinite alternate;
        }
        .eq-bar-1 { height: 10px; animation-delay: 0.1s; }
        .eq-bar-2 { height: 30px; animation-delay: 0.3s; }
        .eq-bar-3 { height: 15px; animation-delay: 0.5s; }
        .eq-bar-4 { height: 35px; animation-delay: 0.2s; }
        .eq-bar-5 { height: 20px; animation-delay: 0.4s; }
        
        @keyframes bounceEq {
            0% { transform: scaleY(0.3); }
            100% { transform: scaleY(1.1); }
        }
    </style>
    """, unsafe_allow_html=True)

    # ── Database & State Setup ──────────────────────────────────
    uname = st.session_state.username
    users = load_users()
    stats = users[uname]["stats"]
    
    # Active Chapter selection
    chapters = load_chapters(); ch_names = list(chapters.keys())
    
    st.markdown("<div class='netflix-banner'>", unsafe_allow_html=True)
    st.markdown("<span class='netflix-badge'>⚡ AI Learning Journey</span>", unsafe_allow_html=True)
    
    c_sel1, c_sel2 = st.columns([3, 1])
    with c_sel1:
        ch_name = st.selectbox("Select Chapter:", ch_names, index=ch_names.index(st.session_state.selected_chapter), label_visibility="collapsed")
    
    if st.session_state.selected_chapter != ch_name:
        st.session_state.selected_chapter = ch_name
        users = load_users(); users[uname]["stats"]["last_visited_chapter"] = ch_name
        save_users(users); log_activity(f"Started studying {ch_name}")
        st.session_state.active_episode = 0
        st.rerun()

    ch_data = chapters[ch_name]
    episodes = chapter_episodes.get(ch_name, [
        {"name": f"Module {i+1}: Foundations", "desc": f"Master the fundamental equations of {ch_name}."} for i in range(5)
    ] + [{"name": "Final Boss Challenge", "desc": f"Showcase complete mastery in {ch_name}."}])
    
    completed_topics = stats.setdefault("completed_topics", {}).setdefault(ch_name, [])
    completed_count = len([ep for ep in episodes if ep["name"] in completed_topics])
    completion_pct = int((completed_count / 6) * 100)

    # Netflix Telemetry Header
    st.markdown(f"""
        <h1 style='color: white; margin: 0.5rem 0; font-family: Plus Jakarta Sans; font-weight: 800; letter-spacing: -0.5px;'>{ch_name.upper()} JOURNEY</h1>
        <div style='display: flex; align-items: center; gap: 15px; margin-top: 0.8rem; margin-bottom: 1rem;'>
            <div style='flex-grow: 1; background: rgba(255,255,255,0.08); height: 10px; border-radius: 5px; overflow: hidden;'>
                <div style='background: linear-gradient(90deg, #00FF94, #A06BFF); width: {completion_pct}%; height: 100%;'></div>
            </div>
            <span style='color: #00FF94; font-weight: 800; font-size: 0.9rem;'>{completion_pct}% COMPLETED</span>
        </div>
    """, unsafe_allow_html=True)
    
    c_rec1, c_rec2, c_rec3 = st.columns(3)
    with c_rec1:
        st.markdown(f"<div style='background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); padding:10px 15px; border-radius:12px; border-left:3px solid #32D6FF;'><b>Recommended Next</b><br><span style='font-size:0.8rem; color:var(--t2);'>→ {episodes[min(completed_count, 5)]['name']}</span></div>", unsafe_allow_html=True)
    with c_rec2:
        st.markdown(f"<div style='background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); padding:10px 15px; border-radius:12px; border-left:3px solid #FF3131;'><b>Weak Area Detected</b><br><span style='font-size:0.8rem; color:var(--t2);'>⚡ {ch_name} Numericals</span></div>", unsafe_allow_html=True)
    with c_rec3:
        st.markdown(f"<div style='background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); padding:10px 15px; border-radius:12px; border-left:3px solid #FFD700;'><b>Tonight's AI Revision</b><br><span style='font-size:0.8rem; color:var(--t2);'>📚 {episodes[0]['name']} (5 mins)</span></div>", unsafe_allow_html=True)
    
    st.markdown("</div>", unsafe_allow_html=True)

    # ── Concept Dependency Graph System (Forgetting AI Powered) ──
    st.markdown("### 🧠 Knowledge Dependency Map")
    st.markdown("<div class='concept-graph-container'>", unsafe_allow_html=True)
    
    node_cols = st.columns(6)
    active_ep = st.session_state.setdefault("active_episode", 0)
    
    # Fetch Forgetting AI Retention Data
    tracker = stats.get("cognitive_profile", {}).get("revision_tracker", [])
    ch_retention = 100
    for r in tracker:
        if r.get("chapter") == ch_name:
            ch_retention = r.get("retention_score", 100)
            break
            
    for idx, ep in enumerate(episodes):
        with node_cols[idx]:
            name = ep["name"]
            is_completed = name in completed_topics
            
            # Prerequisite Locking
            active_mode = stats.get("cognitive_profile", {}).get("active_mode", "Standard")
            is_locked = False
            if idx > 0 and active_mode != "Pre-Exam Emergency":
                prev_ep_name = episodes[idx-1]["name"]
                if prev_ep_name not in completed_topics:
                    is_locked = True
            
            node_opacity = 1.0
            
            # Node styling classes with Forgetting AI integration
            if is_locked:
                status_class = "node-locked"
                status_badge = "🔒 Locked"
                glow_color = "rgba(255,255,255,0.02)"
                node_opacity = 0.5
            elif is_completed:
                if ch_retention < 40:
                    status_class = "node-weak"
                    status_badge = f"⚠️ Forgotten ({ch_retention}%)"
                    glow_color = "#FF3131"
                    node_opacity = max(0.4, ch_retention / 100.0)
                elif ch_retention < 75:
                    status_class = "node-revision"
                    status_badge = f"⚡ Decaying ({ch_retention}%)"
                    glow_color = "#FFD700"
                    node_opacity = max(0.6, ch_retention / 100.0)
                else:
                    status_class = "node-mastered"
                    status_badge = f"✅ Retained ({ch_retention}%)"
                    glow_color = "#00FF94"
            elif stats.get("cognitive_profile", {}).get("stress_level", 20) > 55:
                status_class = "node-weak"
                status_badge = "🚨 Weak"
                glow_color = "#FF3131"
            else:
                status_class = "node-revision"
                status_badge = "⚡ Active"
                glow_color = "#FFD700"
            
            active_style = f"border: 2px solid var(--neon) !important; background: rgba(157, 80, 255, 0.12); opacity: {node_opacity};" if idx == active_ep else f"opacity: {node_opacity};"
            
            if is_locked:
                st.markdown(f"""
                <div class='concept-node-card {status_class}' style='{active_style}'>
                    <span style='font-size: 0.65rem; color: #888; font-weight: 800;'>EPISODE 0{idx+1}</span><br>
                    <span style='font-size: 0.85rem; font-weight: 700; color: #555;'>{name}</span><br>
                    <span style='font-size: 0.65rem; color: #444; background: rgba(255,255,255,0.02); padding: 2px 6px; border-radius: 8px; margin-top: 5px; display: inline-block;'>{status_badge}</span>
                </div>
                """, unsafe_allow_html=True)
            else:
                if st.button(f"🎬 Select Ep 0{idx+1}", key=f"node_sel_{idx}", use_container_width=True):
                    st.session_state.active_episode = idx
                    st.rerun()
                
                st.markdown(f"""
                <div class='concept-node-card {status_class}' style='margin-top: -10px; pointer-events: none; {active_style}'>
                    <span style='font-size: 0.65rem; color: {glow_color}; font-weight: 800;'>EPISODE 0{idx+1}</span><br>
                    <span style='font-size: 0.85rem; font-weight: 700; color: white;'>{name}</span><br>
                    <span style='font-size: 0.65rem; color: #0A0B1E; background: {glow_color}; padding: 2px 6px; border-radius: 8px; margin-top: 5px; display: inline-block; font-weight: 800;'>{status_badge}</span>
                </div>
                """, unsafe_allow_html=True)

    st.markdown("</div>", unsafe_allow_html=True)

    # ── Episode Workspace Dashboard ──────────────────────────────
    active_concept = episodes[active_ep]["name"]
    active_desc = episodes[active_ep]["desc"]
    
    st.markdown(f"""
    <div style='background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 20px; padding: 2rem; margin-top: 2rem;'>
        <div style='display: flex; justify-content: space-between; align-items: center;'>
            <h2 style='margin: 0; color: var(--neon); font-family: Plus Jakarta Sans; font-weight: 800;'>🎬 EPISODE 0{active_ep+1}: {active_concept.upper()}</h2>
            <span style='background: rgba(255,255,255,0.05); color: var(--t2); padding: 4px 12px; border-radius: 12px; font-size: 0.8rem; font-weight: 600;'>⏱️ 15 mins</span>
        </div>
        <p style='color: var(--t2); font-size: 0.95rem; margin-top: 0.5rem;'>{active_desc}</p>
    """, unsafe_allow_html=True)

    # AI Mentor Speech
    mentor_name = st.session_state.personality
    st.markdown(f"""
        <div style='display: flex; gap: 15px; background: rgba(157, 80, 255, 0.05); border: 1px solid rgba(157, 80, 255, 0.15); padding: 1.2rem; border-radius: 18px; margin: 1.5rem 0;'>
            <div style='font-size: 2.5rem; display: flex; align-items: center;'>🤖</div>
            <div>
                <span style='font-weight: 800; color: var(--neon); font-size: 0.8rem; text-transform: uppercase;'>AI MENTOR • {mentor_name.upper()}</span><br>
                <span style='font-style: italic; color: rgba(255,255,255,0.9); font-size: 0.92rem;'>
                    "Welcome! Tonight we will completely master the key secrets of {active_concept}. Ready to ascend?"
                </span>
            </div>
        </div>
    """, unsafe_allow_html=True)

    ep_tabs = st.tabs(["📚 Smart Notes", "🎥 AI Micro Lessons", "📐 Formula Hub", "⚔️ Practice Arena", "🧠 AI Revision", "🔬 Visual Simulation"])
    with ep_tabs[0]:
        _render_smart_notes_tab(active_concept, ch_name, stats, uname, users, completed_topics, active_ep)
    with ep_tabs[1]:
        _render_micro_lessons_tab(active_concept, uname)
    with ep_tabs[2]:
        _render_formula_hub_tab(active_concept)
    with ep_tabs[3]:
        _render_practice_arena_tab(active_concept, ch_name, stats, uname, users)
    with ep_tabs[4]:
        _render_revision_zone_tab(active_concept, ch_data, users)
    with ep_tabs[5]:
        _render_visual_simulation_tab(active_concept)

if __name__ == "__main__":
    st.set_page_config(page_title="PhysicsAI Hub", page_icon="⚡", layout="wide", initial_sidebar_state="collapsed")
    
    if "username" not in st.session_state:
        st.session_state.username = "test_user"
    if "personality" not in st.session_state:
        st.session_state.personality = "Gojo Satoru"
    if "selected_chapter" not in st.session_state:
        st.session_state.selected_chapter = "Electrostatics"
        
    try:
        from utils.state import get_users, mark_dirty
        users = get_users()
        if "test_user" not in users:
            users["test_user"] = {"stats": {"xp": 0, "completed_topics": {}}}
            mark_dirty()
    except Exception as e:
        pass
        
    render_learning_hub()
