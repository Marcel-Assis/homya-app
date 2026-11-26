#!/usr/bin/env python3
"""Validação estrutural e somente leitura do acervo de curadoria 3.1."""
import argparse
import csv
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BASE = "docs/product/curadoria"
LOTES = [f"{n:02}" for n in range(1, 13)]
SEM = "sem_correspondencia_selecionada"
PROPOSTA = "chave_fonte,lote,documento,id_original_ou_novo,titulo_fonte,acao_fonte,prioridade_original,prioridade_proposta,campo_prioridade_bruto,origem,conta_original,conta_complemento,dominio_candidato,frente_primaria_mapeada,arquivo_fonte,linha_fonte,sha_blob_fonte,observacao"
FRENTE = "chave_fonte,lote,documento,id_frente,titulo_fonte,prioridade_original,prioridade_proposta,origem,dominios_candidatos,modulos_texto_original,arquivo_fonte,linha_fonte,sha_blob_fonte"
MATRIZ = "chave_proposta,chave_frente_primaria,chaves_frentes_secundarias,estado,criterio"
EVID = "tipo_evidencia,id_evidencia,modalidade,justificativa,estado"
CONT = "achados_ia_f,evo,integracoes,ft"
VAR = "chave_variante,chaves_PA_relacionadas,tipo_relacao"
AUDIT = "lote,frente,linha_fonte,sha_blob_fonte,dominios_brutos,integracoes_brutas,achados_brutos,evo_brutos,modulos_validos,integracoes_validas,achados_validos,evo_validos,referencias_nao_resolvidas,estado"


def exigir(ok, msg):
    if not ok:
        raise ValueError(msg)


def blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def linhas(path, schema):
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.reader(f, strict=True)
        header = next(reader, None)
        exigir(header == schema.split(","), f"{path}: cabeçalho inesperado")
        result = []
        for row in reader:
            exigir(len(row) == len(header), f"{path}:{reader.line_num}: largura inválida")
            result.append(dict(zip(header, row)))
        return result


def index(rows, key, label):
    result = {}
    for row in rows:
        k = row[key]
        exigir(k and k not in result, f"{label}: chave vazia/duplicada {k}")
        result[k] = row
    return result


def mesmos(a, b, label):
    a, b = set(a), set(b)
    exigir(a == b, f"{label}: ausentes {sorted(a-b)[:5]}, extras {sorted(b-a)[:5]}")


def lista(s):
    return s.split(";") if s else []


def contagem(n):
    return str(n) if n else SEM


def evidencia(rows, key, allowed, ids, variante=False):
    counts = defaultdict(Counter)
    pairs = set()
    for r in rows:
        k, t, i = r[key], r["tipo_evidencia"], r["id_evidencia"]
        exigir(k in allowed, f"evidência órfã {k}")
        exigir(t in ids and i in ids[t], f"ID inválido {k}: {t}/{i}")
        exigir((k, i) not in pairs, f"par duplicado {k}/{i}")
        pairs.add((k, i))
        exigir(r["modalidade"] in {"direta", "analogia", "hipotese"}, f"modalidade inválida {k}/{i}")
        exigir(r["justificativa"].strip() and r["estado"] == "candidato_documental_nao_revalidado", f"evidência sem justificativa ou estado inválido {k}/{i}")
        if variante:
            exigir(r["conta_nominal"] == "0", f"variante no denominador {k}")
        counts[k][{"IA": "achados_ia_f", "F": "achados_ia_f", "EVO": "evo", "I": "integracoes", "FT": "ft"}[t]] += 1
    return counts, len(pairs)


def conferir_contagens(row, counts, k):
    for col in CONT.split(","):
        exigir(row[col] == contagem(counts[k][col]), f"{k}: contagem {col} divergente")


