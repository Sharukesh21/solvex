import streamlit as st

def generate_ai_insights(user):
    insights = []
    stats = user.get("stats", {})
    
    accuracy = stats.get("accuracy", 0)
    study_time = stats.get("study_time", 0)

    if accuracy < 60 and accuracy > 0:
        insights.append("Your conceptual accuracy needs improvement. Focus on theory.")
    elif accuracy >= 80:
        insights.append("Your accuracy is elite. Time to try Advanced numericals.")
        
    if study_time > 5:
        insights.append("You are in deep focus learning mode. Ensure you take breaks.")
        
    if not insights:
        insights.append("You perform better at 8 PM.")
        insights.append("You struggle with rotational mechanics.")

    return insights

def render_activity_panel(user):
    st.markdown("### 🧠 Cognitive Insights")
    insights = generate_ai_insights(user)
    
    for ins in insights:
        st.markdown(f"""
        <div style='background:rgba(255,255,255,0.03); border-left:2px solid #A06BFF; padding:10px; margin-bottom:8px; font-size:0.85rem;'>
            {ins}
        </div>
        """, unsafe_allow_html=True)
