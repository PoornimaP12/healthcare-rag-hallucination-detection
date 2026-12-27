"""Logging utilities for Healthcare RAG."""
import logging
import sys

def setup_logging(level: int = logging.INFO) -> None:
    """Configures structured console logging with timestamp and level."""
    formatter = logging.Formatter(
        fmt="[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)
    
    root_logger = logging.getLogger()
    root_logger.setLevel(level)
    # Avoid duplicate handlers
    if not root_logger.handlers:
        root_logger.addHandler(handler)
    else:
        root_logger.handlers[0] = handler

def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
