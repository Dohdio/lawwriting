"""Build the offline file from HWPML. No network or third-party modules."""
import base64
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from xml.dom import minidom
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = ROOT / "문서필사.html"
TYPES = ["", " 시행령", " 시행규칙"]


def require(value, message):
    if not value:
        raise ValueError(message)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def read_document(path):
    raw = path.read_bytes()
    root = ET.fromstring(raw)
    section, = root.findall("BODY/SECTION")
    paragraphs = section.findall("P")
    lines, figures = [], {}
    for index, para in enumerate(paragraphs):
        chars = para.findall("TEXT/CHAR")
        require(all(not len(c) for c in chars), "Unsupported inline content")
        lines.append("".join(c.text or "" for c in chars))
        if index == 0:
            continue  # Document QR code
        for pic in para.findall("TEXT/PICTURE"):
            key = pic.find("IMAGE").get("BinItem")
            binary = root.find(f"TAIL/BINDATASTORAGE/BINDATA[@Id='{key}']")
            data = base64.b64decode(binary.text)
            require(data.startswith(b"GIF") and not lines[-1].strip() and str(index) not in figures, path)
            figures[str(index)] = base64.b64encode(data).decode("ascii")
    title = root.findtext("HEAD/DOCSUMMARY/TITLE")
    require(title == lines[1].split(" ( 약칭:")[0], path)
    kind = next(k for k in (2, 1, 0) if title.endswith(TYPES[k]))
    family = title.removesuffix(TYPES[kind])
    # Independently read the XML tree with DOM. Exclude only running headers/footers.
    with minidom.parseString(raw) as dom:
        body = dom.getElementsByTagName("SECTION")[0]
        for name in ("HEADER", "FOOTER"):
            for node in list(body.getElementsByTagName(name)):
                node.parentNode.removeChild(node)
        comparison = ["".join(n.data for c in p.getElementsByTagName("CHAR")
                              for n in c.childNodes) for p in body.getElementsByTagName("P")]
        require(lines == comparison, f"{path}: paragraph mismatch")
        require(len(body.getElementsByTagName("PICTURE")) == 1 + len(figures), path)
    return dict(file=path.name, sha=digest(raw), family=family, kind=kind,
                lines=lines, figures=figures)


def build():
    docs = sorted((read_document(p) for p in (ROOT/"자료").glob("*.hwp")),
                  key=lambda doc: (doc["family"], doc["kind"]))
    require(len(docs) == 18 and len(set(d["family"] for d in docs)) == 6, "Expected 6 laws")
    require(len(set((d["family"], d["kind"]) for d in docs)) == 18, "Missing document")
    require(sum(len(d["figures"]) for d in docs) == 2, "Check figures")
    payload = json.dumps(docs, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    template = (HERE/"layout.html").read_text(encoding="utf8")
    html = (template.replace("@@STYLE@@", (HERE/"style.css").read_text(encoding="utf8"))
            .replace("@@SCRIPT@@", (HERE/"main.js").read_text(encoding="utf8"))
            .replace("@@SHA@@", digest(payload.encode())).replace("@@DATA@@", payload))
    packed = re.search(r'<script type="application/json" id="data">(.*?)</script>', html)[1]
    require(json.loads(packed) == docs, "Embedded data mismatch")
    if "--check" in sys.argv:
        require(OUT.read_bytes() == html.encode(), "Generated HTML differs")
    else:
        OUT.write_bytes(html.encode())
    print(f"{len(docs)} documents, {sum(len(d['lines']) for d in docs)} paragraphs, "
          f"{sum(len(s) for d in docs for s in d['lines'])} characters verified")


if __name__ == "__main__":
    build()
