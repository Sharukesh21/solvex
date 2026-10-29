import streamlit as st
import plotly.graph_objects as go
from datetime import datetime, timedelta
import random

def render_retention_heatmap(user):
    st.markdown("### 🔥 Live Study Heatmap")
    
    # Generate some realistic looking dummy data for 4 topics over the last 7 days
    topics = ["Electrostatics", "Current Elec.", "Magnetism", "Optics"]
    days = [(datetime.now() - timedelta(days=i)).strftime("%a") for i in range(6, -1, -1)]
    
    # Generate heatmap Z data (study intensity 0-10)
    z_data = []
    for _ in topics:
        row = [random.randint(0, 10) for _ in range(7)]
        z_data.append(row)
        
    fig = go.Figure(data=go.Heatmap(
        z=z_data,
        x=days,
        y=topics,
        colorscale=[
            [0.0, "rgba(255,255,255,0.02)"], # No activity
            [0.2, "rgba(0, 245, 255, 0.2)"],
            [0.5, "rgba(0, 245, 255, 0.5)"],
            [0.8, "rgba(0, 245, 255, 0.8)"],
            [1.0, "rgba(0, 245, 255, 1.0)"]  # Max intensity
        ],
        hoverongaps=False,
        showscale=False,
        xgap=4,
        ygap=4,
        hovertemplate="Day: %{x}<br>Topic: %{y}<br>Intensity: %{z}/10<extra></extra>"
    ))

    fig.update_layout(
        template="plotly_dark",
        height=220,
        margin=dict(l=10, r=10, t=30, b=20),
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font=dict(family="Inter", size=10, color="#A0AEC0"),
        xaxis=dict(showgrid=False, zeroline=False),
        yaxis=dict(showgrid=False, zeroline=False)
    )

    st.plotly_chart(fig, use_container_width=True, config={'displayModeBar': False})
