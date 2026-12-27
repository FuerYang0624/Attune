"""Lifetime of a frozen Windows backend opened in an external browser."""
import secrets
import threading
import time


class BrowserSession:
    def __init__(self):
        self.condition = threading.Condition()
        self.deadline = 0
        self.key = None
        self.loaded = False

    def begin(self):
        with self.condition:
            self.key = secrets.token_hex(16)
            self.loaded = False
            self.deadline = time.monotonic() + 90
            return self.key

    def ping(self, key, closing=False):
        with self.condition:
            if not self.key or key != self.key:
                return False
            self.loaded = True
            # Give reload/navigation a grace period and tolerate throttled
            # background tabs. A crashed browser leaves no permanent process.
            self.deadline = time.monotonic() + (8 if closing else 600)
            self.condition.notify_all()
            return True

    def wait(self):
        with self.condition:
            while (remaining := self.deadline - time.monotonic()) > 0:
                self.condition.wait(remaining)
            self.key = None
            return self.loaded


session = BrowserSession()
