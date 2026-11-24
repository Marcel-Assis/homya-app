#!/usr/bin/env python3
"""Importação NÃO DESTRUTIVA das auditorias para a base de conhecimento.

Lê as fontes direto do git (branches de auditoria do ChatGPT/Codex e docs/audit do Claude na main),
quebra cada documento em trechos (linha de tabela, item de lista, parágrafo ou bloco de achado) e:
  - gera docs/product/catalogos/problemas.yaml (os 106 IA e 44 F, com o resultado da validação do Codex);
  - gera docs/evolution/oportunidades/*.yaml (toda proposta, com a fonte exata);
  - gera docs/evolution/rastreabilidade/*.md (cada trecho de cada fonte → oportunidade ou motivo de não ser proposta);
  - gera docs/product/catalogos/decisoes.yaml (decisões datadas do proprietário no CLAUDE.md e no LEIA-ME.md).

Os catálogos são dados vivos (editados à mão: estado, aprovação, prioridade, registros novos). Por isso (revisão do Marcel, 24/11):
  - as fontes ficam fixas por SHA em docs/evolution/importacao/fontes.lock.yaml (branch que andou não muda a importação);
  - os IDs por ordem (EVO-<SIGLA>-nnn, DEC-nnn) vêm do registro docs/evolution/importacao/ids.yaml, pela impressão digital do
    trecho: um trecho novo antes de um antigo não troca IDs, e número de órfão nunca volta;
  - a importação só ACRESCENTA o que é novo; nunca apaga nem altera um registro que já está no catálogo; colisão para tudo.
Regras puras e testes: mesclar.py e test_mesclar.py.

Uso:
  python3 scripts/contexto/importacao/auditorias.py               só confere: relata novos, diferentes na fonte, órfãos (não grava nada)
  python3 scripts/contexto/importacao/auditorias.py --aplicar     acrescenta os novos aos catálogos e atualiza registro e rastreabilidade
  python3 scripts/contexto/importacao/auditorias.py --atualizar-fontes   troca os SHAs fixos pelos atuais do remoto (decisão explícita)
Precisa dos commits das fontes no clone: git fetch origin <branches de fontes.lock.yaml>.
"""
import argparse, json, os, re, subprocess, sys, unicodedata, collections, tempfile
import yaml
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mesclar import acrescentar, completar_truncado, Colisao, Registro, chave, mesclar, fora_do_espaco, ESPACO_IMPORTACAO

ARGS = argparse.ArgumentParser()
ARGS.add_argument('--aplicar', action='store_true')
ARGS.add_argument('--atualizar-fontes', action='store_true')
ARGS.add_argument('--completar-truncados', action='store_true', help='completa campos cortados com "…" quando o vivo é começo da fonte (só estende)')
ARGS.add_argument('--revisar-sem-proposta', action='store_true', help='escreve docs/evolution/revisao-sem-proposta.md (segunda passada, critério mais largo)')
ARGS.add_argument('--criar-registro', action='store_true', help='só na primeira vez: numera como a importação original (por ordem)')
ARGS = ARGS.parse_args()

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
os.chdir(RAIZ)

def git_cru(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True, check=True).stdout

LOCK = 'docs/evolution/importacao/fontes.lock.yaml'
REG = 'docs/evolution/importacao/ids.yaml'
SHA = {}

def git(*a):
    """git com as fontes fixas: origin/<branch> vira o SHA do fontes.lock.yaml."""
    def fixa(x):
        if not x.startswith('origin/'): return x
        r, sep, resto = x.partition(':')
        b = r[len('origin/'):]
        if b not in SHA: raise SystemExit(f'fonte {b} fora de {LOCK}')
        return SHA[b] + sep + resto
    try:
        return git_cru(*[fixa(x) for x in a])
    except subprocess.CalledProcessError as e:
        raise SystemExit(f'git {" ".join(a)} falhou ({e.stderr.strip()}). Busque os commits fixos: git fetch origin <branch>.')

# ---------- fontes ----------
REF_IND = 'origin/audit/operacao-ci-cd'          # superconjunto de docs/independent-audit (ChatGPT + Codex)
REF_VAL = 'origin/audit/independent-validation'  # resultados da validação executável do Codex
REF_MAIN = 'origin/main'                         # docs/audit (auditoria anterior do Claude, PR #227)
BRANCHES_LIDAS = ['docs/independent-audit', 'audit/independent-validation', 'fix/ia-001-compras-sem-preco', 'audit/operacao-ci-cd', 'audit/backend-r0-r1', 'claude/project-thread-jxnte6', 'main']

BRANCHES_FONTE = sorted(set(BRANCHES_LIDAS) | {'audit/operacao-ci-cd', 'audit/independent-validation', 'main'})
if os.path.exists(LOCK) and not ARGS.atualizar_fontes:
    SHA.update((yaml.safe_load(open(LOCK)) or {}).get('fontes') or {})
else:
    for b in BRANCHES_FONTE:
        SHA[b] = git_cru('rev-parse', f'origin/{b}').strip()
    os.makedirs(os.path.dirname(LOCK), exist_ok=True)
    open(LOCK, 'w').write('# Fontes da importação das auditorias, fixas por commit. Trocar só com --atualizar-fontes (decisão explícita).\n'
                          + yaml.safe_dump({'fontes': SHA}, sort_keys=True))

def ls(ref, pasta):
    return [p for p in git('ls-tree', '-r', '--name-only', ref, pasta).split('\n') if p.endswith('.md')]

fontes = []  # (rotulo, ref, caminho, autor)
vistos = set()
for p in ls(REF_IND, 'docs/independent-audit'):
    fontes.append(('ind', REF_IND, p)); vistos.add(p)
for p in ls(REF_VAL, 'docs/independent-audit'):
    if p not in vistos:
        fontes.append(('val', REF_VAL, p)); vistos.add(p)
for p in ls(REF_MAIN, 'docs/audit'):
    fontes.append(('claude', REF_MAIN, p))

def autor(rot, p):
    if rot == 'claude': return 'Claude (auditoria de lançamento, PR #227)'
    nome = os.path.basename(p)
    if nome in ('VALIDATION-RUN.md', 'FINDING-RESULTS.md', 'COVERAGE-RESULTS.md', 'RELEASE-GATES.md', 'IA-001-F-001.md', 'BACKEND-R0-R1.md', 'OPERACAO-CI-CD.md'):
        return 'Codex (validação executável)'
    return 'ChatGPT (auditoria independente)'

def branches_com(p):
    out = []
    for b in BRANCHES_LIDAS:
        try:
            git_cru('cat-file', '-e', f'{SHA[b]}:{p}')
            out.append(b)
        except subprocess.CalledProcessError:
            pass
    return out

