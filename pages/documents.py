# pages/documents.py
import streamlit as st
import logging
from utils.security import validate_uploaded_file
from backend.document_engine import SmartDocumentEngine

def render_document_ai():
    st.markdown("<h1 style='text-align: center; color: var(--neon); font-family: Plus Jakarta Sans;'>📄 Smart Document AI</h1>", unsafe_allow_html=True)
    st.markdown("<div class='glass-card' style='text-align:center;'><h4>Upload your messy notes, screenshots, or PDFs. The AI will convert them into a personalized interactive study module instantly.</h4></div>", unsafe_allow_html=True)
    
    if "doc_data" not in st.session_state:
        st.session_state.doc_data = None
        
    if not st.session_state.doc_data:
        uploaded_file = st.file_uploader("Drop your notes here (PDF, JPG, PNG)...", type=["pdf", "jpg", "png", "jpeg"])
        if uploaded_file is not None:
            valid, err_msg = validate_uploaded_file(uploaded_file)
            if not valid:
                st.error(f"❌ Upload Error: {err_msg}")
            else:
                with st.spinner("🧠 Vision AI scanning and extracting concepts..."):
                    st.session_state.doc_data = SmartDocumentEngine.analyze_document(uploaded_file.name)
            st.success("Extraction Complete!")
            st.rerun()
    else:
        doc = st.session_state.doc_data
        st.markdown(f"### 📂 Processing Complete: {doc['metadata']['chapter']}")
        
        c1, c2, c3 = st.columns(3)
        c1.metric("Difficulty", doc['metadata']['difficulty'])
        c2.metric("Subject", doc['metadata']['subject'])
        c3.metric("Est. Time", doc['metadata']['estimated_time'])
        
        tab_sum, tab_form, tab_flash, tab_quiz = st.tabs(["📝 AI Summary", "📐 Formulas", "🗂️ Flashcards", "🎯 Auto Quiz"])
        
        with tab_sum:
            st.markdown("#### Beginner Concept Outline")
            st.info(doc['content']['summary'])
            
        with tab_form:
            for f in doc['content']['formulas']:
                st.markdown(f"<div class='glass-card'><b>{f['name']}</b>: <code style='color:var(--neon); font-size:1.2rem;'>{f['equation']}</code><br><span style='font-size:0.8rem; color:gray;'>Importance: {f['importance']}</span></div>", unsafe_allow_html=True)
                
        with tab_flash:
            for fc in doc['content']['flashcards']:
                with st.expander(f"Question: {fc['front']}"):
                    st.markdown(f"**Answer:** {fc['back']}")
                    
        with tab_quiz:
            for i, q in enumerate(doc['content']['quizzes']):
                st.markdown(f"**Q{i+1}: {q['q']}**")
                st.radio("Options:", q['options'], key=f"doc_q_{i}")
                
        st.markdown("<br>", unsafe_allow_html=True)
        if st.button("Upload Another Document", use_container_width=True):
            st.session_state.doc_data = None
            st.rerun()
