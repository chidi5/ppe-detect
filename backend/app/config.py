from pydantic_settings import BaseSettings # type: ignore

class Settings(BaseSettings):
    APP_NAME: str = "PPE DETECTION API"
    MODEL_PATH: str = "models/best.pt"
    CONF_THRESHOLD: float = 0.25
    MAX_FILE_SIZE:int = 10 * 1024 * 1024  # 10 MB

    class config:
        env_file = ".env"

settings = Settings()
