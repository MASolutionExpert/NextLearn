"""Reject direct SDK references outside the adapter for each runtime."""
import json
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[1]
allowed = {
    f"apps/api/src/integrations/providers/{name}.ts": name + "-sdk"
    for name in ("competencies", "luma", "phishing-simulation")
}
allowed.update({
    "apps/web/app/integrations/providers/voice.ts": "voice",
    "apps/web/app/integrations/providers/voice-core.ts": "voice/core",
    "packages/shared/src/integrations/providers/luma-contracts.ts": "luma-sdk/contracts",
    "scripts/self-onboarding-publish/providers/guide.mjs": "guide-sdk",
    "apps/web/tailwind.config.ts": "voice/dist/**/*.js",
})
paths = subprocess.check_output(
    ["git", "ls-files", "-co", "--exclude-standard", "-z"], cwd=root
).decode().split("\0")
errors = []
manifest = json.loads((root / "apps/api/package.json").read_text())
for name in manifest["dependencies"]:
    if name.endswith(("/guide-sdk", "/competencies-sdk", "/content-marketplace-sdk")):
        errors.append(f"{name} must not ship in the production API")
for file in ("apps/api/src/swagger/api-schema.json", "apps/api/src/swagger/integration-api-schema.json",
             "apps/web/routes.ts", "apps/web/app/api/generated-api.ts", "pnpm-lock.yaml"):
    if re.search("content[-_]?marketplace", (root / file).read_text(), re.I):
        errors.append(f"{file} still includes the retired course catalog")
for name in paths:
    path = root / name
    if not re.search(r"\.[mc]?[jt]sx?$", name) or not path.is_file() or path.is_symlink():
        continue
    for i, line in enumerate(path.read_text().splitlines(), 1):
        for sdk in re.findall(r"""@mentingo/([^"'\x60\s]*)""", line):
            if allowed.get(name) != sdk:
                errors.append(f"{name}:{i} import via the NextLearn provider")
if errors:
    raise SystemExit("\n".join(errors))
print("SDK boundaries verified")
