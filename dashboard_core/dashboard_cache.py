import streamlit as st
import time

class DashboardCache:
    @staticmethod
    def get(key):
        cache = st.session_state.setdefault("dashboard_cache", {})
        if key in cache:
            item = cache[key]
            if time.time() < item["expires"]:
                return item["value"]
        return None

    @staticmethod
    def set(key, value, ttl=60):
        cache = st.session_state.setdefault("dashboard_cache", {})
        cache[key] = {
            "value": value,
            "expires": time.time() + ttl
        }
