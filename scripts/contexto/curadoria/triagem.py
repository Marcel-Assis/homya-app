#!/usr/bin/env python3
"""Fila de revisão candidata, não decisão de prazo. Não altera fontes."""
import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path
import re

from validar import ROOT, BASE, LOTES, PROPOSTA, EVID, linhas, exigir, index, mesmos

GRUPOS = {
    "seguranca-fila": "IA-020 IA-029 IA-035 IA-036 IA-038 IA-050 IA-061 IA-069 IA-077 IA-078 IA-079 IA-080 IA-081 IA-082 IA-085 IA-086 IA-105 F-009 F-011 F-013 F-014 F-015 F-022 F-023 F-027",
    "conta": "IA-002 IA-005 IA-006 IA-068 F-002",
    "compras-dinheiro": "IA-001 IA-009 IA-010 IA-011 IA-013 IA-014 IA-015 IA-016 IA-017 IA-018 IA-019 IA-021 IA-022 IA-058 IA-059 IA-064 IA-083 F-001 F-005 F-006 F-041",
    "organizacao-saude": "IA-012 IA-023 IA-024 IA-025 IA-026 IA-031 IA-032 IA-033 IA-034 IA-037 IA-039 IA-040 IA-041 IA-042 IA-043 IA-044 IA-045 IA-048 IA-049 IA-051 IA-052 IA-053 IA-055 IA-056 IA-062 IA-084",
    "experiencia": "IA-087 IA-088 IA-089 IA-090 IA-091 IA-093 IA-094 IA-095 IA-096 IA-102 IA-103 F-010 F-016 F-017 F-018 F-034 F-035 F-039",
    "comercial": "IA-003 IA-004 IA-007 IA-008 IA-047 IA-098 IA-099 IA-100 IA-101 IA-104 IA-106 F-003 F-004 F-007 F-008 F-021 F-024 F-026",
    "operacao": "F-012",
}
GATE = {i: g for g, ids in GRUPOS.items() for i in ids.split()}
CAMPOS = "chave_proposta,lote,prioridade_original,prioridade_proposta,origem,fila_revisao,gates_candidatos,achados_diretos_abertos,achados_indiretos_abertos,achados_outros_estados,estado_decisao".split(",")


def estados(path):
    # Extrai exclusivamente IDs e campos escalares de nível 1 do catálogo
    # conhecido; não é parser YAML genérico. Falha em forma desconhecida.
    text = path.read_text(encoding="utf-8")
    blocos = re.split(r"(?m)^- id: ", text)[1:]
    result = {}
    for bloco in blocos:
        ident = bloco.splitlines()[0].strip()
        matches = re.findall(r"(?m)^  estado_na_main: (\S+)\s*$", bloco)
        exigir(re.fullmatch(r"(?:IA|F|PRB)-\d+", ident) and len(matches) == 1 and ident not in result, f"registro de problema inesperado: {ident}")
        result[ident] = matches[0]
    exigir(set(GATE) <= set(result), "IDs de gate ausentes no catálogo")
    return result


def classificar(p, es, problemas):
    diretos, indiretos, outros, gates = set(), set(), set(), set()
    for e in es:
        if e["tipo_evidencia"] not in ("IA", "F"):
            continue
        i = e["id_evidencia"]
        exigir(i in problemas, f"achado ausente {i}")
        if problemas[i] != "aberto":
            outros.add(f"{i}:{problemas[i]}")
        elif i in GATE:
            gates.add(GATE[i])
            (diretos if e["modalidade"] == "direta" else indiretos).add(i)
    prioridade = p["prioridade_original"] or p["prioridade_proposta"]
    if diretos or re.match(r"P0\b", prioridade):
        fila = "01-revisao-gate"
    elif indiretos or re.match(r"P1\b", prioridade):
        fila = "02-revisao-pre-lancamento"
    elif not prioridade:
        fila = "03-revisao-sem-prioridade"
    else:
        fila = "04-revisao-evolucao"
    return dict(chave_proposta=p["chave_fonte"], lote=p["lote"], prioridade_original=p["prioridade_original"], prioridade_proposta=p["prioridade_proposta"], origem=p["origem"], fila_revisao=fila, gates_candidatos=";".join(sorted(gates)), achados_diretos_abertos=";".join(sorted(diretos)), achados_indiretos_abertos=";".join(sorted(indiretos)), achados_outros_estados=";".join(sorted(outros)), estado_decisao="pendente_revisao_semantica")


def gerar(root):
    inv = root / BASE / "inventario/3.1"
    manifest = json.loads((inv / "manifesto.json").read_text(encoding="utf-8"))
    problemas = estados(root / "docs/product/catalogos/problemas.yaml")
    result = []
    for n in LOTES:
        props = index(linhas(inv / f"lote-{n}-propostas.csv", PROPOSTA), "chave_fonte", n)
        ev = defaultdict(list)
        for e in linhas(inv / "relacoes" / f"lote-{n}-evidencias.csv", "chave_proposta," + EVID):
            exigir(e["chave_proposta"] in props, f"evidência órfã {e['chave_proposta']}")
            ev[e["chave_proposta"]].append(e)
        result.extend(classificar(p, ev[k], problemas) for k, p in props.items())
    expected = manifest["totais"]["originais"] + manifest["totais"]["reconstruidos"]
    exigir(len(result) == expected and len(index(result, "chave_proposta", "triagem")) == expected, "cobertura de propostas divergente")
    return result


def autoteste():
    p = dict(chave_fonte="L01:DOC-01:X01", lote="01", prioridade_original="P2", prioridade_proposta="", origem="original")
    e = dict(tipo_evidencia="IA", id_evidencia="IA-079", modalidade="direta")
    assert classificar(p, [e], {"IA-079":"aberto"})["fila_revisao"] == "01-revisao-gate"
    assert classificar(p, [dict(e, modalidade="analogia")], {"IA-079":"aberto"})["fila_revisao"] == "02-revisao-pre-lancamento"
    assert classificar(p, [e], {"IA-079":"corrigido"})["fila_revisao"] == "04-revisao-evolucao"
    assert classificar(dict(p, prioridade_original="P0, se lacuna persistir"), [], {})["fila_revisao"] == "01-revisao-gate"
    assert classificar(dict(p, prioridade_original=""), [], {})["fila_revisao"] == "03-revisao-sem-prioridade"
    assert classificar(p, [], {})["estado_decisao"] == "pendente_revisao_semantica"
    print("6 controles de triagem passaram")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--saida", type=Path, help="CSV de trabalho fora das fontes históricas")
    parser.add_argument("--autoteste", action="store_true")
    args = parser.parse_args()
    if args.autoteste:
        autoteste()
    else:
        data = gerar(ROOT)
        if args.saida:
            exigir(not args.saida.resolve().is_relative_to((ROOT / BASE / "inventario").resolve()), "não sobrescrever inventário histórico")
            with args.saida.open("w", encoding="utf-8", newline="") as f:
                w = csv.DictWriter(f, fieldnames=CAMPOS)
                w.writeheader()
                w.writerows(data)
        print(json.dumps({"propostas":len(data), "filas":Counter(r["fila_revisao"] for r in data), "por_lote":{n:Counter(r["fila_revisao"] for r in data if r["lote"]==n) for n in LOTES}}, ensure_ascii=False, sort_keys=True))
