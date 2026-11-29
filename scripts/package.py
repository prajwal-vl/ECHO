"""Build the browser download and the shared demo script from the extension source."""
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
source = root / "extension"
(dist / "downloads").mkdir(exist_ok=True)
(dist / "extension").mkdir(exist_ok=True)
copyfile(source / "agent.js", dist / "extension" / "agent.js")
with ZipFile(dist / "downloads" / "echo-extension.zip", "w") as bundle:
    for path in sorted(source.rglob("*")):
        if path.is_file():
            entry = ZipInfo(path.relative_to(source).as_posix())
            entry.compress_type = ZIP_DEFLATED
            entry.external_attr = 0o644 << 16
            bundle.writestr(entry, path.read_bytes())
