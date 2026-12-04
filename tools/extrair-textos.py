"""Levanta os textos de interface em português (index.html + js/) para o dicionário de inglês.
Divide strings e templates nos ${...} e nas tags HTML, do mesmo jeito que o navegador separa os nós de texto
(é assim que o tradutor em js/core/idioma.js procura cada texto). Números viram {0}, {1}...
Saída: tools/textos-pt.json  (lista ordenada por frequência)
Uso: python -I tools/extrair-textos.py
"""
import json, os, re, sys
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PULAR = {'assets-embutidos.js', 'vozes-embutidas.js', 'modelo-hades.js', 'i18n-en.js', 'biografias.js'}
NUM = re.compile(r'\d+(?:[.,]\d+)*')
def normal(s):
    s = re.sub(r'\s+', ' ', s).strip()
    return s
def parece_texto(s):
    if len(s) < 2 or not re.search(r'[A-Za-zÀ-ÿ]{2}', s): return False
    if re.search(r'[{};=]|=>|\(\)|\bfunction\b|\bconst\b|\breturn\b|&&|\|\||\.js\b|\.css\b|^[#.]', s): return False
    if re.fullmatch(r'[a-z0-9_\-/.:%]+', s): return False          # ids, chaves, caminhos, unidades
    if re.fullmatch(r'[a-zA-Z\-]+:[^ ]*', s): return False          # css solto
    if re.search(r'var\(--|rgba?\(|px\b|deg\b|translate|cubic-bezier', s): return False
    if not re.search(r'[A-ZÀ-Ý]|[à-ÿ]| ', s): return False           # precisa de maiúscula, acento ou espaço
    return True
textos = {}
def add(s, origem):
    for parte in re.split(r'<[^>]*>', s):
        for p in re.split(r'\$\{(?:[^{}]|\{[^{}]*\})*\}', parte):
            p = normal(p.replace('&nbsp;', ' '))
            p = p.strip(' ·|—-–:,;')
            if not parece_texto(p): continue
            chave = NUM.sub(lambda m, c=[0]: '{n}', p)
            textos.setdefault(chave, set()).add(origem)
# index.html: nós de texto e atributos visíveis
html = open(os.path.join(raiz, 'index.html'), encoding='utf-8').read()
html = re.sub(r'<script[\s\S]*?</script>|<style[\s\S]*?</style>', '', html)
for m in re.finditer(r'(?:title|placeholder|aria-label)="([^"]+)"', html): add(m.group(1), 'index.html')
add(html, 'index.html')
# js: literais de string e templates
lit = re.compile(r"'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"|`(?:[^`\\]|\\.)*`")
for pasta, _, arqs in os.walk(os.path.join(raiz, 'js')):
    for a in arqs:
        if not a.endswith('.js') or a in PULAR: continue
        cod = open(os.path.join(pasta, a), encoding='utf-8').read()
        cod = re.sub(r'/\*[\s\S]*?\*/', '', cod); cod = re.sub(r'(?m)^\s*//.*$', '', cod)
        rel = os.path.relpath(os.path.join(pasta, a), raiz)
        for m in lit.finditer(cod):
            s = m.group(0)[1:-1].replace("\\'", "'").replace('\\"', '"')
            add(s, rel)
lista = sorted(textos.items(), key=lambda kv: (-len(kv[1]), kv[0]))
out = [{'pt': k, 'onde': sorted(v)[:3]} for k, v in lista]
json.dump(out, open(os.path.join(raiz, 'tools', 'textos-pt.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(out), 'textos;', sum(len(k) for k in textos), 'caracteres')
por = {}
for k, v in textos.items():
    for o in v: por[o] = por.get(o, 0) + 1
for o, n in sorted(por.items(), key=lambda x: -x[1])[:45]: print(f'{n:5d}  {o}')
