# pages/battle.py
import streamlit as st
import time
import random
import logging
from utils.state import get_users, mark_dirty
from backend.multiplayer_engine import MultiplayerEngine
from backend.gamification_engine import GamificationEngine
from backend.memory_engine import MemoryEngine

def load_chapters():
    import json
    import os
    path = "data/chapters.json"
    if not os.path.exists(path): return {}
    with open(path, "r", encoding="utf-8") as f: return json.load(f)

def get_opponent_name():
    bots = ["QuantumMaster99", "PhysicPulse_AI", "NewtonGhost", "Relativity_Pro", "AtomSmasher"]
    return random.choice(bots)

def render_pvp_arena():
    uname = st.session_state.username
    users = get_users()
    
    st.markdown("<h1 style='text-align: center; color: var(--neon); font-family: Plus Jakarta Sans;'>🌍 GLOBAL RANKED ARENA</h1>", unsafe_allow_html=True)
    
    if "pvp_state" not in st.session_state:
        st.session_state.pvp_state = "lobby"
        
    if st.session_state.pvp_state == "lobby":
        my_mmr = MultiplayerEngine.calculate_skill_rating(users[uname].get("stats", {}))
        my_rank = MultiplayerEngine.get_rank_tier(my_mmr)
        
        st.markdown(f"""
        <div class='glass-card' style='text-align:center;'>
            <h2>Your Rank: <span style='color:#FFD700;'>{my_rank}</span></h2>
            <p style='color:var(--t2);'>MMR: {my_mmr} | Status: Ready for Battle</p>
        </div>
        """, unsafe_allow_html=True)
        
        if st.button("🔥 FIND MATCH (RANKED)", use_container_width=True):
            st.session_state.pvp_state = "searching"
            st.rerun()
            
    elif st.session_state.pvp_state == "searching":
        with st.spinner("Searching for opponent in same MMR bracket..."):
            time.sleep(2) # Simulate latency check
            opp = MultiplayerEngine.search_match(uname, users)
            st.session_state.pvp_opponent = opp
            st.session_state.pvp_state = "matched"
            st.rerun()
            
    elif st.session_state.pvp_state == "matched":
        opp = st.session_state.pvp_opponent
        st.markdown(f"""
        <div style='display:flex; justify-content:space-between; align-items:center; background:rgba(0,0,0,0.5); padding:2rem; border-radius:12px; border:1px solid rgba(255,255,255,0.1); margin:2rem 0;'>
            <div style='text-align:center;'>
                <h2>👤 {uname}</h2>
                <p style='color:var(--neon); margin:0;'>Your Rank</p>
            </div>
            <h1 style='color:#FF3131; font-style:italic;'>VS</h1>
            <div style='text-align:center;'>
                <h2>{opp['avatar']} {opp['name']}</h2>
                <p style='color:#FFD700; margin:0;'>Rank: {opp['rank']} ({opp['mmr']} MMR)</p>
                <p style='color:#00FF94; font-size:0.8rem; margin:0;'>Ping: {opp['ping']}</p>
            </div>
        </div>
        """, unsafe_allow_html=True)
        
        if st.button("⚡ ACCEPT BATTLE", use_container_width=True):
            st.session_state.pvp_state = "active"
            st.session_state.pvp_round = 0
            st.session_state.pvp_scores = {"user": 0, "opp": 0}
            chapters = load_chapters(); all_qs = []
            for c in chapters: all_qs.extend(chapters[c].get("quizzes", []))
            st.session_state.pvp_qs = random.sample(all_qs, 5)
            st.session_state.pvp_start_time = time.time()
            st.rerun()
            
    elif st.session_state.pvp_state == "active":
        idx = st.session_state.pvp_round
        if idx >= len(st.session_state.pvp_qs):
            st.session_state.pvp_state = "results"
            st.rerun()
            
        q = st.session_state.pvp_qs[idx]
        opp = st.session_state.pvp_opponent
        
        c1, c2, c3 = st.columns(3)
        c1.markdown(f"<h3 style='color:var(--neon);'>You: {st.session_state.pvp_scores['user']}</h3>", unsafe_allow_html=True)
        c2.markdown(f"<div style='text-align:center;'>Round {idx+1}/5</div>", unsafe_allow_html=True)
        c3.markdown(f"<h3 style='text-align:right; color:#FF3131;'>{opp['name']}: {st.session_state.pvp_scores['opp']}</h3>", unsafe_allow_html=True)
        
        st.markdown(f"<div class='glass-card' style='border-top:3px solid #32D6FF;'><h4>{q['question']}</h4></div>", unsafe_allow_html=True)
        
        ans = st.radio("Select quick:", q['options'], key=f"pvp_q_{idx}")
        
        if st.button("⚡ LOCK ANSWER", use_container_width=True):
            reaction_time = time.time() - st.session_state.pvp_start_time
            is_correct = (ans == q['answer'])
            
            u_score = MultiplayerEngine.calculate_speed_score(reaction_time, is_correct)
            st.session_state.pvp_scores['user'] += u_score
            
            if is_correct: st.success(f"🎯 Correct! Response: {reaction_time:.2f}s (+{u_score} pts)")
            else: st.error("❌ Incorrect!")
            
            opp_correct = random.random() > 0.4
            opp_time = random.uniform(1.5, 8.0)
            o_score = MultiplayerEngine.calculate_speed_score(opp_time, opp_correct)
            st.session_state.pvp_scores['opp'] += o_score
            
            if opp_correct: st.warning(f"⚠️ {opp['name']} answered in {opp_time:.2f}s! (+{o_score} pts)")
            else: st.info(f"🛡️ {opp['name']} missed!")
            
            st.session_state.pvp_round += 1
            st.session_state.pvp_start_time = time.time()
            time.sleep(1.5); st.rerun()
            
    elif st.session_state.pvp_state == "results":
        my_score = st.session_state.pvp_scores['user']
        opp_score = st.session_state.pvp_scores['opp']
        result = MultiplayerEngine.resolve_match(my_score, opp_score, users[uname].get("stats", {}))
        
        users[uname]["stats"].setdefault("gamification", {})["mmr"] = result["new_mmr"]
        mark_dirty()
        
        if result["status"] == "VICTORY":
            st.balloons(); st.markdown(f"<h1 style='text-align:center; color:#FFD700;'>🏆 VICTORY!</h1>", unsafe_allow_html=True)
        elif result["status"] == "DEFEAT":
            st.markdown(f"<h1 style='text-align:center; color:#FF3131;'>💀 DEFEAT</h1>", unsafe_allow_html=True)
        else:
            st.markdown(f"<h1 style='text-align:center; color:#32D6FF;'>🤝 DRAW</h1>", unsafe_allow_html=True)
            
        st.markdown(f"""
        <div class='glass-card' style='text-align:center;'>
            <h3>Rank Update: <span style='color:var(--neon);'>{result['new_rank']}</span></h3>
            <h1 style='color:{"#00FF94" if result["mmr_delta"] >= 0 else "#FF3131"};'>
                {"+" if result["mmr_delta"] >= 0 else ""}{result["mmr_delta"]} MMR
            </h1>
            <p style='color:var(--t2);'>Total MMR: {result['new_mmr']}</p>
        </div>
        """, unsafe_allow_html=True)
        
        if st.button("RETURN TO LOBBY", use_container_width=True):
            st.session_state.pvp_state = "lobby"; st.rerun()

