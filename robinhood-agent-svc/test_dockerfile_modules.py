"""Every local module the sidecar imports must be COPY'd into the image.

The Dockerfile copies an explicit file list. A module left off it imports fine from the repo
but is missing in the container, and app.py then turns that endpoint off (HTTP 503).
"""

from __future__ import annotations

import ast
import re
from pathlib import Path

HERE = Path(__file__).parent


def _local_imports(path: Path) -> set[str]:
    """Top-level local modules imported anywhere in the file (including lazy and try-imports)."""
    names: set[str] = set()
    for node in ast.walk(ast.parse(path.read_text())):
        if isinstance(node, ast.Import):
            names.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            names.add(node.module.split(".")[0])
    return {n for n in names if (HERE / f"{n}.py").is_file()}


def _reachable_from_app() -> set[str]:
    seen: set[str] = set()
    todo = ["app"]
    while todo:
        name = todo.pop()
        if name in seen:
            continue
        seen.add(name)
        todo.extend(_local_imports(HERE / f"{name}.py"))
    return seen


def _copied_files() -> set[str]:
    for line in (HERE / "Dockerfile").read_text().splitlines():
        match = re.match(r"\s*COPY\s+(.+?)\s+/app/\s*$", line)
        if match and ".py" in match.group(1):
            return set(match.group(1).split())
    raise AssertionError("no COPY line for the sidecar .py files found in Dockerfile")


def test_dockerfile_copies_every_module_app_imports() -> None:
    copied = _copied_files()
    missing = sorted(f"{name}.py" for name in _reachable_from_app() if f"{name}.py" not in copied)
    assert not missing, f"Dockerfile COPY is missing: {missing}"


def test_dockerfile_does_not_ship_test_files() -> None:
    assert not [f for f in _copied_files() if f.startswith("test_")]
