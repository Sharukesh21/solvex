import queue

class StreamEngine:
    # A singleton global queue for demonstration
    # In production, use Redis Pub/Sub for multi-process scaling
    _queue = queue.Queue()

    @classmethod
    def push(cls, data):
        """Pushes data (e.g. notifications, events) to the realtime stream."""
        cls._queue.put(data)

    @classmethod
    def consume(cls):
        """Consumes all pending items in the stream."""
        items = []
        while not cls._queue.empty():
            items.append(cls._queue.get())
        return items