# ---------- utilidades ----------
def norm(s):
    return unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()

modulos = yaml.safe_load(open('docs/product/catalogos/modulos.yaml'))['modulos']
TERMOS_MOD = []
for m in modulos:
    if m['id'] in ('testes', 'ferramentas'): continue
    ts = set(norm(t) for t in m.get('termos', []) + [m['nome']])
    TERMOS_MOD.append((m['id'], ts))
EXTRA_MOD = {  # temas transversais que não são pastas
    'privacidade': ['privacidade', 'lgpd', 'rls', 'consentimento', 'dados sensiveis', 'autorizacao', 'vazamento', 'exposicao'],
    'plataforma': ['ios', 'app store', 'testflight', 'android', 'play', 'web', 'eas', 'storekit'],
    'operacao': ['ci', 'ci/cd', 'deploy', 'staging', 'backend', 'migracao', 'migracoes', 'rollback', 'observabilidade', 'sentry', 'supabase', 'cloudflare'],
}
ARQ_MOD = {}
codemap = json.load(open('docs/index/CODE-MAP.json'))
for p, a in codemap.items():
    ARQ_MOD[os.path.basename(p)] = ARQ_MOD.get(os.path.basename(p)) or a['modulo']

def palavras(t):
    return set(re.findall(r'[a-z0-9][a-z0-9\-]+', norm(t)))

def modulo_de(texto):
    n = norm(texto)
    pal = palavras(texto)
    pont = collections.Counter()
    for arq in re.findall(r'([A-Za-z\-\[\]]+\.(?:tsx?|ts))', texto):
        base = os.path.basename(arq)
        if base in ARQ_MOD and ARQ_MOD[base]:
            pont[ARQ_MOD[base]] += 3
    for mid, ts in TERMOS_MOD:
        for t in ts:
            if (' ' in t and t in n) or (t in pal):
                pont[mid] += 1
    for mid, ts in EXTRA_MOD.items():
        for t in ts:
            if (' ' in t and t in n) or t in pal:
                pont[mid] += 1
    return [m for m, _ in pont.most_common(3)] or ['transversal']

TEMAS = [
    ('correcao', ['bug', 'quebra', 'crash', 'typeerror', 'corrigir', 'falha', 'perda', 'duplic', 'reproduz']),
    ('aprimorar', ['melhorar', 'aprimorar', 'refinar', 'ajustar']),
    ('aprofundar', ['aprofund', 'paridade', 'profundidade', 'completo']),
    ('nova-funcionalidade', ['nova funcionalidade', 'acrescentar', 'adicionar', 'criar ', 'novo ']),
    ('simplificar', ['simplificar', 'remover', 'substituir', 'reduzir', 'enxut']),
    ('concorrentes', ['todoist', 'ticktick', 'things', 'hevy', 'strong', 'fatsecret', 'myfitnesspal', 'cronometer', 'yazio', 'streaks', 'habitify', 'finch', 'strava', 'nrc', 'bring', 'anylist', 'listonic', 'sweepy', 'tody', 'cozi', 'familywall', 'structured', 'tiimo', 'notion', 'keep', 'anki', 'forest', 'medisafe', 'clue', 'sleep cycle', 'drivvo', 'fuelio', 'letterboxd', 'tv time', 'organizze', 'mobills', 'ynab', 'wallet', 'splitwise', 'duolingo', 'ourhome', 'monarch', 'copilot', 'flo', 'apple health', 'loop']),
    ('planilhas', ['planilha', 'excel', 'csv', 'xlsx']),
    ('integracao', ['integra', 'vinculo', 'vínculo', '→', 'ligacao', 'liga ']),
    ('automacao', ['automat', 'automacao', 'sozinho', 'agendad']),
    ('personalizacao', ['personaliz', 'preset', 'ocultar', 'esconder', 'mostrar ']),
    ('navegacao', ['navegacao', 'abas', 'aba ', 'menu', 'rota']),
    ('interface', ['tela', 'layout', 'cartao', 'capa', 'interface', 'prototip', 'visual']),
    ('design-system', ['design system', 'token', 'componente', 'contraste', 'cor ']),
    ('acessibilidade', ['acessib', 'voiceover', 'talkback', 'dynamic type', 'leitor de tela', 'wcag', 'foco']),
    ('nielsen', ['nielsen', 'heuristic']),
    ('leis-de-ux', ['hick', 'fitts', 'jakob', 'miller', 'carga cognitiva', 'lei de']),
    ('gestalt', ['gestalt', 'proximidade', 'similaridade']),
    ('psicologia', ['fogg', 'autodetermina', 'vies', 'viés', 'comportament', 'culpa', 'motivacao', 'dark pattern']),
    ('gamificacao', ['gamifica', 'pontos', 'liga', 'ranking', 'moedas', 'sequencia', 'premio', 'borda']),
    ('ativacao-onboarding', ['ativacao', 'onboarding', 'boas-vindas', 'primeiro', 'tempo ate valor', 'primeiros passos']),
    ('retencao', ['retencao', 'reativ', 'd1', 'd7', 'd30', 'engaj']),
    ('monetizacao', ['monetiza', 'receita', 'assinatura', 'paywall', 'anuncio', 'ads', 'admob']),
    ('planos-limites', ['plus', 'gratis', 'free', 'limite', 'plano casa', 'entitlement']),
    ('precos', ['preco do plano', 'r$14', 'r$ 14', '119,90', 'r$5mil', 'preço']),
    ('conversao', ['conversao', 'trial', 'funil', 'checkout']),
    ('aquisicao', ['aquisicao', 'aso', 'convite', 'indicacao', 'organic', 'loja de apps']),
    ('importacao-exportacao', ['import', 'export', 'migracao de dados', 'backup']),
    ('arquitetura', ['arquitetura', 'escalab', 'transac', 'outbox', 'ledger', 'idempot', 'cache', 'fila', 'sincroniz']),
    ('seguranca-privacidade', ['seguranca', 'privacidade', 'lgpd', 'rls', 'consentimento', 'sensive', 'token', 'segredo', 'revog']),
    ('experimento', ['hipotese', 'experimento', 'a/b', 'testar com', 'validar demanda']),
    ('operacao', ['ci', 'deploy', 'staging', 'rollback', 'observabilidade', 'sentry', 'pipeline', 'gate']),
]
def _padrao(k):
    # começo de palavra; palavra curta (ci, d1, aso, ads) só inteira. O '→' some no norm(): é conferido no texto cru.
    k = norm(k).strip()
    return re.compile(r'(?<![a-z0-9])' + re.escape(k) + (r'(?![a-z0-9])' if len(k) <= 3 else '')) if k else None
