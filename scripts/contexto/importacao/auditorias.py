#!/usr/bin/env python3
"""Importação (uso único, reexecutável) das auditorias para a base de conhecimento.

Lê as fontes direto do git (branches de auditoria do ChatGPT/Codex e docs/audit do Claude na main),
quebra cada documento em trechos (linha de tabela, item de lista, parágrafo ou bloco de achado) e:
  - gera docs/product/catalogos/problemas.yaml (os 106 IA e 44 F, com o resultado da validação do Codex);
  - gera docs/evolution/oportunidades/*.yaml (toda proposta, com a fonte exata);
  - gera docs/evolution/rastreabilidade/*.md (cada trecho de cada fonte → oportunidade ou motivo de não ser proposta);
  - gera docs/product/catalogos/decisoes.yaml (decisões datadas do proprietário no CLAUDE.md e no LEIA-ME.md).

Reexecutar substitui esses arquivos gerados. O que for curado à mão depois (estado, aprovação, prioridade decidida)
deve ir para docs/evolution/curadoria.yaml, que este script preserva e aplica por cima.
Uso: python3 scripts/contexto/importacao/auditorias.py   (precisa das branches de auditoria no remoto: git fetch origin)
"""
import json, os, re, subprocess, sys, unicodedata, collections
import yaml

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
os.chdir(RAIZ)

def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True, check=True).stdout

# ---------- fontes ----------
REF_IND = 'origin/audit/operacao-ci-cd'          # superconjunto de docs/independent-audit (ChatGPT + Codex)
REF_VAL = 'origin/audit/independent-validation'  # resultados da validação executável do Codex
REF_MAIN = 'origin/main'                         # docs/audit (auditoria anterior do Claude, PR #227)
BRANCHES_LIDAS = ['docs/independent-audit', 'audit/independent-validation', 'fix/ia-001-compras-sem-preco', 'audit/operacao-ci-cd', 'audit/backend-r0-r1', 'claude/project-thread-jxnte6', 'main']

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
            git('cat-file', '-e', f'origin/{b}:{p}')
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
       '# validação do Codex e o estado na main. GERADO por scripts/contexto/importacao/auditorias.py; não edite à mão:\n'
       '# mudança de estado (corrigido, aceito, refutado) vai em docs/evolution/curadoria.yaml e o script reaplica.\n'
       f'# Main conferida: {MAIN}. "aberto" = nada na main mudou o trecho citado desde a auditoria (base 35ebd24 = main).\n')

