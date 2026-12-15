"""Run in a temporary Chrome profile. No changes to the real study data."""
from pathlib import Path
import re
import subprocess
import tempfile
from build import build, OUT, HERE

build()
chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
with tempfile.TemporaryDirectory(prefix="typing-test-") as folder:
    dest = Path(folder) / "test.html"
    script = (HERE/"test.js").read_text(encoding="utf8")
    dest.write_text(OUT.read_text(encoding="utf8").replace(
        "</body>", "<script>\n"+script+"\n</script></body>"), encoding="utf8")
    for width, height in [(1366, 768), (510, 760)]:
        output = subprocess.run([str(chrome), "--headless=new", "--disable-gpu", "--no-first-run",
            "--disable-background-networking", "--user-data-dir="+folder+f"/browser{width}",
            "--virtual-time-budget=6000", f"--window-size={width},{height}", "--dump-dom",
            dest.as_uri()], capture_output=True, timeout=45, check=True)
        title = re.search(r"<title>(.*?)</title>", output.stdout.decode("utf8"))[1]
        print(width, title)
        if not title.startswith("PASS"):
            raise SystemExit(1)
