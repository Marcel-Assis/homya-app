"""Teste HTTP exclusivamente no Supabase descartável do CI. Nunca usar chaves remotas."""
import json
import secrets
import shlex
import subprocess
import urllib.error
import urllib.request
import uuid

ORIGEM = "http://127.0.0.1:55321"
CONTAINER = "supabase_db_homya-2-local"


def credenciais():
    raw = subprocess.run(["supabase", "status", "-o", "env"], text=True,
                         capture_output=True, check=True, timeout=20).stdout
    values = {}
    for line in raw.splitlines():
        if "=" in line:
            key, value = line.split("=", 1)
            if key in {"API_URL", "ANON_KEY", "SERVICE_ROLE_KEY"}:
                parts = shlex.split(value)
                if len(parts) == 1:
                    values[key] = parts[0]
    assert values.get("API_URL") == ORIGEM, "Destino não é o H2 descartável"
    assert values.get("ANON_KEY") and values.get("SERVICE_ROLE_KEY"), "Chaves locais indisponíveis"
    return values["ANON_KEY"], values["SERVICE_ROLE_KEY"]


def request(path, api_key, token=None, payload=None, method="POST"):
    headers = {"apikey": api_key, "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(ORIGEM + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            return resp.status, json.loads(resp.read() or b"null")
    except urllib.error.HTTPError as err:
        try:
            body = json.loads(err.read())
            code = body.get('error_code') or body.get('code') if isinstance(body, dict) else None
        except (ValueError, TypeError):
            code = None
        return err.code, code


def ok(result, label):
    status, data = result
    assert 200 <= status < 300, f"{label}: HTTP {status}, código {data!r}"
    return data


def denied(result, label, expected_codes=None):
    status, code = result
    assert status in (400, 401, 403, 404, 422), f"{label}: HTTP {status}"
    if expected_codes is not None:
        assert code in expected_codes, f"{label}: código {code!r} inesperado (HTTP {status})"


def sql(body):
    return subprocess.run(["docker", "exec", "-i", CONTAINER, "psql", "-X", "-U", "postgres",
                           "-d", "postgres", "-Atq", "-v", "ON_ERROR_STOP=1"],
                          input=body, text=True, capture_output=True, check=True, timeout=20).stdout.strip()


def main():
    anon, admin = credenciais()
    password = "Aa1!" + secrets.token_urlsafe(24)
    email_a, email_b = "ci-h2-a@homya.app", "ci-h2-b@homya.app"
    users = []
    def provision(email, flag):
        data = ok(request("/auth/v1/admin/users", admin, admin,
                          {"email": email, "password": password, "email_confirm": True,
                           "app_metadata": {"homya_h2": flag}}), "criar fixture Auth")
        uid = str(uuid.UUID(data["id"]))
        users.append(uid)
        auth = ok(request("/auth/v1/token?grant_type=password", anon,
                          payload={"email": email, "password": password}), "login real")
        assert auth["user"]["id"] == uid, "Sessão pertence à fixture"
        return uid, auth["access_token"]

    def rpc(name, token, body):
        return request("/rest/v1/rpc/h2_" + name + "_primeira_fatia", anon, token, body)

    period = {"versao": 1, "tipo": "consultar", "inicio": "2026-12-01",
              "fim": "2026-12-31", "fuso": "UTC"}
    try:
        settings = ok(request("/auth/v1/settings", anon, method="GET"), "configuração Auth local")
        assert settings.get("external", {}).get("email") is True, "Provedor de login por email precisa estar ativo"
        assert settings.get("disable_signup") is True, "Cadastros públicos precisam estar bloqueados"
        before = sql("select count(*) from auth.users;")
        denied(request("/auth/v1/signup", anon, payload={"email": "ci-h2-signup@homya.app",
                                                        "password": password}), "cadastro público", {"signup_disabled"})
        denied(request("/auth/v1/signup", anon, payload={}), "login anônimo", {"anonymous_provider_disabled", "signup_disabled"})
        assert sql("select count(*) from auth.users;") == before, "Negativas não podem criar contas"
        uid_a, token_a = provision(email_a, True)
        uid_b, token_b = provision(email_b, False)
        denied(rpc("consultar", None, {"p": period}), "sem sessão")
        denied(rpc("consultar", token_b, {"p": period}), "conta sem flag")
        create = {"versao": 1, "tipo": "criar", "operacaoId": str(uuid.uuid4()),
                  "titulo": "Fixture H2", "dia": "2026-12-01", "hora": "09:00"}
        result = ok(rpc("executar", token_a, {"p": create, "recorte": None}), "criar")
        assert result["estado"] == "confirmado" and result["revisao"] == 0
        assert ok(rpc("executar", token_a, {"p": create, "recorte": None}), "replay") == result
        denied(request("/rest/v1/tarefas?select=*", anon, token_a, method="GET"), "SELECT direto")
        read = ok(rpc("consultar", token_a, {"p": period}), "consultar")
        items = read["resposta"]["itens"]
        assert len(items) == 1 and items[0]["titulo"] == "Fixture H2" and "id" not in items[0]
        cmd = {"versao": 1, "tipo": "concluir", "operacaoId": str(uuid.uuid4()),
               "ref": items[0]["ref"], "revisao": items[0]["revisao"]}
        rec = read["recorte"]
        assert ok(rpc("executar", token_a, {"p": cmd, "recorte": rec}), "concluir")["revisao"] == 1
        stale = {**cmd, "operacaoId": str(uuid.uuid4())}
        assert ok(rpc("executar", token_a, {"p": stale, "recorte": rec}), "conflito")["estado"] == "conflito"
        # Revogar a flag no banco sem atualizar o token. Nenhuma conta real é usada.
        sql(f"update auth.users set raw_app_meta_data=raw_app_meta_data - 'homya_h2' where id='{uid_a}';")
        denied(rpc("consultar", token_a, {"p": period}), "flag revogada com JWT antigo")
        sql(f"""update auth.users set raw_app_meta_data=raw_app_meta_data || '{{"homya_h2":true}}'::jsonb where id='{uid_a}';
              delete from auth.sessions where user_id='{uid_a}';""")
        denied(rpc("executar", token_a, {"p": cmd, "recorte": rec}), "sessão revogada com JWT antigo")
        print("H2 HTTP: Auth real, cadastro/anônimo negados, conta não autorizada negada, CRUD direto negado, criação/replay/conclusão/conflito/revogação aprovados")
    finally:
        # Fixtures descartáveis; nenhum destino remoto configurado.
        for uid in users:
            sql(f"""delete from public.historico_tarefas where titular_id='{uid}';
              delete from homya_privado.operacoes_tarefas where titular_id='{uid}';
              delete from homya_privado.recortes where titular_id='{uid}';
              delete from public.tarefas where titular_id='{uid}';
              delete from auth.sessions where user_id='{uid}';""")
            ok(request("/auth/v1/admin/users/" + uid, admin, admin, method="DELETE"), "limpar fixture Auth")


if __name__ == "__main__":
    main()
