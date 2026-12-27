#!/usr/bin/env python3
"""Read only. Report tracked paths and line numbers without printing source values."""
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode().split("\0")
term = re.compile("mentingo", re.I)
rules = [
    ("license", r"license|copyright|attribution"),
    ("database-history", r"/migrations/|/workflow-migrations/"),
    ("generated", r"lock\.yaml|generated-api|swagger/"),
    ("sdk", r"@mentingo/"),
    ("url", r"https?://[^/\s]*mentingo"),
    ("wire-format", r"x-mentingo|transcript-v|mentingo-package|mentingopackage|calendar|marker_property|conversation_sources|mentingomanaged"),
    ("persisted", r"storage|cookie|cache|redis|queue|bucket|\.env|session|localforage"),
    ("tests", r"\.spec\.|\.test\.|/test/|/e2e/|fixture"),
    ("documentation", r"\.md|^docs/|^\.agents/"),
    ("presentation", r"locale|i18n|\.css|\.tsx|\.svg|email-templates"),
]
hits = []
sdk = Counter()
for name in filter(None, paths):
    path = root / name
    if term.search(name):
        hits.append((name, 0, "filename"))
    if path.is_symlink() or not path.is_file():
        continue
    data = path.read_bytes()
    if b"\0" in data or b"mentingo" not in data.lower():
        continue
    for line, text in enumerate(data.decode(errors="replace").splitlines(), 1):
        if not term.search(text):
            continue
        category = next((key for key, pattern in rules if re.search(pattern, name + " " + text, re.I)), "review")
        hits.append((name, line, category))
        if name.endswith("package.json"):
            sdk.update(re.findall(r'"(@mentingo/[^"]+)"\s*:', text))
summary = dict(files=len(set(x[0] for x in hits)), groups=Counter(x[2] for x in hits), sdk=sdk)
if "--details" in sys.argv:
    summary["locations"] = hits
print(json.dumps(summary, indent=2, sort_keys=True))

if "--check-web" in sys.argv:
    # Only persisted API identifiers, the SCORM bridge and prior session key are compatible.
    client = root / "apps/web/build/client"
    if not (client / "index.html").is_file():
        raise SystemExit("Build the web client first")
    allowed = {
        '"mentingo:scorm:ready"', '"mentingo:scorm:initialize"', '"mentingo:scorm:call"',
        'NEXTLEARN:"mentingo"', 'replace(/^nextlearn:/,"mentingo:")',
    }
    problems = []
    for path in client.rglob("*"):
        if not path.is_file() or path.suffix not in {".js", ".css", ".svg", ".html", ".json", ".webmanifest"}:
            continue
        data = path.read_text()
        for token in allowed:
            data = data.replace(token, "")
        if term.search(data) or re.search("menitngo|منت[یي]نگو", data, re.I):
            problems.append(str(path.relative_to(client)))
    if problems or summary["groups"]["filename"]:
        raise SystemExit("Review filenames and web output " + repr(problems))
    print("Web branding check passed")
