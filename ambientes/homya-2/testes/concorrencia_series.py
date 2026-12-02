"""Disputas reais de criação e corte de séries H2 na stack descartável."""
import json
import uuid

from concorrencia import sql
from concorrencia_ocorrencias import simultaneo


def novo_uuid():
    return str(uuid.uuid4())


def main():
    titular, sessao = novo_uuid(), novo_uuid()
    claims = json.dumps({"sub": titular, "session_id": sessao, "role": "authenticated", "is_anonymous": False})
    dia = sql("select ((statement_timestamp() at time zone 'UTC')::date+2)::text")[0]
    series = [novo_uuid() for _ in range(3)]
    a, b, c = series

    def executar(expressao):
        linhas = sql(f"""begin;
          set local statement_timeout='15s';
          set local role homya_h2_executor;
          set local request.jwt.claims='{claims}';
          select {expressao};
          select pg_sleep(1);
          commit;""")
        return json.loads(next(l for l in linhas if l.startswith("{")))

    def criar(op):
        return f"homya_privado.criar_serie_h2('{op}','Criada',date '{dia}',null,null,'UTC','dias',1,null,null)"

    def corte(op, serie, titulo):
        return (f"homya_privado.substituir_serie_h2('{op}','{serie}',0,date '{dia}'+2,"
                f"'{titulo}',date '{dia}'+2,null,null,'UTC','dias',1,null,null)")

    def ocorrencia(op, serie, acao, deslocamento, revisao=0, destino="null"):
        return (f"homya_privado.executar_ocorrencia_h2('{op}','{serie}',date '{dia}'+{deslocamento},"
                f"{revisao},'{acao}',{destino})")

    def contar(tabela, filtro="true"):
        return int(sql(f"select count(*) from homya_privado.{tabela} where titular_id='{titular}' and ({filtro})")[0])

    try:
        sql(f"""begin;
          insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data)
            values('{titular}','authenticated','authenticated','{titular}@example.invalid',false,'{{"homya_h2":true}}','{{}}');
          insert into auth.sessions(id,user_id,created_at,updated_at) values('{sessao}','{titular}',now(),now());
          insert into homya_privado.series_tarefas(id,titular_id,titulo,primeira,fuso,regra,intervalo)
            values('{a}','{titular}','A',date '{dia}','UTC','dias',1),
                  ('{b}','{titular}','B',date '{dia}','UTC','dias',1),
                  ('{c}','{titular}','C',date '{dia}','UTC','dias',1);
          commit;""")

        op = novo_uuid()
        x, y = simultaneo(criar(op), criar(op), executar)
        assert x == y and x["estado"] == "confirmado", (x, y)
        assert contar("operacoes_series", f"operacao_id='{op}'") == 1
        assert contar("series_tarefas") == 4

        # Dois cortes concorrentes da mesma predecessora: uma única sucessora.
        x, y = simultaneo(corte(novo_uuid(), a, "Nova A1"), corte(novo_uuid(), a, "Nova A2"), executar)
        assert sorted([x["estado"], y["estado"]]) == ["confirmado", "conflito"], (x, y)
        assert contar("substituicoes_series", f"predecessora_id='{a}'") == 1
        assert contar("series_tarefas") == 5

        # Corte versus conclusão futura: se a conclusão vence, o corte não pode
        # apagar o histórico; se o corte vence, não aceita a origem antiga.
        x, y = simultaneo(corte(novo_uuid(), b, "Nova B"), ocorrencia(novo_uuid(), b, "concluir", 2), executar)
        assert sorted([x["estado"], y["estado"]]) == ["confirmado", "recusado"], (x, y)
        assert contar("substituicoes_series", f"predecessora_id='{b}'") == int(x["estado"] == "confirmado")
        assert contar("excecoes_tarefas", f"serie_id='{b}' and origem=date '{dia}'+2 and estado='concluida'") == int(y["estado"] == "confirmado")

        # Reagendamento anterior→futuro, depois retorno. Desfazer o retorno
        # restauraria dia após o corte, portanto compete com a substituição.
        ida, volta = novo_uuid(), novo_uuid()
        assert executar(ocorrencia(ida, c, "reagendar", 0, 0, f"date '{dia}'+3"))["estado"] == "confirmado"
        assert executar(ocorrencia(volta, c, "reagendar", 0, 1, f"date '{dia}'"))["estado"] == "confirmado"
        desfazer = f"homya_privado.desfazer_ocorrencia_h2('{novo_uuid()}','{c}',date '{dia}',2,'{volta}')"
        x, y = simultaneo(corte(novo_uuid(), c, "Nova C"), desfazer, executar)
        assert sorted([x["estado"], y["estado"]]) == ["confirmado", "recusado"], (x, y)
        assert contar("substituicoes_series", f"predecessora_id='{c}'") == int(x["estado"] == "confirmado")
        assert contar("excecoes_tarefas", f"serie_id='{c}' and dia_exibido=date '{dia}'+3 and revisao=3") == int(y["estado"] == "confirmado")
        assert contar("series_tarefas") == 5 + contar("substituicoes_series", f"predecessora_id in ('{b}','{c}')")
        print("H2 séries: criação idempotente, dois cortes, corte versus conclusão e compensação concorrentes aprovados")
    finally:
        sql(f"""delete from homya_privado.operacoes_ocorrencias where titular_id='{titular}';
          delete from homya_privado.operacoes_series where titular_id='{titular}';
          delete from homya_privado.excecoes_tarefas where titular_id='{titular}';
          delete from homya_privado.substituicoes_series where titular_id='{titular}';
          delete from homya_privado.series_tarefas where titular_id='{titular}';
          delete from auth.sessions where user_id='{titular}';
          delete from auth.users where id='{titular}';""")


if __name__ == "__main__":
    main()
