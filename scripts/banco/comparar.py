#!/usr/bin/env python3
"""Compara duas fotos do esquema (formato de supabase/schema/extrair.sql): produção × banco local, por exemplo.

Uso: python3 scripts/banco/comparar.py producao.json local.json
Sai com 1 se houver diferença. Ignora o que o Postgres só escreve diferente entre versões (quebras de linha,
espaços e parênteses redundantes em CHECK) e as partições diárias do Realtime, que não são do app.
"""
import json
import re
import sys
from collections import Counter

SECOES = {1: 'sequência', 2: 'tabela', 3: 'dono de sequência', 4: 'função', 5: 'valor padrão', 6: 'restrição',
          7: 'chave estrangeira', 8: 'índice', 9: 'gatilho', 10: 'RLS', 11: 'política', 12: 'permissão',
          13: 'permissão de esquema', 14: 'privilégio padrão', 15: 'tempo real', 16: 'bucket', 17: 'agendamento',
          18: 'comentário'}


def canonico(ddl):
    return re.sub(r'[\s()]', '', ddl.replace('\r\n', '\n'))


def carregar(caminho):
    linhas = json.load(open(caminho, encoding='utf-8'))
    return {(l['sec'], l['ord']): canonico(l['ddl']) for l in linhas
            if not (l['sec'] == 15 and not l['ord'].startswith('supabase_realtime:'))}


def principal():
    a, b = carregar(sys.argv[1]), carregar(sys.argv[2])
    so_a = sorted(a.keys() - b.keys())
    so_b = sorted(b.keys() - a.keys())
    dif = sorted(k for k in a.keys() & b.keys() if a[k] != b[k])
    for titulo, itens in ((f'só em {sys.argv[1]}', so_a), (f'só em {sys.argv[2]}', so_b), ('diferentes', dif)):
        if itens:
            print(f'{titulo}: {len(itens)}')
            for sec, ordem in itens[:40]:
                print(f'  {SECOES.get(sec, sec)}: {ordem}')
    total = len(so_a) + len(so_b) + len(dif)
    contagem = Counter(SECOES.get(s, s) for s, _ in a)
    print(('IGUAIS' if total == 0 else f'{total} diferença(s)') + f' em {len(a)} pedaços (' +
          ', '.join(f'{n} {k}' for k, n in sorted(contagem.items())) + ')')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    principal()