def validar(root):
    acervo = root / BASE / "acervo/v0.11"
    inv = root / BASE / "inventario/3.1"
    rel = inv / "relacoes"
    sha_entries = {}
    for line in (acervo / "SHA256SUMS.txt").read_text(encoding="utf-8").splitlines():
        digest, name = line.split()
        exigir(name not in sha_entries and len(digest) == 64, "manifesto SHA256 inválido")
        sha_entries[name] = digest
    mesmos({f"parte-{n:02}.md" for n in range(1, 12)}, sha_entries, "partes SHA256")
    for name, digest in sha_entries.items():
        exigir(hashlib.sha256((acervo / name).read_bytes()).hexdigest() == digest, f"SHA256 divergente: {name}")

    m = json.loads((inv / "manifesto.json").read_text(encoding="utf-8"))
    exigir(m["versao"] == "3.1.2-v1", "versão de inventário não suportada; rever o validador")
    fontes = index(m["fontes"], "arquivo", "manifesto fontes")
    cache = {}
    for name, meta in fontes.items():
        f = (root / name).resolve()
        exigir(f.is_relative_to((root / BASE).resolve()) and f.is_file(), f"fonte inválida: {name}")
        raw = f.read_bytes()
        exigir(blob(raw) == meta["sha_blob"], f"blob de fonte divergente: {name}")
        cache[name] = raw.decode("utf-8").splitlines()

    def origem(r, id_col):
        k = r["chave_fonte"]
        exigir(k == f'L{r["lote"]}:{r["documento"]}:{r[id_col]}' and r["lote"] in LOTES, f"chave composta inválida: {k}")
        f = r["arquivo_fonte"]
        exigir(f in fontes and r["sha_blob_fonte"] == fontes[f]["sha_blob"], f"fonte não manifestada: {k}")
        n = int(r["linha_fonte"])
        exigir(1 <= n <= len(cache[f]) and r["titulo_fonte"].strip(), f"linha/título inválido: {k}")

    verificados = index(m["arquivos_verificados"], "arquivo", "manifesto CSV")
    mesmos({f"lote-{n}-propostas.csv" for n in LOTES} | {"frentes.csv", "variantes-patrimonio.csv"}, verificados, "CSV manifestados")
    def ler_fonte(name, schema):
        f = inv / name
        meta = verificados[name]
        exigir(blob(f.read_bytes()) == meta["sha_blob"], f"blob CSV divergente: {name}")
        data = linhas(f, schema)
        exigir(len(data) == meta["registros"], f"contagem manifesto divergente: {name}")
        return data

    frentes = index(ler_fonte("frentes.csv", FRENTE), "chave_fonte", "frentes")
    for f in frentes.values():
        origem(f, "id_frente")
        exigir(f["origem"] in {"original", "reconstrucao_contextual_revisada"}, f"origem frente inválida: {f['chave_fonte']}")
    fcounts = Counter(f["origem"] for f in frentes.values())
    exigir(fcounts["original"] == m["totais"]["frentes_originais"] and fcounts["reconstrucao_contextual_revisada"] == m["totais"]["frentes_contextuais"], "contagem frentes divergente")

    official = json.loads((rel / "indice-ids-oficiais.json").read_text(encoding="utf-8"))
    for col in ("modulos", "integracoes", "problemas", "evo"):
        exigir(len(set(official[col])) == len(official[col]) and official[col], f"índice oficial duplicado/vazio: {col}")
    evo = index(linhas(rel / "indice-evo-verificado.csv", "id_evo,arquivo_modulo,sha_blob,titulo_fonte"), "id_evo", "EVO")
    mesmos(official["evo"], evo, "índices EVO")
    ids = {"IA": {i for i in official["problemas"] if i.startswith("IA-")}, "F": {i for i in official["problemas"] if i.startswith("F-")}, "EVO": set(official["evo"]), "I": set(official["integracoes"]), "FT": {f"FT{n:02}" for n in range(1, 17)}}

    aud = []
    for name in ("01-06", "07-12"):
        aud.extend(linhas(rel / f"auditoria-referencias-lotes-{name}.csv", AUDIT))
    audkeys = set()
    for r in aud:
        k = (r["lote"], r["frente"])
        exigir(k not in audkeys, f"frente auditada repetida: {k}")
        audkeys.add(k)
        exigir(not r["referencias_nao_resolvidas"], f"referência não resolvida: {k}")
        for col, canon in [("modulos_validos", official["modulos"]), ("integracoes_validas", official["integracoes"]), ("achados_validos", official["problemas"]), ("evo_validos", official["evo"])]:
            values = lista(r[col])
            exigir(len(values) == len(set(values)) and set(values) <= set(canon), f"referência auditada inválida: {k}/{col}")
    mesmos({(f["lote"], f["id_frente"]) for f in frentes.values()}, audkeys, "auditoria de frentes")

    props = {}
    lotes = index(m["lotes"], "lote", "manifesto lotes")
    mesmos(LOTES, lotes, "lotes")
    totais = Counter()
    todas_frentes = set()
    for n in LOTES:
        src = index(ler_fonte(f"lote-{n}-propostas.csv", PROPOSTA), "chave_fonte", f"propostas {n}")
        exigir(not set(src) & set(props), f"proposta repetida entre lotes: {n}")
        props.update(src)
        flags = Counter()
        for k, r in src.items():
            origem(r, "id_original_ou_novo")
            exigir(r["lote"] == n, f"lote inválido: {k}")
            pair = r["conta_original"], r["conta_complemento"]
            exigir((r["origem"], pair) in {("original", ("1", "0")), ("reconstrucao_analitica", ("0", "1"))}, f"origem/contagem inválida: {k}")
            flags[pair] += 1
        exigir(flags["1","0"] == lotes[n]["originais"] and flags["0","1"] == lotes[n]["reconstruidos"], f"contagem de origem divergente: {n}")
        totais["originais"] += flags["1","0"]
        totais["reconstruidos"] += flags["0","1"]
        exigir(sum(bool(r["frente_primaria_mapeada"]) for r in src.values()) == lotes[n]["mapeados"], f"mapeamentos históricos divergentes {n}")

        matrix = index(linhas(rel / f"lote-{n}-frentes.csv", MATRIZ), "chave_proposta", f"matriz {n}")
        mesmos(src, matrix, f"primárias {n}")
        for k, r in matrix.items():
            p = r["chave_frente_primaria"]
            sec = lista(r["chaves_frentes_secundarias"])
            exigir(len(sec) == len(set(sec)) and p not in sec, f"secundária duplicada {k}")
            exigir(all(f in frentes and frentes[f]["lote"] == n for f in [p] + sec), f"frente inválida {k}")
            original = src[k]["frente_primaria_mapeada"]
            exigir(not original or frentes[p]["id_frente"] == original, f"primária histórica alterada {k}")
            exigir(r["estado"] == "candidato_revisao_semantica" and r["criterio"].strip(), f"matriz sem critério/estado inválido {k}")
            todas_frentes.update([p] + sec)
            totais["secundarias"] += len(sec)

        counts, pairs = evidencia(linhas(rel / f"lote-{n}-evidencias.csv", "chave_proposta,"+EVID), "chave_proposta", src, ids)
        cov = index(linhas(rel / f"lote-{n}-cobertura-evidencias.csv", "chave_proposta,chave_frente_primaria,"+CONT+",estado,observacao"), "chave_proposta", f"cobertura {n}")
        mesmos(src, cov, f"cobertura {n}")
        for k, r in cov.items():
            exigir(r["chave_frente_primaria"] == matrix[k]["chave_frente_primaria"], f"primária divergente em cobertura {k}")
            exigir(r["estado"] == "cruzamento_individual_candidato", f"estado de cobertura inválido {k}")
            conferir_contagens(r, counts, k)
        totais["pares_nominais"] += pairs
        print(f"Lote {n}: {len(src)} propostas, {pairs} pares de evidência")

    mesmos(frentes, todas_frentes, "frentes com relação")
    for k in ("originais", "reconstruidos"):
        exigir(totais[k] == m["totais"][k], f"total manifesto divergente: {k}")

    var = index(ler_fonte("variantes-patrimonio.csv", PROPOSTA), "chave_fonte", "variantes")
    exigir(not set(var) & set(props) and len(var) == m["totais"]["variantes_fora_contagem"], "variantes no denominador")
    vr = index(linhas(rel / "lote-06-variantes-patrimonio.csv", VAR+",observacao,conta_nominal"), "chave_variante", "relações PM")
    vc = index(linhas(rel / "lote-06-variantes-cobertura-evidencias.csv", VAR+",acao_fonte,prioridade_original,"+CONT+",estado,conta_nominal"), "chave_variante", "cobertura PM")
    mesmos(var, vr, "relações PM")
    mesmos(var, vc, "cobertura PM")
    counts, pairs = evidencia(linhas(rel / "lote-06-variantes-evidencias.csv", "chave_variante,"+EVID+",conta_nominal"), "chave_variante", var, ids, True)
    for k, r in var.items():
        origem(r, "id_original_ou_novo")
        exigir(r["origem"] == "variante_original_fora_contagem" and r["conta_original"] == r["conta_complemento"] == "0", f"variante contabilizada {k}")
        exigir(vr[k]["conta_nominal"] == vc[k]["conta_nominal"] == "0", f"variante contabilizada em relação {k}")
        links = lista(vr[k]["chaves_PA_relacionadas"])
        exigir(len(links) == len(set(links)) and all(p in props and p.startswith("L06:DOC-23:PA") for p in links), f"variante com relação PA inválida {k}")
        exigir(all(vr[k][col] == vc[k][col] for col in ("chaves_PA_relacionadas", "tipo_relacao")), f"relação variante divergente {k}")
        exigir(vc[k]["acao_fonte"] == r["acao_fonte"] and vc[k]["prioridade_original"] == r["prioridade_original"] and vc[k]["estado"] == "variante_preservada_equivalencia_nao_aprovada", f"cobertura variante divergente {k}")
        conferir_contagens(vc[k], counts, k)
    totais.update(propostas=len(props), frentes=len(frentes), variantes=len(var), pares_variantes=pairs)
    print(json.dumps(totais, ensure_ascii=False, sort_keys=True))
    print("Estrutura válida; sem certificação semântica, execução ou aprovação de requisitos.")