TEMAS_RE = [(t, [x for x in map(_padrao, ks) if x]) for t, ks in TEMAS]
def temas_de(texto):
    n = norm(texto)
    out = [t for t, rs in TEMAS_RE if any(r.search(n) for r in rs)]
    if '→' in (texto or '') and 'integracao' not in out: out.append('integracao')
    return out or ['outro']

CONC = sorted({k for t, ks in TEMAS if t == 'concorrentes' for k in ks})
def concorrentes_de(texto):
    n = norm(texto)
    achados = []
    for c in CONC:
        if re.search(r'(?<![a-z])' + re.escape(c) + r'(?![a-z])', n):
            achados.append(c)
    return achados

VERBOS = r'\b(propor|propõe|proposta|oferecer|oferece|permitir|criar|crie|adicionar|acrescentar|separar|mostrar|implementar|recomend|considerar|evitar|preservar|testar|validar|investigar|remover|simplificar|substituir|integrar|exigir|definir|distinguir|usar |trocar|reposicionar|manter|medir|instrumentar|rotular|nomear|vincular|migrar|centralizar|versionar|automatizar|liberar|limitar|ocultar|esconder|priorizar|corrigir|ajustar|reduzir|unificar|consolidar|deve|deveria|precisa|sugest|solu[cç][aã]o|aceita[cç][aã]o|crit[eé]rio)'
def eh_proposta(t):
    return re.search(VERBOS, t, re.I) is not None

IDS = r'\b(IA-\d{3}|F-\d{3}|P-\d{2}|R\d{1,2}|T\d{2}|I\d{2}|E\d{2}|G\d|JX\d{3}|V\d{2})\b'
PRIO = r'\bP([0-4])\b'
ESF = r'[Ee]sfor[cç]o[:\s]*\*?\*?\s*(baixo|m[eé]dio|alto|P|M|G|baixo/m[eé]dio|m[eé]dio/alto)'

# ---------- quebra em trechos ----------
def trechos(texto):
    linhas = texto.split('\n')
    secao = []
    out = []
    i = 0
    while i < len(linhas):
        l = linhas[i]
        h = re.match(r'^(#{1,6})\s+(.*)', l)
        if h:
            nivel = len(h.group(1))
            secao = secao[:nivel - 1] + [h.group(2).strip()]
            # blocos de achado/proposta: o título e tudo até o próximo título do mesmo nível ou acima
            if re.match(r'^(F-\d{3}|IA-\d{3}|P-\d{2})\b', h.group(2).strip()):
                j = i + 1
                while j < len(linhas) and not re.match(r'^#{1,%d}\s' % nivel, linhas[j]):
                    j += 1
                out.append({'tipo': 'bloco', 'linha': i + 1, 'secao': ' › '.join(secao), 'texto': '\n'.join(linhas[i:j]).strip()})
                i = j
                continue
            i += 1
            continue
        if not l.strip() or re.match(r'^\s*---\s*$', l) or re.match(r'^\s*```', l):
            if re.match(r'^\s*```', l):  # pula blocos de código (evidência bruta)
                j = i + 1
                while j < len(linhas) and not re.match(r'^\s*```', linhas[j]): j += 1
                out.append({'tipo': 'codigo', 'linha': i + 1, 'secao': ' › '.join(secao), 'texto': '\n'.join(linhas[i:j + 1])})
                i = j + 1
                continue
            i += 1
            continue
        if l.lstrip().startswith('|'):
            if re.match(r'^\s*\|[\s\-:|]+\|\s*$', l):
                i += 1; continue
            # cabeçalho: a linha seguida do separador
            if i + 1 < len(linhas) and re.match(r'^\s*\|[\s\-:|]+\|\s*$', linhas[i + 1]):
                i += 1; continue
            out.append({'tipo': 'tabela', 'linha': i + 1, 'secao': ' › '.join(secao), 'texto': l.strip()})
            i += 1
            continue
        if re.match(r'^\s*([-*]|\d+[.)])\s+', l):
            j = i + 1
            while j < len(linhas) and linhas[j].strip() and not re.match(r'^\s*([-*]|\d+[.)])\s+', linhas[j]) and not linhas[j].lstrip().startswith(('|', '#')):
                j += 1
            out.append({'tipo': 'item', 'linha': i + 1, 'secao': ' › '.join(secao), 'texto': ' '.join(x.strip() for x in linhas[i:j])})
            i = j
            continue
        j = i + 1
        while j < len(linhas) and linhas[j].strip() and not linhas[j].lstrip().startswith(('|', '#', '- ', '* ')) and not re.match(r'^\s*\d+[.)]\s', linhas[j]):
            j += 1
        out.append({'tipo': 'paragrafo', 'linha': i + 1, 'secao': ' › '.join(secao), 'texto': ' '.join(x.strip() for x in linhas[i:j])})
        i = j
    return out

def campo(bloco, nome):
    m = re.search(r'\*\*' + nome + r'\*\*\s*:?\s*(.+)', bloco)
    return m.group(1).strip().rstrip('.') if m else None

# ---------- resultados da validação (Codex) ----------
resultado_codex = {}
fr = git('show', f'{REF_VAL}:docs/independent-audit/FINDING-RESULTS.md')
for l in fr.split('\n'):
    m = re.match(r'^\|\s*(IA-\d{3}|F-\d{3})\s*\|\s*(T\d{2})\s*\|\s*([^|]+)\|\s*(.+)\|\s*$', l)
    if m:
        resultado_codex[m.group(1)] = {'frente': m.group(2), 'resultado': m.group(3).strip(), 'evidencia': re.sub(r'\]\([^)]*\)', ']', m.group(4).strip())}

# frentes, registros IA (FINDINGS independente) e F (FINDINGS do Claude)
fi = git('show', f'{REF_IND}:docs/independent-audit/FINDINGS.md')
frente_de = {}
for l in fi.split('\n'):
    m = re.match(r'^\|\s*(T\d{2})\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]*)\|\s*([^|]*)\|', l)
    if m:
        for i in re.findall(r'(IA-\d{3}|F-\d{3})', m.group(4) + ' ' + m.group(5)):
            frente_de[i] = (m.group(1), m.group(2).strip(), m.group(3).strip())
registros_ia = {}
for m in re.finditer(r'^### (IA-\d{3})\nFonte: \[([^\]]+)\]\(([^)]+)\)\.\n\n(.+?)(?=\n\n### |\n\n## )', fi, re.S | re.M):
    registros_ia[m.group(1)] = {'fonte': 'docs/independent-audit/' + m.group(3), 'texto': m.group(4).strip()}
