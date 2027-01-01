"""Check the frontend dependency policy and retired endpoints from the repository root."""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
web = root / "apps/web"
api = root / "apps/api/src"
manifest = json.loads((web / "package.json").read_text())
removed = {
    "react-use", "react-player", "react-aria-components", "crypto-js", "@types/crypto-js",
    "@floating-ui/dom", "@tiptap/extension-image", "videojs-contrib-quality-levels",
    "i18next-http-backend", "vite-plugin-cjs-interop", "radix-ui",
}
errors = []
for name in sorted(removed.intersection(manifest["dependencies"] | manifest["devDependencies"])):
    errors.append(f"Reintroduced direct dependency: {name}")
for path in [web / "app/modules/Forum", web / "app/api/queries/forum", api / "forum"]:
    if path.exists():
        errors.append(f"Retired module: {path.name}")
for path in (api / "swagger").glob("*schema.json"):
    for route in json.loads(path.read_text()).get("paths", {}):
        if "forum" in route.split("/"):
            errors.append(f"Unexpected endpoint: {route}")
for path in [web / "routes.ts", web / "app/api/generated-api.ts", api / "app.module.ts"]:
    if re.search(r'path: "forum|ForumModule|forumController|/admin/forum|/forum/', path.read_text(), re.I):
        errors.append(f"Unexpected forum entry point in {path.name}")
for path in (web / "app").rglob("*"):
    if path.suffix not in {".ts", ".tsx"}:
        continue
    for name in re.findall(r"""(?:from\s+|import\s*\(\s*)["']([^"']+)["']""", path.read_text()):
        if name in removed:
            errors.append(f"Retired import {name} in {path.relative_to(root)}")
if errors:
    raise SystemExit("\n".join(errors))
print("Lean web dependencies and retired endpoints verified")
