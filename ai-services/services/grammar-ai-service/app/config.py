from __future__ import annotations

import os


class Settings:
    def __init__(self) -> None:
        self.groq_api_key = os.getenv("GROQ_API_KEY", "")
        self.groq_base_url = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")
        self.groq_model = os.getenv("GROQ_MODEL", "llama3-8b-8192")
        self.groq_timeout = float(os.getenv("GROQ_TIMEOUT", "20.0"))
        self.groq_max_retries = int(os.getenv("GROQ_MAX_RETRIES", "2"))

        self.ollama_base_url = os.getenv("OLLAMA_BASE_URL", self._default_ollama_url()).rstrip("/")
        self.ollama_model = os.getenv("OLLAMA_MODEL", "llama3.2:1b")
        self.ollama_timeout = float(os.getenv("OLLAMA_TIMEOUT", "30.0"))

        self.cors_origins = [
            origin.strip()
            for origin in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:3000,http://localhost:5173,http://localhost",
            ).split(",")
            if origin.strip()
        ]

    @staticmethod
    def _default_ollama_url() -> str:
        return "http://host.docker.internal:11434" if os.path.exists("/.dockerenv") else "http://localhost:11434"


settings = Settings()
