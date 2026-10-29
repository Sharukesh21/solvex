import streamlit as st

class LayoutEngine:
    @staticmethod
    def inject_responsive_css():
        st.markdown("""
        <style>
        @media (max-width: 768px) {
            .dashboard-grid {
                grid-template-columns: 1fr !important;
            }
        }
        </style>
        """, unsafe_allow_html=True)
