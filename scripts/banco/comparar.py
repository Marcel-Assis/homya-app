#!/usr/bin/env python3
"""Compara duas fotos do esquema (formato de supabase/schema/extrair.sql): produção × banco local, por exemplo.

Uso: python3 scripts/banco/comparar.py producao.json local.json
Sai com 1 se houver diferença. A comparação é do texto exato (só \r\n vira \n e o fim da linha é aparado), e ignora as
partições diárias do Realtime, que não são do app. O que difere SÓ em parênteses aparece numa lista à parte e também conta
como diferença: versões do Postgres escrevem AND encadeado com mais ou menos parênteses, mas parênteses também mudam o sentido
(`(a OR b) AND c` ≠ `a OR (b AND c)`). Confira à mão e, se for só a escrita, passe --aceitar-parenteses.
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
    return '\n'.join(l.rstrip() for l in ddl.replace('\r\n', '\n').rstrip().split('\n'))


def sem_parenteses(ddl):
    return re.sub(r'[()]', '', ddl)


def carregar(caminho):
    linhas = json.load(open(caminho, encoding='utf-8'))
    return {(l['sec'], l['ord']): canonico(l['ddl']) for l in linhas
            if not (l['sec'] == 15 and not l['ord'].startswith('supabase_realtime:'))}


def principal():
    arquivos = [x for x in sys.argv[1:] if not x.startswith('--')]
    a, b = carregar(arquivos[0]), carregar(arquivos[1])
    so_a = sorted(a.keys() - b.keys())
    so_b = sorted(b.keys() - a.keys())
    comuns = [k for k in a.keys() & b.keys() if a[k] != b[k]]
    par = sorted(k for k in comuns if sem_parenteses(a[k]) == sem_parenteses(b[k]))
    dif = sorted(k for k in comuns if k not in par)
    if '--aceitar-parenteses' in sys.argv:
        print(f'{len(par)} diferença(s) só de parênteses aceitas (--aceitar-parenteses)')
        for sec, ordem in par:
            print(f'  {SECOES.get(sec, sec)}: {ordem}')
        par = []
    for titulo, itens in ((f'só em {arquivos[0]}', so_a), (f'só em {arquivos[1]}', so_b), ('diferentes', dif),
                          ('diferem só em parênteses (confira o sentido à mão)', par)):
        if itens:
            print(f'{titulo}: {len(itens)}')
            for sec, ordem in itens[:40]:
                print(f'  {SECOES.get(sec, sec)}: {ordem}')
    total = len(so_a) + len(so_b) + len(dif) + len(par)
    contagem = Counter(SECOES.get(s, s) for s, _ in a)
    print(('IGUAIS' if total == 0 else f'{total} diferença(s)') + f' em {len(a)} pedaços (' +
          ', '.join(f'{n} {k}' for k, n in sorted(contagem.items())) + ')')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    principal()
