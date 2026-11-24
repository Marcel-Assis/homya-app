#!/usr/bin/env python3
"""Mede o consumo REAL de tokens de uma sessão do Claude Code a partir do transcrito (.jsonl).

Uso: python3 scripts/contexto/medir-sessao.py <sessao.jsonl> [--json]
     (o transcrito fica em ~/.claude/projects/<pasta>/<id>.jsonl; o Codex e outras IAs têm formatos próprios)

Imprime só agregados (nunca o conteúdo das mensagens): chamadas ao modelo, tokens por tipo (entrada nova, lida do cache,
gravada no cache, saída), tamanho do contexto por chamada (mínimo = o custo fixo das instruções e ferramentas; máximo = onde
a compactação entra) e quanto cada tipo de ferramenta devolveu em caracteres. Serve para comparar tarefas equivalentes antes e
depois de uma mudança no fluxo (docs/product/economia-de-tokens.md)."""
import collections
import json
import re
import sys

CATEGORIAS = [  # ordem importa: a primeira que casa vence
    ('jest', r'\bjest\b|npm (run -s )?test'),
    ('verificar', r'verificar'),
    ('unittest', r'unittest'),
    ('docs:check', r'docs:check|checar-docs'),
    ('docs:gerar', r'docs:gerar|gerar-docs'),
    ('index', r'npm run -s index|indexar'),
    ('context/impact', r'npm run -s (context|impact)|contexto\.js|impacto\.js'),
    ('tipos/lint', r'\btipos\b|\blint\b|\btsc\b|eslint'),
    ('git', r'^\s*(cd [^&]*&& )?git '),
    ('ler arquivo (sed/cat/head)', r'sed -n|\bcat |\bhead |\btail '),
    ('busca (grep/rg)', r'\bgrep\b|\brg '),
    ('python', r'python3'),
]


def categoria(nome, entrada):
    if nome != 'Bash':
        return nome.split('__')[-1] if nome.startswith('mcp__') else nome
    cmd = entrada.get('command', '')
    for k, r in CATEGORIAS:
        if re.search(r, cmd):
            return 'Bash: ' + k
    return 'Bash: outro'


def medir(caminho):
    usos, ferramenta_de = {}, {}
    saida = collections.defaultdict(lambda: [0, 0])
    with open(caminho, encoding='utf8') as f:
        for linha in f:
            try:
                d = json.loads(linha)
            except ValueError:
                continue
            m = d.get('message') or {}
            if d.get('type') == 'assistant':
                if m.get('id') and 'usage' in m:
                    usos[m['id']] = m['usage']  # a mesma resposta vem em várias linhas: conta uma vez
                for b in m.get('content') or []:
                    if isinstance(b, dict) and b.get('type') == 'tool_use':
                        ferramenta_de[b['id']] = categoria(b['name'], b.get('input') or {})
            elif d.get('type') == 'user' and isinstance(m.get('content'), list):
                for b in m['content']:
                    if isinstance(b, dict) and b.get('type') == 'tool_result':
                        c = b.get('content')
                        n = len(c if isinstance(c, str) else json.dumps(c, ensure_ascii=False))
                        k = ferramenta_de.get(b.get('tool_use_id'), '?')
                        saida[k][0] += n
                        saida[k][1] += 1
    campos = ('input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'output_tokens')
    tokens = {k: sum(u.get(k) or 0 for u in usos.values()) for k in campos}
    ctx = [sum((u.get(k) or 0) for k in campos[:3]) for u in usos.values()]
    total = sum(v[0] for v in saida.values()) or 1
    return {
        'chamadas_modelo': len(usos),
        'tokens': tokens,
        'contexto_por_chamada': {'min': min(ctx, default=0), 'media': round(sum(ctx) / max(len(ctx), 1)), 'max': max(ctx, default=0)},
        'saida_ferramentas_caracteres': total,
        'por_ferramenta': [
            {'tipo': k, 'chamadas': n, 'caracteres': c, 'pct': round(100 * c / total, 1), 'media': c // max(n, 1)}
            for k, (c, n) in sorted(saida.items(), key=lambda x: -x[1][0])
        ],
    }


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    r = medir(args[0])
    if '--json' in sys.argv:
        print(json.dumps(r, ensure_ascii=False, indent=1))
        return
    t, c = r['tokens'], r['contexto_por_chamada']
    print(f"chamadas ao modelo: {r['chamadas_modelo']}")
    print('tokens: ' + ' · '.join(f'{k} {v:,}' for k, v in t.items()))
    print(f"contexto por chamada: mín {c['min']:,} · média {c['media']:,} · máx {c['max']:,}")
    print(f"saída das ferramentas: {r['saida_ferramentas_caracteres']:,} caracteres")
    for p in r['por_ferramenta'][:20]:
        print(f"  {p['tipo']:32s} {p['chamadas']:5d} chamadas {p['caracteres']:10,d} car {p['pct']:5.1f}%  média {p['media']:,}")


if __name__ == '__main__':
    main()
