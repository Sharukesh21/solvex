from realtime_system.agent_engine import StudyAgent, FocusAgent, RevisionAgent
from realtime_system.event_bus import EventBus
from realtime_system.task_scheduler import Scheduler
import logging

class AutonomousAI:
    _agents = []
    _is_running = False

    @classmethod
    def boot(cls):
        if cls._is_running:
            return
        
        logging.info("Booting Autonomous AI Pipeline...")
        cls._agents = [StudyAgent("StudyAI"), FocusAgent("FocusAI"), RevisionAgent("RevisionAI")]
        
        # Subscribe to Event Bus
        EventBus.subscribe("user_activity", cls._on_activity)
        EventBus.subscribe("quiz_completed", cls._on_quiz)
        
        # Start background polling task
        Scheduler.run_task(cls._autonomous_loop, interval=15)
        cls._is_running = True

    @classmethod
    def _on_activity(cls, payload):
        logging.info(f"AI intercepted user activity: {payload}")
        # Could trigger an immediate agent response here

    @classmethod
    def _on_quiz(cls, payload):
        logging.info(f"AI intercepted quiz completion: {payload}")
        from realtime_system.stream_engine import StreamEngine
        StreamEngine.push({
            "type": "insight",
            "message": "🧠 [AI]: Processing your recent quiz performance for memory tracking."
        })

    @classmethod
    def _autonomous_loop(cls):
        """Periodically check all users and let agents act."""
        from utils.state import get_users
        try:
            users = get_users()
            for uname, user in users.items():
                for agent in cls._agents:
                    agent.act(user)
        except Exception as e:
            logging.error(f"Autonomous loop error: {e}")
