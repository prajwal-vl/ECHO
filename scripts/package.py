"""Build the browser download from the extension source."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
source = root / "extension"
(dist / "agent.js").write_bytes((source / "agent.js").read_bytes())
(dist / "local-speech.js").write_bytes((source / "local-speech.js").read_bytes())
(dist / "rail.js").write_bytes((source / "rail.js").read_bytes())
(dist / "downloads").mkdir(exist_ok=True)
with ZipFile(dist / "downloads" / "echo-extension.zip", "w") as bundle:
    for path in sorted(source.rglob("*")):
        if path.is_file():
            entry = ZipInfo(path.relative_to(source).as_posix())
            entry.compress_type = ZIP_DEFLATED
            entry.external_attr = 0o644 << 16
            bundle.writestr(entry, path.read_bytes())
