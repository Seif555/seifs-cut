"""Dec 9, 2026: how the page was split into the files under src/ and data/.

Until then the page was one file (the Claude copy, seifs-cut-artifact.html) and every change was made to that file
directly. This script cut it into its parts once; from then on the parts are the source and build.py puts them back
together. It is kept to show where the parts came from; there is no need to run it again.

Usage: python3 history/split_page.py PATH/TO/seifs-cut-artifact.html
       (writes src/page.html, src/styles.css, src/theme.js, src/engine.js, src/app.js and data/plan.json)
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def cut(s, start, end, at=0):
    """the text between start and end (both kept out), and where it begins and ends"""
    i = s.index(start, at) + len(start)
    j = s.index(end, i)
    return s[i:j], i, j


def main(src):
    a = open(src, encoding='utf-8', newline='').read()
    assert '\r' not in a and '{{' not in a.split('<style>')[0]
    parts = {}

    # the stylesheet, the theme line, the plan data, the engine and the app
    css, c0, c1 = cut(a, '<style>\n', '\n</style>')
    theme, t0, t1 = cut(a, '\n</style>\n<script>', '</script>\n', c1 - 1)
    plan, p0, p1 = cut(a, '<script type="application/json" id="plan-data">', '</script>\n')
    eng, e0, e1 = cut(a, '</script>\n<script>\n', '</script>\n<script>\n', p1)
    app, a0, a1 = cut(a, '</script>\n<script>\n', '</script>\n', e1)
    parts = [('styles.css', css, c0, c1), ('theme.js', theme, t0, t1), ('plan.json', plan, p0, p1), ('engine.js', eng, e0, e1), ('app.js', app, a0, a1)]

    # the shell: everything else, each part replaced by its marker. A part's own trailing newlines stay in the shell, so
    # a file saved with (or without) a final newline builds the same page.
    shell, at = '', 0
    for name, text, i, j in parts:
        core = text.rstrip('\n')
        shell += a[at:i] + '{{include ' + name + '}}' + text[len(core):]
        at = j
    shell += a[at:]

    # where the standalone copies (the website and the offline file) differ from the Claude copy
    assert shell.startswith('\n<meta charset="utf-8">\n<title>')
    shell = '{{doc-start}}\n<meta charset="utf-8">\n{{viewport}}' + shell[len('\n<meta charset="utf-8">\n'):]
    shell = shell.replace('</script>\n\n<div id="app"', '</script>\n{{head-end}}\n<div id="app"', 1)
    shell = shell.replace('</div>\n\n<script type="application/json" id="plan-data">', '</div>\n\n{{web-host}}<script type="application/json" id="plan-data">', 1)
    assert shell.endswith('</script>\n\n')
    shell += '{{doc-end}}'

    def write(rel, text):
        p = os.path.join(ROOT, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
        print('wrote', rel, len(text.encode('utf-8')), 'bytes')

    write('src/page.html', shell)
    for name, text, i, j in parts:
        if name == 'plan.json':
            data = json.loads(text)
            write('data/plan.json', json.dumps(data, ensure_ascii=False, indent=2) + '\n')
        else:
            write('src/' + name, text.rstrip('\n') + '\n')


if __name__ == '__main__':
    main(sys.argv[1])
