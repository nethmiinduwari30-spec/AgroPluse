
import os
import sys
import time
import threading
import requests

from google.colab import userdata
from pyngrok import ngrok
from werkzeug.serving import make_server

BACKEND_PATH = os.path.dirname(
    os.path.abspath(__file__)
)

if BACKEND_PATH not in sys.path:
    sys.path.insert(0, BACKEND_PATH)

from app import app

server = make_server(
    "0.0.0.0",
    5000,
    app,
    threaded=True
)

server_thread = threading.Thread(
    target=server.serve_forever,
    daemon=True
)

server_thread.start()

time.sleep(2)

response = requests.get(
    "http://127.0.0.1:5000/api/health",
    timeout=30
)

response.raise_for_status()

ngrok.kill()

ngrok.set_auth_token(
    userdata.get("NGROK_AUTHTOKEN")
)

tunnel = ngrok.connect(5000, "http")

PUBLIC_API_URL = tunnel.public_url

print("=" * 60)
print("AGROPULSE BACKEND RESTORED")
print("=" * 60)

print("Model:", response.json()["model"])

print("Public URL:", PUBLIC_API_URL)

print("\nFrontend configuration:")

print(f"VITE_API_URL={PUBLIC_API_URL}")