def render_battle_lobby():
    st.markdown("<h1 style='text-align: center; color: var(--neon);'>⚔️ Physics Arena</h1>", unsafe_allow_html=True)
    st.markdown("<div class='glass-card' style='text-align:center;'><h3>Real-Time Global Battle</h3><p>Compete against physics masters around the world.</p></div>", unsafe_allow_html=True)
    
    if st.button("🚀 ENTER MATCHMAKING", use_container_width=True):
        st.session_state.battle_status = "searching"
        st.rerun()

def render_matchmaking():
    st.markdown("<h2 style='text-align: center;'>📡 Searching for Worthy Opponent...</h2>", unsafe_allow_html=True)
    st.markdown("<div class='radar'></div>", unsafe_allow_html=True)
    
    if "search_start" not in st.session_state: st.session_state.search_start = time.time()
    elapsed = time.time() - st.session_state.search_start
    
    if elapsed < 3:
        ph = st.empty()
        msgs = ["🧠 Analyzing your skill level...", "🔍 Scanning global server...", "⚡ Preparing physics arena..."]
        ph.info(msgs[int(elapsed) % 3])
        time.sleep(1); st.rerun()
    else:
        st.session_state.opponent = get_opponent_name()
        st.session_state.battle_status = "found"
        st.rerun()

