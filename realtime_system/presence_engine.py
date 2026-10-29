import time

class PresenceEngine:
    active_users = {}

    @classmethod
    def update(cls, user):
        """Update the last seen timestamp for a user."""
        cls.active_users[user] = time.time()

    @classmethod
    def get_online(cls, timeout=30):
        """Return the number of users active within the timeout window."""
        now = time.time()
        cls.active_users = {k: v for k, v in cls.active_users.items() if (now - v) < timeout}
        return len(cls.active_users)
