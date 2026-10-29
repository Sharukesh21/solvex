# backend/event_broker.py
import logging
import threading
from typing import Callable, Dict, List, Any

# Configure structured logging for system observability
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("EventBroker")

class EventTypes:
    QUIZ_COMPLETED = "QUIZ_COMPLETED"
    BOSS_DEFEATED = "BOSS_DEFEATED"
    ATTENTION_TICKED = "ATTENTION_TICKED"
    SESSION_STARTED = "SESSION_STARTED"
    MISTAKE_LOGGED = "MISTAKE_LOGGED"
    REVISION_COMPLETED = "REVISION_COMPLETED"

class EventBroker:
    _listeners: Dict[str, List[Callable[[Dict[str, Any]], None]]] = {}
    _lock = threading.Lock()

    @classmethod
    def subscribe(cls, event_type: str, listener: Callable[[Dict[str, Any]], None]):
        """
        Subscribes a listener (callback function) to a specific event type.
        Thread-safe. Prevents duplicate listener registration on repeated application runs.
        """
        with cls._lock:
            listeners = cls._listeners.setdefault(event_type, [])
            if listener not in listeners:
                listeners.append(listener)
                logger.info(f"System registered listener '{listener.__name__}' for event: '{event_type}'")
            else:
                logger.debug(f"Listener '{listener.__name__}' already registered for '{event_type}'. Skipping.")

    @classmethod
    def emit(cls, event_type: str, data: Dict[str, Any]):
        """
        Synchronously emits an event to all active listeners.
        Enforces system observability by logging all payloads.
        """
        logger.info(f"📡 EVENT EMITTED: '{event_type}' | Payload size: {len(data)} keys")
        
        # Pull listeners thread-safely
        with cls._lock:
            listeners_to_call = list(cls._listeners.get(event_type, []))

        for listener in listeners_to_call:
            try:
                listener(data)
            except Exception as e:
                logger.error(
                    f"❌ Listener error in '{listener.__name__}' during event '{event_type}': {e}",
                    exc_info=True
                )

    @classmethod
    def emit_async(cls, event_type: str, data: Dict[str, Any]):
        """
        Asynchronously emits an event to prevent blocking heavy operations.
        Forks execution into a separate background thread for high UI performance.
        """
        thread = threading.Thread(
            target=cls.emit,
            args=(event_type, data),
            name=f"EventAsync-{event_type}",
            daemon=True
        )
        thread.start()
