import os
import re
from pathlib import Path
from typing import Any

_PROJECT_ROOT = Path(__file__).resolve().parents[3]
_VERSION_FILE = _PROJECT_ROOT / "VERSION"
_CHANGELOG_FILE = _PROJECT_ROOT / "CHANGELOG.md"

GIT_SHA = os.environ.get("GIT_SHA", "unknown")
APPLICATION_VERSION = _VERSION_FILE.read_text(encoding="utf-8").strip() if _VERSION_FILE.exists() else "0.0.0"

_RELEASE_RE = re.compile(r"^##\s+\[?([0-9]+\.[0-9]+\.[0-9]+)\]?\s*(?:-\s*([0-9]{4}-[0-9]{2}-[0-9]{2}))?")
_SECTION_RE = re.compile(r"^###\s+(.+)$")


def parse_changelog() -> list[dict[str, Any]]:
    if not _CHANGELOG_FILE.exists():
        return []
    releases: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None
    current_section: dict[str, Any] | None = None

    for raw in _CHANGELOG_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        m_rel = _RELEASE_RE.match(line)
        if m_rel:
            current = {
                "version": m_rel.group(1),
                "date": m_rel.group(2) or "",
                "sections": [],
            }
            releases.append(current)
            current_section = None
            continue
        if current is None:
            continue
        m_sec = _SECTION_RE.match(line)
        if m_sec:
            current_section = {"title": m_sec.group(1).strip(), "items": []}
            current["sections"].append(current_section)
            continue
        if line.startswith("- "):
            if current_section is None:
                current_section = {"title": "Alterações", "items": []}
                current["sections"].append(current_section)
            current_section["items"].append(line[2:].strip())

    return releases
