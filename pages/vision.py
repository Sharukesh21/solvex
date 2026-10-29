# pages/vision.py
import streamlit as st
import logging
from utils.state import get_users, mark_dirty
from utils.security import validate_uploaded_file
from backend.vision_engine import VisionDoubtEngine

def render_vision_ai(safe_st_lottie_fn):
    st.markdown("<h1 style='text-align: center; color: var(--neon); font-family: Plus Jakarta Sans;'>📸 AI Doubt Vision</h1>", unsafe_allow_html=True)
    st.markdown("<div class='glass-card' style='text-align:center;'><h4>Upload an image of a tough question, bad handwriting, or diagram. The AI will debug your logic visually.</h4></div>", unsafe_allow_html=True)
    
    if "vision_data" not in st.session_state:
        st.session_state.vision_data = None
        
    if not st.session_state.vision_data:
        c1, c2 = st.columns(2)
        up_file = c1.file_uploader("🖼 Upload Gallery Photo", type=["jpg", "png", "webp"])
        cam_file = c2.camera_input("📸 Take Photo of Homework")
        
        target = up_file or cam_file
        if target is not None:
            valid, err_msg = validate_uploaded_file(target)
            if not valid:
                st.error(f"❌ Upload Error: {err_msg}")
            else:
                with st.spinner("🔍 Vision AI is cleaning the image and extracting equations..."):
                    res = VisionDoubtEngine.process_image(target.name)
                    
                    # Update memory
                    users = get_users()
                    VisionDoubtEngine.update_memory_with_mistake(st.session_state.username, users, res["mistakes"])
                    mark_dirty()
                    
                    st.session_state.vision_data = res
            st.rerun()
    else:
        v = st.session_state.vision_data
        st.success(f"✅ Image Extracted Successfully! (Confidence: {v['data']['confidence']}%)")
        
        # Display Structural data
        c1, c2, c3 = st.columns(3)
        c1.metric("Subject", v['data']['subject'])
        c2.metric("Chapter", v['data']['chapter'])
        c3.metric("Type", v['data']['type'])
        
        st.markdown(f"<div style='border-left: 3px solid #FFD700; padding-left:1rem; margin-bottom: 1rem;'><small>Detected Equations:</small><br><b>{' | '.join(v['data']['detected_equations'])}</b></div>", unsafe_allow_html=True)
        
        tab_sol, tab_err, tab_vis = st.tabs(["📝 Step-by-Step Solution", "❌ Error Analysis", "🖼 Diagram Engine"])
        
        with tab_sol:
            st.markdown("### 🧠 AI Socratic Solver")
            for step in v['steps']:
                color = "rgba(0, 255, 148, 0.1)" if step['is_correct'] else "rgba(255, 49, 49, 0.1)"
                border = "#00FF94" if step['is_correct'] else "#FF3131"
                st.markdown(f"""
                <div style='background:{color}; border-left: 4px solid {border}; padding: 1rem; margin-bottom: 1rem; border-radius: 4px;'>
                    <h4 style='margin:0; color:var(--text);'>{step['title']}</h4>
                    <p style='margin:0; margin-top:0.5rem;'>{step['content']}</p>
                </div>
                """, unsafe_allow_html=True)
                
        with tab_err:
            st.markdown("### 🕵️ Mistake Detection")
            if v['mistakes']:
                for m in v['mistakes']:
                    sev_col = "#FF3131" if m['severity'] == "High" else "#FFD700"
                    st.markdown(f"<div class='glass-card' style='border:1px solid {sev_col};'><b style='color:{sev_col};'>[{m['severity']}] {m['type']}</b><br>{m['desc']}</div>", unsafe_allow_html=True)
            else:
                st.success("No logic errors detected in your work!")
                
        with tab_vis:
            st.markdown("### 📐 Visual Understanding")
            st.info(v['data']['diagrams_found'])
            safe_st_lottie_fn("https://assets1.lottiefiles.com/packages/lf20_q5pk6p1k.json", height=200, key="vis_diagram")
            
        if st.button("Analyze Another Doubt", use_container_width=True):
            st.session_state.vision_data = None
            st.rerun()
