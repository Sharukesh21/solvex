import streamlit as st

class GlassEngine:
    @staticmethod
    def inject_styles():
        st.markdown("""
        <style>
        .glass-card {
            background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03));
            backdrop-filter: blur(24px);
            -webkit-backdrop-filter: blur(24px);
            border: 1px solid rgba(255,255,255,0.08);
            box-shadow: 0 8px 32px rgba(0,0,0,0.3);
            border-radius: 30px;
            padding: 24px;
            transition: all 0.35s cubic-bezier(0.25, 0.8, 0.25, 1);
            margin-bottom: 20px;
            position: relative;
            overflow: hidden;
        }

        .glass-card::before {
            content: "";
            position: absolute;
            top: 0; left: -100%;
            width: 50%; height: 100%;
            background: linear-gradient(to right, transparent, rgba(255,255,255,0.05), transparent);
            transform: skewX(-20deg);
            transition: all 0.5s;
        }

        .glass-card:hover::before {
            left: 150%;
        }

        .glass-card:hover {
            transform: translateY(-8px) scale(1.01);
            border: 1px solid var(--theme-primary, rgba(0,255,255,0.2));
            box-shadow: 0 20px 60px rgba(0,0,0,0.4), 0 0 20px var(--theme-primary, rgba(0,255,255,0.12));
        }
        </style>
        """, unsafe_allow_html=True)

    @staticmethod
    def card(content, extra_style="", css_class=""):
        return f"""
        <div class='glass-card {css_class}' style='{extra_style}'>
            {content}
        </div>
        """
