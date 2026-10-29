# services/ai_service.py
import streamlit as st
import logging
import google.generativeai as genai
import os
import hashlib
from utils.state import get_users
from utils.security import is_prompt_safe, check_rate_limit

@st.cache_data(show_spinner=False)
def _cached_chapter_summary(ch_name, notes_hash, notes_text_sample, username):
    """Internal helper to cache the API request securely using stable hashed keys."""
    prompt = f"Summarize the Physics chapter '{ch_name}' for a 12th-grade student in 5 high-yield bullet points focusing on exam importance. Notes: {notes_text_sample}"
    return AIService.safe_generate(prompt, client_id=username)

class AIService:
    @staticmethod
    def get_gemini_model(system_instruction=None):
        """
        Returns a cached Gemini model resource to prevent duplicate connection overhead.
        Uses the centralized thread-safe AIManager singleton.
        """
        from backend.ai_manager import AIManager
        return AIManager().get_model(system_instruction=system_instruction)

    @staticmethod
    def get_cognitive_instruction(personality, username, selected_chapter, hint_level=0, attempt_count=0, last_behavior_alert=None):
        """
        Interacts with the teacher engine to generate customized cognitive system prompts.
        """
        try:
            from backend.teacher_engine import TeacherBrainEngine
            users = get_users()
            
            prompt = TeacherBrainEngine.get_teacher_prompt(
                username=username,
                users_db=users,
                active_mentor=personality,
                current_chapter=selected_chapter,
                hint_level=hint_level,
                attempt_count=attempt_count
            )
            
            if last_behavior_alert:
                prompt += f"\n{last_behavior_alert}"
                
            return prompt
        except Exception as e:
            logging.exception("Failed to get cognitive instruction from teacher engine")
            return f"You are a premium AI Physics Mentor acting as '{personality}'."

    @staticmethod
    def safe_generate(prompt, system_instruction=None, client_id="global_user", limit=15, period=60):
        """
        Secure gateway wrapper around Gemini.
        Enforces prompt firewall validation and request rate limiting.
        """
        # 1. Prompt Injection Filter
        if not is_prompt_safe(prompt):
            return "⚠️ Security Block: Disallowed prompt injection pattern detected."
            
        # 2. Rate Limiting Check
        allowed, retry_after = check_rate_limit(client_id, limit=limit, period=period)
        if not allowed:
            return f"⏳ Rate limit exceeded. Please wait {retry_after}s before requesting AI assistance."
            
        import time
        max_retries = 4
        for attempt in range(max_retries):
            try:
                model = AIService.get_gemini_model(system_instruction=system_instruction)
                res = model.generate_content(prompt)
                return res.text
            except Exception as e:
                error_msg = str(e)
                if "429" in error_msg and attempt < max_retries - 1:
                    wait_time = 5 * (2 ** attempt)
                    logging.warning(f"Rate limited (429). Retrying attempt {attempt + 1} after {wait_time} seconds...")
                    time.sleep(wait_time)
                    continue
                logging.exception("Generative AI request failed in safe_generate")
                if "429" in error_msg:
                    return "🤖 AI is currently on a brief cooldown (Rate Limited). Please try again in a few seconds."
                return f"Generative AI request failed: {error_msg}"

    @staticmethod
    @st.cache_data(show_spinner=False)
    def get_ai_timetable(weak_topics, days_left, study_hours, username="global_user"):
        """
        Generates structured, high-yield study timetables based on student weaknesses.
        """
        prompt = f"Create a realistic physics study timetable. Weak Topics: {weak_topics}. Exam in: {days_left} days. Daily study: {study_hours}h. Focus on high-weightage topics and revision cycles."
        return AIService.safe_generate(prompt, client_id=username)

    @staticmethod
    def get_ai_chapter_summary(ch_name, notes_data, username="global_user"):
        """
        Generates 5 high-yield bullet point chapter reviews.
        Leverages stable MD5 hashes and persistent file-based caching to avoid redundant API calls.
        """
        if isinstance(notes_data, str): 
            text = notes_data
        else: 
            text = " ".join([n.get("content", "") for n in notes_data if n.get("type") == "text"])
            
        # 1. Calculate stable hash key
        notes_hash = hashlib.md5(text.encode("utf-8")).hexdigest()
        
        # 2. Persistent filesystem storage path
        cache_dir = "data/cache_summaries"
        os.makedirs(cache_dir, exist_ok=True)
        cache_file = os.path.join(cache_dir, f"{ch_name.replace(' ', '_')}_{notes_hash}.txt")
        
        # 3. Read from persistent filesystem if it exists
        if os.path.exists(cache_file):
            try:
                with open(cache_file, "r", encoding="utf-8") as f:
                    return f.read()
            except Exception:
                logging.warning(f"Failed to read summary cache file: {cache_file}")
                
        # 4. Generate & cache via Streamlit memory cache helper
        summary = _cached_chapter_summary(ch_name, notes_hash, text[:2000], username)
        
        # 5. Write back to persistent storage to prevent duplicate calls across sessions
        try:
            with open(cache_file, "w", encoding="utf-8") as f:
                f.write(summary)
        except Exception:
            logging.warning(f"Failed to write summary cache file: {cache_file}")
            
        return summary

    @staticmethod
    @st.cache_data(show_spinner=False)
    def get_ai_formula_intuition(f_name, f_latex, username="global_user"):
        """
        Provides core physical intuition, real-world meanings, and mnemonic triggers.
        """
        prompt = f"Explain the Physics formula '{f_name}': {f_latex} simply. Provide: 1. Core Intuition 2. Real-life meaning 3. One memory trick."
        return AIService.safe_generate(prompt, client_id=username)
