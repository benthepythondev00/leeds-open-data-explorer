"""Build the portable HTML and the exact snippets shown for the default input."""
from base64 import b64encode
import json
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parent


def read(name):
    return (root / name).read_text(encoding="utf-8")


data = {name: json.loads(read(f"schema/{name}.json"))
        for name in ("input", "row", "dataset", "output", "snapshot")}
for name in ("catalogue", "search"):
    data[name] = json.loads(read(f"examples/{name}.json"))
data["template"] = read("sample.py.in")
page = read("page.html.in").replace("@STYLE@", read("style.css")).replace(
    "@FONT@", b64encode((root / "plex.woff2").read_bytes()).decode())
page = page.replace("@CODE@", read("request.js") + "\n" + read("app.js"))
page = page.replace("@DATA@", json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
(root / "index.html").write_text(page, encoding="utf-8")
script = """
const data = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const input = Object.fromEntries(Object.entries(data.input.properties).map(([k,v])=>[k,v.default]));
console.log(JSON.stringify(require('./request').samples(input, data.template)));
"""
snippets = json.loads(subprocess.check_output(
    ["node", "-e", script], input=json.dumps(data).encode(), cwd=root))
for lang, name in (("JSON", "input.json"), ("Python", "leeds.py"), ("curl", "leeds.sh")):
    (root / "examples" / name).write_text(snippets[lang].rstrip()+"\n", encoding="utf-8")
