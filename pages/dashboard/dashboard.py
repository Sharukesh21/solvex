import streamlit as st
import logging
import time

from utils.state import get_users, mark_dirty
from pages.dashboard.dashboard_state import init_dashboard_state
from pages.dashboard.dashboard_styles import inject_dashboard_css

# Widget Engine & Core
from dashboard_core.widget_engine import DashboardWidget
from dashboard_core.dashboard_router import DashboardRouter
from dashboard_core.dashboard_cache import DashboardCache
from dashboard_core.dashboard_ai import DashboardAI
from dashboard_core.dashboard_layouts import DashboardLayouts

# UI Components
from pages.dashboard.hero_section import render_hero_section
from pages.dashboard.analytics_cards import render_analytics_cards
from pages.dashboard.learning_feed import render_continue_learning
from pages.dashboard.performance_graphs import render_xp_graph, render_memory_visualization
from pages.dashboard.notification_center import render_notifications
from pages.dashboard.focus_panel import render_focus_panel
from pages.dashboard.activity_panel import render_activity_panel
from pages.dashboard.command_center import render_command_center
from pages.dashboard.retention_heatmap import render_retention_heatmap

# UI System Engines
from ui_system.dashboard_shell import render_dashboard_shell
from ui_system.glass_engine import GlassEngine
from ui_system.motion_engine import MotionEngine
from ui_system.animation_engine import AnimationEngine
from ui_system.layout_engine import LayoutEngine
from ui_system.visual_effects import VisualEffects
from ui_system.theme_engine import ThemeEngine

# Realtime OS Engines
from realtime_system.autonomous_ai import AutonomousAI
from realtime_system.socket_engine import realtime_updates
from realtime_system.presence_engine import PresenceEngine
from realtime_system.stream_engine import StreamEngine

def widget_weak_topic_alert(user):
    st.markdown("""
    <div class='glass-card' style='border-color: #FF3B5C;'>
        <h4 style='color: #FF3B5C; margin-top:0;'>⚠️ Weak Topic Alert</h4>
        <p style='font-size: 0.85rem;'>Your accuracy dropped below 70%. We recommend revising the core concepts.</p>
    </div>
    """, unsafe_allow_html=True)

def widget_streak_bonus(user):
    st.markdown("""
    <div class='glass-card' style='border-color: #FFD700;'>
        <h4 style='color: #FFD700; margin-top:0;'>🔥 Streak Bonus Active</h4>
        <p style='font-size: 0.85rem;'>You have a streak of >5 days! XP gains are multiplied by 1.2x.</p>
    </div>
    """, unsafe_allow_html=True)

def render_skeleton_loader(key):
    if st.session_state.get(f"loading_{key}", True):
        st.markdown("<div class='skeleton skeleton-block'></div>", unsafe_allow_html=True)
        return True
    return False