fc = git('show', f'{REF_MAIN}:docs/audit/FINDINGS.md')
registros_f = {}
for m in re.finditer(r'^### (F-\d{3}) · (P\d) · ([A-ZÇÃ]+) · ([^\n]+)\n(.+?)(?=\n### |\n## |\Z)', fc, re.S | re.M):
    b = m.group(5)
    registros_f[m.group(1)] = {'prioridade': m.group(2), 'classe': m.group(3), 'evidencia': m.group(4).strip(), 'bloco': b,
                               'titulo': None}
for l in fc.split('\n'):
    m = re.match(r'^\|\s*(F-\d{3})\s*\|\s*(P\d)\s*\|\s*([A-Z]+)\s*\|\s*([^|]+)\|\s*(.+?)\s*\|\s*$', l)
    if m and m.group(1) in registros_f:
        registros_f[m.group(1)]['titulo'] = m.group(5)

# estado de cada achado na main atual
MAIN = git('rev-parse', 'origin/main').strip()
def estado_problema(i):
    if i == 'IA-065':
        return 'refutado', 'Refutado pela validação do Codex no fluxo atual (ctxDe preserva só água); não tratar como defeito.'
    if i in ('IA-001', 'F-001'):
        return 'corrigido-fora-da-main', 'Corrigido e testado na branch fix/ia-001-compras-sem-preco (commit b62ad8a, 2 arquivos); sem PR aberto e sem merge: na main o defeito continua.'
    return 'aberto', None

ARQ_RE = r'((?:src/|app/|dados/|regras/|components/|__tests__/|lojas/|testes-web/)?[\w\-\[\]()/]+\.(?:tsx|ts|js|json|md))'
def arquivos_citados(texto):
    out = []
    for a in re.findall(ARQ_RE, texto):
        a = a.strip('/')
        cands = [p for p in codemap if p.endswith('/' + a) or p == a]
        if not cands:
            base = os.path.basename(a)
            cands = [p for p in codemap if os.path.basename(p) == base]
        if len(cands) == 1:
            out.append(cands[0])
        elif len(cands) > 1 and '/' in a:
            out.extend(c for c in cands if c.endswith(a))
        elif os.path.exists(a):
            out.append(a)
    return sorted(set(out))

def inteiro(t):
    """Texto da fonte sem cortar (só espaços normalizados): proposta, alternativa e aceitação não podem perder o fim."""
    return re.sub(r'\s+', ' ', t).strip()

def resumo(t, n=220):
    t = re.sub(r'\s+', ' ', t).strip()
    return t if len(t) <= n else t[:n].rsplit(' ', 1)[0] + '…'

# ---------- problemas.yaml ----------
problemas = []
todos_ids = sorted(set(list(registros_ia) + list(registros_f) + list(frente_de)), key=lambda x: (x[:2], int(x.split('-')[1])))
for i in todos_ids:
    est, nota = estado_problema(i)
    if i.startswith('IA'):
        r = registros_ia.get(i, {})
        txt = r.get('texto', '')
        pm = re.search(PRIO, txt)
        item = {'id': i, 'origem': 'ChatGPT (auditoria independente)', 'fonte': f"audit/operacao-ci-cd:{r.get('fonte', 'docs/independent-audit/FINDINGS.md')}",
                'prioridade_original': ('P' + pm.group(1)) if pm else None, 'resumo': resumo(txt, 300)}
    else:
        r = registros_f.get(i, {})
        txt = r.get('bloco', '')
        item = {'id': i, 'origem': 'Claude (auditoria de lançamento)', 'fonte': 'main:docs/audit/FINDINGS.md',
                'prioridade_original': r.get('prioridade'), 'classe': r.get('classe'), 'evidencia_declarada': r.get('evidencia'), 'resumo': r.get('titulo') or resumo(txt)}
    if i in frente_de:
        item['frente'] = frente_de[i][0]
    arqs = arquivos_citados(txt)
    if arqs: item['arquivos'] = arqs
    mods = sorted(set(codemap[a]['modulo'] for a in arqs if a in codemap and codemap[a]['modulo'])) or modulo_de(txt)[:1]
    item['modulos'] = mods
    if i in resultado_codex:
        item['validacao_codex'] = resultado_codex[i]['resultado']
        item['validacao_evidencia'] = resultado_codex[i]['evidencia']
    item['estado_na_main'] = est
    if nota: item['nota'] = nota
    item['verificado_em'] = MAIN[:7]
    item['oportunidade'] = 'EVO-' + i
    problemas.append(item)

dup = {'F-001': 'IA-001', 'F-002': 'IA-002', 'F-003': 'IA-003', 'F-007': 'IA-004', 'F-006': 'IA-015', 'F-009': 'IA-036', 'F-010': 'IA-094', 'F-011': 'IA-020',
       'F-015': 'IA-078', 'F-027': 'IA-079', 'F-041': 'IA-009', 'F-021': 'IA-106', 'F-025': 'IA-071', 'F-026': 'IA-104', 'F-034': 'IA-087'}
for p in problemas:
    if p['id'] in dup: p['equivale_a'] = dup[p['id']]

os.makedirs('docs/product/catalogos', exist_ok=True)
cab = ('# Problemas conhecidos: os 106 registros IA (auditoria independente) e os 44 F (auditoria do Claude), com o resultado da\n'
       '# validação do Codex e o estado na main. Catálogo vivo: mude o estado (corrigido, aceito, refutado) aqui mesmo.\n'
       '# A importação (scripts/contexto/importacao/auditorias.py) só acrescenta registros novos; problema novo à mão: PRB-nnn.\n'
       f'# Main conferida: {MAIN}. "aberto" = nada na main mudou o trecho citado desde a auditoria (base 35ebd24 = main).\n')

# ---------- catálogo vivo e registro de IDs ----------
def carregar(caminho, chave_lista):
    return ((yaml.safe_load(open(caminho)) or {}).get(chave_lista) or []) if os.path.exists(caminho) else []
PASTA_OP = 'docs/evolution/oportunidades'
vivos_prob = carregar('docs/product/catalogos/problemas.yaml', 'problemas')
vivos_op = {}  # id → (arquivo, registro)
if os.path.isdir(PASTA_OP):
    for f in sorted(os.listdir(PASTA_OP)):
        if f.endswith('.yaml'):
            for o in carregar(os.path.join(PASTA_OP, f), 'oportunidades'):
                if o['id'] in vivos_op: raise SystemExit(f"{o['id']} aparece em {vivos_op[o['id']][0]} e em {f}")
                vivos_op[o['id']] = (f, o)
vivos_dec = carregar('docs/product/catalogos/decisoes.yaml', 'decisoes')
if ARGS.criar_registro:
    if os.path.exists(REG): raise SystemExit(f'{REG} já existe: --criar-registro é só para a primeira vez')
    registro = Registro()  # numera por ordem, como a importação original; os IDs batem com o catálogo atual (conferido no fim)
