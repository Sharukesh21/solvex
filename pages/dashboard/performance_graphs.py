import plotly.graph_objects as go
import streamlit as st

@st.cache_data(ttl=60)
def get_xp_graph_data(user):
    import pandas as pd
    from datetime import datetime, timedelta
    import random
    
    dates = [(datetime.now() - timedelta(days=i)).strftime("%b %d") for i in range(14, -1, -1)]
    xp = [random.randint(20, 150) for _ in range(15)]
    return {"dates": dates, "xp": xp}

def render_xp_graph(user):
    data = get_xp_graph_data(user)
    
    st.markdown("### 📈 Learning Velocity (XP)")
    fig = go.Figure()

    fig.add_trace(go.Scatter(
        x=data["dates"],
        y=data["xp"],
        mode='lines+markers',
        name='XP Gained',
        line=dict(color='#00F5FF', width=4, shape='spline'),
        marker=dict(size=10, color='#8A2EFF', line=dict(width=2, color='white')),
        fill='tozeroy',
        fillcolor='rgba(0, 245, 255, 0.1)',
        hovertemplate='<b>%{x}</b><br>XP Earned: %{y}<extra></extra>'
    ))

    fig.update_layout(
        template="plotly_dark",
        height=260,
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        margin=dict(l=10, r=10, t=10, b=10),
        xaxis=dict(showgrid=False, zeroline=False, color="#A0AEC0"),
        yaxis=dict(showgrid=True, gridcolor="rgba(255,255,255,0.05)", zeroline=False, color="#A0AEC0"),
        hovermode="x unified"
    )

    st.plotly_chart(fig, use_container_width=True, config={'displayModeBar': False})

def render_memory_visualization(user):
    st.markdown("### 🧠 AI Memory Tree")
    
    # Dummy data for AI memory visualization
    topics = ["Electrostatics", "Magnetism", "Optics", "Modern Physics", "Current Elec.", "Electrostatics"]
    strengths = [92, 41, 75, 88, 60, 92] # Repeat first to close loop
    
    fig = go.Figure(data=go.Scatterpolar(
        r=strengths,
        theta=topics,
        fill='toself',
        fillcolor='rgba(138, 46, 255, 0.2)',
        line=dict(color='#8A2EFF', width=3),
        marker=dict(size=8, color='#00F5FF'),
        hovertemplate='%{theta}<br>Mastery: %{r}%<extra></extra>'
    ))

    fig.update_layout(
        polar=dict(
            radialaxis=dict(visible=True, range=[0, 100], gridcolor="rgba(255,255,255,0.1)", color="#A0AEC0"),
            angularaxis=dict(gridcolor="rgba(255,255,255,0.1)", color="#A0AEC0"),
            bgcolor="rgba(0,0,0,0)"
        ),
        showlegend=False,
        template="plotly_dark",
        height=260,
        margin=dict(l=30, r=30, t=30, b=30),
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)"
    )
    
    st.plotly_chart(fig, use_container_width=True, config={'displayModeBar': False})
