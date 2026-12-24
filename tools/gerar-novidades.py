"""Gera js/data/novidades.js (aba Novidades do jogo) a partir das seções '## vX.YY' do README.md.
As datas vêm do histórico do git (mensagens 'KLEOS X.YY ...' ou 'vX.YY'), quando houver um repositório.
Uso: python -I tools/gerar-novidades.py [pasta do jogo] [pasta de um repositório git, opcional]"""
import io, re, sys, os, subprocess, json, html

raiz = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
repo = sys.argv[2] if len(sys.argv) > 2 else raiz

datas = {}
try:
    log = subprocess.run(['git', '-C', repo, 'log', '--format=%ad\t%s', '--date=short'], capture_output=True, text=True, encoding='utf-8').stdout
    for linha in log.splitlines()[::-1]:   # do mais antigo para o mais novo: fica a 1ª data de cada versão
        d, _, s = linha.partition('\t')
        m = re.search(r'(?:KLEOS|Ascensão|v)\s*(\d+\.\d+(?:\.\d+)?)\b', s)
        if m and m.group(1) not in datas: datas[m.group(1)] = d
except Exception:
    pass

def limpar(t):   # o jogador não precisa ler jargão de desenvolvimento
    t = re.sub(r'\s*\((?:números? )?PROVIS[ÓO]RIOS?[^)]*\)', '', t, flags=re.I)
    t = re.sub(r'\s*PROVIS[ÓO]RIOS?:?\s*', ' ', t, flags=re.I)
    t = re.sub(r'\s+([,.;:])', r'\1', t)
    return re.sub(r'\s{2,}', ' ', t).strip()

def inline(t):
    t = html.escape(limpar(t), quote=False)
    t = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', t)          # links viram só o texto
    t = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'`([^`]+)`', r'<i>\1</i>', t)
    return t

md = io.open(os.path.join(raiz, 'README.md'), encoding='utf-8').read().replace('\r\n', '\n')
partes = re.split(r'^## v(\d+\.\d+(?:\.\d+)?)\s*[—·-]\s*(.*)$', md, flags=re.M)
saida = []
for k in range(1, len(partes) - 2, 3):
    v, titulo, corpo = partes[k], partes[k + 1].strip(), partes[k + 2]
    h, lista = [], 0
    for L in corpo.split('\n'):
        if L.startswith('## ') or L.startswith('# '): break
        s = L.strip()
        if not s or s.startswith('[Abrir KLEOS') or s.startswith('!['):
            if lista: h.append('</ul>' * lista); lista = 0
            continue
        nivel = 2 if re.match(r'^\s{2,}[-*] ', L) else 1 if re.match(r'^[-*] ', L) else 0
        if nivel:
            while lista < nivel: h.append('<ul>'); lista += 1
            while lista > nivel: h.append('</ul>'); lista -= 1
            h.append('<li>' + inline(re.sub(r'^\s*[-*] ', '', L)) + '</li>')
        else:
            if lista: h.append('</ul>' * lista); lista = 0
            if s.startswith('### '): h.append('<h5>' + inline(s[4:]) + '</h5>')
            elif s.startswith('|'): continue   # tabelas ficam só no README
            else: h.append('<p>' + inline(s) + '</p>')
    if lista: h.append('</ul>' * lista)
    saida.append({'v': v, 't': limpar(titulo), 'd': datas.get(v, '') or ('' if saida else __import__('datetime').date.today().isoformat()), 'h': ''.join(h)})

js = ('/* Gerado por tools/gerar-novidades.py a partir do README.md: não editar à mão. */\n'
      'const NOVIDADES = ' + json.dumps(saida, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{') + ';\n')
io.open(os.path.join(raiz, 'js', 'data', 'novidades.js'), 'w', encoding='utf-8', newline='\r\n').write(js)
print('novidades:', len(saida), 'versões; mais nova', saida[0]['v'] if saida else '-', '; com data:', sum(1 for x in saida if x['d']))
