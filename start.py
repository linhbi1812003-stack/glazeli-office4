"""Universal Render/cloud entrypoint: recursively finds main.py anywhere in repo and starts uvicorn."""
import os
import shutil
import sys
from pathlib import Path
import uvicorn

here = Path(".").resolve()
main_py = next((p for p in here.rglob("main.py") if ".venv" not in p.parts), None)

if main_py is None:
    print("ERROR: main.py not found! Files in repo:", [p.name for p in here.iterdir()])
    sys.exit(1)

if main_py.parent.name == "app":
    app_root = main_py.parent.parent
    os.chdir(app_root)
else:
    # Uploaded flat: organize files into app/, app/static/, data/
    app_root = main_py.parent
    os.chdir(app_root)
    for d in ["app/static/js", "app/static/vendor", "data"]:
        (app_root / d).mkdir(parents=True, exist_ok=True)
    moves = [
        ("main.py", "app/main.py"), ("agents.py", "app/agents.py"),
        ("catalog.py", "app/catalog.py"), ("config.py", "app/config.py"),
        ("database.py", "app/database.py"), ("orchestrator.py", "app/orchestrator.py"),
        ("storage.py", "app/storage.py"), ("workflows.py", "app/workflows.py"),
        ("__init__.py", "app/__init__.py"),
        ("index.html", "app/static/index.html"), ("characters.html", "app/static/characters.html"),
        ("style.css", "app/static/style.css"),
        ("app.js", "app/static/js/app.js"), ("characters.js", "app/static/js/characters.js"),
        ("fx.js", "app/static/js/fx.js"), ("office.js", "app/static/js/office.js"),
        ("three.module.min.js", "app/static/vendor/three.module.min.js"),
    ]
    for src, dst in moves:
        if (app_root / src).exists():
            shutil.move(str(app_root / src), str(app_root / dst))
    for p in list(app_root.iterdir()):
        if p.is_file() and p.suffix in (".json", ".db"):
            shutil.move(str(p), str(app_root / "data" / p.name))

sys.path.insert(0, str(app_root))
port = int(os.environ.get("PORT", "8000"))
uvicorn.run("app.main:app", host="0.0.0.0", port=port)
