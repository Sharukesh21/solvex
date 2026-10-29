# pages/mentor.py
import streamlit as st
import logging
from utils.state import get_users, mark_dirty
from backend.voice_engine import VoiceMentorEngine
from services.ai_service import AIService

def render_voice_mentor(get_cognitive_instruction_fn, save_chat_history_fn):
    stats = get_users().get(st.session_state.username, {}).get("stats", {})
    voice_profile = VoiceMentorEngine.get_mentor_voice(stats)
    
    st.markdown(f"<h1 style='text-align:center; color: var(--neon); letter-spacing: 2px; font-family: Plus Jakarta Sans, sans-serif;'>🎤 Live Voice AI Mentor</h1>", unsafe_allow_html=True)
    
    # ── Voice Hub UI ──
    c1, c2, c3 = st.columns([1, 2, 1])
    with c1:
        st.markdown(f"""
        <div class='glass-card' style='text-align:center; border:2px solid {voice_profile['color']};'>
            <h4>Active Mentor</h4>
            <p style='font-size:3rem; margin:0;'>{voice_profile['emoji']}</p>
            <b style='color:{voice_profile['color']};'>{voice_profile['name']}</b>
        </div>
        """, unsafe_allow_html=True)
    with c2:
        st.markdown(f"""
        <div class="ai-presence-orb-container" style='transform: scale(0.8); margin-top:-20px;'>
            <div class="neural-ring neural-ring-1" style='border-top: 3px solid {voice_profile['color']}; border-right: 3px solid transparent;'></div>
            <div class="neural-ring neural-ring-2" style='border-bottom: 3px solid {voice_profile['color']}; border-left: 3px solid transparent;'></div>
            <div class="neural-ring neural-ring-3"></div>
            <div class="ai-presence-orb" style='box-shadow: 0 0 40px {voice_profile['color']}; background: linear-gradient(135deg, {voice_profile['color']}, #000);'></div>
        </div>
        <p style='text-align:center; color:var(--t2);'>*Listening to microphone...*</p>
        """, unsafe_allow_html=True)
    with c3:
        v_conf = st.session_state.get("voice_confidence", 100)
        st.markdown(f"""
        <div class='glass-card' style='text-align:center;'>
            <h4>Speech Confidence</h4>
            <h1 style='color:{"#00FF94" if v_conf > 70 else "#FFD700" if v_conf > 40 else "#FF3131"}; margin:0;'>{v_conf}%</h1>
        </div>
        """, unsafe_allow_html=True)
        
    st.markdown("### 🗣️ Live Transcript")
    for m in st.session_state.messages:
        with st.chat_message(m["role"]):
            st.markdown(m["content"], unsafe_allow_html=True)

    # ── Real Microphone Input ─────────────────────────────────────────────
    try:
        from streamlit_mic_recorder import mic_recorder
        mic_available = True
    except ImportError:
        mic_available = False

    prompt = None  # will be set by mic OR typed input

    if mic_available:
        st.markdown("**🎤 Speak to your Mentor:**")
        audio = mic_recorder(
            start_prompt="🎙️ Start Recording",
            stop_prompt="⏹️ Stop & Transcribe",
            just_once=True,          # returns one recording per interaction
            use_container_width=True,
            key="voice_recorder"
        )

        if audio and audio.get("bytes"):
            with st.spinner("📡 Transcribing speech..."):
                try:
                    prompt = VoiceMentorEngine.transcribe_audio(audio["bytes"])
                    st.success(f'🎤 You said: **"{prompt}"**')
                except Exception as e:
                    logging.exception("Voice transcription failed")
                    st.error("❌ Voice processing failed")
                    st.exception(e)
                    st.info("💡 Tip: Make sure your browser has microphone permission (🔒 icon → Allow Microphone).")
    else:
        st.warning("📦 `streamlit-mic-recorder` not installed. Run: `pip install streamlit-mic-recorder`")

    # ── Typed Fallback ────────────────────────────────────────────────────
    typed = st.chat_input("Or type your question here...")
    if typed and not prompt:
        prompt = typed

    # ── Process Prompt (from mic OR typed) ───────────────────────────────
    if prompt:
        analysis = VoiceMentorEngine.analyze_spoken_text(prompt)
        st.session_state.voice_confidence = analysis["confidence"]

        student_msg = f"🎤 *[Transcribed]* {prompt}"
        st.session_state.messages.append({"role": "user", "content": student_msg})
        with st.chat_message("user"):
            st.markdown(student_msg, unsafe_allow_html=True)

        with st.chat_message("assistant"):
            if analysis["is_stressed"]:
                st.warning(
                    f"🧠 **Cognitive Voice Engine:** Stress detected. "
                    f"{voice_profile['name']} shifting to supportive tone."
                )

            ph = st.empty()
            with st.spinner(f"Synthesizing {voice_profile['name']}'s response..."):
                sys_inst = get_cognitive_instruction_fn(voice_profile["name"])
                ans = AIService.safe_generate(prompt, system_instruction=sys_inst, client_id=st.session_state.username)
                spoken_reply = VoiceMentorEngine.generate_spoken_response(ans, voice_profile)

            ph.markdown(spoken_reply, unsafe_allow_html=True)

            # ── Real Text-to-Speech Audio Playback ────────────────────
            with st.spinner("🔊 Generating voice reply..."):
                try:
                    audio_bytes = VoiceMentorEngine.synthesize_speech(ans, voice_profile)
                    st.audio(audio_bytes, format="audio/mp3", autoplay=True)
                except Exception as e:
                    logging.exception("Audio synthesis / playback failed")
                    st.warning(f"🔇 Audio playback unavailable: {e}")

            st.session_state.messages.append({"role": "assistant", "content": spoken_reply})
            save_chat_history_fn()
            st.rerun()
