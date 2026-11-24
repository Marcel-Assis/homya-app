"""Testes da importação não destrutiva (python3 -m unittest discover -s scripts/contexto/importacao).

Casos pedidos na revisão do Marcel (PR #228): reexecução idempotente, proposta nova antes de uma antiga, problema,
decisão e oportunidade manuais preservados, aprovação preservada, colisão e órfão.
"""
import os
import sys
import tempfile
import unittest

import yaml

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mesclar import Colisao, Registro, acrescentar, chave, completar_truncado, fora_do_espaco, mesclar  # noqa: E402


def importar(registro, trechos, fonte='F.md'):
    """Simula a importação: um ID por trecho de proposta, pela impressão digital, na ordem em que aparecem."""
    return [{'id': registro.id_para('EVO-F', chave(fonte, t, '1'), 'EVO-F-{:03d}'), 'descricao': t} for t in trechos]


def dump(obj):
    return yaml.safe_dump(obj, allow_unicode=True, sort_keys=False)


class TestRegistro(unittest.TestCase):
    def test_reexecucao_idempotente(self):
        r1 = Registro()
        a = importar(r1, ['trocar a lista', 'avisar a conta'])
        r2 = Registro(r1.dados(), ocupados=[x['id'] for x in a])
        b = importar(r2, ['trocar a lista', 'avisar a conta'])
        self.assertEqual(a, b)
        final, rel = mesclar(a, b, comparar=('descricao',))
        self.assertEqual(final, a)
        self.assertEqual(rel['novos'], [])
        self.assertEqual(len(rel['iguais']), 2)
        self.assertEqual(r2.dados(), r1.dados())

    def test_proposta_nova_antes_de_uma_antiga_nao_troca_ids(self):
        r1 = Registro()
        antes = {x['descricao']: x['id'] for x in importar(r1, ['A', 'B'])}
        r2 = Registro(r1.dados(), ocupados=antes.values())
        depois = {x['descricao']: x['id'] for x in importar(r2, ['C nova no topo', 'A', 'B'])}
        self.assertEqual(depois['A'], antes['A'])
        self.assertEqual(depois['B'], antes['B'])
        self.assertEqual(depois['C nova no topo'], 'EVO-F-003')

    def test_mudanca_de_espaco_ou_maiuscula_nao_muda_a_chave(self):
        self.assertEqual(chave('F.md', 'Trocar  a lista'), chave('F.md', 'trocar a lista'))
        self.assertNotEqual(chave('F.md', 'trocar a lista'), chave('G.md', 'trocar a lista'))

    def test_orfao_e_relatado_e_o_numero_nao_volta(self):
        r1 = Registro()
        importar(r1, ['A', 'B'])
        r2 = Registro(r1.dados(), ocupados=['EVO-F-001', 'EVO-F-002'])
        novos = importar(r2, ['A', 'D'])  # B saiu da fonte
        self.assertEqual(r2.orfaos(), ['EVO-F-002'])
        self.assertEqual(novos[1]['id'], 'EVO-F-003')  # D não pega o número do órfão

    def test_colisao_com_registro_manual_no_espaco_da_importacao_para_tudo(self):
        r = Registro({'ids': {}, 'proximo': {}}, ocupados=['EVO-F-001'])
        with self.assertRaises(Colisao):
            importar(r, ['A'])

    def test_chave_repetida_na_mesma_importacao_para_tudo(self):
        r = Registro()
        r.id_para('EVO-F', 'k1', 'EVO-F-{:03d}')
        with self.assertRaises(Colisao):
            r.id_para('EVO-F', 'k1', 'EVO-F-{:03d}')

    def test_registro_corrompido_e_recusado(self):
        with self.assertRaises(Colisao):
            Registro({'ids': {'k1': 'EVO-F-001', 'k2': 'EVO-F-001'}})


