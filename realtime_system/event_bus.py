class EventBus:
    listeners = {}

    @classmethod
    def subscribe(cls, event, callback):
        if event not in cls.listeners:
            cls.listeners[event] = []
        if callback not in cls.listeners[event]:
            cls.listeners[event].append(callback)

    @classmethod
    def emit(cls, event, payload=None):
        if event in cls.listeners:
            for callback in cls.listeners[event]:
                try:
                    callback(payload)
                except Exception as e:
                    import logging
                    logging.exception(f"EventBus error on '{event}': {e}")
