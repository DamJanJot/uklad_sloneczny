"""Bundle the editable app into a single, offline HTML document."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def bundle():
    def inline_script(match):
        source = (ROOT / match.group(1)).read_text(encoding="utf-8")
        return "<script>" + source + "</script>"

    page = (ROOT / "index.html").read_text(encoding="utf-8")
    style = (ROOT / "src/style.css").read_text(encoding="utf-8")
    page = page.replace('<link rel="stylesheet" href="src/style.css" />', "<style>" + style + "</style>")
    return re.sub(r'<script src="([a-zA-Z/.-]+)"></script>', inline_script, page)


if __name__ == "__main__":
    target = ROOT / "Orbita.html"
    target.write_text(bundle(), encoding="utf-8")
    print(target)
