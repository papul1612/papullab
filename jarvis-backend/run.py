"""
JARVIS Backend Launcher
Run with:
    .\\.venv\\Scripts\\python run.py
"""
import sys
import uvicorn
from app.config import settings

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

if __name__ == "__main__":
    print(f"🚀 Starting JARVIS Backend on http://{settings.HOST}:{settings.PORT}")
    print(f"⚡ Active Provider: {settings.LLM_PROVIDER}")
    print(f"🌐 Allowed CORS Origins: {settings.ALLOWED_ORIGINS}")
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)