def render_battle_intro():
    uname = st.session_state.username
    ch_name = st.session_state.get("selected_chapter", "Electrostatics")
    
    try:
        boss_data = GamificationEngine.get_boss_data(ch_name)
    except Exception as e:
        logging.exception(f"Failed to get boss data for chapter {ch_name}")
        boss_data = {"name": f"The Phantom of {ch_name}", "max_hp": 100, "type": "Unknown", "color": "#FF3131"}
        
    st.session_state.boss_data = boss_data
    
    st.markdown("<div class='battle-header'>⚔️ BOSS BATTLE ⚔️</div>", unsafe_allow_html=True)
    c1, c2, c3 = st.columns([2, 1, 2])
    with c1:
        st.markdown(f"<div class='player-card' style='border-top: 4px solid var(--neon);'><h3>{uname}</h3><p>Status: Ready</p></div>", unsafe_allow_html=True)
    with c2:
        st.markdown("<div style='text-align:center; padding-top:2rem;'><span class='vs-badge'>VS</span></div>", unsafe_allow_html=True)
    with c3:
        st.markdown(f"<div class='player-card' style='border-top: 4px solid {boss_data['color']};'><h3>{boss_data['name']}</h3><p>Type: {boss_data['type']} Entity</p></div>", unsafe_allow_html=True)
    
    if st.button("🔥 INITIATE COMBAT", use_container_width=True):
        st.session_state.battle_status = "active"
        st.session_state.battle_round = 0
        st.session_state.battle_u_hp = 100
        st.session_state.battle_boss_hp = boss_data["max_hp"]
        st.session_state.battle_combo = 0
        
        # Load Boss questions based on chapter
        chapters = load_chapters()
        all_qs = chapters.get(ch_name, {}).get("quizzes", [])
        if len(all_qs) < 5:
            for c in chapters: all_qs.extend(chapters[c].get("quizzes", []))
        st.session_state.battle_qs = random.sample(all_qs, min(10, len(all_qs)))
        st.rerun()

