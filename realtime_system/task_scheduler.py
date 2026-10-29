import threading
import time
import logging

class Scheduler:
    """Background task runner for the AI Operating System."""
    
    @staticmethod
    def run_task(func, interval):
        def loop():
            while True:
                try:
                    func()
                except Exception as e:
                    logging.exception(f"Scheduler task {func.__name__} failed: {e}")
                time.sleep(interval)
        
        thread = threading.Thread(target=loop, daemon=True)
        thread.start()
        return thread
