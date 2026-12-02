"""Dois clientes psql independentes no container descartável H2. Sem rede remota."""
import concurrent.futures
import json
import subprocess
import threading

CONTAINER = "supabase_db_homya-2-local"
USER = "77777777-7777-4777-8777-777777777777"
SESSION = "88888888-8888-4888-8888-888888888888"
CLAIMS = json.dumps({"sub": USER, "session_id": SESSION, "role": "authenticated", "is_anonymous": False})


def sql(body):
    result = subprocess.run(
        ["docker", "exec", "-i", CONTAINER, "psql", "-X", "-U", "postgres", "-d", "postgres", "-Atq", "-v", "ON_ERROR_STOP=1"],
        input=body, text=True, capture_output=True, check=True, timeout=30,
    )
    return result.stdout.strip().splitlines()


def command(pedido, recorte=None, hold=False):
    payload = json.dumps(pedido)
    ref = f"'{recorte}'::uuid" if recorte else "null"
    pause = "select pg_sleep(1);" if hold else ""
    lines = sql(f"begin; set local statement_timeout='15s'; set local request.jwt.claims='{CLAIMS}'; "
                f"select homya_privado.executar_primeira_fatia('{payload}'::jsonb,{ref}); {pause} commit;")
    return json.loads(next(line for line in lines if line.startswith("{")))


def simultaneous(first, second, recorte=None):
    barrier = threading.Barrier(2)
    def run(pedido):
        barrier.wait(timeout=5)
        return command(pedido, recorte, hold=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        a, b = pool.submit(run, first), pool.submit(run, second)
        return a.result(timeout=35), b.result(timeout=35)


def main():
    sql(f"""insert into auth.users(id,aud,role,email,is_anonymous) values
      ('{USER}','authenticated','authenticated','concurrency@example.invalid',false);
      insert into auth.sessions(id,user_id,created_at,updated_at) values ('{SESSION}','{USER}',now(),now());""")
    try:
        create = dict(versao=1,tipo="criar",operacaoId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",titulo="Concorrencia",dia="2026-12-01",hora=None)
        a,b = simultaneous(create,create)
        assert a == b and a["estado"] == "confirmado" and a["revisao"] == 0, (a,b)
        assert sql(f"select count(*) from public.tarefas where titular_id='{USER}'") == ["1"]
        reading = sql(f"""begin; set local request.jwt.claims='{CLAIMS}';
          select homya_privado.consultar_primeira_fatia('{{"versao":1,"tipo":"consultar","inicio":"2026-12-01","fim":"2026-12-31","fuso":"UTC"}}'); commit;""")
        rec = json.loads(reading[0])["recorte"]
        first = dict(versao=1,tipo="concluir",operacaoId="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",ref="t1",revisao=0)
        second = {**first,"operacaoId":"cccccccc-cccc-4ccc-8ccc-cccccccccccc"}
        a,b = simultaneous(first,second,rec)
        assert sorted([a["estado"],b["estado"]]) == ["confirmado","conflito"], (a,b)
        assert sql(f"select count(*) from public.historico_tarefas where titular_id='{USER}'") == ["1"]
        assert sql(f"select revisao from public.tarefas where titular_id='{USER}'") == ["1"]
        print("H2 concorrência: replay simultâneo e revisão concorrente aprovados")
    finally:
        sql(f"""delete from public.historico_tarefas where titular_id='{USER}';
          delete from homya_privado.operacoes_tarefas where titular_id='{USER}';
          delete from homya_privado.recortes where titular_id='{USER}';
          delete from public.tarefas where titular_id='{USER}';
          delete from auth.sessions where user_id='{USER}';
          delete from auth.users where id='{USER}';""")


if __name__ == "__main__":
    main()
