"""Create one offline HTML from the current Vite production build."""
from pathlib import Path
from base64 import b64encode
import re
from mimetypes import guess_type

dist = Path("dist")
html = (dist/"index.html").read_text()
css = next((dist/"assets").glob("*.css")).read_text()
js = next((dist/"assets").glob("*.js")).read_text()

def inline(match):
    path = dist / match[1]
    return "url(data:" + str(guess_type(path)[0]) + ";base64," + b64encode(path.read_bytes()).decode() + ")"

css = re.sub(r"url\(/([^)]+)\)", inline, css)
html = re.sub('<script type="module".*?</script>',lambda _: '<script type="module">'+js.replace('</script>',r'<\/script>')+'</script>',html)
html = re.sub('<link rel="stylesheet".*?>',lambda _: '<style>'+css+'</style>',html)
notices = "\n".join(f.name+"\n"+f.read_text() for f in sorted(Path("licenses").glob("*.txt")))
html = html.replace('</body>', '<pre hidden id="licences">'+notices+'</pre></body>')
Path("DRIFTFALL.html").write_text(html)
