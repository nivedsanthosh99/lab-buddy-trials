"""Where Lab Buddy keeps its files.

Everything that must survive an upgrade lives in DATA_DIR (``/data`` in the
Docker image). Backing up the app means copying that one folder.
"""

from pathlib import Path

from .environment import read_text

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
REPOSITORY_DIR = BACKEND_DIR.parent

DATA_DIR = Path(read_text("LABBUDDY_DATA_DIR", str(BACKEND_DIR / "data")))
DATA_DIR.mkdir(parents=True, exist_ok=True)

MEDIA_ROOT = DATA_DIR / "media"
BACKUP_DIR = DATA_DIR / "backups"
SECRETS_DIR = DATA_DIR / "secrets"

# The built React app. In Docker it is copied here during the image build.
FRONTEND_BUILD_DIR = Path(read_text("LABBUDDY_FRONTEND_DIR", str(REPOSITORY_DIR / "frontend" / "dist")))