class TestMesclar(unittest.TestCase):
    def test_aprovacao_e_edicao_a_mao_ficam(self):
        vivo = [{'id': 'EVO-F-001', 'descricao': 'A', 'estado': 'aprovada', 'aprovacao': 'Gus, 30/11'}]
        imp = [{'id': 'EVO-F-001', 'descricao': 'A', 'estado': 'em análise', 'aprovacao': 'nenhuma'}]
        final, rel = mesclar(vivo, imp, comparar=('descricao',))
        self.assertEqual(final[0]['estado'], 'aprovada')
        self.assertEqual(final[0]['aprovacao'], 'Gus, 30/11')
        self.assertEqual(rel['iguais'], ['EVO-F-001'])

    def test_fonte_que_mudou_nao_sobrescreve_o_catalogo(self):
        vivo = [{'id': 'IA-001', 'resumo': 'texto curado'}]
        final, rel = mesclar(vivo, [{'id': 'IA-001', 'resumo': 'texto novo da fonte'}])
        self.assertEqual(final[0]['resumo'], 'texto curado')
        self.assertEqual(rel['diferentes_na_fonte'], ['IA-001'])

    def test_problema_decisao_e_oportunidade_manuais_ficam(self):
        for tipo, manual, imp in [('problemas', 'PRB-001', 'IA-001'), ('decisoes', 'DEC-M-001', 'DEC-001'), ('oportunidades', 'EVO-M-001', 'EVO-F-001')]:
            vivo = [{'id': imp, 'texto': 'x'}, {'id': manual, 'texto': 'feito à mão'}]
            final, rel = mesclar(vivo, [{'id': imp, 'texto': 'x'}])
            self.assertIn(manual, [x['id'] for x in final], tipo)
            self.assertEqual(rel['so_no_catalogo'], [manual], tipo)
            self.assertEqual(fora_do_espaco(tipo, [x['id'] for x in final]), [], tipo)

    def test_novo_vai_para_o_fim_sem_mexer_na_ordem(self):
        vivo = [{'id': 'IA-002'}, {'id': 'IA-001'}]
        final, rel = mesclar(vivo, [{'id': 'IA-003'}, {'id': 'IA-001'}])
        self.assertEqual([x['id'] for x in final], ['IA-002', 'IA-001', 'IA-003'])
        self.assertEqual(rel['novos'], ['IA-003'])

    def test_id_duplicado_no_catalogo_ou_na_importacao_para_tudo(self):
        with self.assertRaises(Colisao):
            mesclar([{'id': 'IA-001'}, {'id': 'IA-001'}], [])
        with self.assertRaises(Colisao):
            mesclar([], [{'id': 'IA-001'}, {'id': 'IA-001'}])

    def test_id_fora_dos_espacos(self):
        self.assertEqual(fora_do_espaco('problemas', ['IA-001', 'PRB-002', 'BUG-1']), ['BUG-1'])


class TestCompletar(unittest.TestCase):
    def test_completa_o_corte_e_preserva_alternativa(self):
        vivo = {'id': 'EVO-F-001', 'descricao': 'Trocar a lista quando…', 'alternativas': {'conservadora': 'Manter e…'}, 'estado': 'aprovada'}
        imp = {'id': 'EVO-F-001', 'descricao': 'Trocar a lista quando a compra fecha, com desfazer.', 'alternativas': {'conservadora': 'Manter e avisar.'}, 'estado': 'em análise'}
        self.assertEqual(sorted(completar_truncado(vivo, imp)), ['alternativas.conservadora', 'descricao'])
        self.assertEqual(vivo['descricao'], imp['descricao'])
        self.assertEqual(vivo['alternativas']['conservadora'], 'Manter e avisar.')
        self.assertEqual(vivo['estado'], 'aprovada')

    def test_nao_mexe_no_que_foi_editado(self):
        vivo = {'id': 'X', 'descricao': 'Texto reescrito à mão…'}
        self.assertEqual(completar_truncado(vivo, {'id': 'X', 'descricao': 'Texto da fonte, outro começo.'}), [])
        self.assertEqual(vivo['descricao'], 'Texto reescrito à mão…')


class TestArquivo(unittest.TestCase):
    def test_acrescentar_preserva_comentarios_e_edicoes(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'x.yaml')
            original = '# comentário curado à mão\nproblemas:\n- id: IA-001\n  estado_na_main: corrigido  # Gus, 30/11\n'
            open(p, 'w').write(original)
            acrescentar(p, 'problemas', [{'id': 'IA-002', 'resumo': 'novo'}], '', dump)
            texto = open(p).read()
            self.assertTrue(texto.startswith(original))
            self.assertEqual([x['id'] for x in yaml.safe_load(texto)['problemas']], ['IA-001', 'IA-002'])

    def test_acrescentar_recusa_quando_a_lista_nao_e_o_ultimo_bloco(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'x.yaml')
            open(p, 'w').write('problemas:\n- id: IA-001\noutra: 1\n')
            with self.assertRaises(Colisao):
                acrescentar(p, 'problemas', [{'id': 'IA-002'}], '', dump)
            self.assertEqual(open(p).read(), 'problemas:\n- id: IA-001\noutra: 1\n')


if __name__ == '__main__':
    unittest.main()
