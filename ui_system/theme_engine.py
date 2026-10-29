import streamlit as st

class ThemeEngine:
    THEMES = {
        "Friendly Mentor": {
            "primary": "#00F5FF",
            "secondary": "#8A2EFF",
            "bg": "#000505",
            "card_bg": "rgba(255,255,255,0.03)",
            "border": "rgba(0, 245, 255, 0.2)",
            "radius": "30px",
            "transition": "all 0.4s ease"
        },
        "Strict Teacher": {
            "primary": "#FF3B5C",
            "secondary": "#FF8133",
            "bg": "#050000",
            "card_bg": "rgba(255,59,92,0.03)",
            "border": "rgba(255, 59, 92, 0.2)",
            "radius": "10px",
            "transition": "all 0.2s ease"
        },
        "Exam Coach": {
            "primary": "#FFD700",
            "secondary": "#FFA500",
            "bg": "#050500",
            "card_bg": "rgba(255,215,0,0.03)",
            "border": "rgba(255, 215, 0, 0.2)",
            "radius": "20px",
            "transition": "all 0.3s ease"
        }
    }

    @staticmethod
    def get(theme_name):
        return ThemeEngine.THEMES.get(theme_name, ThemeEngine.THEMES["Friendly Mentor"])

    @staticmethod
    def inject_theme_css(theme_name):
        theme = ThemeEngine.get(theme_name)
        st.markdown(f"""
        <style>
        :root {{
            --theme-primary: {theme['primary']};
            --theme-secondary: {theme['secondary']};
            --theme-bg: {theme['bg']};
            --theme-card-bg: {theme['card_bg']};
            --theme-border: {theme['border']};
            --theme-radius: {theme['radius']};
            --theme-transition: {theme['transition']};
        }}
        
        .stApp {{
            background: 
                radial-gradient(circle at top left, {theme['primary']}15, transparent 30%),
                radial-gradient(circle at bottom right, {theme['secondary']}15, transparent 30%),
                {theme['bg']} !important;
        }}
        
        .theme-accent-text {{
            color: var(--theme-primary);
            text-shadow: 0 0 10px var(--theme-primary);
        }}
        
        .theme-card {{
            background: linear-gradient(135deg, var(--theme-card-bg), rgba(255,255,255,0.01));
            border: 1px solid var(--theme-border);
            border-radius: var(--theme-radius);
            transition: var(--theme-transition);
        }}
        
        .theme-card:hover {{
            box-shadow: 0 10px 30px var(--theme-primary)20;
            border-color: var(--theme-primary);
            transform: translateY(-5px);
        }}
        </style>
        """, unsafe_allow_html=True)