def render_battle_arena(lottie_success_source, add_xp_fn):
    idx = st.session_state.battle_round
    boss_data = st.session_state.boss_data
    u_hp = st.session_state.battle_u_hp
    b_hp = st.session_state.battle_boss_hp
    
    # ── Cinematic Health Bars ──
    st.markdown(f"""
    <div style='display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;'>
        <div style='width:45%;'>
            <b style='color:var(--neon);'>{st.session_state.username} (HP: {u_hp}/100)</b>
            <div style='background:rgba(255,255,255,0.1); height:12px; border-radius:6px; overflow:hidden; margin-top:5px; border:1px solid rgba(157, 80, 255, 0.3);'>
                <div style='background:linear-gradient(90deg, #32D6FF, #A06BFF); width:{max(0, u_hp)}%; height:100%; transition: width 0.5s;'></div>
            </div>
        </div>
        <h2 style='margin:0; color:#FF3131; font-weight:800; font-style:italic;'>VS</h2>
        <div style='width:45%; text-align:right;'>
            <b style='color:{boss_data['color']};'>{boss_data['name']} (HP: {b_hp}/{boss_data['max_hp']})</b>
            <div style='background:rgba(255,255,255,0.1); height:12px; border-radius:6px; overflow:hidden; margin-top:5px; border:1px solid rgba(255, 49, 49, 0.3);'>
                <div style='background:linear-gradient(90deg, #FF3131, #FFD700); width:{max(0, (b_hp/boss_data['max_hp'])*100)}%; height:100%; transition: width 0.5s; float:right;'></div>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)
    
    if u_hp <= 0 or b_hp <= 0 or idx >= len(st.session_state.battle_qs):
        # Battle Resolution
        if b_hp <= 0:
            st.balloons()
            from streamlit_lottie import st_lottie
            if lottie_success_source:
                try:
                    st_lottie(lottie_success_source, height=200, key="battle_win")
                except Exception:
                    pass
            st.markdown(f"<h1 style='text-align:center; color:#FFD700;'>🏆 BOSS DEFEATED!</h1>", unsafe_allow_html=True)
            st.markdown(f"<p style='text-align:center;'>You crushed {boss_data['name']}!</p>", unsafe_allow_html=True)
            try:
                from backend.event_broker import EventBroker, EventTypes
                users = get_users()
                EventBroker.emit(EventTypes.BOSS_DEFEATED, {
                    "username": st.session_state.username,
                    "users_db": users,
                    "boss_name": boss_data['name']
                })
            except Exception as e:
                logging.exception("Failed to emit BOSS_DEFEATED event")
            
        else:
            st.markdown(f"<h1 style='text-align:center; color:#FF3131;'>💀 YOU DIED</h1>", unsafe_allow_html=True)
            st.markdown(f"<p style='text-align:center;'>{boss_data['name']} overwhelmed you. Study your notes and return stronger.</p>", unsafe_allow_html=True)
        
        if st.button("RETURN TO HUB", use_container_width=True):
            st.session_state.battle_status = "lobby"; st.session_state.current_view = "dashboard"; st.rerun()
        return

    # ── Active Combat Phase ──
    q = st.session_state.battle_qs[idx]
    combo = st.session_state.battle_combo
    combo_text = f"🔥 COMBO x{combo} ACTIVE!" if combo > 1 else "Phase Active"
    
    st.markdown(f"""
    <div style='background:rgba(0,0,0,0.5); padding:1rem; border-radius:12px; border:2px solid {boss_data['color']}; margin-bottom:1rem;'>
        <p style='color:{boss_data['color']}; font-weight:800; font-size:0.8rem; margin:0 0 10px 0;'>⚠️ {boss_data['name'].upper()} CASTS A CHALLENGE: {combo_text}</p>
        <h4 style='margin:0;'>{q['question']}</h4>
    </div>
    """, unsafe_allow_html=True)
    
    ans = st.radio("Select your counter-attack:", q['options'], key=f"boss_q_{idx}")
    
    if st.button("⚡ EXECUTE COUNTER-ATTACK", use_container_width=True):
        if ans == q['answer']:
            base_dmg = 25
            combo_multiplier = 1.0 + (combo * 0.2)
            dmg = int(base_dmg * combo_multiplier)
            st.session_state.battle_boss_hp -= dmg
            st.session_state.battle_combo += 1
            st.success(f"🎯 CRITICAL STRIKE! -{dmg} HP to Boss!")
            try:
                users = get_users()
                users = MemoryEngine.log_solving_speed(st.session_state.username, users, "Boss Battle", 10.0, True)
                mark_dirty()
            except Exception as e:
                logging.exception("Failed to update accuracy streak on combat hit")
        else:
            boss_dmg = random.randint(20, 35)
            st.session_state.battle_u_hp -= boss_dmg
            st.session_state.battle_combo = 0
            st.error(f"❌ ATTACK FAILED! Boss strikes back for -{boss_dmg} HP!")
            try:
                users = get_users()
                users = MemoryEngine.log_solving_speed(st.session_state.username, users, "Boss Battle", 10.0, False)
                mark_dirty()
            except Exception as e:
                logging.exception("Failed to update accuracy streak on combat miss")
            
        st.session_state.battle_round += 1
        time.sleep(1.5); st.rerun()