elif not os.path.exists(REG):
    raise SystemExit(f'falta {REG}: sem ele os IDs seriam por ordem. Na primeira vez: --criar-registro')
else:
    registro = Registro(yaml.safe_load(open(REG)), ocupados=[*vivos_op, *(d['id'] for d in vivos_dec)])

# ---------- oportunidades ----------
oport = {}
sem_proposta = []  # trechos "contexto, evidência ou método": a segunda passada procura proposta ou lacuna implícita
rastro = collections.defaultdict(list)
contagem_fontes = []

def nova(oid, **k):
    if oid in oport:
        o = oport[oid]
        for f in k.get('fontes', []):
            if f not in o['fontes']: o['fontes'].append(f)
        return o
    o = {'id': oid, **k}
    oport[oid] = o
    return o

def ref(rot, refname, p, t):
    b = refname.replace('origin/', '')
    return f"{b}:{p}#L{t['linha']} ({t['secao'] or 'início'})"

# 1) achados IA e F viram oportunidades de correção/melhoria (com o texto da proposta)
for p in problemas:
    i = p['id']
    if i.startswith('IA'):
        txt = registros_ia.get(i, {}).get('texto', '')
        acc = re.search(r'(Aceita[cç][aã]o[^.]*:?.+?)(?:Esfor[cç]o|$)', txt)
        o = nova('EVO-' + i, titulo=f"Resolver {i}: {resumo(txt.split('—')[-1] if '—' in txt else txt, 120)}", modulos=p['modulos'], temas=temas_de(txt),
                 problema=i, descricao=inteiro(txt), fontes=[f"audit/operacao-ci-cd:{registros_ia.get(i, {}).get('fonte', '')}"], origem='ChatGPT (auditoria independente)')
        if acc: o['aceitacao'] = inteiro(acc.group(1))
    else:
        r = registros_f.get(i, {})
        b = r.get('bloco', '')
        o = nova('EVO-' + i, titulo=f"Resolver {i}: {p['resumo']}", modulos=p['modulos'], temas=temas_de(b), problema=i,
                 descricao=inteiro(campo(b, 'Problema') or p['resumo']), fontes=['main:docs/audit/FINDINGS.md'], origem='Claude (auditoria de lançamento)')
        for k, nome in [('proposta', 'Solução'), ('justificativa', 'Justificativa'), ('riscos', 'Riscos'), ('aceitacao', 'Critério de aceitação'), ('concorrencia', 'Referência competitiva'), ('fundamento', 'Fundamento')]:
            v = campo(b, nome)
            if v: o[k] = inteiro(v)
        im = re.search(r'\*\*Impacto\*\*:\s*([^.]+)\.\s*\*\*Esfor[cç]o\*\*:\s*([^.]+)\.', b)
        if im:
            o['impacto'] = im.group(1).strip(); o['esforco'] = im.group(2).strip()
    pm = p.get('prioridade_original')
    if pm: o['prioridade_sugerida'] = pm
    if p.get('frente'): o['frente'] = p['frente']
    if p.get('equivale_a'): o['relacionadas'] = ['EVO-' + p['equivale_a']]
    o['estado'] = {'refutado': 'rejeitada', 'corrigido-fora-da-main': 'em implementação'}.get(p['estado_na_main'], 'em análise')
    if p['estado_na_main'] == 'refutado': o['motivo_estado'] = 'IA-065 refutado pela validação do Codex; manter só como alerta para mudança futura de ctxDe.'
    if p['estado_na_main'] == 'corrigido-fora-da-main': o['motivo_estado'] = 'Correção pronta na branch fix/ia-001-compras-sem-preco, sem PR e sem merge.'
    if p.get('arquivos'): o['arquivos'] = p['arquivos']

