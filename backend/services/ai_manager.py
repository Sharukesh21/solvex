# backend/ai_manager.py
import os
import logging
import threading
from typing import Dict, Any
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Set up structured logging for AI transactions
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("AIManager")

class AIManager:
    _lock = threading.RLock()
    _instance = None
    _client = None
    _chat_sessions: Dict[str, Any] = {} # Map of username/session_id -> active chat session
    _system_instructions: Dict[str, str] = {} # Map of user -> instruction

    def __new__(cls, *args, **kwargs):
        with cls._lock:
            if not cls._instance:
                cls._instance = super(AIManager, cls).__new__(cls)
                cls._instance._initialize()
            return cls._instance

    def _initialize(self):
        """Securely boot the Generative AI configurations once per process lifetime."""
        load_dotenv()
        self.api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not self.api_key:
            logger.error("❌ AIManager initialization failed: API KEY environment variable is empty.")
            raise ValueError("GEMINI_API_KEY or GOOGLE_API_KEY is not defined in the environment!")
        
        self._client = genai.Client(api_key=self.api_key)
        logger.info("⚛️ AIManager singleton initialized successfully with secure credentials.")

    def get_client(self):
        return self._client

    def get_user_chat(self, user_id: str, system_instruction: str = None, clear: bool = False) -> Any:
        """
        Thread-safely manages chat sessions isolated per user.
        Eliminates memory contamination, session hijacking, and race conditions.
        """
        with self._lock:
            if clear or user_id not in self._chat_sessions:
                logger.info(f"🔄 Initializing isolated chat session for client: '{user_id}'")
                config = types.GenerateContentConfig()
                if system_instruction:
                    config.system_instruction = system_instruction
                
                self._chat_sessions[user_id] = self._client.chats.create(
                    model=os.getenv("GEMINI_CHAT_MODEL", "gemini-3.5-flash"),
                    config=config
                )
            if len(self._chat_sessions) > 1000:
                self._chat_sessions.clear()
            return self._chat_sessions[user_id]
