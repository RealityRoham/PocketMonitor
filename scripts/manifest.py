"""Record immutable package identities for the selected checkout."""
from hashlib import file_digest
import json
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
output = root / "build"
metadata = json.loads((root / "apps/desktop/package.json").read_text())
agent = dict(line.split(": ", 1) for line in
             (root / "agent/PocketMonitorAgent/plugin.yml").read_text().splitlines() if ": " in line)
assets = []
for name in (
    "PocketMonitor-Setup.exe", "PocketMonitor-Portable.zip", "PocketMonitorAgent.phar",
    "PocketMonitor-Source.zip", "PocketMonitorAgent-Source.zip", "PocketMonitor-Website.zip",
    "PocketMonitor-QA.zip", "sbom.json"
):
    path = output / name
    with path.open("rb") as stream:
        digest = file_digest(stream, "sha256").hexdigest()
    assets.append({"name": name, "bytes": path.stat().st_size, "sha256": digest})
manifest = {
    "version": metadata["version"],
    "commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip(),
    "target": "win32-x64",
    "signed": False,
    "agentVersion": agent["version"],
    "agentAPI": agent["api"],
    "artifacts": assets
}
(output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