# 2) todos os trechos de todas as fontes
for rot, refname, p in fontes:
    txt = git('show', f'{refname}:{p}')
    ts = trechos(txt)
    nome = os.path.basename(p)
    sigla = re.sub(r'[^A-Z0-9]', '', nome.replace('.md', '').upper())[:10] or 'DOC'
    if rot == 'claude': sigla = 'C' + sigla
    elif rot == 'val': sigla = 'V' + sigla
    contagem = collections.Counter()
    if sigla == 'M': sigla = 'MX'  # EVO-M- é o espaço dos registros manuais
    ocorr = collections.Counter()
    n_prop = 0
    for t in ts:
        r = ref(rot, refname, p, t)
        tx = t['texto']
        ids = re.findall(IDS, tx)
        primeiro = re.match(r'^\|?\s*\**\s*(IA-\d{3}|F-\d{3})\b', tx) or re.match(r'^#+\s*(IA-\d{3}|F-\d{3}|P-\d{2})\b', tx) or re.match(r'^(?:IA-\d{3}\s—\s)?\s*(IA-\d{3})\b', tx.strip())
        if t['tipo'] == 'codigo':
            destino = 'sem proposta: bloco de código/evidência bruta (log ou JSON de execução)'
        elif nome in ('FINDING-RESULTS.md',) and re.match(r'^\|\s*(IA|F)-', tx):
            i = re.match(r'^\|\s*((?:IA|F)-\d{3})', tx).group(1)
            destino = f'EVO-{i} (resultado da validação, gravado em problemas.yaml)'
        elif primeiro and primeiro.group(1).startswith(('IA-', 'F-')) and ('EVO-' + primeiro.group(1)) in oport:
            i = primeiro.group(1)
            nova('EVO-' + i, fontes=[r])
            destino = f'EVO-{i}'
        elif t['tipo'] == 'bloco' and tx.startswith('## P-') or (t['tipo'] == 'bloco' and re.match(r'^#+\s*P-\d{2}', tx)):
            pid = re.match(r'^#+\s*(P-\d{2})\s*·?\s*(.*)', tx)
            corpo = tx
            o = nova('EVO-' + pid.group(1), titulo=f"{pid.group(1)} {pid.group(2).strip()}", modulos=modulo_de(corpo), temas=temas_de(corpo),
                     descricao=inteiro(campo(corpo, 'Questionamento') or corpo), fontes=[r], origem='Claude (propostas de consultor, PROPOSTAS.md)')
            alts = {}
            for k in ['Conservadora', 'Evolutiva', 'Disruptiva']:
                v = campo(corpo, k)
                if v: alts[k.lower()] = inteiro(v)
            if alts: o['alternativas'] = alts
            for k, nm in [('recomendacao', 'Recomendação'), ('contraria', 'Contraria'), ('beneficio', 'Benefícios'), ('riscos', 'Riscos'), ('justificativa', 'Por que reconsiderar'), ('diretriz_atual', 'Diretriz atual')]:
                v = campo(corpo, nm)
                if v: o[k] = inteiro(v)
            o['estado'] = 'em análise'
            o['nota_estado'] = 'Recomendação de IA: não é decisão. A revisão independente (FINAL-REPORT do ChatGPT) concorda, discorda ou pede teste; ver parecer_independente.'
            destino = 'EVO-' + pid.group(1)
        elif re.match(r'^\|\s*(I\d{2})\s*\|', tx) and 'integra' in norm(p):
            iid = re.match(r'^\|\s*(I\d{2})', tx).group(1)
            cel = [c.strip() for c in tx.strip('|').split('|')]
            o = nova('EVO-INT-' + iid, titulo=f"Integração {iid}: {cel[1]}", modulos=modulo_de(cel[1]), temas=['integracao'], descricao=f"{cel[1]} — status {cel[2]}. Invariante: {cel[3] if len(cel) > 3 else ''}",
                     fontes=[r], origem='ChatGPT (auditoria independente)', estado='em análise', integracao=iid)
            destino = 'EVO-INT-' + iid
        elif re.match(r'^\|\s*(R\d{1,2})\s*\|', tx) and 'ROADMAP' in nome:
            rid = re.match(r'^\|\s*(R\d{1,2})', tx).group(1)
            cel = [c.strip() for c in tx.strip('|').split('|')]
            o = nova('EVO-ROAD-' + rid, titulo=f"Pacote {rid} ({cel[1]}): {resumo(cel[2], 100)}", modulos=modulo_de(tx), temas=temas_de(tx), descricao=inteiro(' · '.join(cel[1:])),
                     fontes=[r], origem=autor(rot, p), estado='planejada', motivo_estado='Pacote do roadmap de estabilização proposto pelas auditorias; execução depende de autorização do proprietário.', pacote=rid)
            if len(cel) >= 6: o['aceitacao'] = cel[5]; o['dependencias'] = cel[3]; o['esforco'] = cel[4]
            destino = 'EVO-ROAD-' + rid
        elif eh_proposta(tx) and len(tx) > 25 and not re.match(r'^(Data|Base|Fonte)[:\s]', tx):
            n_prop += 1
            base = chave(p, tx)
            ocorr[base] += 1
            oid = registro.id_para(f'EVO-{sigla}', chave(p, tx, str(ocorr[base])), f'EVO-{sigla}-{{:03d}}')
            cel = [c.strip() for c in tx.strip('|').split('|')] if t['tipo'] == 'tabela' else None
            titulo = resumo(cel[0] if cel else tx, 110)
            o = nova(oid, titulo=titulo, modulos=modulo_de(tx + ' ' + t['secao']), temas=temas_de(tx + ' ' + t['secao']), descricao=inteiro(tx.replace('**', '')), fontes=[r], origem=autor(rot, p), estado='em análise')
            cs = concorrentes_de(tx)
            if cs: o['concorrentes'] = cs
            pm = re.findall(PRIO, tx)
            if pm: o['prioridade_sugerida'] = 'P' + min(pm)
            em = re.search(ESF, tx)
            if em: o['esforco'] = em.group(1)
            if ids:
                # relação só com ID do catálogo; o resto (G0, V05, JX007: IDs internos do documento de origem) fica em ids_da_fonte
                rel = sorted(set(('EVO-' + x) if re.match(r'IA-|F-|P-', x) else ('EVO-ROAD-' + x) if re.fullmatch(r'R\d+', x) else x for x in ids))
                cat = [x for x in rel if x.startswith('EVO-') or re.fullmatch(r'I\d{2}', x)]
                if cat: o['relacionadas'] = cat
                if len(cat) < len(rel): o['ids_da_fonte'] = [x for x in rel if x not in cat]
            arqs = arquivos_citados(tx)
            if arqs: o['arquivos'] = arqs
            if t['tipo'] == 'tabela' and 'Capacidade' in txt and cel and len(cel) >= 4 and 'Homya' in txt:
                o['tipo'] = 'paridade-competitiva'
                o['situacao_no_homya'] = cel[1]
            destino = oid
        else:
            motivo = 'contexto, evidência ou método (sem ação proposta)'
            if re.match(r'^(Data|Base)', tx): motivo = 'cabeçalho (data/base do documento)'
            elif t['tipo'] == 'tabela' and ids and not eh_proposta(tx): motivo = 'linha de índice/estado que só referencia IDs já catalogados'
            elif len(tx) <= 25: motivo = 'trecho curto sem conteúdo próprio'
            destino = 'sem proposta: ' + motivo
            mp = re.match(r'^\|\s*(P-\d{2})\s', tx)
            if mp and nome == 'FINAL-REPORT.md' and rot != 'claude':
                destino = f'EVO-{mp.group(1)} (parecer independente anexado)'
        rastro[p].append((t['linha'], t['tipo'], resumo(tx.replace('|', '¦'), 140), destino))
        if destino.startswith('sem proposta: contexto'):
            sem_proposta.append((refname.replace('origin/', ''), p, t['linha'], inteiro(tx)))
        contagem['proposta' if not destino.startswith('sem proposta') else 'sem']+= 1
    contagem_fontes.append((rot, refname, p, len(ts), contagem['proposta'], contagem['sem']))

# 3) parecer independente sobre as propostas P-01..P-12 (FINAL-REPORT do ChatGPT)
fr_ind = git('show', f'{REF_IND}:docs/independent-audit/FINAL-REPORT.md')
for l in fr_ind.split('\n'):
    m = re.match(r'^\|\s*(P-\d{2})\s[^|]*\|\s*([^|]+)\|\s*([^|]+)\|', l)
    if m and ('EVO-' + m.group(1)) in oport:
        oport['EVO-' + m.group(1)]['parecer_independente'] = f"{m.group(2).strip()} — {m.group(3).strip()}"

# campos que faltam: explícitos, para não parecer completo
CAMPOS = ['beneficio', 'impacto', 'esforco', 'riscos', 'aceitacao', 'dependencias', 'prioridade_sugerida']
for o in oport.values():
    o.setdefault('estado', 'em análise')
    o['aprovacao'] = o.get('aprovacao', 'nenhuma (sugestão de IA; só o proprietário aprova)')
    falta = [c for c in CAMPOS if c not in o]
    if falta: o['a_definir'] = falta

