import os
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv

# Load .env from backend root
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

class Settings:
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "openrouter").lower().strip()

    # Google Gemini
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

    # OpenAI
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    # OpenRouter
    OPENROUTER_API_KEY: str = os.getenv("OPENROUTER_API_KEY", "")
    OPENROUTER_MODEL: str = os.getenv("OPENROUTER_MODEL", "openrouter/auto")
    JEV_MODEL: str = os.getenv("JEV_MODEL", "typesafe/jev-1.14")

    # Tavily Web Search
    TAVILY_API_KEY: str = os.getenv("TAVILY_API_KEY", "")

    # Server
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    
    # CORS
    raw_origins = os.getenv("ALLOWED_ORIGINS", "*")
    ALLOWED_ORIGINS: list[str] = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

settings = Settings()

def get_llm(provider: Optional[str] = None, model: Optional[str] = None):
    """
    Factory function returning a LangChain BaseChatModel instance based on provider and model.
    FDE Pattern: Dynamic runtime model switching per request.
    """
    active_provider = (provider or settings.LLM_PROVIDER).lower().strip()

    if active_provider == "gemini":
        if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_key_here":
            raise ValueError(
                "GEMINI_API_KEY is not configured. Add your key from https://aistudio.google.com in jarvis-backend/.env"
            )
        from langchain_google_genai import ChatGoogleGenerativeAI
        target_model = model.strip() if model and model.strip() else settings.GEMINI_MODEL
        return ChatGoogleGenerativeAI(
            model=target_model,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0.7,
        )

    elif active_provider == "openai":
        if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY == "your_openai_key_here":
            raise ValueError(
                "OPENAI_API_KEY is not configured. Add your key in jarvis-backend/.env"
            )
        from langchain_openai import ChatOpenAI
        target_model = model.strip() if model and model.strip() else settings.OPENAI_MODEL
        return ChatOpenAI(
            model=target_model,
            api_key=settings.OPENAI_API_KEY,
            temperature=0.7,
            streaming=True,
        )

    elif active_provider == "openrouter":
        if not settings.OPENROUTER_API_KEY or settings.OPENROUTER_API_KEY == "your_openrouter_key_here":
            raise ValueError(
                "OPENROUTER_API_KEY is not configured. Add your key in jarvis-backend/.env"
            )
        from langchain_openai import ChatOpenAI
        target_model = model.strip() if model and model.strip() else settings.OPENROUTER_MODEL
        return ChatOpenAI(
            model=target_model,
            api_key=settings.OPENROUTER_API_KEY,
            base_url="https://openrouter.ai/api/v1",
            temperature=0.7,
            streaming=True,
        )

    else:
        raise ValueError(
            f"Unsupported LLM_PROVIDER '{active_provider}'. Supported options: gemini, openai, openrouter"
        )
