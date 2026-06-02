import os
import socket
from typing import Any, Dict
from urllib.parse import urlparse

from dotenv import load_dotenv

load_dotenv()

DB_CONFIG: Dict[str, Any] = {
    "host": os.getenv("DB_HOST", "127.0.0.1"),
    "port": int(os.getenv("DB_PORT", 3306)),
    "database": os.getenv("DB_NAME", "demo"),
    "username": os.getenv("DB_USER", "test"),
    "password": os.getenv("DB_PASSWORD", "test123"),
}


def _resolve_host(hostname: str, port: int) -> bool:
    try:
        socket.getaddrinfo(hostname, port, 0, socket.SOCK_STREAM)
        return True
    except OSError:
        return False


def get_database_url() -> str:
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        parsed = urlparse(database_url)
        host = parsed.hostname
        port = parsed.port or DB_CONFIG["port"]

        if host == "db" and not _resolve_host(host, port):
            # Docker host is not resolvable from this environment.
            # Fall back to local DB config defaults.
            return (
                f"mysql+pymysql://{DB_CONFIG['username']}:{DB_CONFIG['password']}@"
                f"{DB_CONFIG['host']}:{DB_CONFIG['port']}/{DB_CONFIG['database']}"
            )

        return database_url

    return (
        f"mysql+pymysql://{DB_CONFIG['username']}:{DB_CONFIG['password']}@"
        f"{DB_CONFIG['host']}:{DB_CONFIG['port']}/{DB_CONFIG['database']}"
    )
