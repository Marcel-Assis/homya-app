"""Regras puras da importação não destrutiva (sem git, sem yaml: testáveis sozinhas em test_mesclar.py).

Princípios (revisão do Marcel no PR #228, 24/11/2026):
  - O catálogo vivo (problemas.yaml, decisoes.yaml, docs/evolution/oportunidades/*.yaml) é a fonte. A importação nunca apaga
    nem altera um registro que já está lá: só acrescenta o que é novo e relata o resto.
  - ID estável: um trecho das fontes ganha o ID uma vez, guardado no registro (docs/evolution/importacao/ids.yaml) pela
    impressão digital do texto (fonte + texto normalizado), nunca pela posição. Um trecho novo antes de um antigo não troca IDs.
  - Colisão (ID novo que já existe no catálogo, ou o mesmo ID duas vezes na importação) para a importação com erro.
  - Órfão (ID do registro cujo trecho sumiu da fonte) é relatado e continua no catálogo e no registro: o número não volta a ser usado.
"""
import hashlib
import re
import unicodedata


class Colisao(Exception):
    """Dois registros diferentes disputam o mesmo ID: a importação para, nada é gravado."""


def normal(t):
    t = unicodedata.normalize('NFD', t or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'\s+', ' ', t).strip()


def chave(*partes):
    """Impressão digital estável de um trecho: muda se o texto muda, não se a posição muda."""
    return hashlib.sha1('\x1f'.join(normal(p) for p in partes).encode()).hexdigest()[:16]


class Registro:
    """Chave do trecho → ID. Guarda também o último número de cada prefixo, para nunca reusar um ID (nem o de um órfão)."""

    def __init__(self, dados=None, ocupados=()):
        dados = dados or {}
        self.ids = dict(dados.get('ids') or {})
        self.proximo = dict(dados.get('proximo') or {})
        self.ocupados = set(ocupados)  # IDs que já existem no catálogo vivo (manuais incluídos)
        self.vistos = set()
        self.novos = []
        por_id = {}
        for k, i in self.ids.items():
            if i in por_id:
                raise Colisao(f'registro corrompido: {i} aparece para duas chaves ({por_id[i]} e {k})')
            por_id[i] = k

    def id_para(self, prefixo, k, formato):
        """O ID do trecho de chave k; se é a primeira vez, o próximo número livre do prefixo."""
        if k in self.vistos:
            raise Colisao(f'chave repetida na mesma importação ({k}); desambigue a chave pela ocorrência')
        self.vistos.add(k)
        if k in self.ids:
            return self.ids[k]
        n = self.proximo.get(prefixo, 0) + 1
        novo = formato.format(n)
        if novo in self.ids.values() or novo in self.ocupados:
            raise Colisao(f'{novo} já existe no catálogo ou no registro; um registro manual usou o espaço da importação')
        self.proximo[prefixo] = n
        self.ids[k] = novo
        self.novos.append(novo)
        return novo

    def orfaos(self):
        """IDs do registro cujo trecho não apareceu nesta importação (a fonte mudou ou o trecho saiu)."""
        return sorted(i for k, i in self.ids.items() if k not in self.vistos)

    def dados(self):
        return {'ids': dict(sorted(self.ids.items(), key=lambda kv: kv[1])), 'proximo': dict(sorted(self.proximo.items()))}


