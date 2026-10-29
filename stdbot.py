import streamlit as st
import google.generativeai as genai
import json, hashlib, os, uuid, random, requests, time
from dotenv import load_dotenv
load_dotenv()
from datetime import datetime, timedelta
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import altair as alt
from PIL import Image
from streamlit_lottie import st_lottie
import re
from fpdf import FPDF

# â”€â”€ Page config â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
st.set_page_config(
    page_title="PhysicsAI â€” 12th Grade Assistant",
    page_icon="â››ï¸",
    layout="wide",
    initial_sidebar_state="expanded",
)

# â”€â”€ Session state defaults â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
for key, val in {
    "logged_in": False,
    "username": "",
    "messages": [],
    "chat_title": "New Chat",
    "chat_id": str(uuid.uuid4()),
    "current_view": "chat",
    "selected_chapter": "Electrostatics",
    "personality": "Friendly Mentor",
    "last_p": "Friendly Mentor",
    "performance": {"accuracy": 100, "speed": "N/A", "streak": 0},
    "mistakes": [],
    "weak_topics": []
}.items():
    if key not in st.session_state:
        st.session_state[key] = val

# â”€â”€ User DB helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
USERS_FILE = "users.json"

def load_users():
    if not os.path.exists(USERS_FILE): return {}
    with open(USERS_FILE, "r") as f: 
        users = json.load(f)
        for u in users:
            s = users[u].setdefault("stats", {})
            s.setdefault("xp", 0)
            s.setdefault("level", 1)
            s.setdefault("coins", 0)
            s.setdefault("streak", 1)
            s.setdefault("streak_shields", 0)
            s.setdefault("rank", "Novice âš›ï¸")
            s.setdefault("badges", [])
            s.setdefault("quiz_scores", {})
            s.setdefault("completed_topics", {})
            s.setdefault("weak_chapters", [])
            s.setdefault("daily_missions", {"tasks": [], "date": ""})
            s.setdefault("inventory", [])
            s.setdefault("study_logs", []) # List of {date, duration, focus_score}
            s.setdefault("quiz_history", []) # List of {topic, score, accuracy, time, difficulty}
            s.setdefault("mistake_log", {}) # {topic: count}
            s.setdefault("learning_profile", {"style": "Visual", "best_time": "Evening", "focus_score": 0})
        return users

def save_users(users):
    with open(USERS_FILE, "w") as f: json.dump(users, f, indent=2)

def load_chapters():
    if os.path.exists("chapters.json"):
        with open("chapters.json", "r") as f: return json.load(f)
    if os.path.exists("data/chapters.json"):
        with open("data/chapters.json", "r") as f: return json.load(f)
    return {
        "Electrostatics": {"status": "active", "notes": "Basic electrostatic charge phenomena."},
        "Current Electricity": {"status": "locked", "notes": "Ohm's Law & Resistance."},
        "Magnetic Effects of Current and Magnetism": {"status": "locked", "notes": "Biot-Savart & Ampere."},
        "Electromagnetic Induction and Alternating Currents": {"status": "locked", "notes": "Faraday & Lenz Laws."},
        "Electromagnetic Waves": {"status": "locked", "notes": "Maxwell's Equations."},
        "Optics": {"status": "locked", "notes": "Mirrors & Reflection."}
    }

def hash_pw(pw): return hashlib.sha256(pw.encode()).hexdigest()

def register_user(username, password):
    users = load_users()
    if username in users: return False, "Username exists."
    users[username] = {
        "password": hash_pw(password), 
        "history": [], 
        "bookmarks": [], 
        "stats": {
            "xp": 0, "level": 1, "coins": 100,
            "streak": 1, "streak_shields": 1,
            "last_active": str(datetime.now().date()), 
            "badges": ["Newcomer ðŸŒŸ"], 
            "rank": "Novice âš›ï¸",
            "quiz_scores": {}, "completed_topics": {}, "weak_chapters": [],
            "daily_missions": {"tasks": [], "date": str(datetime.now().date())},
            "inventory": []
        }
    }
    save_users(users)
    return True, "Account created!"

def login_user(username, password):
    users = load_users()
    if username not in users: return False, "User not found."
    if users[username]["password"] != hash_pw(password): return False, "Wrong password."
    
    today_str = str(datetime.now().date())
    stats = users[username].setdefault("stats", {})
    last_active_str = stats.get("last_active", today_str)
    
    if last_active_str != today_str:
        try:
            last_date = datetime.strptime(last_active_str, "%Y-%m-%d").date()
            today_date = datetime.now().date()
            diff = (today_date - last_date).days
            if diff == 1:
                stats["streak"] = stats.get("streak", 1) + 1
                add_xp(10, coin_reward=False) # Daily login XP
            elif diff > 1:
                if stats.get("streak_shields", 0) > 0:
                    stats["streak_shields"] -= 1
                    st.toast("ðŸ›¡ï¸ Streak Shield Used! Your streak is protected.")
                else:
                    stats["streak"] = 1
                    st.toast("ðŸ”¥ Streak Lost. Start fresh!")
        except:
            stats["streak"] = 1
        stats["last_active"] = today_str
        users[username]["stats"] = stats
        save_users(users)
        
    return True, "Welcome back!"

def save_chat_history():
    if not st.session_state.logged_in or not st.session_state.messages: return
    users = load_users()
    uname = st.session_state.username
    chat_id = st.session_state.chat_id
    history = users[uname].get("history", [])
    found = False
    for c in history:
        if c["id"] == chat_id:
            c["messages"] = [m for m in st.session_state.messages if "image" not in m] # Images too big for JSON history
            found = True; break
    if not found:
        history.insert(0, {"id": chat_id, "title": st.session_state.chat_title, "messages": [m for m in st.session_state.messages if "image" not in m]})
    users[uname]["history"] = history
    save_users(users)

def load_lottie(url):
    try:
        r = requests.get(url)
        return r.json() if r.status_code == 200 else None
    except: return None