# ---------- oportunidades ----------
oport = {}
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
                 problema=i, descricao=resumo(txt, 900), fontes=[f"audit/operacao-ci-cd:{registros_ia.get(i, {}).get('fonte', '')}"], origem='ChatGPT (auditoria independente)')
        if acc: o['aceitacao'] = resumo(acc.group(1), 500)
    else:
        r = registros_f.get(i, {})
        b = r.get('bloco', '')
        o = nova('EVO-' + i, titulo=f"Resolver {i}: {p['resumo']}", modulos=p['modulos'], temas=temas_de(b), problema=i,
                 descricao=resumo(campo(b, 'Problema') or p['resumo'], 600), fontes=['main:docs/audit/FINDINGS.md'], origem='Claude (auditoria de lançamento)')
        for k, nome in [('proposta', 'Solução'), ('justificativa', 'Justificativa'), ('riscos', 'Riscos'), ('aceitacao', 'Critério de aceitação'), ('concorrencia', 'Referência competitiva'), ('fundamento', 'Fundamento')]:
            v = campo(b, nome)
            if v: o[k] = resumo(v, 600)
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
                     descricao=resumo(campo(corpo, 'Questionamento') or corpo, 700), fontes=[r], origem='Claude (propostas de consultor, PROPOSTAS.md)')
            alts = {}
            for k in ['Conservadora', 'Evolutiva', 'Disruptiva']:
                v = campo(corpo, k)
                if v: alts[k.lower()] = resumo(v, 500)
            if alts: o['alternativas'] = alts
            for k, nm in [('recomendacao', 'Recomendação'), ('contraria', 'Contraria'), ('beneficio', 'Benefícios'), ('riscos', 'Riscos'), ('justificativa', 'Por que reconsiderar'), ('diretriz_atual', 'Diretriz atual')]:
                v = campo(corpo, nm)
                if v: o[k] = resumo(v, 500)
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
            o = nova('EVO-ROAD-' + rid, titulo=f"Pacote {rid} ({cel[1]}): {resumo(cel[2], 100)}", modulos=modulo_de(tx), temas=temas_de(tx), descricao=resumo(' · '.join(cel[1:]), 700),
                     fontes=[r], origem=autor(rot, p), estado='planejada', motivo_estado='Pacote do roadmap de estabilização proposto pelas auditorias; execução depende de autorização do proprietário.', pacote=rid)
            if len(cel) >= 6: o['aceitacao'] = cel[5]; o['dependencias'] = cel[3]; o['esforco'] = cel[4]
            destino = 'EVO-ROAD-' + rid
        elif eh_proposta(tx) and len(tx) > 25 and not re.match(r'^(Data|Base|Fonte)[:\s]', tx):
            n_prop += 1
            oid = f'EVO-{sigla}-{n_prop:03d}'
            cel = [c.strip() for c in tx.strip('|').split('|')] if t['tipo'] == 'tabela' else None
            titulo = resumo(cel[0] if cel else tx, 110)
            o = nova(oid, titulo=titulo, modulos=modulo_de(tx + ' ' + t['secao']), temas=temas_de(tx + ' ' + t['secao']), descricao=resumo(tx.replace('**', ''), 900), fontes=[r], origem=autor(rot, p), estado='em análise')
            cs = concorrentes_de(tx)
            if cs: o['concorrentes'] = cs
            pm = re.findall(PRIO, tx)
            if pm: o['prioridade_sugerida'] = 'P' + min(pm)
            em = re.search(ESF, tx)
            if em: o['esforco'] = em.group(1)
            if ids: o['relacionadas'] = sorted(set(('EVO-' + x) if re.match(r'IA-|F-|P-', x) else x for x in ids))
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
        contagem['proposta' if not destino.startswith('sem proposta') else 'sem']+= 1
    contagem_fontes.append((rot, refname, p, len(ts), contagem['proposta'], contagem['sem']))

# 3) parecer independente sobre as propostas P-01..P-12 (FINAL-REPORT do ChatGPT)
fr_ind = git('show', f'{REF_IND}:docs/independent-audit/FINAL-REPORT.md')
for l in fr_ind.split('\n'):
    m = re.match(r'^\|\s*(P-\d{2})\s[^|]*\|\s*([^|]+)\|\s*([^|]+)\|', l)
    if m and ('EVO-' + m.group(1)) in oport:
        oport['EVO-' + m.group(1)]['parecer_independente'] = f"{m.group(2).strip()} — {m.group(3).strip()}"

# 4) curadoria manual por cima
cur_p = 'docs/evolution/curadoria.yaml'
if os.path.exists(cur_p):
    cur = yaml.safe_load(open(cur_p)) or {}
    for oid, mud in (cur.get('oportunidades') or {}).items():
        if oid in oport: oport[oid].update(mud)
    for pid, mud in (cur.get('problemas') or {}).items():
        for p in problemas:
            if p['id'] == pid: p.update(mud)

# campos que faltam: explícitos, para não parecer completo
CAMPOS = ['beneficio', 'impacto', 'esforco', 'riscos', 'aceitacao', 'dependencias', 'prioridade_sugerida']
for o in oport.values():
    o.setdefault('estado', 'em análise')
    o['aprovacao'] = o.get('aprovacao', 'nenhuma (sugestão de IA; só o proprietário aprova)')
    falta = [c for c in CAMPOS if c not in o]
    if falta: o['a_definir'] = falta

# ---------- escrita ----------
class D(yaml.SafeDumper): pass
D.add_representer(str, lambda d, s: d.represent_scalar('tag:yaml.org,2002:str', s, style='|' if '\n' in s else None))
def dump(obj): return yaml.dump(obj, Dumper=D, allow_unicode=True, sort_keys=False, width=200)

open('docs/product/catalogos/problemas.yaml', 'w').write(cab + dump({'problemas': problemas}))

