import streamlit as st

class MotionEngine:
    FADE_UP = "fade-up"
    SCALE_IN = "scale-in"
    SLIDE_LEFT = "slide-left"

    @staticmethod
    def apply(animation):
        return f"motion-{animation}"

    @staticmethod
    def inject_styles():
        st.markdown("""
        <style>
        .motion-fade-up {
            animation: fadeUp 0.6s ease;
        }

        @keyframes fadeUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        
        .motion-scale-in {
            animation: scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        
        @keyframes scaleIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
        </style>
        """, unsafe_allow_html=True)
