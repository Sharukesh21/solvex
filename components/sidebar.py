# components/sidebar.py
import streamlit as st
from utils.state import get_users
from services.gamification_service import GamificationService, RANKS
from backend.memory_engine import MemoryEngine

@st.cache_data(ttl=60)
def get_cached_projection(uname, xp, quiz_count):
    """
    Caches calculation projections to avoid heavy computations on every single rerun.
    """
    from backend.teacher_engine import TeacherBrainEngine
    users = get_users()
    return TeacherBrainEngine.calculate_marks_projection(uname, users)

def render_sidebar_nav():
    with st.sidebar:
        if not st.session_state.logged_in:
            st.markdown("<h1 style='color:var(--neon); text-align:center;'>PhysicsAI ⚛️</h1>", unsafe_allow_html=True)
            st.info("Please login to access the Command Center.")
            return

        # ── Student Profile Section ──────────────────────────────
        uname = st.session_state.username
        users = get_users()
        stats = users[uname]["stats"]
        profile = stats.setdefault("cognitive_profile", {})
        
        # Pull or initialize user mode
        saved_mode = profile.get("user_mode", "Standard Mode")
        mode_options = ["Beginner Mode", "Standard Mode", "Pro Mode"]
        mode_idx = mode_options.index(saved_mode) if saved_mode in mode_options else 1
        
        st.markdown("<div style='padding: 5px 0 10px 0;'>", unsafe_allow_html=True)
        user_mode = st.selectbox(
            "🎮 UI COMPLEXITY",
            mode_options,
            index=mode_idx,
            key="complexity_mode_selector",
            help="Beginner Mode: minimal visuals, core focus | Standard Mode: typical balance | Pro Mode: full Ebbinghaus data & deep memory engines."
        )
        st.markdown("</div>", unsafe_allow_html=True)
        
        if user_mode != saved_mode:
            profile["user_mode"] = user_mode
            users[uname]["stats"]["cognitive_profile"] = profile
            from utils.state import mark_dirty
            mark_dirty()
            st.rerun()

        curr_r, _, _ = GamificationService.get_rank_info(stats.get('xp', 0))
        
        st.markdown(f"""
        <div class='sidebar-profile' style='padding: 10px 0;'>
        <div style='font-size: 2.2rem;'>👤</div>
        <h3 style='margin:5px 0 2px 0; font-size:1.1rem;'>{uname}</h3>
        <p style='color:{RANKS[curr_r]['color']}; font-weight:800; font-size:0.72rem; margin-bottom: 5px;'>{curr_r.upper()} RANK</p>
        <div style='display:flex; justify-content:center; gap:12px; font-size:0.8rem;'>
            <span title='Streak'>🔥 {stats.get('streak', 1)}</span>
            <span title='Coins'>🪙 {stats.get('coins', 0)}</span>
        </div>
        </div>
        """, unsafe_allow_html=True)

        # ── Dynamic AI Mentor Orchestration ──
        try:
            from backend.teacher_engine import TeacherBrainEngine
            active_m, switch_reason = TeacherBrainEngine.auto_orchestrate_modes(uname, users)
            st.markdown(f"""
            <div style='background: linear-gradient(135deg, rgba(160, 107, 255, 0.08), rgba(80, 50, 150, 0.15)); border: 1px solid rgba(160, 107, 255, 0.2); padding: 12px; border-radius: 14px; margin-top: 10px; margin-bottom: 12px; box-shadow: 0 4px 15px rgba(0, 0, 0, 0.25); border-left: 3px solid #A06BFF;'>
                <div style='font-weight: 800; color: #A06BFF; text-transform: uppercase; font-size: 0.62rem; letter-spacing: 0.8px; margin-bottom: 3px; display:flex; align-items:center; gap:6px;'>
                    <span>🧠 ADAPTIVE COGNITIVE MENTOR</span>
                </div>
                <span style='color: rgba(255, 255, 255, 0.95); font-weight: 800; font-size: 0.82rem;'>{active_m} Active</span><br>
                <span style='color: rgba(255, 255, 255, 0.6); font-size: 0.65rem; font-style: italic; line-height:1.2; display:block; margin-top:3px;'>"{switch_reason}"</span>
            </div>
            """, unsafe_allow_html=True)
        except Exception:
            pass

        # Helper nav function
        def nav_item(label, view_key, icon):
            is_active = st.session_state.current_view == view_key
            if st.button(f"{icon}  {label}", key=f"nav_{view_key}", use_container_width=True, 
                         type="primary" if is_active else "secondary"):
                st.session_state.current_view = view_key
                st.rerun()

        # ── Beginner Mode: Minimal, Calm ──
        if user_mode == "Beginner Mode":
            st.markdown("<div class='sidebar-category'>Learning</div>", unsafe_allow_html=True)
            nav_item("Dashboard", "dashboard", "🏠")
            nav_item("AI Mentor", "chat", "💬")
            nav_item("Learning Hub", "learn", "📚")
            
        # ── Standard Mode: Core Focus ──
        elif user_mode == "Standard Mode":
            # Dynamic Study DNA Sidebar Card
            try:
                dna = profile.get("study_dna", "Aspiring Physicist")
                st.markdown(f"""
                <div style='background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255,255,255,0.05); padding: 10px; border-radius: 12px; font-size: 0.72rem; margin-top: 10px; margin-bottom: 12px; text-align: left; line-height: 1.3;'>
                    <span style='font-weight: 800; color: var(--neon); text-transform: uppercase; font-size: 0.62rem;'>🧬 Study DNA</span><br>
                    <span style='color: rgba(255, 255, 255, 0.75); font-style: italic;'>"{dna}"</span>
                </div>
                """, unsafe_allow_html=True)
            except Exception:
                pass
                
            st.markdown("<div class='sidebar-category'>Learning</div>", unsafe_allow_html=True)
            nav_item("Dashboard", "dashboard", "🏠")
            nav_item("AI Mentor", "chat", "💬")
            nav_item("Learning Hub", "learn", "📚")
            nav_item("Physics Lab", "lab_view", "🧪")

            st.markdown("<div class='sidebar-category'>Practice & Strategy</div>", unsafe_allow_html=True)
            nav_item("Mock Tests", "mock_test", "📝")
            nav_item("Study Planner", "planner", "📅")
            nav_item("Physics Arena", "battle", "⚔️")

            st.markdown("<div class='sidebar-category'>Mastery & Store</div>", unsafe_allow_html=True)
            nav_item("Leaderboard", "leaderboard", "🏆")
            nav_item("Reward Store", "store", "🎁")
            nav_item("Academic Analytics", "analytics", "📈")

        # ── Pro Mode: All systems online ──
        else:
            # Dynamic Study DNA Sidebar Card
            try:
                dna = profile.get("study_dna", "Aspiring Physicist")
                st.markdown(f"""
                <div style='background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255,255,255,0.06); padding: 12px; border-radius: 14px; font-size: 0.75rem; margin-top: 10px; margin-bottom: 15px; text-align: left; line-height: 1.4; border-top: 2px solid var(--neon); box-shadow: 0 4px 10px rgba(0,0,0,0.2);'>
                    <span style='font-weight: 800; color: var(--neon); text-transform: uppercase; font-size: 0.65rem; letter-spacing: 0.5px;'>🧬 Study DNA</span><br>
                    <span style='color: rgba(255, 255, 255, 0.85); font-style: italic;'>"{dna}"</span>
                </div>
                """, unsafe_allow_html=True)
            except Exception:
                pass

            # Discipline & Rank Prediction Dashboard
            try:
                xp = stats.get("xp", 0)
                quiz_count = len(stats.get("quiz_history", []))
                projections = get_cached_projection(uname, xp, quiz_count)
                
                active_m = profile.get("preferred_mentor", "Exam Coach")
                stress = profile.get("stress_level", 20)
                consistency = int(100 - stress * 0.4)
                punctuality = "95%" if stress < 40 else "80%" if stress < 70 else "65%"
                revision_count = len([r for r in profile.get("revision_tracker", []) if r["priority_score"] < 50])
                total_revs = len(profile.get("revision_tracker", [])) or 7
                rev_pct = int((revision_count / total_revs) * 100)
                
                st.markdown(f"""
                <div style='background: rgba(10, 12, 35, 0.55); border: 1px solid rgba(255, 255, 255, 0.08); padding: 14px; border-radius: 18px; font-size: 0.75rem; margin-bottom: 20px; line-height: 1.4; box-shadow: inset 0 0 10px rgba(50, 214, 255, 0.1); border-left: 3px solid var(--neon);'>
                    <div style='font-weight: 800; color: var(--neon); text-transform: uppercase; font-size: 0.68rem; letter-spacing: 0.8px; margin-bottom: 10px; display:flex; justify-content:space-between; align-items:center;'>
                        <span>🛡️ DISCIPLINE STATUS</span>
                        <span style='background:var(--neon)22; padding:2px 6px; border-radius:10px; font-size:0.58rem;'>{active_m}</span>
                    </div>
                    <div style='display:grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;'>
                        <div style='background:rgba(255,255,255,0.02); padding:6px; border-radius:8px; border:1px solid rgba(255,255,255,0.03);'>
                            <span style='color:rgba(255,255,255,0.4); font-size:0.58rem;'>CONSISTENCY</span><br>
                            <span style='font-size:0.85rem; font-weight:800; color:#00FF94;'>{consistency}%</span>
                        </div>
                        <div style='background:rgba(255,255,255,0.02); padding:6px; border-radius:8px; border:1px solid rgba(255,255,255,0.03);'>
                            <span style='color:rgba(255,255,255,0.4); font-size:0.58rem;'>PUNCTUALITY</span><br>
                            <span style='font-size:0.85rem; font-weight:800; color:#32D6FF;'>{punctuality}</span>
                        </div>
                        <div style='background:rgba(255,255,255,0.02); padding:6px; border-radius:8px; border:1px solid rgba(255,255,255,0.03);'>
                            <span style='color:rgba(255,255,255,0.4); font-size:0.58rem;'>REVISION COMP.</span><br>
                            <span style='font-size:0.85rem; font-weight:800; color:#A06BFF;'>{rev_pct}%</span>
                        </div>
                        <div style='background:rgba(255,255,255,0.02); padding:6px; border-radius:8px; border:1px solid rgba(255,255,255,0.03);'>
                            <span style='color:rgba(255,255,255,0.4); font-size:0.58rem;'>STRESS INDEX</span><br>
                            <span style='font-size:0.85rem; font-weight:800; color:#FF3131;'>{stress}/100</span>
                        </div>
                    </div>
                    <div style='font-weight: 800; color: rgba(255,255,255,0.4); text-transform: uppercase; font-size: 0.6rem; letter-spacing: 0.5px; margin-bottom: 6px;'>📈 COGNITIVE PREDICTIONS</div>
                    <div style='display:flex; justify-content:space-between; margin-bottom:4px; font-size:0.7rem;'>
                        <span>Board Exam Mark:</span>
                        <span style='font-weight:800; color:gold;'>~{projections['expected_board_score']}%</span>
                    </div>
                    <div style='display:flex; justify-content:space-between; font-size:0.7rem;'>
                        <span>JEE Percentile:</span>
                        <span style='font-weight:800; color:#FF6B6B;'>~{projections['expected_jee_percentile']} %ile</span>
                    </div>
                </div>
                """, unsafe_allow_html=True)
            except Exception:
                pass

            st.markdown("<div class='sidebar-category'>Learning</div>", unsafe_allow_html=True)
            nav_item("Dashboard", "dashboard", "🏠")
            nav_item("AI Mentor", "chat", "💬")
            nav_item("Learning Hub", "learn", "📚")
            nav_item("Physics Lab", "lab_view", "🧪")

            st.markdown("<div class='sidebar-category'>Practice & Strategy</div>", unsafe_allow_html=True)
            nav_item("Mock Tests", "mock_test", "📝")
            nav_item("Study Planner", "planner", "📅")
            nav_item("Physics Arena", "battle", "⚔️")

            st.markdown("<div class='sidebar-category'>Global Mastery</div>", unsafe_allow_html=True)
            nav_item("Leaderboard", "leaderboard", "🏆")
            nav_item("Reward Store", "store", "🎁")
            nav_item("Academic Analytics", "analytics", "📈")
            nav_item("Document Center", "export", "📂")
            nav_item("System Roadmap", "roadmap", "🌌")

        st.divider()
        if st.button("🚪 Logout", use_container_width=True):
            st.session_state.logged_in = False
            st.rerun()