os.makedirs('docs/evolution/oportunidades', exist_ok=True)
for f in os.listdir('docs/evolution/oportunidades'):
    if f.endswith('.yaml'): os.remove(os.path.join('docs/evolution/oportunidades', f))
por_mod = collections.defaultdict(list)
for o in oport.values():
    por_mod[o['modulos'][0] if o.get('modulos') else 'transversal'].append(o)
for m, its in sorted(por_mod.items()):
    its.sort(key=lambda o: o['id'])
    open(f'docs/evolution/oportunidades/{m}.yaml', 'w').write(
        f'# Oportunidades de evolução — módulo principal: {m}. GERADO por scripts/contexto/importacao/auditorias.py a partir das auditorias.\n'
        '# Nada aqui está aprovado nem implementado só por estar listado. Curadoria (estado, aprovação, prioridade) em docs/evolution/curadoria.yaml.\n'
        + dump({'oportunidades': its}))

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
    open(f'docs/evolution/rastreabilidade/{slug}.md', 'w').write('\n'.join(linhas) + '\n')
tot = sum(x[3] for x in contagem_fontes)
idx += ['', f'Total: {len(contagem_fontes)} fontes, {tot} trechos, {sum(x[4] for x in contagem_fontes)} ligados a oportunidades, {sum(x[5] for x in contagem_fontes)} sem proposta (com motivo).',
        f'Oportunidades únicas: {len(oport)}.']
open('docs/evolution/rastreabilidade/README.md', 'w').write('\n'.join(idx) + '\n')

# ---------- decisões do proprietário (CLAUDE.md e LEIA-ME.md) ----------
decs = []
vistos = {}
# lê as versões da main conferida (o CLAUDE.md desta branch é reescrito na Etapa E; as decisões citam a fonte original)
for arq in ['CLAUDE.md', 'LEIA-ME.md']:
    texto = subprocess.run(['git', 'show', f'{MAIN}:{arq}'], capture_output=True, text=True, check=True).stdout
    for ln, l in enumerate(texto.split('\n'), 1):
        for m in re.finditer(r'\((?:[^()]*?)(Gus|Marcel)[^()]*?(\d{1,2}/\d{1,2})[^()]*\)', l):
            # a frase que contém a marca (não a linha inteira): do último ponto antes dela até o próximo
            ini = max(l.rfind('. ', 0, m.start()), l.rfind(': ', 0, m.start()) if l.rfind('**', 0, m.start()) < 0 else -1)
            fim = l.find('. ', m.end())
            frase = l[ini + 2 if ini >= 0 else 0: fim + 1 if fim >= 0 else len(l)].strip().lstrip('-* ').replace('**', '')
            chave = (arq, ln, frase)
            if chave in vistos:
                d = vistos[chave]
                data = m.group(2) + '/2026'
                if data not in d['datas']:
                    d['datas'].append(data)
                continue
            d = {'id': f'DEC-{len(decs) + 1:03d}', 'quem': m.group(1), 'datas': [m.group(2) + '/2026'], 'fonte': f'main:{arq}#L{ln}', 'texto': resumo(frase, 500),
                 'modulos': modulo_de(frase)[:2], 'estado': 'aprovada pelo proprietário',
                 'revisar_quando': 'Há evidência nova (uso, testes, auditoria) que contradiz o motivo; a revisão é proposta ao proprietário, nunca feita sozinha.'}
            vistos[chave] = d
            decs.append(d)
open('docs/product/catalogos/decisoes.yaml', 'w').write(
    '# Decisões de produto, design e arquitetura com dono e data, extraídas das frases "(Gus, dd/mm)" do CLAUDE.md e do LEIA-ME.md\n'
    '# (GERADO por scripts/contexto/importacao/auditorias.py). Decisão é decisão, não lei: cada uma pode ser revista com evidência,\n'
    '# pelo proprietário. Uma frase pode conter mais de uma decisão; o texto é o da fonte. ADRs com contexto e alternativas: docs/product/decisoes/.\n'
    + dump({'decisoes': decs}))

print(f'problemas: {len(problemas)}  oportunidades: {len(oport)}  fontes: {len(contagem_fontes)}  trechos: {tot}  decisões: {len(decs)}')
