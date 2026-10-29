import streamlit as st
import time
from datetime import datetime
import requests
from utils.state import get_users, mark_dirty
from utils.security import verify_password, hash_pw, create_session_token

load_users = get_users
save_users = lambda users: mark_dirty()

def render_login_page():
    st.markdown("""
    <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;600;800&display=swap');

    .stApp {
        background: radial-gradient(ellipse at 50% 40%, #1A123D 0%, #0D0B1A 50%, #070711 100%) !important;
        font-family: 'Plus Jakarta Sans', sans-serif !important;
    }
    [data-testid="stSidebar"] { display: none !important; }
    header[data-testid="stHeader"] { display: none !important; }
    .block-container { max-width: 900px !important; padding-top: 10vh !important; }

    /* ── Style the LEFT Streamlit column as brand panel ── */
    div[data-testid="stColumn"]:first-child > div[data-testid="stVerticalBlockBorderWrapper"] {
        background: linear-gradient(160deg, rgba(157,80,255,0.08) 0%, rgba(10,11,30,0.85) 100%);
        border: 1px solid rgba(255,255,255,0.07);
        border-radius: 28px 0 0 28px;
        padding: 2.5rem 2rem;
        min-height: 480px;
        position: relative; overflow: hidden;
    }
    div[data-testid="stColumn"]:first-child > div[data-testid="stVerticalBlockBorderWrapper"]::before {
        content: '';
        position: absolute; top: 0; left: 0; width: 100%; height: 100%;
        background-image:
            linear-gradient(rgba(157,80,255,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(157,80,255,0.05) 1px, transparent 1px);
        background-size: 28px 28px;
        pointer-events: none;
    }

    /* ── Style the RIGHT Streamlit column as form panel ── */
    div[data-testid="stColumn"]:last-child > div[data-testid="stVerticalBlockBorderWrapper"] {
        background: rgba(8,8,18,0.75);
        backdrop-filter: blur(30px);
        border: 1px solid rgba(255,255,255,0.07);
        border-left: none;
        border-radius: 0 28px 28px 0;
        padding: 2.5rem 2rem;
        min-height: 480px;
    }

    /* Streamlit form overrides */
    div[data-testid="stForm"] {
        background: transparent !important;
        border: none !important; padding: 0 !important;
    }
    div[data-testid="stTextInput"] label {
        font-size: 0.7rem !important; font-weight: 700 !important;
        letter-spacing: 1.2px !important; color: rgba(255,255,255,0.4) !important;
        text-transform: uppercase !important;
        font-family: 'Plus Jakarta Sans', sans-serif !important;
    }
    div[data-testid="stTextInput"] input {
        background: rgba(255,255,255,0.04) !important;
        border: 1px solid rgba(255,255,255,0.09) !important;
        border-radius: 10px !important;
        color: rgba(255,255,255,0.85) !important;
        padding: 12px 14px !important;
        font-size: 0.88rem !important;
        font-family: 'Plus Jakarta Sans', sans-serif !important;
    }
    div[data-testid="stTextInput"] input:focus {
        border-color: rgba(157,80,255,0.45) !important;
        box-shadow: 0 0 12px rgba(157,80,255,0.12) !important;
    }
    div[data-testid="stFormSubmitButton"] button {
        background: linear-gradient(135deg, #9D50FF 0%, #6E40FF 100%) !important;
        color: white !important;
        border: none !important;
        border-radius: 12px !important;
        padding: 14px 0 !important;
        font-weight: 700 !important;
        font-size: 0.92rem !important;
        font-family: 'Plus Jakarta Sans', sans-serif !important;
        letter-spacing: 0.5px !important;
        box-shadow: 0 8px 25px rgba(157,80,255,0.35) !important;
        margin-top: 0.5rem !important;
    }
    div[data-testid="stFormSubmitButton"] button:hover {
        transform: translateY(-1px) !important;
        box-shadow: 0 12px 35px rgba(157,80,255,0.5) !important;
    }

    /* Ambient glow */
    .login-glow {
        position: fixed; top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        width: 700px; height: 500px;
        background: radial-gradient(circle, rgba(157,80,255,0.12) 0%, transparent 70%);
        pointer-events: none; z-index: 0;
    }

    /* Tab styling for login */
    .stTabs [data-baseweb="tab-list"] {
        gap: 0px;
        background: transparent;
        border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .stTabs [data-baseweb="tab"] {
        background: transparent !important;
        color: rgba(255,255,255,0.4) !important;
        font-family: 'Plus Jakarta Sans', sans-serif !important;
        font-weight: 600 !important;
        font-size: 0.85rem !important;
        padding: 10px 20px !important;
        border: none !important;
    }
    .stTabs [aria-selected="true"] {
        color: white !important;
        border-bottom: 2px solid #9D50FF !important;
    }
    .stTabs [data-baseweb="tab-highlight"] {
        background-color: #9D50FF !important;
    }
    .stTabs [data-baseweb="tab-panel"] {
        padding-top: 1.2rem !important;
    }
    </style>

    <div class="login-glow"></div>
    """, unsafe_allow_html=True)

    # ── Split-Panel Card ──────────────────────────────────────
    col_left, col_right = st.columns([1, 1.2], gap="small")

    with col_left:
        # Entire left panel as a single HTML block
        st.markdown("""
            <div style="width:48px; height:48px; border-radius:14px; background:rgba(157,80,255,0.15); border:1px solid rgba(157,80,255,0.3); display:flex; justify-content:center; align-items:center; font-size:1.4rem; margin-bottom:2rem; box-shadow:0 0 25px rgba(157,80,255,0.2);">⚡</div>
            <h1 style="font-family:'Plus Jakarta Sans',sans-serif; font-weight:800; font-size:2.1rem; line-height:1.15; margin:0 0 0.5rem 0; color:white;">Smart<br>Buddy</h1>
            <div style="width:36px; height:3px; background:linear-gradient(90deg,#9D50FF,#6E40FF); border-radius:2px; margin-bottom:2.5rem;"></div>
            <p style="color:rgba(255,255,255,0.5); font-size:0.84rem; margin-bottom:1rem; font-family:'Plus Jakarta Sans',sans-serif;">◆ &nbsp; Real-time Analytics</p>
            <p style="color:rgba(255,255,255,0.5); font-size:0.84rem; margin-bottom:1rem; font-family:'Plus Jakarta Sans',sans-serif;">◉ &nbsp; Student Performance</p>
            <p style="color:rgba(255,255,255,0.5); font-size:0.84rem; margin-bottom:1rem; font-family:'Plus Jakarta Sans',sans-serif;">◇ &nbsp; Smart Insights</p>
            <p style="font-size:0.6rem; color:rgba(255,255,255,0.2); letter-spacing:1.5px; font-weight:700; margin-top:4rem;">© 2026 SMART BUDDY</p>
        """, unsafe_allow_html=True)

    with col_right:
        # Header: SECURE ACCESS + Welcome Back + LMS badge
        st.markdown("""
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.8rem;">
            <div>
                <p style="font-size:0.68rem; font-weight:700; letter-spacing:2px; color:rgba(157,80,255,0.8); text-transform:uppercase; margin:0 0 6px 0; font-family:'Plus Jakarta Sans',sans-serif;">Secure Access</p>
                <h2 style="font-family:'Plus Jakarta Sans',sans-serif; font-weight:800; font-size:1.7rem; color:white; margin:0 0 4px 0;">Welcome Back</h2>
                <p style="color:rgba(255,255,255,0.4); font-size:0.82rem; margin:0; font-family:'Plus Jakarta Sans',sans-serif;">Enter your credentials to continue.</p>
            </div>
            <div style="display:inline-flex; align-items:center; gap:7px; background:rgba(255,255,255,0.04); border:1px solid rgba(50,214,255,0.15); padding:5px 14px; border-radius:20px; font-size:0.68rem; font-weight:800; color:rgba(50,214,255,0.9); font-family:'Plus Jakarta Sans',sans-serif; white-space:nowrap;">
                <div style="width:7px; height:7px; border-radius:50%; background:#00FF94; box-shadow:0 0 8px #00FF94;"></div>LMS ↗
            </div>
        </div>
        """, unsafe_allow_html=True)

        # Tabbed Sign In / Create Account
        login_tab, register_tab = st.tabs(["Sign In", "Create Account"])

        with login_tab:
            with st.form("login_form", clear_on_submit=False):
                u = st.text_input("USERNAME", placeholder="Enter your username")
                p = st.text_input("PASSWORD", type="password", placeholder="••••••••")
                st.markdown("<p style='text-align:right; font-size:0.68rem; color:rgba(157,80,255,0.7); margin-top:-8px; font-weight:700; letter-spacing:0.5px; font-family:Plus Jakarta Sans,sans-serif; cursor:pointer;'>FORGOT?</p>", unsafe_allow_html=True)

                if st.form_submit_button("Sign In  →", use_container_width=True):
                    if not u or not p:
                        st.error("⚠️ Username and password are required.")
                    else:
                        try:
                            users = load_users()
                            if u not in users:
                                st.error("⚠️ Username not found.")
                            elif not verify_password(p, users[u]["password"]):
                                st.error("⚠️ Invalid password.")
                            else:
                                st.session_state.logged_in = True
                                st.session_state.username = u
                                st.session_state.session_token = create_session_token(u)
                                st.success("🔒 System connection established. Launching Command Center...")
                                time.sleep(1.0)
                                st.rerun()
                        except Exception as e:
                            st.error(f"⚠️ Error during login: {e}")

                st.markdown("<p style='text-align:center; font-size:0.72rem; color:rgba(255,255,255,0.25); margin-top:1rem; font-family:Plus Jakarta Sans,sans-serif; cursor:pointer;'>Contact Support</p>", unsafe_allow_html=True)

        with register_tab:
            with st.form("register_form", clear_on_submit=True):
                new_u = st.text_input("CHOOSE USERNAME", placeholder="Pick a unique username")
                new_p = st.text_input("CREATE PASSWORD", type="password", placeholder="Min 4 characters")
                new_p2 = st.text_input("CONFIRM PASSWORD", type="password", placeholder="Re-enter password")

                if st.form_submit_button("Create Account  →", use_container_width=True):
                    if not new_u or not new_p:
                        st.error("⚠️ Username and password are required.")
                    elif len(new_u) < 3:
                        st.error("⚠️ Username must be at least 3 characters.")
                    elif len(new_p) < 4:
                        st.error("⚠️ Password must be at least 4 characters.")
                    elif new_p != new_p2:
                        st.error("⚠️ Passwords do not match.")
                    else:
                        try:
                            users = load_users()
                            if new_u in users:
                                st.error("⚠️ Username already exists.")
                            else:
                                users[new_u] = {
                                    "password": hash_pw(new_p),
                                    "stats": {"xp": 0, "coins": 0, "streak": 0}
                                }
                                save_users(users)
                                st.session_state.logged_in = True
                                st.session_state.username = new_u
                                st.session_state.session_token = create_session_token(new_u)
                                st.success("🎉 Welcome aboard, Recruit! Initializing learning genome...")
                                time.sleep(1.0)
                                st.rerun()
                        except Exception as e:
                            st.error(f"⚠️ Error during registration: {e}")

                st.markdown("<p style='text-align:center; font-size:0.72rem; color:rgba(255,255,255,0.25); margin-top:1rem; font-family:Plus Jakarta Sans,sans-serif;'>By signing up you agree to our Terms.</p>", unsafe_allow_html=True)
