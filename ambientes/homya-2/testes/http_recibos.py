"""Teste HTTP da candidata de recibos, somente no H2 descartável."""
import secrets
import time
import uuid

from http_auth import credenciais, denied, ok, request, sql


def main():
    anon, admin = credenciais()
    password = "Aa1!" + secrets.token_urlsafe(24)
    users = []

    def provision(flag):
        email = f"ci-recibos-{uuid.uuid4().hex}@example.invalid"
        data = ok(request("/auth/v1/admin/users", admin, admin,
                          {"email": email, "password": password, "email_confirm": True,
                           "app_metadata": {"homya_h2": flag}}), "fixture Auth")
        uid = str(uuid.UUID(data["id"]))
        users.append(uid)
        auth = ok(request("/auth/v1/token?grant_type=password", anon,
                          payload={"email": email, "password": password}), "login")
        assert auth["user"]["id"] == uid
        return uid, auth["access_token"]

    def recibos(token, limite=1, cursor=None):
        return request("/rest/v1/rpc/h2_recibos_tarefas", anon, token,
                       {"p": {"versao": 1, "limite": limite, "cursor": cursor}})

    def executar(token, pedido, recorte=None):
        return ok(request("/rest/v1/rpc/h2_executar_primeira_fatia", anon, token,
                          {"p": pedido, "recorte": recorte}), "executar fixture")

    try:
        uid_a, token_a = provision(True)
        uid_b, token_b = provision(True)
        _, token_c = provision(False)
        # O PostgREST pode ainda estar atualizando seu cache após o upgrade.
        for _ in range(12):
            status, data = recibos(token_a)
            if status != 404 or data != "PGRST202":
                break
            time.sleep(1)
        assert ok((status, data), "RPC candidata disponível") == {
            "versao": 1, "estado": "completo", "recibos": []}
        denied(recibos(None), "sem sessão")
        denied(recibos(token_c), "sem flag")
        cmd = {"versao": 1, "tipo": "criar", "operacaoId": str(uuid.uuid4()),
               "titulo": "Fixture recibos", "dia": "2026-12-01", "hora": None}
        confirmado = executar(token_a, cmd)
        assert confirmado["estado"] == "confirmado" and confirmado["revisao"] == 0
        assert executar(token_a, cmd) == confirmado
        periodo = {"versao": 1, "tipo": "consultar", "inicio": "2026-12-01",
                   "fim": "2026-12-31", "fuso": "UTC"}
        leitura = ok(request("/rest/v1/rpc/h2_consultar_primeira_fatia", anon, token_a,
                             {"p": periodo}), "consulta")
        item = leitura["resposta"]["itens"][0]
        concluir = {"versao": 1, "tipo": "concluir", "operacaoId": str(uuid.uuid4()),
                    "ref": item["ref"], "revisao": item["revisao"]}
        assert executar(token_a, concluir, leitura["recorte"])["estado"] == "confirmado"
        conflito = {**concluir, "operacaoId": str(uuid.uuid4())}
        assert executar(token_a, conflito, leitura["recorte"])["estado"] == "conflito"
        esperados = {cmd["operacaoId"]: ("criar", "confirmado", 0),
                     concluir["operacaoId"]: ("concluir", "confirmado", 1),
                     conflito["operacaoId"]: ("concluir", "conflito", None)}
        vistos = {}
        cursor = None
        for pagina in range(3):
            r = ok(recibos(token_a, cursor=cursor), "paginação")
            assert r["estado"] == ("completo" if pagina == 2 else "mais")
            assert len(r["recibos"]) == 1
            registro = r["recibos"][0]
            oid = registro["operacaoId"]
            assert oid not in vistos and oid in esperados
            campos = {"operacaoId", "criadoEm", "tipo", "estado"}
            if registro["estado"] == "confirmado":
                campos.add("revisao")
            assert set(registro) == campos, "Campos internos ou payload expostos"
            atual = {"criadoEm": registro["criadoEm"], "operacaoId": oid}
            if cursor:
                assert (atual["criadoEm"], oid) < (cursor["criadoEm"], cursor["operacaoId"])
            cursor = atual
            vistos[oid] = (registro["tipo"], registro["estado"], registro.get("revisao"))
        assert vistos == esperados
        assert ok(recibos(token_b, 50), "outro titular")["recibos"] == []
        denied(recibos(token_a, 51), "limite inválido")
        sql(f"update auth.users set raw_app_meta_data=raw_app_meta_data - 'homya_h2' where id='{uid_a}';")
        denied(recibos(token_a), "flag revogada")
        sql(f"""update auth.users set raw_app_meta_data=raw_app_meta_data || '{{"homya_h2":true}}'::jsonb where id='{uid_a}';
              delete from auth.sessions where user_id='{uid_a}';""")
        denied(recibos(token_a), "sessão revogada")
        print("H2 recibos HTTP: upgrade, replay, paginação, conflito, minimização, isolamento e revogação aprovados")
    finally:
        for uid in users:
            sql(f"""delete from public.historico_tarefas where titular_id='{uid}';
              delete from homya_privado.operacoes_tarefas where titular_id='{uid}';
              delete from homya_privado.recortes where titular_id='{uid}';
              delete from public.tarefas where titular_id='{uid}';
              delete from auth.sessions where user_id='{uid}';""")
            ok(request("/auth/v1/admin/users/" + uid, admin, admin, method="DELETE"), "limpar fixture")


if __name__ == "__main__":
    main()
