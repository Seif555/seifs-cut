#!/usr/bin/env python3
"""Builds Seif's Cut from src/ and data/.

    python3 build.py           writes the three copies of the page (see below)
    python3 build.py --check   builds them in memory and says whether index.html is already up to date (exit 1 if not)

The page is one HTML file with everything inside it. The same page goes out in three copies:

  index.html                    the website (Vercel serves it from the repository root). It is the offline copy plus one
                                line, window.SEIF_HOST = 'web', which makes it save progress through /api/state.
  dist/Seifs-Cut-Plan.html      the offline copy: open it in any browser; progress stays in that browser.
  dist/seifs-cut-artifact.html  the Claude copy: what is published as the Claude artifact. Claude adds the page's
                                <!doctype>, <head> and <body> itself, so this copy leaves them out.

What goes into the page:
  src/page.html     the HTML shell: the <head> links, the header and the empty containers the app fills in, with a marker
                    where each of the files below goes and where the copies differ
  src/styles.css    the stylesheet
  src/theme.js      the one line that sets the saved light/dark choice before the page is drawn
  data/plan.json    the plan itself, both languages: every day, meal, ingredient, step, replacement, alternative meal and
                    the nutrition table. Edited as readable JSON; the build writes it into the page on one line.
  src/engine.js     the engine: builds a day's cards from the plan (swaps, replacements, alternatives, the make-up)
  src/app.js        the app: the views, saving and syncing progress, everything the buttons do

Needs Python 3.8 or later and nothing else.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))

# What the standalone copies (the website and the offline file) add around the page. The Claude artifact host adds the
# same skeleton itself, which is why the Claude copy has none of it.
DOC_START = '<!doctype html>\n<html lang="en">\n<head>'
VIEWPORT = ('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
            'body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n')
HEAD_END = '</head>\n<body>'
DOC_END = '</body>\n</html>\n'
WEB_HOST = "<script>window.SEIF_HOST = 'web';</script>\n"

INCLUDES = {
    'styles.css': 'src/styles.css',
    'theme.js': 'src/theme.js',
    'plan.json': 'data/plan.json',
    'engine.js': 'src/engine.js',
    'app.js': 'src/app.js',
}


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8', newline='') as f:
        # Windows line endings (from an editor or git) never reach the page
        return f.read().replace('\r\n', '\n')


def plan_json():
    # one line, with every "</" written "<\/" so no text in the plan can end the <script> it sits in
    data = json.loads(read(INCLUDES['plan.json']))
    return json.dumps(data, ensure_ascii=False).replace('</', '<\\/')


def page(kind):
    """kind: 'web', 'offline' or 'claude'"""
    s = read('src/page.html')
    for name, rel in INCLUDES.items():
        marker = '{{include ' + name + '}}'
        if s.count(marker) != 1:
            sys.exit('src/page.html: the marker ' + marker + ' should be there exactly once')
        # a file's final newlines belong to the shell, so a file saved with or without one builds the same page
        s = s.replace(marker, plan_json() if name == 'plan.json' else read(rel).rstrip('\n'))
    standalone = kind != 'claude'
    for marker, text in (('{{doc-start}}', DOC_START if standalone else ''), ('{{viewport}}', VIEWPORT if standalone else ''),
                         ('{{head-end}}', HEAD_END if standalone else ''), ('{{doc-end}}', DOC_END if standalone else ''),
                         ('{{web-host}}', WEB_HOST if kind == 'web' else '')):
        if s.count(marker) != 1:
            sys.exit('src/page.html: the marker ' + marker + ' should be there exactly once')
        s = s.replace(marker, text)
    return s


OUTPUTS = (('web', 'index.html'), ('offline', 'dist/Seifs-Cut-Plan.html'), ('claude', 'dist/seifs-cut-artifact.html'))


def main():
    check = '--check' in sys.argv[1:]
    built = {rel: page(kind) for kind, rel in OUTPUTS}
    if check:
        with open(os.path.join(ROOT, 'index.html'), encoding='utf-8', newline='') as f:
            same = f.read() == built['index.html']
        print('index.html is up to date' if same else 'index.html differs from what src/ and data/ build')
        sys.exit(0 if same else 1)
    for rel, text in built.items():
        path = os.path.join(ROOT, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
        print('built', rel, '(%d bytes)' % len(text.encode('utf-8')))


if __name__ == '__main__':
    main()
