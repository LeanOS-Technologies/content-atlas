"""Render a portable reader view of the existing possibilities document."""
import json
import base64
from html import escape
from pathlib import Path


def render(doc, *, workbook=False):
    """Return a self-contained HTML export without changing the source document."""
    here = Path(__file__).parent
    # JSON in a script data block must not be able to close its containing tag.
    payload = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("&", "\\u0026").replace("<", "\\u003c").replace(">", "\\u003e")
    template = (here / "result.html").read_text()
    assets = here / 'reader-assets'
    design = (assets / 'tokens.css').read_text()
    for font in (assets / 'fonts').glob('*.woff2'):
        design = design.replace('fonts/' + font.name, 'data:font/woff2;base64,' + base64.b64encode(font.read_bytes()).decode())
    licences = '\n\n'.join(p.name + '\n' + p.read_text() for p in sorted((assets / 'fonts').glob('LICENSE-*.txt')))
    return (template.replace("/* RESULT_CSS */", design + '\n' + (here / "result.css").read_text())
            .replace("/* RESULT_JS */", (here / "result.js").read_text())
            .replace("<!-- RESULT_DATA -->", payload)
            .replace("<!-- FONT_LICENSES -->", '<details><summary>Font licences</summary><pre>' + escape(licences) + '</pre></details>')
            .replace("<!-- WORKBOOK -->", '<a href="possibilities.xlsx">Spreadsheet</a>' if workbook else ""))


def write(doc, folder, *, workbook=False):
    path = Path(folder) / "possibilities.html"
    path.write_text(render(doc, workbook=workbook))
    return path
