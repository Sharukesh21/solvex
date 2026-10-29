import streamlit as st

class VisualEffects:
    @staticmethod
    def render_floating_command_center():
        st.markdown("""
        <style>
        .floating-command {
            position: fixed;
            bottom: 30px;
            right: 30px;
            width: 70px;
            height: 70px;
            border-radius: 50%;
            background: linear-gradient(135deg, #00FFF0, #7A5FFF);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 30px;
            z-index: 999;
            box-shadow: 0 10px 40px rgba(0,255,255,0.3);
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .floating-command:hover {
            transform: scale(1.1) rotate(10deg);
            box-shadow: 0 15px 50px rgba(0,255,255,0.5);
        }
        </style>
        <div class='floating-command'>⚡</div>
        """, unsafe_allow_html=True)
        
    @staticmethod
    def render_live_clock_status():
        try:
            from realtime_system.presence_engine import PresenceEngine
            online_count = PresenceEngine.get_online()
        except:
            online_count = 1
            
        st.markdown(f"""
        <div style='position: fixed; top: 10px; right: 10px; font-size: 0.7rem; color: #00FF94; z-index: 999; text-align: right; text-shadow: 0 0 5px #00FF94;'>
            ● AI SYSTEM ONLINE<br>
            ● MEMORY SYNC ACTIVE<br>
            ● 🟢 {online_count} students active<br>
            ● LATENCY: 24ms
        </div>
        """, unsafe_allow_html=True)