# ---------- decisões do proprietário (CLAUDE.md e LEIA-ME.md da main fixa) ----------
decs = []
vistos = {}
ocorr_dec = collections.Counter()
for arq in ['CLAUDE.md', 'LEIA-ME.md']:
    texto = git('show', f'{MAIN}:{arq}')
    for ln, l in enumerate(texto.split('\n'), 1):
        for m in re.finditer(r'\((?:[^()]*?)(Gus|Marcel)[^()]*?(\d{1,2}/\d{1,2})[^()]*\)', l):
            # a frase que contém a marca (não a linha inteira): do último ponto antes dela até o próximo
            ini = max(l.rfind('. ', 0, m.start()), l.rfind(': ', 0, m.start()) if l.rfind('**', 0, m.start()) < 0 else -1)
            fim = l.find('. ', m.end())
            frase = l[ini + 2 if ini >= 0 else 0: fim + 1 if fim >= 0 else len(l)].strip().lstrip('-* ').replace('**', '')
            chv = (arq, ln, frase)
            if chv in vistos:
                d = vistos[chv]
                data = m.group(2) + '/2026'
                if data not in d['datas']:
                    d['datas'].append(data)
                continue
            base = chave(arq, frase)
            ocorr_dec[base] += 1
            did = registro.id_para('DEC', chave(arq, frase, str(ocorr_dec[base])), 'DEC-{:03d}')
            d = {'id': did, 'quem': m.group(1), 'datas': [m.group(2) + '/2026'], 'fonte': f'main:{arq}#L{ln}', 'texto': inteiro(frase),
                 'modulos': modulo_de(frase)[:2], 'estado': 'aprovada pelo proprietário',
                 'revisar_quando': 'Há evidência nova (uso, testes, auditoria) que contradiz o motivo; a revisão é proposta ao proprietário, nunca feita sozinha.'}
            vistos[chv] = d
            decs.append(d)

# ---------- juntar ao catálogo vivo (só acrescenta) ----------
class D(yaml.SafeDumper): pass
D.add_representer(str, lambda d, s: d.represent_scalar('tag:yaml.org,2002:str', s, style='|' if '\n' in s else None))
def dump(obj): return yaml.dump(obj, Dumper=D, allow_unicode=True, sort_keys=False, width=200)

erros = []
try:
    fim_prob, rel_prob = mesclar(vivos_prob, problemas)
    fim_op, rel_op = mesclar([o for _, o in vivos_op.values()], list(oport.values()), comparar=('descricao',))
    fim_dec, rel_dec = mesclar(vivos_dec, decs, comparar=('texto',))
except Colisao as e:
    raise SystemExit(f'COLISÃO: {e}. Nada foi gravado.')
for tipo, ids in [('problemas', [x['id'] for x in fim_prob]), ('oportunidades', [x['id'] for x in fim_op]), ('decisoes', [x['id'] for x in fim_dec])]:
    for i in fora_do_espaco(tipo, ids): erros.append(f'{tipo}: {i} não segue nem o espaço da importação nem o manual')
# ID no espaço da importação que a importação não conhece e o registro não guarda: inventado à mão no espaço errado
conhecidos = set(registro.ids.values())
for tipo, rel, imp in [('oportunidades', rel_op, oport), ('decisoes', rel_dec, {d['id']: d for d in decs})]:
    for i in rel['so_no_catalogo']:
        if ESPACO_IMPORTACAO[tipo].match(i) and re.search(r'-\d{3}$', i) and i not in conhecidos and not re.match(r'^EVO-(IA|F|P|INT|ROAD)-', i):
            erros.append(f'{tipo}: {i} está no espaço da importação sem estar no registro (use o prefixo manual)')
orfaos = registro.orfaos()

print('Importação das auditorias (fontes fixas em ' + LOCK + ')')
for nome, rel in [('problemas', rel_prob), ('oportunidades', rel_op), ('decisões', rel_dec)]:
    print(f"  {nome}: {len(rel['novos'])} novos, {len(rel['iguais'])} iguais, {len(rel['diferentes_na_fonte'])} diferentes na fonte (o catálogo fica), "
          f"{len(rel['so_no_catalogo'])} só no catálogo (manuais ou órfãos, ficam)")
    for k in ('novos', 'diferentes_na_fonte'):
        if rel[k]: print(f'    {k}: ' + ', '.join(rel[k][:20]) + (' …' if len(rel[k]) > 20 else ''))
print(f'  órfãos do registro (trecho saiu da fonte; o ID não volta a ser usado): {len(orfaos)}' + (': ' + ', '.join(orfaos[:20]) if orfaos else ''))
if erros:
    print('ERROS:\n  ' + '\n  '.join(erros))
    raise SystemExit(1)

if ARGS.criar_registro:
    # conferência: numerando por ordem, os IDs têm de bater com os do catálogo atual (senão o registro estaria errado)
    if any(r['novos'] or r['diferentes_na_fonte'] for r in (rel_prob, rel_op, rel_dec)):
        raise SystemExit(f"--criar-registro: os IDs por ordem não batem com o catálogo ({(rel_op['novos'] + rel_dec['novos'])[:5]}); nada gravado")

def acrescenta(caminho, chave_lista, itens, cabecalho):
    acrescentar(caminho, chave_lista, itens, cabecalho, dump)

# segunda passada (revisão do Marcel, 24/11): critério mais largo que VERBOS, para achar proposta ou lacuna sem verbo de ação
IMPLICITO = re.compile(r'\b(deve|devem|deveria|precisa|precisam|falta|faltam|ausente|ausência|lacuna|gap|risco|bloquei|bloqueado|pendente|'
                       r'melhor seria|ideal|seria bom|sugest|não há|não tem|não existe|sem (teste|prova|evidência|cobertura)|quebra|perde|perda)\b', re.I)