@st.fragment
def render_dashboard():
    # 0. Boot Autonomous AI Pipeline & Presence
    AutonomousAI.boot()
    if st.session_state.get("username"):
        PresenceEngine.update(st.session_state.username)

    # 1. Initialize state & global UI styles
    init_dashboard_state()
    inject_dashboard_css()
    
    # 2. Inject UI System Engines (Phase 3)
    personality = st.session_state.get("personality", "Friendly Mentor")
    ThemeEngine.inject_theme_css(personality)
    render_dashboard_shell()
    GlassEngine.inject_styles()
    MotionEngine.inject_styles()
    AnimationEngine.inject_styles()
    LayoutEngine.inject_responsive_css()
    
    # Render Floating System UI
    VisualEffects.render_floating_command_center()
    VisualEffects.render_live_clock_status()
    
    # Run Realtime Updates (Socket Simulation)
    realtime_updates()
    
    uname = st.session_state.username
    users = get_users()
    user = users.get(uname, {"stats": {}})
    
    # Initialize Smart Widget Docking state
    if "widget_layout" not in st.session_state:
        st.session_state.widget_layout = {
            "analytics": True, "focus": True, "weak_topic_alert": True,
            "streak_bonus": True, "command_center": True, "retention_heatmap": True,
            "memory_tree": True
        }
    
    # Quick control panel for docking (collapsible widgets)
    with st.expander("⚙️ Dashboard Preferences (Smart Docking)"):
        c1, c2, c3 = st.columns(3)
        st.session_state.widget_layout["analytics"] = c1.toggle("Show Analytics", st.session_state.widget_layout["analytics"])
        st.session_state.widget_layout["memory_tree"] = c2.toggle("Show Memory Tree", st.session_state.widget_layout["memory_tree"])
        st.session_state.widget_layout["retention_heatmap"] = c3.toggle("Show Heatmap", st.session_state.widget_layout["retention_heatmap"])
    
    # Wrap dashboard in motion fade up and page enter
    st.markdown("<div class='dashboard-grid page-enter'>", unsafe_allow_html=True)
    
    # 3. Get Layout Config
    layout_config = DashboardLayouts.get_layout("large")
    cols = st.columns(layout_config)
    
    # 4. Router decides which widgets to load based on telemetry
    active_widgets = DashboardRouter.get_active_widgets(user)
    wl = st.session_state.widget_layout
    
    # Dashboard Renderer (Dynamic assignment to columns with staggering)
    
    # Left Column (Index 0 in layout_config)
    with cols[0]:
        st.markdown("<div class='stagger-1'>", unsafe_allow_html=True)
        if "analytics" in active_widgets and wl.get("analytics", True):
            render_analytics_cards(user)
        if "focus" in active_widgets and wl.get("focus", True):
            render_focus_panel()
        if "weak_topic_alert" in active_widgets and wl.get("weak_topic_alert", True):
            widget_weak_topic_alert(user)
        st.markdown("</div>", unsafe_allow_html=True)
            
    # Center Column (Index 1)
    with cols[1]:
        st.markdown("<div class='stagger-2'>", unsafe_allow_html=True)
        if "hero" in active_widgets:
            render_hero_section(user)
        
        st.markdown(GlassEngine.card(
            render_continue_learning(st.session_state.get("selected_chapter", "Electrostatics")) or ""
        ), unsafe_allow_html=True)
        
        if "streak_bonus" in active_widgets and wl.get("streak_bonus", True):
            widget_streak_bonus(user)
            
        st.markdown(GlassEngine.card(""), unsafe_allow_html=True) # visual wrap
        render_xp_graph(user)
        st.markdown("</div>", unsafe_allow_html=True)
        
    # Right Column (Index 2)
    with cols[2]:
        st.markdown("<div class='stagger-3'>", unsafe_allow_html=True)
        if "command_center" in active_widgets and wl.get("command_center", True):
            render_command_center()
            
        render_notifications()
        
        # Pull Dashboard AI brief via Cache
        cached_brief = DashboardCache.get(f"ai_brief_{uname}")
        if not cached_brief:
            cached_brief = DashboardAI.generate_dashboard_brief(user)
            DashboardCache.set(f"ai_brief_{uname}", cached_brief, ttl=120)
            
        st.markdown("### ⚡ AI Insights")
        for insight in cached_brief:
            st.markdown(GlassEngine.card(f"⚡ {insight}", extra_style="padding:10px; font-size:0.85rem;"), unsafe_allow_html=True)
            
        if "retention_heatmap" in active_widgets and wl.get("retention_heatmap", True):
            st.markdown(GlassEngine.card(""), unsafe_allow_html=True)
            render_retention_heatmap(user)
            
        if wl.get("memory_tree", True):
            st.markdown(GlassEngine.card(""), unsafe_allow_html=True)
            render_memory_visualization(user)
            
        st.markdown("</div>", unsafe_allow_html=True)
            
    st.markdown("</div>", unsafe_allow_html=True)