def mesclar(vivos, importados, comparar=('resumo', 'descricao', 'texto')):
    """Junta a importação ao catálogo vivo sem apagar nem alterar nada do vivo.

    Devolve (final, relatório). final = os vivos na ordem de antes + os novos no fim.
    relatório: novos (só na importação, acrescentados), iguais, diferentes_na_fonte (o vivo ficou; a fonte diz outra coisa),
    so_no_catalogo (manuais ou órfãos: ficam).
    """
    por_id = {}
    for v in vivos:
        if v['id'] in por_id:
            raise Colisao(f"{v['id']} aparece duas vezes no catálogo vivo")
        por_id[v['id']] = v
    rel = {'novos': [], 'iguais': [], 'diferentes_na_fonte': [], 'so_no_catalogo': []}
    final = list(vivos)
    vistos = set()
    for i in importados:
        if i['id'] in vistos:
            raise Colisao(f"{i['id']} aparece duas vezes na importação")
        vistos.add(i['id'])
        v = por_id.get(i['id'])
        if v is None:
            final.append(i)
            rel['novos'].append(i['id'])
        elif any(normal(str(v.get(c, ''))) != normal(str(i.get(c, ''))) for c in comparar if c in i):
            rel['diferentes_na_fonte'].append(i['id'])
        else:
            rel['iguais'].append(i['id'])
    rel['so_no_catalogo'] = [v['id'] for v in vivos if v['id'] not in vistos]
    return final, rel


# Espaços de ID. A importação só cria IDs nestes padrões; registro manual usa os prefixos manuais (docs/product/manutencao.md).
ESPACO_IMPORTACAO = {
    'problemas': re.compile(r'^(IA|F)-\d{3}$'),
    'oportunidades': re.compile(r'^EVO-(?!M-)[A-Z0-9]+-[A-Z0-9-]+$'),
    'decisoes': re.compile(r'^DEC-\d{3}$'),
}
ESPACO_MANUAL = {
    'problemas': re.compile(r'^PRB-\d{3}$'),
    'oportunidades': re.compile(r'^EVO-M-\d{3}$'),
    'decisoes': re.compile(r'^DEC-M-\d{3}$'),
}


def fora_do_espaco(tipo, ids):
    """IDs que não seguem nem o espaço da importação nem o manual (erro de digitação ou ID inventado)."""
    return sorted(i for i in ids if not ESPACO_IMPORTACAO[tipo].match(i) and not ESPACO_MANUAL[tipo].match(i))


def acrescentar(caminho, chave_lista, itens, cabecalho, dump):
    """Acrescenta itens no fim da lista do arquivo YAML, sem regravar o que já está lá (comentários e edições à mão ficam)."""
    import os
    import yaml
    if not itens:
        return
    if not os.path.exists(caminho):
        with open(caminho, 'w') as f:
            f.write(cabecalho + dump({chave_lista: itens}))
        return
    atual = open(caminho).read()
    antes = [x['id'] for x in (yaml.safe_load(atual) or {}).get(chave_lista) or []]
    novo = atual.rstrip('\n') + '\n' + dump(itens)
    try:
        depois = [x['id'] for x in (yaml.safe_load(novo) or {}).get(chave_lista) or []]
    except yaml.YAMLError:
        depois = None
    if depois != antes + [x['id'] for x in itens]:
        raise Colisao(f'{caminho}: a lista não é o último bloco do arquivo; acrescente à mão')
    with open(caminho, 'w') as f:
        f.write(novo)


def completar_truncado(vivo, importado):
    """Completa campos cortados com "…" na importação antiga quando o texto vivo é começo do texto da fonte.
    Só estende: se alguém editou o campo (o vivo deixou de ser prefixo da fonte), nada muda. Devolve os campos completados."""
    feitos = []

    def um(v, i):
        if isinstance(v, str) and isinstance(i, str) and v != i and v.endswith('…') and len(i) > len(v) - 1:
            base = normal(v[:-1]).rstrip(' .,;:')
            return i if base and normal(i).startswith(base) else None
        return None

    for k, v in list(vivo.items()):
        i = importado.get(k)
        novo = um(v, i)
        if novo is not None:
            vivo[k] = novo
            feitos.append(k)
        elif isinstance(v, dict) and isinstance(i, dict):
            for kk, vv in list(v.items()):
                n2 = um(vv, i.get(kk))
                if n2 is not None:
                    v[kk] = n2
                    feitos.append(f'{k}.{kk}')
    return feitos
