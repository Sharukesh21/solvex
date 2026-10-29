import streamlit as st

class AnimationEngine:
    @staticmethod
    def inject_styles():
        st.markdown("""
        <style>
        .skeleton {
            background: linear-gradient(
                90deg,
                rgba(255,255,255,0.02),
                rgba(255,255,255,0.08),
                rgba(255,255,255,0.02)
            );
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite linear;
            border-radius: 8px;
            height: 20px;
            margin-bottom: 10px;
            display: block;
        }
        
        .skeleton-block {
            height: 100px;
            border-radius: 12px;
        }
        
        .skeleton-circle {
            width: 50px;
            height: 50px;
            border-radius: 50%;
        }

        @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
        }
        
        .pulse {
            animation: pulseGlow 2s infinite;
        }

        @keyframes pulseGlow {
            0% { box-shadow: 0 0 0 rgba(var(--theme-primary-rgb, 0,245,255), 0.2); }
            50% { box-shadow: 0 0 40px rgba(var(--theme-primary-rgb, 0,245,255), 0.4); }
            100% { box-shadow: 0 0 0 rgba(var(--theme-primary-rgb, 0,245,255), 0.2); }
        }
        
        .page-enter {
            animation: pageFade 0.5s ease;
        }
        
        .stagger-1 { animation: fadeUp 0.6s ease forwards; animation-delay: 0.1s; opacity: 0; }
        .stagger-2 { animation: fadeUp 0.6s ease forwards; animation-delay: 0.2s; opacity: 0; }
        .stagger-3 { animation: fadeUp 0.6s ease forwards; animation-delay: 0.3s; opacity: 0; }
        
        .ripple {
            position: relative;
            overflow: hidden;
            transform: translate3d(0, 0, 0);
        }
        .ripple:after {
            content: "";
            display: block;
            position: absolute;
            width: 100%;
            height: 100%;
            top: 0;
            left: 0;
            pointer-events: none;
            background-image: radial-gradient(circle, #fff 10%, transparent 10.01%);
            background-repeat: no-repeat;
            background-position: 50%;
            transform: scale(10, 10);
            opacity: 0;
            transition: transform .5s, opacity 1s;
        }
        .ripple:active:after {
            transform: scale(0, 0);
            opacity: .2;
            transition: 0s;
        }
        </style>
        """, unsafe_allow_html=True)