def autoteste():
    import tempfile
    import unittest
    class Teste(unittest.TestCase):
        def test_blob(self):
            self.assertEqual(blob(b""), "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391")

        def test_csv(self):
            with tempfile.TemporaryDirectory() as d:
                p = Path(d) / "x.csv"
                p.write_text('a,b\n"um, dois",ok\n', encoding="utf-8")
                self.assertEqual(linhas(p, "a,b")[0]["a"], "um, dois")
                p.write_text("a,b\n1,2,3\n", encoding="utf-8")
                with self.assertRaises(ValueError):
                    linhas(p, "a,b")

        def test_chaves(self):
            with self.assertRaises(ValueError):
                index([{"id":"a"},{"id":"a"}], "id", "teste")
            with self.assertRaises(ValueError):
                mesmos({"a"}, {"b"}, "teste")

        def test_evidencia(self):
            row = dict(chave_proposta="p", tipo_evidencia="FT", id_evidencia="FT01", modalidade="hipotese", justificativa="exemplo", estado="candidato_documental_nao_revalidado")
            counts, n = evidencia([row], "chave_proposta", {"p"}, {"FT":{"FT01"}})
            self.assertEqual(n, 1)
            self.assertEqual(counts["p"]["ft"], 1)
            with self.assertRaises(ValueError):
                evidencia([row, row], "chave_proposta", {"p"}, {"FT":{"FT01"}})
            with self.assertRaises(ValueError):
                evidencia([dict(row, id_evidencia="FT99")], "chave_proposta", {"p"}, {"FT":{"FT01"}})
            with self.assertRaises(ValueError):
                conferir_contagens(dict(achados_ia_f=SEM, evo=SEM, integracoes=SEM, ft="2"), counts, "p")
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(Teste)
    return unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--autoteste", action="store_true")
    parser.add_argument("--raiz", type=Path, default=ROOT)
    args = parser.parse_args()
    if args.autoteste:
        raise SystemExit(0 if autoteste() else 1)
    try:
        validar(args.raiz.resolve())
    except (ValueError, KeyError, OSError, csv.Error) as exc:
        parser.exit(1, f"Curadoria inválida: {exc}\n")
