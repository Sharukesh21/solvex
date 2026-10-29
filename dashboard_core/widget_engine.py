import streamlit as st
import time
import logging

class DashboardWidget:
    def __init__(
        self,
        widget_id,
        title,
        render_function,
        priority=1,
        refresh_rate=60
    ):
        self.widget_id = widget_id
        self.title = title
        self.render_function = render_function
        self.priority = priority
        self.refresh_rate = refresh_rate
        self.last_updated = 0

    def should_refresh(self):
        current = time.time()
        return (current - self.last_updated >= self.refresh_rate)

    def render(self, *args, **kwargs):
        try:
            self.render_function(*args, **kwargs)
            self.last_updated = time.time()
        except Exception as e:
            st.warning(f"Widget Error: {self.title} unavailable")
            logging.exception(f"Error rendering widget {self.widget_id}: {e}")
