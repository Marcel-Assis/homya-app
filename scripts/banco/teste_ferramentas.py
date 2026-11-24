"""Testes das ferramentas do banco: python3 -m unittest discover -s scripts/banco -p 'teste_*.py'"""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import unittest

AQUI = os.path.dirname(os.path.abspath(__file__))


def carregar(nome):
    spec = importlib.util.spec_from_file_location(nome, os.path.join(AQUI, f'{nome}.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


montar = carregar('montar-base')
comparar = carregar('comparar')


class TesteMontar(unittest.TestCase):
    def test_ordem_das_secoes(self):
        sql = montar.montar([
            {'sec': 11, 'ord': 'p', 'ddl': 'create policy p on public.t for select to public using (true);'},
            {'sec': 2, 'ord': 'public.t', 'ddl': 'create table public.t (id int);'},
            {'sec': 4, 'ord': 'public.f()', 'ddl': 'CREATE FUNCTION public.f()\r\n RETURNS int;'},
        ])
        self.assertLess(sql.index('create table public.t'), sql.index('CREATE FUNCTION'))
        self.assertLess(sql.index('CREATE FUNCTION'), sql.index('create policy'))
        self.assertNotIn('\r', sql)
        self.assertIn('set check_function_bodies = false', sql)

    def test_privilegio_padrao_nao_entra(self):
        sql = montar.montar([{'sec': 14, 'ord': 'x', 'ddl': 'postgres public r {...}'}])
        self.assertNotIn('postgres public r', sql)

    def test_recusa_agendamento_com_segredo(self):
        with self.assertRaises(SystemExit):
            montar.montar([{'sec': 17, 'ord': 'j', 'ddl': "select cron.schedule('j', '* * * * *', '<SEGREDO>');"}])


class TesteComparar(unittest.TestCase):
    def rodar(self, a, b, *extra):
        with tempfile.TemporaryDirectory() as d:
            pa, pb = os.path.join(d, 'a.json'), os.path.join(d, 'b.json')
            json.dump(a, open(pa, 'w'))
            json.dump(b, open(pb, 'w'))
            return subprocess.run([sys.executable, os.path.join(AQUI, 'comparar.py'), pa, pb, *extra], capture_output=True, text=True)

    def test_quebra_de_linha_nao_conta(self):
        a = [{'sec': 4, 'ord': 'f', 'ddl': 'select 1;\r\nselect 2;'}]
        b = [{'sec': 4, 'ord': 'f', 'ddl': 'select 1;\nselect 2;\n'}]
        self.assertEqual(self.rodar(a, b).returncode, 0)

    def test_parenteses_aparecem_e_so_passam_aceitos(self):
        a = [{'sec': 6, 'ord': 'c', 'ddl': 'CHECK ((((x >= 1) AND (x <= 2)) AND (y = 0)))'}]
        b = [{'sec': 6, 'ord': 'c', 'ddl': 'CHECK (((x >= 1) AND (x <= 2) AND (y = 0)))'}]
        r = self.rodar(a, b)
        self.assertEqual(r.returncode, 1)
        self.assertIn('só em parênteses', r.stdout)
        self.assertEqual(self.rodar(a, b, '--aceitar-parenteses').returncode, 0)

    def test_espaco_dentro_de_texto_conta(self):
        a = [{'sec': 4, 'ord': 'f', 'ddl': "select 'a b'"}]
        b = [{'sec': 4, 'ord': 'f', 'ddl': "select 'ab'"}]
        self.assertEqual(self.rodar(a, b).returncode, 1)

    def test_mudanca_real_aparece(self):
        a = [{'sec': 11, 'ord': 'p', 'ddl': 'using (household_id = my_household())'}]
        b = [{'sec': 11, 'ord': 'p', 'ddl': 'using (true)'}, {'sec': 2, 'ord': 'public.nova', 'ddl': 'create table'}]
        r = self.rodar(a, b)
        self.assertEqual(r.returncode, 1)
        self.assertIn('política: p', r.stdout)
        self.assertIn('tabela: public.nova', r.stdout)


if __name__ == '__main__':
    unittest.main()
