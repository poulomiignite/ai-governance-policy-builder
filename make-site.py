"""Copy the latest builder into public/index.html and add a plain-browser download fallback.
Run again whenever the builder changes:  python3 make-site.py path/to/ai-policy-builder-v2.html"""
import sys, pathlib
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "ai-policy-builder-v2.html")
html = src.read_text(encoding="utf-8")
old = "if(!DL){toast('Downloading is not available in this view. Open the page in a browser or the Claude app.');return}"
new = ("if(!DL){try{const b=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(b);"
       "const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();"
       "setTimeout(()=>URL.revokeObjectURL(u),4000);toast(label+' saved')}catch(e){toast('Could not save the file.')}return}")
if old not in html:
    sys.exit("Download code not found: the builder changed, update make-site.py")
out = pathlib.Path(__file__).parent / "public" / "index.html"
out.write_text(html.replace(old, new, 1), encoding="utf-8")
print("Wrote", out)
