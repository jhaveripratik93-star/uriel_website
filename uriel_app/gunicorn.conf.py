import os

# Localhost only: nginx is the public entry point (see deploy/uriel.nginx.conf).
bind = f"127.0.0.1:{os.environ.get('PORT', '8002')}"

# A shop website with one owner editing: two workers with four threads each is plenty.
# Saves are safe across workers: utils/storage.py locks data/db.json while writing.
workers = int(os.environ.get("GUNICORN_WORKERS", 2))
worker_class = "gthread"
threads = int(os.environ.get("GUNICORN_THREADS", 4))

# Photo uploads can take a while on a slow phone connection.
timeout = 120
graceful_timeout = 30
keepalive = 5
max_requests = 1000
max_requests_jitter = 50
accesslog = "-"
errorlog = "-"
loglevel = "info"