if ARGS.revisar_sem_proposta:
    cands = [x for x in sem_proposta if IMPLICITO.search(x[3])]
    L = ['# Revisão dos trechos "sem proposta" (segunda passada)', '',
         f'Gerado por `python3 scripts/contexto/importacao/auditorias.py --revisar-sem-proposta` (fontes fixas em [importacao/fontes.lock.yaml](importacao/fontes.lock.yaml)).',
         f'Dos {len(sem_proposta)} trechos classificados como "contexto, evidência ou método" na primeira passada (por verbo de ação),',
         f'**{len(cands)}** têm um marcador de proposta ou lacuna implícita (dever, falta, risco, pendente, sem teste…) e precisam de revisão humana.',
         'Estado de cada um (decidido em docs/evolution/importacao/revisao-sem-proposta.yaml): **nova** (virou oportunidade `EVO-M-nnn`, com a fonte), **coberto** (diga qual ID), **lacuna** (registrada em docs/controle/GAPS.md), **contexto** ou **pendente**.',
         'Os outros trechos não têm marcador; a classificação deles continua lexical (lacuna D5 em docs/controle/GAPS.md).', '']
    REV = 'docs/evolution/importacao/revisao-sem-proposta.yaml'
    rev = yaml.safe_load(open(REV)) if os.path.exists(REV) else {}
    dec = rev.get('trechos') or {}
    def estado(chave_):
        d = dec.get(chave_)
        if not d: return 'pendente'
        return d['estado'] + (f": {', '.join(d['ids'])}" if d.get('ids') else '') + (f" ({d['nota']})" if d.get('nota') else '')
    conta = collections.Counter((dec.get(f'{b_}:{p_}#L{ln}') or {}).get('estado', 'pendente') for b_, p_, ln, _ in cands)
    sobra = sorted(set(dec) - {f'{b_}:{p_}#L{ln}' for b_, p_, ln, _ in cands})
    if sobra: raise SystemExit(f'{REV}: decisões para trechos que a segunda passada não marcou: {sobra[:5]}')
    L += [f"Revisão ({rev.get('quem', '—')}): " + ', '.join(f'{v} {k}' for k, v in sorted(conta.items())) + '.', '']
    por_fonte = collections.defaultdict(list)
    for b_, p_, ln, tx in cands: por_fonte[f'{b_}:{p_}'].append((ln, tx))
    for f_, its in sorted(por_fonte.items()):
        L += [f'## `{f_}` ({len(its)})', '', '| Linha | Trecho (inteiro) | Estado |', '|---|---|---|']
        # links da fonte são relativos à fonte: aqui viram texto (senão o docs:check acusa link quebrado)
        L += [f"| {ln} | {re.sub(r'\]\(([^)]*)\)', r'] (\1)', tx).replace('|', '¦')} | {estado(f'{f_}#L{ln}')} |" for ln, tx in its]
        L.append('')
    open('docs/evolution/revisao-sem-proposta.md', 'w').write('\n'.join(L))
    print(f'revisão sem proposta: {len(cands)} candidatos de {len(sem_proposta)}')

if ARGS.completar_truncados:
    def regrava(caminho, chave_lista, por_id):
        t = open(caminho).read()
        cab_ = ''.join(l for l in t.splitlines(True) if l.startswith('#'))
        dados = yaml.safe_load(t)
        mud = []
        for it in dados[chave_lista]:
            imp = por_id.get(it['id'])
            if imp:
                f = completar_truncado(it, imp)
                if f: mud.append(f"{it['id']} ({', '.join(f)})")
        if mud:
            open(caminho, 'w').write(cab_ + dump(dados))
        return mud
    feitos = []
    imp_op = dict(oport)
    for f in sorted(os.listdir(PASTA_OP)):
        if f.endswith('.yaml'): feitos += regrava(os.path.join(PASTA_OP, f), 'oportunidades', imp_op)
    feitos += regrava('docs/product/catalogos/decisoes.yaml', 'decisoes', {d['id']: d for d in decs})
    print(f'completados ({len(feitos)}): ' + '; '.join(feitos))

if ARGS.aplicar or ARGS.criar_registro:
    novos = lambda rel, lista: [x for x in lista if x['id'] in set(rel['novos'])]
    acrescenta('docs/product/catalogos/problemas.yaml', 'problemas', novos(rel_prob, problemas), cab)
    por_mod = collections.defaultdict(list)
    for o in novos(rel_op, list(oport.values())):
        por_mod[o['modulos'][0] if o.get('modulos') else 'transversal'].append(o)
    for m, its in sorted(por_mod.items()):
        acrescenta(f'{PASTA_OP}/{m}.yaml', 'oportunidades', sorted(its, key=lambda o: o['id']),
                   f'# Oportunidades de evolução — módulo principal: {m}. Catálogo vivo: edite aqui (estado, aprovação, prioridade).\n'
                   '# A importação das auditorias só acrescenta registros novos. Nada aqui está aprovado nem implementado só por estar listado.\n')
    acrescenta('docs/product/catalogos/decisoes.yaml', 'decisoes', novos(rel_dec, decs), '')
    os.makedirs(os.path.dirname(REG), exist_ok=True)
    open(REG, 'w').write('# Registro de IDs estáveis da importação das auditorias: impressão digital do trecho → ID. Gerado; não edite.\n'
                         '# Um ID daqui nunca é reatribuído a outro trecho, nem quando o trecho sai da fonte (órfão).\n' + yaml.safe_dump(registro.dados(), sort_keys=False))

    # rastreabilidade: histórico derivado das fontes fixas (não é catálogo vivo); regravada só se mudou
    def grava(caminho, texto):
        if not os.path.exists(caminho) or open(caminho).read() != texto: open(caminho, 'w').write(texto)
    os.makedirs('docs/evolution/rastreabilidade', exist_ok=True)
    idx = ['# Rastreabilidade: cada trecho de cada fonte → oportunidade (ou o motivo de não ser proposta)', '',
           'Gerado por `scripts/contexto/importacao/auditorias.py`. Um trecho = linha de tabela, item de lista, parágrafo ou bloco de achado.',
           '"sem proposta" diz por quê. Confira um arquivo de fonte inteiro abrindo o .md correspondente nesta pasta.', '',
           '| Autor | Fonte (branch:arquivo) | Trechos | → oportunidade | sem proposta | Rastro |', '|---|---|---|---|---|---|']
    for rot, refname, p, n, np_, ns in contagem_fontes:
        slug = p.replace('/', '__').replace('.md', '')
        idx.append(f"| {autor(rot, p)} | `{refname.replace('origin/', '')}:{p}` | {n} | {np_} | {ns} | [{slug}.md]({slug}.md) |")
        linhas = [f'# Rastro de `{refname.replace("origin/", "")}:{p}`', '', f'Autor: {autor(rot, p)}. Branches que têm o arquivo: {", ".join(branches_com(p))}.', '',
                  '| Linha | Tipo | Trecho | Destino |', '|---|---|---|---|']
        for (ln, tp, tr, de) in rastro[p]:
            linhas.append(f'| {ln} | {tp} | {tr} | {de} |')
        grava(f'docs/evolution/rastreabilidade/{slug}.md', '\n'.join(linhas) + '\n')
    tot = sum(x[3] for x in contagem_fontes)
    idx += ['', f'Total: {len(contagem_fontes)} fontes, {tot} trechos, {sum(x[4] for x in contagem_fontes)} ligados a oportunidades, {sum(x[5] for x in contagem_fontes)} sem proposta (com motivo).',
            f'Oportunidades únicas: {len(oport)}.']
    grava('docs/evolution/rastreabilidade/README.md', '\n'.join(idx) + '\n')
    print('aplicado: só acréscimos; nada do catálogo vivo foi alterado')
else:
    print('só conferência (nada gravado). Para acrescentar os novos: --aplicar')
