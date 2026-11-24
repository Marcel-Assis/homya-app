#!/usr/bin/env python3
"""Monta a migração de linha de base a partir da foto do esquema de produção.

Entrada: o JSON devolvido por supabase/schema/extrair.sql (lista de {sec, ord, ddl}), lido só de metadados.
Saída: o SQL da linha de base, em ordem que o Postgres aceita (tabelas, funções, padrões, restrições, índices,
gatilhos, RLS, políticas, permissões, tempo real, buckets e agendamentos).

Uso: python3 scripts/banco/montar-base.py foto.json supabase/migrations/20261124000000_linha_de_base.sql
"""
import json
import re
import sys

TITULOS = {
    1: 'Sequências', 2: 'Tabelas (os valores padrão vêm depois das funções)', 3: 'Dono das sequências',
    4: 'Funções', 5: 'Valores padrão', 6: 'Chaves, únicas e CHECK', 7: 'Chaves estrangeiras',
    8: 'Índices', 9: 'Gatilhos', 10: 'RLS ligado', 11: 'Políticas de acesso (RLS)', 12: 'Permissões',
    13: 'Permissões nos esquemas', 15: 'Tempo real (publicação supabase_realtime)', 16: 'Buckets do Storage',
    17: 'Agendamentos (pg_cron; URL e segredo vêm do Vault)', 18: 'Comentários',
}

CABECALHO = """-- Linha de base do banco do Homya (projeto homya-app), gerada da foto do esquema de produção.
-- Só esquema: nenhuma linha de dados, nenhum segredo (os do push, do backup e do cron ficam no Vault).
-- Gerada por scripts/banco/montar-base.py a partir de supabase/schema/extrair.sql. Não edite à mão:
-- mudança no banco = migração nova em supabase/migrations (supabase/README.md).
-- Em produção esta versão já está aplicada (o esquema é a origem dela); veja "Produção" no README antes de qualquer push.

set check_function_bodies = false;
set client_min_messages = warning;

create schema if not exists private;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists supabase_vault with schema vault;
"""

PUBLICACAO = """do $$ begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;
"""


def montar(linhas):
    partes = [CABECALHO]
    por_secao = {}
    for linha in linhas:
        por_secao.setdefault(linha['sec'], []).append(linha)
    for sec in sorted(por_secao):
        if sec == 14:  # privilégios padrão: são os do Supabase; só conferidos pelo teste
            continue
        itens = sorted(por_secao[sec], key=lambda l: l['ord'])
        partes.append(f"\n-- {'=' * 70}\n-- {sec}. {TITULOS.get(sec, '')} ({len(itens)})\n-- {'=' * 70}\n")
        if sec == 15:
            partes.append(PUBLICACAO)
        for item in itens:
            ddl = item['ddl'].replace('\r\n', '\n').rstrip()
            if sec == 17 and re.search(r'<SEGREDO>', ddl):
                raise SystemExit(f'agendamento {item["ord"]} tinha texto com cara de segredo: confira antes')
            partes.append(ddl + ('\n\n' if sec == 4 else '\n'))
    return ''.join(partes)


def principal():
    entrada, saida = sys.argv[1], sys.argv[2]
    bruto = json.load(open(entrada, encoding='utf-8'))
    open(saida, 'w', encoding='utf-8').write(montar(bruto))
    print(f'{saida}: {len(bruto)} pedaços')


if __name__ == '__main__':
    principal()