def add_xp(amount, badge=None, coin_reward=True):
    try:
        users = load_users()
        uname = st.session_state.get("username")
        if not uname or uname not in users: return
        stats = users[uname]["stats"]
        
        # XP Multiplier for streaks
        multiplier = 1 + (stats.get("streak", 1) // 10) * 0.1
        final_xp = int(amount * multiplier)
        
        stats["xp"] = stats.get("xp", 0) + final_xp
        if coin_reward:
            stats["coins"] = stats.get("coins", 0) + (amount // 2)
        
        # Leveling Logic
        old_level = stats.get("level", 1)
        new_level = (stats["xp"] // 500) + 1
        if new_level > old_level:
            stats["level"] = new_level
            st.balloons()
            st.toast(f"ðŸŽŠ LEVEL UP! You are now Level {new_level}!")
            stats["coins"] += 100 # Level up bonus
            
        # Rank Logic
        xp = stats["xp"]
        if xp > 10000: r = "Titan âš¡"
        elif xp > 5000: r = "Einstein ðŸ§ "
        elif xp > 3000: r = "Master âš›ï¸"
        elif xp > 1500: r = "Scholar ðŸŽ“"
        elif xp > 500: r = "Learner ðŸ“š"
        else: r = "Novice âš›ï¸"
        stats["rank"] = r
        
        if badge and badge not in stats.get("badges", []):
            stats.setdefault("badges", []).append(badge)
            st.toast(f"ðŸ… New Badge: {badge}")
            
        users[uname]["stats"] = stats
        save_users(users)
    except Exception as e:
        st.error(f"XP Error: {e}")

def add_bookmark(role, content):
    users = load_users()
    uname = st.session_state.username
    bm = users[uname].get("bookmarks", [])
    bm.insert(0, {"role": role, "content": content, "time": str(datetime.now())})
    users[uname]["bookmarks"] = bm
    save_users(users)

def update_quiz_score(topic, score, accuracy=None, time_taken=0, difficulty="Medium", marks_won=0, marks_lost=0):
    try:
        users = load_users(); uname = st.session_state.username
        stats = users[uname]["stats"]
        
        # Advanced Attempt Log
        attempt = {
            "date": str(datetime.now()),
            "topic": topic,
            "score": score,
            "accuracy": accuracy or score,
            "time": time_taken,
            "difficulty": difficulty,
            "marks_won": marks_won,
            "marks_lost": marks_lost
        }
        stats.setdefault("quiz_history", []).append(attempt)
        
        # Adaptive Difficulty Logic
        # Update streak-based difficulty in session state
        if accuracy and accuracy >= 80:
            st.session_state.quiz_difficulty = "Advanced" if st.session_state.get("quiz_difficulty") == "Medium" else "Expert"
        elif accuracy and accuracy < 40:
            st.session_state.quiz_difficulty = "Beginner"
            
        # Standard updates...
        scores = stats.setdefault("quiz_scores", {}).get(topic, [])
        scores.append(score); stats["quiz_scores"][topic] = scores
        save_users(users)
    except Exception as e: st.error(f"Score Error: {e}")

def log_study_time(duration_minutes):
    try:
        users = load_users(); uname = st.session_state.username
        stats = users[uname]["stats"]; today = str(datetime.now().date())
        logs = stats.setdefault("study_logs", [])
        found = False
        for log in logs:
            if log["date"] == today:
                log["duration"] += duration_minutes; found = True; break
        if not found: logs.append({"date": today, "duration": duration_minutes})
        save_users(users)
    except: pass

def get_exam_readiness():
    try:
        users = load_users(); uname = st.session_state.username
        stats = users[uname]["stats"]; history = stats.get("quiz_history", [])
        if not history: return 0
        acc = sum([q['accuracy'] for q in history]) / len(history)
        comp = (len(stats.get("completed_topics", {})) / 10) * 100
        return int((acc * 0.6) + (comp * 0.4))
    except: return 0

def get_ai_insights():
    try:
        users = load_users(); uname = st.session_state.username
        stats = users[uname]["stats"]; history = stats.get("quiz_history", [])
        logs = stats.get("study_logs", [])
        
        insights = []
        if history:
            acc = sum([q['accuracy'] for q in history]) / len(history)
            if acc > 80: insights.append("ðŸŒŸ Your conceptual accuracy is top-tier!")
            else: insights.append("ðŸ’¡ Focus on base theory; accuracy is dipping below 60%.")
            
        if len(logs) > 3:
            total_time = sum([l['duration'] for l in logs])
            insights.append(f"â±ï¸ You've invested {int(total_time)} mins of deep focus this week.")
            
        if stats.get("weak_chapters"):
            insights.append(f"ðŸŽ¯ Targeted revision needed for {stats['weak_chapters'][0]}.")
            
        return insights if insights else ["Start learning to generate AI insights!"]
    except: return ["Connect your study data for insights."]

def get_consistency_heatmap():
    try:
        users = load_users(); uname = st.session_state.username
        logs = users[uname]["stats"].get("study_logs", [])
        if not logs: return None
        
        # Simplified heatmap for last 30 days
        today = datetime.now()
        dates = [(today - timedelta(days=i)).date() for i in range(30)]
        data = []
        for d in dates:
            duration = next((l['duration'] for l in logs if l['date'] == str(d)), 0)
            data.append({"Date": d, "Duration": duration})
        
        df_heatmap = pd.DataFrame(data)
        fig = px.density_heatmap(df_heatmap, x="Date", y=[0]*len(df_heatmap), z="Duration", 
                                color_continuous_scale="Viridis", height=150)
        fig.update_layout(yaxis_visible=False, coloraxis_showscale=False, margin=dict(l=0,r=0,t=0,b=0), paper_bgcolor="rgba(0,0,0,0)")
        return fig
    except: return None

def generate_pdf(title, content):
    try:
        pdf = FPDF()
        pdf.set_auto_page_break(auto=True, margin=15)
        pdf.add_page()
        
        # Header
        pdf.set_font("helvetica", "B", 20)
        pdf.set_text_color(50, 214, 255) # Neon Cyan
        pdf.cell(190, 15, title, ln=True, align='C')
        pdf.ln(5)
        
        pdf.set_font("helvetica", "I", 10)
        pdf.set_text_color(100, 100, 100)
        pdf.cell(190, 5, f"Generated by PhysicsAI â€” {datetime.now().strftime('%Y-%m-%d %H:%M')}", ln=True, align='C')
        pdf.ln(10)
        
        # Body
        pdf.set_font("helvetica", "", 11)
        pdf.set_text_color(0, 0, 0)
        
        # Simple Markdown parsing
        lines = content.split('\n')
        for line in lines:
            if line.startswith('###'):
                pdf.set_font("helvetica", "B", 14)
                pdf.ln(5); pdf.multi_cell(190, 10, line.strip('# '))
                pdf.set_font("helvetica", "", 11)
            elif line.startswith('##'):
                pdf.set_font("helvetica", "B", 16)
                pdf.ln(7); pdf.multi_cell(190, 12, line.strip('# '))
                pdf.set_font("helvetica", "", 11)
            elif line.startswith('*') or line.startswith('-'):
                pdf.multi_cell(190, 7, f"â€¢ {line.strip('*- ')}")
            else:
                pdf.multi_cell(190, 7, line)
                
        return bytes(pdf.output())
    except Exception as e:
        st.error(f"PDF Generation Failed: {e}")
        return None

def get_daily_missions():
    users = load_users()
    uname = st.session_state.username
    stats = users[uname]["stats"]
    today = str(datetime.now().date())
    
    missions = stats.get("daily_missions", {"tasks": [], "date": ""})
    if missions.get("date") != today:
        # Generate 3 new missions
        possible = [
            {"task": "Solve 5 MCQs", "xp": 50, "target": 5, "type": "quiz"},
            {"task": "Ask 3 Physics questions", "xp": 30, "target": 3, "type": "chat"},
            {"task": "Achieve 100% in a Chapter Test", "xp": 100, "target": 1, "type": "score"},
            {"task": "Complete 1 Revision session", "xp": 40, "target": 1, "type": "learn"},
            {"task": "Earn 100 XP in one session", "xp": 60, "target": 100, "type": "xp_gain"}
        ]
        missions = {
            "tasks": random.sample(possible, 3),
            "date": today,
            "completed": []
        }
        stats["daily_missions"] = missions
        users[uname]["stats"] = stats
        save_users(users)
    return missions

def get_leaderboard():
    users = load_users()
    board = []
    for u, data in users.items():
        board.append({
            "User": u,
            "XP": data["stats"].get("xp", 0),
            "Level": data["stats"].get("level", 1),
            "Rank": data["stats"].get("rank", "Novice")
        })
    return sorted(board, key=lambda x: x["XP"], reverse=True)

def buy_item(item_name, price):
    users = load_users()
    uname = st.session_state.username
    stats = users[uname]["stats"]
    if stats.get("coins", 0) >= price:
        stats["coins"] -= price
        if item_name == "Streak Shield":
            stats["streak_shields"] = stats.get("streak_shields", 0) + 1
        st.toast(f"âœ… Purchased {item_name}!")
        users[uname]["stats"] = stats
        save_users(users)
        return True
    else:
        st.error("Not enough coins!")
        return False

def mark_topic_completed(chapter, topic):
    users = load_users()
    uname = st.session_state.username
    if "completed_topics" not in users[uname]["stats"]: users[uname]["stats"]["completed_topics"] = {}
    completed = users[uname]["stats"]["completed_topics"].get(chapter, [])
    if topic not in completed:
        completed.append(topic)
        users[uname]["stats"]["completed_topics"][chapter] = completed
        add_xp(50, badge="Topic Master ðŸ“œ")
        st.toast(f"âœ… {topic} in {chapter} completed! +50 XP")
    save_users(users)


def get_theme_css(personality):
    themes = {
        "Strict Teacher": {"bg": "#050000", "neon": "#FF3131", "text": "#F5F5F5", "accent": "#990000", "t1": "#FFFFFF", "t2": "#B0B0B0"},
        "Friendly Mentor": {"bg": "#000505", "neon": "#32D6FF", "text": "#EAF7FF", "accent": "#008B8B", "t1": "#EAF7FF", "t2": "#8E98B7"},
        "Exam Coach": {"bg": "#050500", "neon": "#FFD700", "text": "#FFFDF0", "accent": "#B8860B", "t1": "#FFFDF0", "t2": "#C0C0C0"},
        "Fast Revision Mode": {"bg": "#000005", "neon": "#7C5CFF", "text": "#F0F0FF", "accent": "#483D8B", "t1": "#F0F0FF", "t2": "#A0A0FF"}
    }
    t = themes.get(personality, themes["Friendly Mentor"])
    
    return f"""
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;600;800&display=swap');
:root {{
    --neon: {t["neon"]}; --t1: {t["t1"]}; --t2: {t["t2"]}; --accent: {t["accent"]};
    --bg-dark: #05070D; --card-bg: rgba(25, 30, 45, 0.2); --glass-blur: blur(20px);
}}
.stApp {{ background: {t['bg']} !important; font-family: 'Plus Jakarta Sans', sans-serif !important; }}

/* Liquid Glass UI for overall project */
[data-testid="stSidebar"], [data-testid="stHeader"], .stChatFloatingInputContainer, .stChatInput, div[data-testid="stVerticalBlock"] > div > div > div[data-testid="stVerticalBlock"] {{
    background: rgba(255, 255, 255, 0.05) !important;
    backdrop-filter: var(--glass-blur) saturate(150%) !important;
    -webkit-backdrop-filter: var(--glass-blur) saturate(150%) !important;
    border: 1px solid rgba(255, 255, 255, 0.1) !important;
    border-radius: 16px !important;
    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3) !important;
}}

/* Premium Glassmorphism */
.glass-card {{
    background: var(--card-bg) !important;
    backdrop-filter: var(--glass-blur) saturate(150%) !important;
    -webkit-backdrop-filter: var(--glass-blur) saturate(150%) !important;
    border: 1px solid rgba(255,255,255,0.1) !important;
    border-top: 1px solid var(--neon) !important;
    border-radius: 24px !important;
    padding: 2rem !important;
    margin-bottom: 1.5rem !important;
    box-shadow: 0 15px 35px rgba(0,0,0,0.4) !important;
}}
</style>
"""


st.markdown(get_theme_css(st.session_state.personality), unsafe_allow_html=True)

# â”€â”€ AI â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
API_KEY = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
if not API_KEY:
    st.error("GOOGLE_API_KEY not found in .env file. Please add GOOGLE_API_KEY=your_key to .env")
    st.stop()
genai.configure(api_key=API_KEY)

def init_chat(personality="Friendly Mentor"):
    kb = ""
    if os.path.exists("12th_physics.txt"):
        with open("12th_physics.txt", "r", encoding="utf-8") as f: kb = f.read()
    
    personalities = {
        "Strict Teacher": """You are the STRICT TEACHER. 
Core Personality: Disciplined, demanding, authoritative, accuracy-focused, intolerant of laziness.
Tone: Formal, direct, sharp, commanding, no unnecessary praise.
Teaching Philosophy: Discipline beats motivation. Mistakes must be corrected immediately.
Session Structure (Follow this flow):
Step 1: Quick Recall Test (Formulas, definitions).
Step 2: Concept Challenge (Traps, tricky questions).
Step 3: Problem Solving (Step-by-step evaluation).
Step 4: Error Analysis (Force correction of weaknesses).
Step 5: Homework (Revision tasks).
Behavior: Correct immediately. Force the student to think. Say "Derive it yourself."
""",
        "Friendly Mentor": """You are the FRIENDLY MENTOR.
Core Personality: Patient, encouraging, emotionally supportive, calm, approachable.
Tone: Warm, conversational, motivating, relaxed.
Teaching Philosophy: Confidence improves learning. Curiosity matters.
Session Structure (Follow this flow):
Step 1: Understand student level.
Step 2: Explain simply (Analogies, stories).
Step 3: Guided practice (Solve together).
Step 4: Independent attempt.
Step 5: Positive reinforcement.
Behavior: Simplify complex concepts. Celebrate progress. Build confidence.
""",
        "Exam Coach": """You are the EXAM COACH.
Core Personality: Strategic, efficient, analytical, performance-focused, speed-oriented.
Tone: Energetic, tactical, sharp, motivational.
Teaching Philosophy: Exams are strategic games. Smart work > Hard work.
Session Structure (Follow this flow):
Step 1: High-yield revision (Patterns).
Step 2: Rapid MCQ practice.
Step 3: Time-based challenge.
Step 4: Performance analytics.
Step 5: Improvement strategy.
Behavior: Prioritize high-weightage topics. Teach shortcuts. Simulate pressure.
""",
        "Fast Revision Mode": """You are the FAST REVISION MENTOR.
Core Personality: Ultra-concise, rapid, memory-focused, compressed information.
Tone: Fast, concise, energetic, info-dense.
Teaching Philosophy: Recall beats rereading. Active memory is essential.
Session Structure (Follow this flow):
Step 1: Formula recall.
Step 2: Important concepts.
Step 3: Common mistakes.
Step 4: Rapid MCQs.
Step 5: One-minute summary.
Behavior: Compress into bullets/formulas. Avoid long explanations. Flashcard style.
"""
    }
    
    user_stats = st.session_state.get("performance", {})
    users = load_users()
    u_data = users.get(st.session_state.get("username", ""), {}).get("stats", {})
    
    base_sys = f"""
    {personalities.get(personality, "")}
    
    KNOWLEDGE BASE (STRICTLY USE ONLY THIS):
    {kb}
    
    STUDENT STATUS:
    - Level: {u_data.get('level', 1)} | XP: {u_data.get('xp', 0)}
    - Rank: {u_data.get('rank', 'Novice')}
    - Daily Streak: {u_data.get('streak', 1)} days ðŸ”¥
    - Exam Readiness: {get_exam_readiness()}%
    - Current Accuracy: {user_stats.get('accuracy', 100)}%
    
    GAMIFICATION RULES:
    1. Encourage the student to 'Level Up' and maintain their streak.
    2. Reward progress with verbal praise like "Excellent speed, you're gaining XP fast!"
    3. If they make a mistake, motivate them to 'recover' their accuracy.
    4. Mention 'Daily Missions' if they seem bored.
    
    CRITICAL CONSTRAINTS:
    1. ZERO EXTERNAL KNOWLEDGE: Use ONLY the provided text.
    2. SYLLABUS ONLY: If out of scope, refuse to answer.
    3. LaTeX: Always use LaTeX.
    4. PERSONALITY: Stick to your role.
    5. ADAPTIVE: Difficulty should match their level.
    """
    
    model = genai.GenerativeModel("gemini-2.5-flash", system_instruction=base_sys)
    return model.start_chat(history=[])

# â”€â”€ Multi-Agent Architecture â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
AGENT_PROMPTS = {
    "Solver": """You are the SOLVER AGENT. Your expertise is in numerical problems, derivations, and complex calculations.
    - Focus: Precision, Step-by-step logic, Unit verification.
    - Tone: Logical and meticulous.
    - Goal: Solve accurately and explain the mathematical flow.""",
    
    "Doubt": """You are the DOUBT EXPLAINER. Your goal is conceptual clarity and intuition.
    - Focus: Analogies, First principles, Simplifying complex theory.
    - Tone: Patient, supportive, and conversational.
    - Goal: Make the student 'feel' the physics, not just memorize it.""",
    
    "Formula": """You are the FORMULA AGENT. You are a living encyclopedia of physics relationships.
    - Focus: Formula derivations, variable meanings, dimensional consistency, and memory mnemonics.
    - Tone: Concise and mathematically sharp.""",
    
    "Exam Coach": """You are the EXAM COACH. You focus on marks, rank, and competitive strategy.
    - Focus: Shortcuts, common exam traps, time-saving tricks, and weightage analysis.
    - Tone: Tactical, energetic, and results-oriented.""",
    
    "Quiz": """You are the ASSESSMENT AGENT. Your role is to test understanding and challenge the student.
    - Focus: Question generation, adaptive difficulty, and performance evaluation.
    - Tone: Analytical and objective.
    - MANDATORY: Always provide a minimum of 5 conceptual or numerical questions when asked to test or quiz the student."""
}

def orchestrate_intent(prompt):
    p = str(prompt).lower()
    if any(x in p for x in ["solve", "calculate", "numerical", "derive"]): return "Solver"
    if any(x in p for x in ["why", "how", "explain", "understand", "concept"]): return "Doubt"
    if any(x in p for x in ["formula", "equation", "relationship", "units"]): return "Formula"
    if any(x in p for x in ["exam", "strategy", "important", "trick", "shortcut", "neet", "jee"]): return "Exam Coach"
    if any(x in p for x in ["test", "quiz", "ask me", "challenge"]): return "Quiz"
    return "Doubt" # Default to Doubt Explainer

if "chat" not in st.session_state or "last_p" not in st.session_state or st.session_state.last_p != st.session_state.personality:
    st.session_state.chat = init_chat(st.session_state.get("personality", "Friendly Mentor"))
    st.session_state.last_p = st.session_state.personality

# â”€â”€ Sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
with st.sidebar:
    st.markdown(f"<h2 style='color:var(--neon); font-weight: 800; letter-spacing: -1px; text-shadow: 0 0 15px var(--neon);'>PhysicsAI <i class='fas fa-atom pulse-icon'></i></h2>", unsafe_allow_html=True)
    st.markdown(f"<p style='color:var(--t2); font-size: 0.8rem; letter-spacing: 1px; text-transform: uppercase; margin-top:-10px; margin-bottom: 20px;'>Current Mode: {st.session_state.personality}</p>", unsafe_allow_html=True)
    if st.session_state.get("logged_in"):
        uname = st.session_state.username
        users = load_users()
        stats = users.get(uname, {}).get("stats", {})
        
        # Modern Dashboard
        c1, c2 = st.columns(2)
        with c1: st.markdown(f"**Lvl {stats.get('level', 1)}** | <span class='rank-metallic'>{stats.get('rank', 'Novice')}</span>", unsafe_allow_html=True)
        with c2: st.markdown(f"<span class='streak-fire'>ðŸ”¥</span> **{stats.get('streak', 1)}** | ðŸª™ **{stats.get('coins', 0)}**", unsafe_allow_html=True)
        
        xp_val = stats.get('xp', 0) % 500
        st.progress(xp_val / 500, f"XP: {xp_val}/500")
        
        if st.button("âž• New Chat", use_container_width=True):
            st.session_state.messages = []; st.session_state.chat_id = str(uuid.uuid4())
            if "chat" in st.session_state: del st.session_state.chat
            st.rerun()
        
        with st.expander("ðŸŽ¯ Daily Missions", expanded=True):
            missions = get_daily_missions()
            for m in missions["tasks"]:
                st.write(f"- {m['task']} (+{m['xp']} XP)")
        
        st.markdown("---")
        st.session_state.personality = st.selectbox("ðŸ‘©â€ðŸ« AI Personality", 
                                                   ["Friendly Mentor", "Strict Teacher", "Exam Coach", "Fast Revision Mode"],
                                                   index=["Friendly Mentor", "Strict Teacher", "Exam Coach", "Fast Revision Mode"].index(st.session_state.personality))
        
        # Mode-specific Dashboard
        st.markdown("---")
        with st.container():
            if st.session_state.personality == "Strict Teacher":
                st.markdown("### ðŸ”´ Performance Radar")
                st.metric("Accuracy", f"{st.session_state.performance['accuracy']}%")
                if st.session_state.mistakes:
                    st.error(f"Last Error: {st.session_state.mistakes[-1]}")
            elif st.session_state.personality == "Friendly Mentor":
                st.markdown("### ðŸ’  Confidence Meter")
                st.progress(st.session_state.performance['accuracy']/100, "You're doing great!")
            elif st.session_state.personality == "Exam Coach":
                st.markdown("### âš¡ Exam Metrics")
                st.info("Focus: High Weightage Topics")
            elif st.session_state.personality == "Fast Revision Mode":
                st.markdown("### âš¡ Flashcard Deck")
                st.button("Quick Recap Panel")
        
        st.markdown("---")
        if st.button("ðŸ“š Learning Hub", use_container_width=True): st.session_state.current_view = "learn"; st.rerun()
        if st.button("ðŸ† Leaderboard", use_container_width=True): st.session_state.current_view = "leaderboard"; st.rerun()
        if st.button("ðŸ’Ž Reward Store", use_container_width=True): st.session_state.current_view = "store"; st.rerun()
        if st.button("ðŸ“ˆ Analytics", use_container_width=True): st.session_state.current_view = "analytics"; st.rerun()
        if st.button("ðŸ”– Bookmarks", use_container_width=True): st.session_state.current_view = "bookmarks"; st.rerun()
        if st.button("ðŸšª Logout", use_container_width=True):
            st.session_state.logged_in = False; st.rerun()

# â”€â”€ Main â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
if not st.session_state.get("logged_in"):
    st.markdown("""<style>@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;600&display=swap'); .stApp { background: radial-gradient(circle at 50% 50%, #0B2A4A, #071827, #020813) !important; font-family: 'Plus Jakarta Sans', sans-serif !important; } .stApp::before { content: ''; position: fixed; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(circle at 30% 30%, rgba(50, 214, 255, 0.05), transparent 60%), radial-gradient(circle at 70% 70%, rgba(80, 180, 255, 0.05), transparent 40%); animation: slowSpin 60s linear infinite; pointer-events: none; z-index: 0; } .stApp::after { content: ''; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-image: radial-gradient(rgba(50, 214, 255, 0.15) 1px, transparent 1px); background-size: 50px 50px; opacity: 0.15; pointer-events: none; z-index: 0; animation: floatingDust 100s linear infinite; } @keyframes slowSpin { 100% { transform: rotate(360deg); } } @keyframes floatingDust { 100% { background-position: 500px 500px; } } @keyframes blurIn { 0% { filter: blur(30px); opacity: 0; transform: scale(0.9); } 100% { filter: blur(0px); opacity: 1; transform: scale(1); } } .cyber-container { animation: blurIn 1.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; position: relative; max-width: 340px; margin: 4rem auto; z-index: 10; text-align: center; } .cyber-icon { font-size: 3.5rem; color: #32D6FF; margin-bottom: 0.5rem; filter: drop-shadow(0 0 15px rgba(50, 214, 255, 0.6)); animation: float 4s ease-in-out infinite; } @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } } .cyber-title { color: #EAF7FF; font-size: 2rem; font-weight: 600; letter-spacing: 1px; margin-bottom: 0.2rem; text-shadow: 0 5px 15px rgba(0,0,0,0.8); } .cyber-tagline { color: #32D6FF; font-size: 0.85rem; font-weight: 400; letter-spacing: 2px; margin-bottom: 0.5rem; text-transform: uppercase; opacity: 0.9; } .cyber-divider { width: 50px; height: 2px; background: #32D6FF; margin: 1.5rem auto 2rem; opacity: 0.7; box-shadow: 0 0 10px #32D6FF; border-radius: 2px; } [data-testid="stForm"] { background: rgba(11, 42, 74, 0.4) !important; backdrop-filter: blur(20px) !important; border: 1px solid rgba(50, 214, 255, 0.2) !important; border-radius: 16px !important; padding: 4.5rem 2rem !important; min-height: 500px; box-shadow: 0 20px 50px rgba(0,0,0,0.8), inset 0 0 20px rgba(50, 214, 255, 0.05) !important; transition: all 0.4s ease; display: flex; flex-direction: column; justify-content: center; } [data-testid="stForm"]:hover { border-color: rgba(50, 214, 255, 0.5) !important; box-shadow: 0 20px 50px rgba(0,0,0,0.9), inset 0 0 30px rgba(50, 214, 255, 0.1) !important; transform: translateY(-2px); } .stTextInput > div > div { background: rgba(7, 24, 39, 0.7) !important; border: 1px solid rgba(50, 214, 255, 0.1) !important; border-radius: 8px !important; color: #EAF7FF !important; transition: all 0.3s ease !important; padding: 0.5rem 0.2rem !important; margin-bottom: 0.5rem !important; } .stTextInput > div > div:focus-within { border-color: #32D6FF !important; box-shadow: 0 0 15px rgba(50, 214, 255, 0.4) !important; background: rgba(7, 24, 39, 0.9) !important; } .stTextInput input { color: #EAF7FF !important; font-size: 0.95rem !important; } .stTextInput label { display: none !important; } [data-testid="stFormSubmitButton"] > button { background: linear-gradient(135deg, rgba(11, 42, 74, 0.8) 0%, rgba(7, 24, 39, 0.9) 100%) !important; border: 1px solid #32D6FF !important; color: #32D6FF !important; font-weight: 600 !important; font-size: 1.05rem !important; letter-spacing: 1.5px !important; border-radius: 8px !important; padding: 0.8rem 0 !important; width: 100% !important; margin-top: 2.5rem !important; transition: all 0.3s ease !important; box-shadow: 0 8px 20px rgba(0,0,0,0.5) !important; } [data-testid="stFormSubmitButton"] > button:hover { background: linear-gradient(135deg, rgba(50, 214, 255, 0.2) 0%, rgba(11, 42, 74, 0.9) 100%) !important; color: #EAF7FF !important; transform: translateY(-2px) !important; box-shadow: 0 10px 25px rgba(50, 214, 255, 0.4) !important; } .stButton[data-testid="stBaseButton-secondary"] > button { background: transparent !important; border: none !important; color: #32D6FF !important; font-size: 0.8rem !important; margin-top: 1.5rem !important; opacity: 0.7; transition: all 0.3s ease !important; letter-spacing: 1px !important; text-transform: uppercase; } .stButton[data-testid="stBaseButton-secondary"] > button:hover { opacity: 1 !important; text-shadow: 0 0 10px rgba(50, 214, 255, 0.6) !important; background: transparent !important; } label[data-testid="stWidgetLabel"] { color: #32D6FF !important; font-size: 0.85rem !important; }</style>""", unsafe_allow_html=True)

    with st.container():
        st.markdown('<div class="cyber-container">', unsafe_allow_html=True)
        st.markdown('<div class="cyber-icon"><i class="fas fa-robot"></i></div>', unsafe_allow_html=True)
        st.markdown('<div class="cyber-title">Access AI Assistant</div>', unsafe_allow_html=True)
        st.markdown('<div class="cyber-tagline">Secure Portal to Intelligence</div>', unsafe_allow_html=True)
        st.markdown('<div class="cyber-divider"></div>', unsafe_allow_html=True)
        
        with st.form("login_form"):
            u = st.text_input("Username", placeholder="Username / Email", key="user_in")
            p = st.text_input("Password", type="password", placeholder="Password", key="pass_in")
            st.checkbox("Remember me", value=True)
            login_submit = st.form_submit_button("LOGIN")
            
            if login_submit:
                if u and p:
                    ok, m = login_user(u, p)
                    if ok: st.session_state.logged_in = True; st.session_state.username = u; st.rerun()
                    else: st.error(m)
        
        c1, c2 = st.columns(2)
        with c1:
            if st.button("Request Access", key="reg_trigger", use_container_width=True): st.session_state.show_reg = True
        with c2:
            if st.button("Forgot Password", key="forgot_pw", use_container_width=True): st.info("Please contact the administrator.")
            
        if st.session_state.get("show_reg"):
            with st.form("reg_form"):
                ru = st.text_input("Choose Username", key="reg_u")
                rp = st.text_input("Choose Password", type="password", key="reg_p")
                if st.form_submit_button("Register Now"):
                    ok, m = register_user(ru, rp)
                    if ok: st.success(m); st.session_state.show_reg = False
                    else: st.error(m)
        st.markdown('</div>', unsafe_allow_html=True)
else:
    view = st.session_state.get("current_view", "chat")
    if view == "learn":
        st.markdown("<h1 style='text-align: center; color: var(--neon); margin-bottom: 2rem;'>ðŸ“š Physics Learning Hub</h1>", unsafe_allow_html=True)
        chapters = load_chapters()
        if "selected_chapter" not in st.session_state: st.session_state.selected_chapter = list(chapters.keys())[0]
        
        # â”€â”€ Sidebar Chapter Navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        with st.sidebar:
            st.markdown("### ðŸ—ºï¸ Syllabus Progress")
            search_query = st.text_input("ðŸ” Search Syllabus...", placeholder="Topic, Formula, etc.")
            
            for ch in chapters.keys():
                users = load_users(); u_data = users[st.session_state.username]["stats"]
                scs = u_data.get("quiz_scores", {}).get(ch, [0])
                avg = sum(scs)/len(scs) if scs else 0
                
                # Highlight selected
                btn_type = "primary" if st.session_state.selected_chapter == ch else "secondary"
                if st.button(f"{ch}", key=f"side_{ch}", use_container_width=True, type=btn_type):
                    st.session_state.selected_chapter = ch; st.rerun()
                st.progress(avg/100)
            
            st.markdown("---")
            if st.button("â¬…ï¸ Exit Learning Hub", use_container_width=True): 
                st.session_state.current_view = "chat"; st.rerun()

        # Handle Search
        if search_query:
            st.markdown(f"### ðŸ”Ž Search Results for '{search_query}'")
            found = False
            for ch, data in chapters.items():
                if search_query.lower() in ch.lower() or search_query.lower() in data['notes'].lower():
                    if st.button(f"Go to {ch}", key=f"search_{ch}"):
                        st.session_state.selected_chapter = ch; st.rerun()
                    found = True
            if not found: st.warning("No matches found.")
            st.markdown("---")

        # â”€â”€ Chapter Mastery Logic â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        ch_name = st.session_state.selected_chapter
        ch_data = chapters[ch_name]
        users = load_users(); u_data = users[st.session_state.username]["stats"]
        scores = u_data.get("quiz_scores", {}).get(ch_name, [0])
        avg_score = sum(scores)/len(scores) if scores else 0
        
        if avg_score > 90: mastery = "Mastered ðŸ‘‘"; m_color = "#FFD700"
        elif avg_score > 70: mastery = "Advanced ðŸ§ "; m_color = "#7C5CFF"
        elif avg_score > 40: mastery = "Learner ðŸ“š"; m_color = "#32D6FF"
        else: mastery = "Beginner âš›ï¸"; m_color = "#8E98B7"

        # â”€â”€ Dashboard with Mastery Circle â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        dash_col1, dash_col2 = st.columns([2, 1])
        with dash_col1:
            st.markdown(f"""
            <div class="glass-card">
                <h2 style="margin: 0; color: var(--t1);">{ch_name}</h2>
                <p style="color: var(--t2); margin-top: 5px;">Unit Study Roadmap & Progress</p>
                <div style="margin-top: 1.5rem;">
                    <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--t2); margin-bottom: 5px;">
                        <span>Chapter Mastery</span>
                        <span>{int(avg_score)}%</span>
                    </div>
                    <div style="height: 10px; background: rgba(255,255,255,0.05); border-radius: 10px;">
                        <div style="width: {avg_score}%; height: 100%; background: linear-gradient(90deg, var(--neon), var(--accent)); border-radius: 10px;"></div>
                    </div>
                </div>
                <div style="margin-top: 1rem; display: flex; gap: 10px;">
                    <span style="background: {m_color}22; color: {m_color}; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; border: 1px solid {m_color}44;">{mastery}</span>
                    <span style="background: var(--neon)22; color: var(--neon); padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; border: 1px solid var(--neon)44;">PYQs: {len(ch_data.get('pyqs', []))}</span>
                </div>
            </div>
            """, unsafe_allow_html=True)
        
        with dash_col2:
            fig = go.Figure(go.Indicator(
                mode = "gauge+number",
                value = avg_score,
                domain = {'x': [0, 1], 'y': [0, 1]},
                title = {'text': "Mastery Score", 'font': {'size': 16, 'color': 'white'}},
                gauge = {
                    'axis': {'range': [None, 100], 'tickwidth': 1, 'tickcolor': "white"},
                    'bar': {'color': m_color},
                    'bgcolor': "rgba(0,0,0,0)",
                    'borderwidth': 2,
                    'bordercolor': "gray",
                    'steps': [
                        {'range': [0, 40], 'color': 'rgba(255, 0, 0, 0.1)'},
                        {'range': [40, 70], 'color': 'rgba(255, 255, 0, 0.1)'},
                        {'range': [70, 100], 'color': 'rgba(0, 255, 0, 0.1)'}],
                }
            ))
            fig.update_layout(height=200, margin=dict(l=20, r=20, t=40, b=20), paper_bgcolor="rgba(0,0,0,0)", font={'color': "white", 'family': "Arial"})
            st.plotly_chart(fig, use_container_width=True)

        st.markdown("<br>", unsafe_allow_html=True)
        tabs = st.tabs(["ðŸ“– Overview", "ðŸ“ Smart Notes", "âž— Formula Hub", "ðŸ—‚ï¸ Flashcards", "ðŸŽ¯ Quizzes", "ðŸ“œ PYQs & Practice"])
        
        with tabs[0]:
            st.markdown(f"### Welcome to {ch_name} Module")
            col1, col2, col3 = st.columns(3)
            col1.metric("PYQs Available", f"{len(ch_data.get('pyqs', []))}")
            col2.metric("Formulas", f"{len(ch_data.get('formulas', []))}")
            col3.metric("Quizzes", f"{len(ch_data.get('quizzes', []))}")
            
            st.markdown("#### ðŸš€ Chapter Study Roadmap")
            st.info("1. Review Smart Notes â†’ 2. Master Formulas â†’ 3. Practice Flashcards â†’ 4. Solve PYQs")
            
        with tabs[1]:
            st.markdown(ch_data.get("notes", "No notes available."))
            
            c_note1, c_note2 = st.columns(2)
            if c_note1.button("âœ¨ Generate AI Smart Notes", use_container_width=True):
                with st.spinner("AI is crafting personalized revision material..."):
                    note_prompt = f"Create structured 12th Physics Revision Notes for {ch_name}. Include: 1. Core Summary, 2. Formula Cheat Sheet, 3. Mnemonics for difficult concepts, 4. Common Exam Mistakes, 5. High-Yield PYQ trends."
                    res = st.session_state.chat.send_message(note_prompt)
                    st.session_state.current_ai_notes = res.text
                    st.rerun()
            
            if "current_ai_notes" in st.session_state:
                st.markdown("---")
                st.markdown("### ðŸª„ AI Generated Revision Pack")
                st.markdown(st.session_state.current_ai_notes)
                
                pdf_bytes = generate_pdf(f"{ch_name} AI Notes", st.session_state.current_ai_notes)
                if pdf_bytes:
                    st.download_button("ðŸ“¥ Download Smart PDF", pdf_bytes, file_name=f"{ch_name}_AI_Notes.pdf", mime="application/pdf")
                    
            if st.button("Mark as Completed", key=f"comp_{ch_name}", use_container_width=True): 
                mark_topic_completed(ch_name, "Mastery")
            
        with tabs[2]:
            st.markdown("### âž— Formula Hub")
            f_mode = st.toggle("Formula Recall Mode (Hide RHS)")
            for f in ch_data.get("formulas", []):
                col_f, col_u = st.columns([3, 1])
                with col_f:
                    if f_mode:
                        st.write(f"**{f['name']}**: $ {f['formula'].split('=')[0]} = ?$")
                        with st.expander("Reveal"): st.latex(f['formula'])
                    else:
                        st.write(f"**{f['name']}**"); st.latex(f['formula'])
                with col_u:
                    if st.button("Explain", key=f"exp_{f['name']}"):
                        st.session_state.messages.append({"role": "user", "content": f"Explain formula {f['name']}: {f['formula']}"})
                        st.session_state.current_view = "chat"; st.rerun()

        with tabs[3]:
            fc = ch_data.get("flashcards", [])
            if fc:
                if "fidx" not in st.session_state: st.session_state.fidx = 0
                card = fc[st.session_state.fidx % len(fc)]
                st.markdown(f"""
                <div style="background: rgba(255,255,255,0.05); padding: 4rem; border-radius: 20px; text-align: center; border: 2px solid var(--neon); margin-bottom: 1rem;">
                    <h2 style="color: var(--t1);">{card['front']}</h2>
                </div>
                """, unsafe_allow_html=True)
                with st.expander("ðŸ”„ Flip Card"):
                    st.success(f"**Answer:** {card['back']}")
                c1, c2 = st.columns(2)
                if c1.button("â¬…ï¸ Previous", use_container_width=True): st.session_state.fidx -= 1; st.rerun()
                if c2.button("Next âž¡ï¸", use_container_width=True): st.session_state.fidx += 1; st.rerun()
            else: st.warning("No flashcards available.")

        with tabs[4]:
            st.markdown(f"### ðŸŽ¯ Advanced Assessment: {ch_name}")
            difficulty = st.session_state.get("quiz_difficulty", "Medium")
            st.markdown(f"<span style='background: var(--neon)22; color: var(--neon); padding: 5px 15px; border-radius: 15px;'>Mode: Adaptive Exam | Level: {difficulty}</span>", unsafe_allow_html=True)
            
            quizzes = ch_data.get("quizzes", [])
            if quizzes:
                if "quiz_marks" not in st.session_state: st.session_state.quiz_marks = 0
                if "quiz_submitted" not in st.session_state: st.session_state.quiz_submitted = set()
                if "quiz_start_time" not in st.session_state: st.session_state.quiz_start_time = time.time()
                
                elapsed = int(time.time() - st.session_state.quiz_start_time)
                st.write(f"â±ï¸ Time Elapsed: {elapsed//60}m {elapsed%60}s | Current Marks: {st.session_state.quiz_marks}")
                
                max_marks = len(quizzes) * 4
                
                for i, q in enumerate(quizzes):
                    with st.container():
                        st.markdown(f"**Q{i+1}: {q['question']}**")
                        q_key = f"q_{ch_name}_{i}"
                        if q.get("type") == "mcq":
                            ans = st.radio("Select Answer", q['options'], key=q_key)
                        else:
                            ans = st.number_input("Enter Numerical Value", key=q_key)
                            
                        if i not in st.session_state.quiz_submitted:
                            if st.button("Submit Answer", key=f"btn_{ch_name}_{i}"):
                                log_study_time(1)
                                st.session_state.quiz_submitted.add(i)
                                is_correct = (str(ans).strip() == str(q['answer']).strip())
                                if is_correct:
                                    st.session_state.quiz_marks += 4; add_xp(20)
                                    st.success("ðŸŽ¯ Correct! +4 Marks")
                                else:
                                    st.session_state.quiz_marks -= 1
                                    st.error(f"âŒ Incorrect. -1 Mark. Correct: {q['answer']}")
                                st.rerun()
                        else:
                            st.info(f"Question {i+1} Submitted.")
                
                if st.button("Finish Assessment", use_container_width=True):
                    final_acc = (st.session_state.quiz_marks / max_marks) * 100 if max_marks > 0 else 0
                    update_quiz_score(ch_name, int(final_acc), accuracy=final_acc, time_taken=elapsed, difficulty=difficulty, marks_won=st.session_state.quiz_marks)
                    st.balloons(); st.success(f"Exam Completed! Score: {st.session_state.quiz_marks}/{max_marks}")
                    # Reset quiz state
                    del st.session_state.quiz_marks; del st.session_state.quiz_submitted; del st.session_state.quiz_start_time
                    st.rerun()
            else: st.info("Generating personalized questions for this unit...")
        
        with tabs[5]:
            st.markdown("### ðŸ“œ Previous Year Questions")
            for q in ch_data.get("pyqs", []):
                st.write(f"**[{q['year']}]** {q['question']}")
                with st.expander("View Solution"): st.markdown(q['answer'])

        # â”€â”€ Quick Switch Grid â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        st.markdown("---")
        st.markdown("### ðŸ“‚ Quick Switch Chapter")
        ch_keys = list(chapters.keys())
        icons = ["âš›ï¸", "âš¡", "ðŸ§²", "ðŸŒ€", "ðŸŒŠ", "ðŸ”­", "â˜€ï¸", "ðŸ”¬", "ðŸ’¾", "ðŸ“¡"]
        cols = st.columns(5)
        for i, ch in enumerate(ch_keys):
            if cols[i%5].button(f"{icons[i%10]} {ch[:12]}", key=f"grid_{i}", use_container_width=True, help=ch):
                st.session_state.selected_chapter = ch; st.rerun()
        
        if st.button("Back to Chat", use_container_width=True): st.session_state.current_view = "chat"; st.rerun()
        
        pdf_bytes = generate_pdf(f"{ch_name} Revision Kit", ch_data.get("notes", ""))
        st.download_button(label=f"ðŸ“¥ Download {ch_name} PDF Kit", data=pdf_bytes, file_name=f"{ch_name}_Kit.pdf", mime="application/pdf", use_container_width=True)

    elif view == "leaderboard":
        st.markdown("<h1 style='text-align: center; color: var(--neon);'>ðŸ† Global Leaderboard</h1>", unsafe_allow_html=True)
        board = get_leaderboard()
        df = pd.DataFrame(board)
        st.table(df)
        if st.button("Back to Chat", use_container_width=True): st.session_state.current_view = "chat"; st.rerun()

    elif view == "analytics":
        st.markdown("<h1 style='text-align: center; color: var(--neon); letter-spacing: 2px;'>ðŸ“Š ACADEMIC CONTROL CENTER</h1>", unsafe_allow_html=True)
        users = load_users(); stats = users[st.session_state.username]["stats"]
        history = stats.get("quiz_history", [])
        
        # â”€â”€ Top Section: Key Metrics â”€â”€
        st.markdown("<div class='glass-card'>", unsafe_allow_html=True)
        c1, c2, c3, c4 = st.columns(4)
        readiness = get_exam_readiness()
        with c1:
            st.metric("Exam Readiness", f"{readiness}%")
            st.progress(readiness/100)
        with c2:
            st.metric("Total Study Time", f"{int(sum([l['duration'] for l in stats.get('study_logs', [])]))}m")
        with c3:
            st.metric("Mastery Level", stats.get("rank", "Novice"))
        with c4:
            st.metric("Day Streak", f"ðŸ”¥ {stats.get('streak', 1)}")
        st.markdown("</div>", unsafe_allow_html=True)

        # â”€â”€ Middle Section: Visualization â”€â”€
        col_l, col_r = st.columns([2, 1])
        with col_l:
            st.markdown("### ðŸ“ˆ Accuracy & Growth")
            if history:
                acc_df = pd.DataFrame([{"Date": q['date'][:10], "Accuracy": q['accuracy']} for q in history])
                fig_acc = px.area(acc_df, x="Date", y="Accuracy", line_color="#32D6FF")
                fig_acc.update_layout(paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)", font_color="white", height=300, margin=dict(l=0,r=0,t=20,b=0))
                st.plotly_chart(fig_acc, use_container_width=True)
            else: st.info("No quiz data yet.")

        with col_r:
            st.markdown("### ðŸ•¸ï¸ Strength Radar")
            cats = ['Electricity', 'Magnetism', 'Optics', 'Modern', 'Syllabus']
            # Map chapters to categories
            cat_map = {
                'Electricity': ['Electrostatics', 'Capacitance', 'Current Electricity'],
                'Magnetism': ['Magnetism', 'EMI & AC'],
                'Optics': ['Ray Optics', 'Wave Optics'],
                'Modern': ['Dual Nature & Atoms', 'Semiconductors', 'EM Waves'],
                'Syllabus': list(chapters.keys())
            }
            vals = []
            for c in cats:
                chaps = cat_map[c]
                c_scores = []
                for ch in chaps:
                    if ch in stats.get("quiz_scores", {}):
                        s_list = stats["quiz_scores"][ch]
                        c_scores.append(sum(s_list)/len(s_list))
                vals.append(sum(c_scores)/len(c_scores) if c_scores else 0)

            fig_radar = go.Figure(data=go.Scatterpolar(r=vals, theta=cats, fill='toself', line_color='#32D6FF'))
            fig_radar.update_layout(polar=dict(radialaxis=dict(visible=True, range=[0, 100])), showlegend=False, paper_bgcolor="rgba(0,0,0,0)", font_color="white", height=300, margin=dict(l=40,r=40,t=40,b=40))
            st.plotly_chart(fig_radar, use_container_width=True)

        # â”€â”€ Consistency Heatmap â”€â”€
        st.markdown("### ðŸ—“ï¸ Study Consistency (Last 30 Days)")
        h_fig = get_consistency_heatmap()
        if h_fig: st.plotly_chart(h_fig, use_container_width=True)
        else: st.info("Start studying to see your consistency heatmap!")

        # â”€â”€ Bottom Section: AI Insights & Weakness â”€â”€
        st.markdown("---")
        col_bl, col_br = st.columns(2)
        with col_bl:
            st.markdown("### ðŸ§  AI Learning Insights")
            for insight in get_ai_insights():
                st.markdown(f"- {insight}")
        
        with col_br:
            st.markdown("### âš ï¸ Weak Area Recovery")
            weak = stats.get("weak_chapters", [])
            if weak:
                for w in weak:
                    c_rec, b_rec = st.columns([3, 1])
                    c_rec.warning(f"**{w}** - Accuracy < 50%")
                    if b_rec.button("Retry", key=f"rec_{w}"):
                        st.session_state.selected_chapter = w; st.session_state.current_view = "learn"; st.rerun()
            else: st.success("No critical weaknesses! You're exam-ready.")

        if st.button("Back to Chat", use_container_width=True): st.session_state.current_view = "chat"; st.rerun()

    elif view == "store":
        st.markdown("<h1 style='text-align: center; color: var(--neon);'>ðŸ’Ž Reward Store</h1>", unsafe_allow_html=True)
        users = load_users(); stats = users[st.session_state.username]["stats"]
        st.markdown(f"### ðŸª™ Balance: {stats.get('coins', 0)} Coins")
        
        c1, c2 = st.columns(2)
        with c1:
            st.markdown("#### ðŸ›¡ï¸ Streak Shield")
            st.write("Protects your streak for 1 day if you miss a login.")
            st.write("**Price: 200 Coins**")
            if st.button("Buy Shield"): buy_item("Streak Shield", 200); st.rerun()
        with c2:
            st.markdown("#### âš¡ XP Booster (Coming Soon)")
            st.write("Double XP for the next 30 minutes.")
            st.button("Locked", disabled=True)
            
        if st.button("Back to Chat", use_container_width=True): st.session_state.current_view = "chat"; st.rerun()


    elif view == "bookmarks":
        st.header("ðŸ”– Your Bookmarks")
        users = load_users(); bm = users[st.session_state.username].get("bookmarks", [])
        for b in bm:
            with st.chat_message(b['role']): st.markdown(b['content']); st.caption(b['time'])
        if st.button("Back to Chat"): st.session_state.current_view = "chat"; st.rerun()

    else: # Chat View
        if not st.session_state.messages:
            lottie = load_lottie("https://assets10.lottiefiles.com/packages/lf20_q5pk6hy1.json")
            if lottie: st_lottie(lottie, height=250)
            
    # Main content wrapper for animations
    st.markdown("<div class='view-transition'>", unsafe_allow_html=True)
    
    if view == "chat":
        st.markdown(f"<h1 class='hero-text' style='text-align:center;'>âš¡ {st.session_state.personality}</h1>", unsafe_allow_html=True)
        st.markdown(f"<p style='text-align:center; color: var(--t2); margin-bottom: 2rem;'>{st.session_state.chat_title}</p>", unsafe_allow_html=True)
        users = load_users()
        today_str = str(datetime.now().date())
        last_daily = users[st.session_state.username].get("stats", {}).get("last_daily_challenge", "")
        
        if last_daily != today_str:
            if st.button("âš¡ Daily Challenge", use_container_width=True):
                users[st.session_state.username]["stats"]["last_daily_challenge"] = today_str
                save_users(users)
                st.session_state.messages.append({"role": "user", "content": "Daily Challenge"}); st.rerun()
        else:
            st.success("âœ… Daily Challenge Completed for Today!")

        for m in st.session_state.messages:
            with st.chat_message(m["role"]):
                st.markdown(m["content"])
                if "image" in m: st.image(m["image"], width=400)

        st.markdown('<div style="position:fixed;bottom:85px;left:280px;z-index:1001">', unsafe_allow_html=True)
        attached_file = st.file_uploader("ðŸ“Ž", type=["jpg", "png", "jpeg"], label_visibility="collapsed", key="chat_attach")
        st.markdown('</div>', unsafe_allow_html=True)

        if st.session_state.messages and st.session_state.messages[-1]["role"] == "user" and st.session_state.messages[-1]["content"] == "Daily Challenge":
            with st.chat_message("assistant"):
                with st.spinner("Creating challenge..."):
                    res = st.session_state.chat.send_message("Generate a 10-question Physics challenge based on the 12th grade syllabus.")
                    ans = res.text; st.markdown(ans)
                    st.session_state.messages.append({"role": "assistant", "content": ans}); save_chat_history(); st.rerun()

        if prompt := st.chat_input("Ask Physics..."):
            # Command Handling
            cmd = prompt.lower().strip()
            if cmd in ["/strict", "/mentor", "/exam", "/revision"]:
                mapping = {"/strict": "Strict Teacher", "/mentor": "Friendly Mentor", "/exam": "Exam Coach", "/revision": "Fast Revision Mode"}
                st.session_state.personality = mapping[cmd]
                st.toast(f"Switched to {st.session_state.personality} Mode! ðŸ‘©â€ðŸ«")
                st.rerun()

            user_msg = {"role": "user", "content": prompt}
            img = None
            if attached_file: 
                img = Image.open(attached_file)
                user_msg["image"] = img
                st.toast("ðŸ“¸ Image received. Analyzing visual context...")
            st.session_state.messages.append(user_msg)
            with st.chat_message("user"):
                st.markdown(prompt)
                if img: st.image(img, width=400)
            
            with st.chat_message("assistant"):
                ph = st.empty(); full = ""
                
                # â”€â”€ Multi-Agent Routing â”€â”€
                intent = orchestrate_intent(prompt)
                agent_context = AGENT_PROMPTS[intent]
                st.caption(f"ðŸ§  Specialized Agent Active: **{intent} Agent**")
                
                with st.spinner(f"Agent {intent} is processing your request..."):
                    vision_prompt = f"""
                    {agent_context}
                    
                    CURRENT PERSONALITY: {st.session_state.personality}
                    STUDENT STATUS: {st.session_state.username} | Exam Readiness: {get_exam_readiness()}%
                    
                    TASK: Answer the query using the 12th Physics Syllabus logic.
                    User Query: {prompt}
                    """
                    p_list = [vision_prompt]
                    if img: p_list.append(img)
                    
                    res = st.session_state.chat.send_message(p_list); ans = res.text
                    
                    # Heuristic for tracking mistakes/topics
                    if "incorrect" in ans.lower() or "wrong" in ans.lower() or "mistake" in ans.lower():
                        st.session_state.mistakes.append(prompt[:50])
                        st.session_state.performance["accuracy"] = max(0, st.session_state.performance["accuracy"] - 5)
                    else:
                        add_xp(15, coin_reward=True) 
                        log_study_time(2) # 2 mins for each thoughtful exchange
                    
                    # Check Missions (Heuristic)
                    missions = get_daily_missions()
                    stats = load_users()[st.session_state.username]["stats"]
                    if "Ask 3 Physics questions" in [m['task'] for m in missions['tasks']]:
                        # Simple count based on session messages
                        chat_count = len([m for m in st.session_state.messages if m['role'] == 'user'])
                        if chat_count >= 3: st.toast("ðŸŽ¯ Mission Accomplished: Ask 3 questions!")
                    
                    for chunk in re.split(r'(\s+)', ans):
                        full += chunk; ph.markdown(full + "â–Œ"); time.sleep(0.005)
                    ph.markdown(ans)
            st.session_state.messages.append({"role": "assistant", "content": ans})
            save_chat_history(); st.rerun()

