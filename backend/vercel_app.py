from pathlib import Path
import sys

backend_directory = Path(__file__).resolve().parent
project_directory = backend_directory.parent
sys.path.insert(0, str(backend_directory))

from app.main import create_app

app = create_app()
app.frontend("/", directory=str(project_directory / "dist"), fallback="index.html")