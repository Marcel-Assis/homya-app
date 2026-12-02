"""Concorrência da candidata de ocorrências em dois clientes psql descartáveis."""
import concurrent.futures
import json
import threading
import uuid

from concorrencia import sql


def simultaneo(a, b, executar):
    barreira = threading.Barrier(2)

    def chamar(comando):
        barreira.wait(timeout=5)
        return executar(comando)

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        x, y = pool.submit(chamar, a), pool.submit(chamar, b)
        return x.result(timeout=35), y.result(timeout=35)


def main():
    titular, sessao, serie = (str(uuid.uuid4()) for _ in range(3))
    claims = json.dumps({"sub": titular, "session_id": sessao, "role": "authenticated", "is_anonymous": False})

    def executar(comando):
        op, origem, revisao, acao = comando
        # Argumentos exclusivamente gerados por este teste; papel efetivo sem bypass.
        linhas = sql(f"""begin;
          set local statement_timeout='15s';
          set local role homya_h2_executor;
          set local request.jwt.claims='{claims}';
          select homya_privado.executar_ocorrencia_h2('{op}','{serie}','{origem}',{revisao},'{acao}');
          select pg_sleep(1);
          commit;""")
        return json.loads(next(l for l in linhas if l.startswith("{")))

    try:
        sql(f"""begin;
          insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data)
          values('{titular}','authenticated','authenticated','{titular}@example.invalid',false,'{{"homya_h2":true}}','{{}}');
          insert into auth.sessions(id,user_id,created_at,updated_at)
          values('{sessao}','{titular}',now(),now());
          insert into homya_privado.series_tarefas(id,titular_id,titulo,primeira,ate,fuso,regra,intervalo)
          values('{serie}','{titular}','Fixture concorrência','2026-12-01','2026-12-07','UTC','dias',2);
          commit;""")
        comando = (str(uuid.uuid4()), "2026-12-01", 0, "concluir")
        a, b = simultaneo(comando, comando, executar)
        assert a == b and a["estado"] == "confirmado" and a["revisao"] == 1, (a, b)
        assert sql(f"select count(*) from homya_privado.operacoes_ocorrencias where titular_id='{titular}'") == ["1"]
        assert sql(f"select count(*) from homya_privado.excecoes_tarefas where titular_id='{titular}'") == ["1"]

        primeiro = (str(uuid.uuid4()), "2026-12-03", 0, "concluir")
        segundo = (str(uuid.uuid4()), "2026-12-03", 0, "pular")
        a, b = simultaneo(primeiro, segundo, executar)
        assert sorted([a["estado"], b["estado"]]) == ["confirmado", "conflito"], (a, b)
        assert sql(f"select revisao from homya_privado.excecoes_tarefas where titular_id='{titular}' and origem='2026-12-03'") == ["1"]
        assert sql(f"select count(*) from homya_privado.operacoes_ocorrencias where titular_id='{titular}' and resultado='confirmado'") == ["2"]

        # Mesmo UUID, comandos diferentes, sem alterar o primeiro recibo.
        op = str(uuid.uuid4())
        primeiro = (op, "2026-12-05", 0, "concluir")
        segundo = (op, "2026-12-05", 0, "pular")
        a, b = simultaneo(primeiro, segundo, executar)
        assert sorted([a["estado"], b["estado"]]) == ["confirmado", "recusado"], (a, b)
        assert sql(f"select count(*) from homya_privado.operacoes_ocorrencias where titular_id='{titular}'") == ["4"]
        assert sql(f"select count(*) from homya_privado.excecoes_tarefas where titular_id='{titular}'") == ["3"]
        assert sql(f"select count(*) from homya_privado.operacoes_ocorrencias where titular_id='{titular}' and resultado='confirmado'") == ["3"]
        print("H2 ocorrências: replay, conflito de revisão e UUID divergente em clientes independentes aprovados")

        # Compensação concorrente de operação confirmada: replay é idempotente.
        original = primeiro[0]
        # O UUID original foi reutilizado para dois comandos; o primeiro que
        # venceu está no recibo, independentemente da ordem dos clientes.
        desfazer = str(uuid.uuid4())

        def compensar(comando):
            novo, origem, revisao, anterior, estilo = comando
            linhas = sql(f"""begin;
              set local statement_timeout='15s';
              set local datestyle='{estilo}';
              set local role homya_h2_executor;
              set local request.jwt.claims='{claims}';
              select homya_privado.desfazer_ocorrencia_h2('{novo}','{serie}',
                date '{origem}',{revisao},'{anterior}');
              select pg_sleep(1);
              commit;""")
            return json.loads(next(l for l in linhas if l.startswith("{")))

        c1 = (desfazer, "2026-12-05", 1, original, "ISO, MDY")
        c2 = (desfazer, "2026-12-05", 1, original, "SQL, DMY")
        a, b = simultaneo(c1, c2, compensar)
        assert a == b and a["estado"] == "confirmado" and a["revisao"] == 2, (a, b)
        assert sql(f"""select count(*) from homya_privado.operacoes_ocorrencias
          where titular_id='{titular}' and desfaz_operacao_id='{original}'""") == ["1"]
        assert sql(f"""select estado||':'||revisao from homya_privado.excecoes_tarefas
          where titular_id='{titular}' and origem='2026-12-05'""") == ["prevista:2"]

        # Disputa entre uma compensação e reabertura normal na mesma revisão.
        origem = "2026-12-07"
        original = str(uuid.uuid4())
        assert executar((original, origem, 0, "concluir"))["estado"] == "confirmado"
        op_compensa, op_reabre = str(uuid.uuid4()), str(uuid.uuid4())

        def disputar(tipo):
            if tipo == "compensar":
                return compensar((op_compensa, origem, 1, original, "SQL, DMY"))
            return executar((op_reabre, origem, 1, "reabrir"))

        a, b = simultaneo("compensar", "reabrir", disputar)
        assert sorted([a["estado"], b["estado"]]) == ["confirmado", "conflito"], (a, b)
        assert sql(f"""select estado||':'||revisao from homya_privado.excecoes_tarefas
          where titular_id='{titular}' and origem='{origem}'""") == ["prevista:2"]
        assert sql(f"""select count(*) from homya_privado.operacoes_ocorrencias
          where titular_id='{titular}' and operacao_id in ('{op_compensa}','{op_reabre}')
            and resultado='confirmado'""") == ["1"]
        print("H2 compensação: replay em DateStyle distintos e disputa com reabertura aprovados")

    finally:
        sql(f"""delete from homya_privado.operacoes_ocorrencias where titular_id='{titular}';
          delete from homya_privado.excecoes_tarefas where titular_id='{titular}';
          delete from homya_privado.series_tarefas where titular_id='{titular}';
          delete from auth.sessions where user_id='{titular}';
          delete from auth.users where id='{titular}';""")


if __name__ == "__main__":
    main()
