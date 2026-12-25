#!/usr/bin/env python3
"""Write the Spanish pages from the English ones and one list of words, or check that they still match.

    python3 -I es/write-es.py            # writes /es/ and /es/<page>/
    python3 -I es/write-es.py --check    # changes nothing; exits 1 if a page is out of step or a sentence has no Spanish
    python3 -I es/write-es.py --missing  # prints every English sentence es.json does not have yet

An English page changes first. Then add the new sentence to es.json and run this. In es.json the key is the English
sentence as it stands in the page, with each inline tag written as a number: <1>like this</1>, and an icon as <2/>.
The words a script writes (the yard, the ride, the months, the quote, the cookie) are in that script, beside the English.
Every Spanish word here was translated by an AI helper; each page says so until a person has read it (NOTE below).
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parent
PAGES = ["", "work/", "lawn/", "snow/", "hire/", "ride/", "give/", "employees/"]
HOST = "https://wilsonslawnmaintenance.github.io/"
NOTE = ('<p class="es-note">Traducido por un asistente de IA, aún sin revisar por una persona; las citas del negocio, también. '
        '<a href="{en}" hreflang="en" lang="en">Read this page in English</a></p>')
INLINE = "a|b|strong|em|span|kbd|code"
ATTRS = ("alt", "aria-label", "content", "data-words", "value", "title")
TOKEN = re.compile(r"<svg\b.*?</svg>|<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->|<[^>]+>|[^<]+", re.S)
LETTER = re.compile(r"[A-Za-z]{2}")
words = json.loads((HERE / "es.json").read_text(encoding="utf-8")) if (HERE / "es.json").exists() else {}
missing = []


def look(s):
    k = re.sub(r"\s+", " ", s).strip()
    if not LETTER.search(re.sub(r"<[^>]*>|&\w+;", "", k)):
        return s
    if k not in words:
        if k not in missing:
            missing.append(k)
        return s
    lead, tail = s[: len(s) - len(s.lstrip())], s[len(s.rstrip()):]
    return lead + words[k] + tail


def sentence(run):  # a run of text and inline tags between two block tags
    tags, stack, key = {}, [], ""
    lead = tail = ""
    for t in run:
        if t.startswith("</"):
            n = stack.pop() if stack else 0
            tags[f"</{n}>"] = t
            key += f"</{n}>"
        elif t.startswith("<"):
            n = len(tags) + 1
            while f"<{n}>" in tags or f"<{n}/>" in tags or f"</{n}>" in tags:
                n += 1
            if t.startswith("<svg"):
                tags[f"<{n}/>"] = t
                key += f"<{n}/>"
            else:
                tags[f"<{n}>"] = attrs(t)
                stack.append(n)
                key += f"<{n}>"
        else:
            key += t
    out = look(key)
    for k, v in tags.items():
        if k not in out:
            sys.exit(f"write-es: {k} is missing in the Spanish of: {key.strip()}")
        out = out.replace(k, v)
    return lead + out + tail


def attrs(tag):
    if re.match(r'<meta[^>]+(viewport|color-scheme|theme-color|og:type|og:url)', tag):
        return tag
    for a in ATTRS:
        tag = re.sub(rf'(\s{a}=")([^"]*)(")', lambda m: m[1] + look(m[2]) + m[3], tag)
    return tag


def spanish(page, text):
    text = text.replace('<html lang="en">', '<html lang="es">')
    out, run, skip, depth = [], [], False, 0

    def flush():
        if run:
            i, j = 0, len(run)
            while i < j and not run[i].strip():
                i += 1
            while j > i and not run[j - 1].strip():
                j -= 1
            out.extend(run[:i])
            if i < j:
                out.append(sentence(run[i:j]))
            out.extend(run[j:])
            run.clear()

    for t in TOKEN.findall(text):
        if t.startswith('<ol class="sources"'):
            flush()
            skip = True
            t = t.replace("<ol", '<ol lang="en"')
        if skip:
            out.append(t)
            skip = t != "</ol>"
            continue
        if t.startswith(("<script", "<style", "<!--")) or (t.startswith("<svg") and 'class="i"' not in t):
            flush()
            out.append(t)
        elif t.startswith("<svg") or not t.startswith("<") or re.match(rf"</?(?:{INLINE})\b", t):
            if t.startswith("</"):
                depth -= 1
            elif t.startswith("<") and not t.startswith("<svg"):
                depth += 1
            if depth < 0:  # it closes a tag that a block opened inside, such as a card that is one link
                flush()
                out.append(t)
                depth = 0
            else:
                run.append(t)
        else:
            flush()
            depth = 0
            out.append(attrs(t))
    flush()
    s = "".join(out)
    here = "|".join(re.escape(p) for p in sorted(PAGES, reverse=True) if p)
    s = re.sub(rf'(href|data-to)="/((?:{here})?)(#[^"]*)?"', lambda m: f'{m[1]}="/es/{m[2]}{m[3] or ""}"', s)
    s = s.replace(f'<link rel="canonical" href="{HOST}{page}">', f'<link rel="canonical" href="{HOST}es/{page}">').replace(f'og:url" content="{HOST}{page}"', f'og:url" content="{HOST}es/{page}"')
    s = re.sub(r'<a class="foot-lang".*?</a>', f'<a class="foot-lang" href="/{page}" lang="en" hreflang="en">English</a>', s, flags=re.S)
    s = s.replace('<script src="/give/give.js"></script>', '<script src="/give/give.js" data-close="Cerrar"></script>')
    s = re.sub(r"(</header>\n)", lambda m: m[1] + NOTE.format(en="/" + page) + "\n", s, count=1)
    return s.replace("<!doctype html>\n", f"<!doctype html>\n<!-- Written by es/write-es.py from /{page}index.html and es/es.json. Change those, not this. -->\n", 1)


def main():
    check, bad = "--check" in sys.argv, 0
    made = {p: spanish(p, (SITE / p / "index.html").read_text(encoding="utf-8")) for p in PAGES}
    if "--missing" in sys.argv:
        print(json.dumps(missing, ensure_ascii=False, indent=0))
        return 0
    for k in missing:
        print("FAIL  no Spanish yet for: " + k)
    if missing:
        return 1
    for p, s in made.items():
        f = HERE / p / "index.html"
        if check:
            if not f.exists() or f.read_text(encoding="utf-8") != s:
                bad += 1
                print(f"FAIL  es/{p}index.html is out of step: run es/write-es.py")
        else:
            f.parent.mkdir(exist_ok=True)
            f.write_text(s, encoding="utf-8")
    if not bad:
        print(f"ok    {len(PAGES)} Spanish pages match the English ones, sentence for sentence")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
