"""Reconcile audit IDs against files tracked at the pinned application SHA."""
import collections
import pathlib
import re
import subprocess
import sys

base = "35ebd247863ca21dfb2acd26e37479aede6a43ea"
root = pathlib.Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
audit = root / "docs/independent-audit"
tracked = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", base], text=True).splitlines()
prefixes = ("src/app/", "src/components/", "src/dados/", "__tests__/", "testes-web/", "scripts/", "public/", ".github/workflows/")
files = [path for path in tracked if path.startswith(prefixes) or re.search(r"(^|/)(migrations|supabase)/|\.sql$", path)]
counts = {prefix: sum(path.startswith(prefix) for path in files) for prefix in prefixes}
(audit / "evidence/inventory-files.txt").write_text(f"base={base}\n" + "\n".join(files) + "\n")
source = {path: (root / path).read_text() for path in files if path.endswith((".ts", ".tsx"))}
routes, layouts = {}, []
for path in sorted(p for p in source if p.startswith("src/app/")):
    parts = path.removeprefix("src/app/").removesuffix(".tsx").split("/")
    if parts[-1] == "_layout":
        layouts.append(path)
        continue
    name = "/" + "/".join(p for p in parts if not re.fullmatch(r"\(.*\)", p) and p != "index")
    assert name not in routes, name
    routes[name] = path

coverage = (audit / "COVERAGE.md").read_text()
route_rows = re.findall(r"^\| (R\d+) \| (.*?) \| `([^`]+)` \|", coverage, re.M)
window_rows = re.findall(r"^\| (J\d+) \| (.*?) \| `([^`]+)` \|", coverage, re.M)
aliases = {"/metas": "/rotina", "/eu/rotina": "/rotina", "/casa/nota/[id]": "/nota/[id]", "/casa/notas": "/notas", "/hoje/editar": "/eu/personalizar/hoje"}
fixture = (root / "testes-web/telas.js").read_text()
excluded = set(re.findall(r"'(/[^']+)': null", fixture))
seen = {route for _, _, route in route_rows}
known_windows = {name for _, name, _ in window_rows}
web = "Passou no smoke" if "--web-pass" in sys.argv else "Consultar log do smoke"
web_gap = "CRUD, vazio/erro/offline, papéis, teclado, VoiceOver/Dynamic Type, abaixo da dobra e variantes por plano conforme aplicáveis"
out = [
    "# Cobertura da validação independente", "",
    f"Base auditada `{base}`. O manifesto é recursivo por arquivo versionado. As tabelas verificam existência e pontos de entrada. A execução web verifica erros, rota inválida e estouro horizontal no estado sintético da suíte. Ela não valida conteúdo esperado para toda rota, ações ou autorização.", "",
    "| Área | Arquivos |", "|---|---:|",
    *(f"| `{prefix}` | {count} |" for prefix, count in counts.items()),
    "", "O checkout contém tipos gerados do Supabase e código cliente. O manifesto não encontrou migrations SQL nem funções de servidor versionadas neste repositório.", "",
    "[Manifesto por arquivo](evidence/inventory-files.txt) · [Ocorrências de superfícies sobrepostas](evidence/window-callsites.tsv) · [Resultados dos testes](VALIDATION-RUN.md)", "",
    f"Reconciliação de {len(route_rows)} rotas históricas e {len(window_rows)} janelas. A árvore tem {len(routes)} rotas e {len(layouts)} layouts, incluindo {len(aliases)} redirecionamentos de compatibilidade. Os IDs históricos são preservados. Endereços concretos de filhos dinâmicos podem expandir o denominador do smoke.", "",
    "## Rotas", "", "| ID | Rota | Fonte | Estado e método | Evidência / lacuna |",
    "|---|---|---|---|---|",
]
for identifier, _, route in route_rows:
    path = routes.get(route)
    kind = "alias → " + aliases[route] if route in aliases else "filho parametrizado" if "[" in route else "rota"
    result = "sem fixture no smoke" if route in excluded else web
    if not path:
        out.append(f"| {identifier} | `{route}` | — | divergência | conferir endereço legado |")
        continue
    out.append(f"| {identifier} | `{route}` | [fonte](../../{path}) | árvore: {kind}; web: {result} | [log](evidence/web-telas.log); {web_gap} |")
for index, (route, path) in enumerate(sorted(routes.items() - {item for item in routes.items() if item[0] in seen}), 1):
    out.append(f"| RX{index:03d} | `{route}` | [fonte](../../{path}) | omitida na matriz histórica | conferir estados |")
for index, path in enumerate(layouts, 1):
    out.append(f"| LX{index:03d} | layout | [fonte](../../{path}) | infraestrutura de navegação | configurações, reset e deep links nativos pendentes |")
out.extend(["", "Páginas HTML operacionais fora do Expo Router também constam do manifesto, incluindo painel, termos e caminhos de exclusão. O smoke do Expo Router não verifica essas páginas.", "",
            "## Janelas e páginas componentes", "",
            "| ID | Componente | Fonte | Estado e método | Evidência / lacuna |", "|---|---|---|---|---|"])
for identifier, name, reference in window_rows:
    path, _, line = reference.partition(":")
    content = source.get(path, "")
    declaration = re.compile(r"\b(?:function|const|class)\s+" + re.escape(name) + r"\b")
    match = declaration.search(content)
    actual = content.count("\n", 0, match.start()) + 1 if match else None
    result = f"declaração L{actual}" if actual else f"referência histórica L{line}, declaração não localizada pelo seletor"
    if identifier == "J042":
        gap = "[V07 falhou](evidence/jest-regressions.log) com histórico sem preço; controle sem histórico passou. CRUD e gestos pendentes."
    elif identifier == "J061":
        gap = "[V11 falhou](evidence/jest-regressions.log) em horário e vigência, por hook/regra; formulário e histórico nativo pendentes."
    elif identifier == "J057":
        gap = "Predicado V06 executado; elegibilidade, indisponibilidade, restore e compra sandbox bloqueados."
    elif identifier == "J050":
        gap = "V09 com nota sintética; scanner, parser de serviço e NFC-e isolada pendentes."
    else:
        gap = "Abertura condicional, filhos, CRUD, cancelamento, permissões, estados de erro e comportamento nativo conforme aplicável."
    out.append(f"| {identifier} | {name} | [fonte](../../{path}{f'#L{actual}' if actual else ''}) | código: {result} | {gap} |")

calls = []
for path, content in sorted(source.items()):
    if not path.startswith(("src/app/", "src/components/")):
        continue
    for match in re.finditer(r"<([A-Z][A-Za-z]*(?:Janela|Modal|Dialog)[A-Za-z]*|Janela[A-Za-z]*|Modal[A-Za-z]*|Dialog[A-Za-z]*|Portal|Sheet)\b([^\n]*)", content):
        tag, props = match.groups()
        line = content.count("\n", 0, match.start()) + 1
        mode = "primitiva" if tag in {"Janela", "Modal", "Portal", "Sheet", "Dialog"} else "histórica" if tag in known_windows else "candidata sem ID histórico"
        calls.append((path, line, tag, mode, props.strip().replace("\t", " ")[:220] or "—"))
(audit / "evidence/window-callsites.tsv").write_text("arquivo\tlinha\ttag\testado\tpropriedades_na_linha\n" + "".join("\t".join(map(str, row)) + "\n" for row in calls))
out.extend(["", "## Superfícies complementares", "",
            "O índice de ocorrências abaixo é uma busca por tags JSX. Uma ocorrência pode reutilizar janela já inventariada, representar um filho ou ser apenas infraestrutura. São candidatas à inspeção e interação, sem crédito automático de cobertura.", "",
            "| ID | Tag | Ocorrências | Revisão |", "|---|---|---:|---|"])
candidate = collections.Counter(tag for _, _, tag, status, _ in calls if status == "candidata sem ID histórico")
for index, (tag, count) in enumerate(sorted(candidate.items()), 1):
    status = "chrome da janela, infraestrutura" if tag == "BarraDaJanela" else "candidata; condições, filhos e permissões pendentes"
    out.append(f"| JX{index:03d} | `{tag}` | {count} | {status}; [pontos de entrada](evidence/window-callsites.tsv) |")
out.extend(["", "### Filhos, permissões e estados localizados", "",
            "| ID | Superfície | Evidência e escopo |", "|---|---|---|",
            "| JX007 | J042 → Repetir na lista | [Fonte](../../src/components/compras/Item.tsx#L103); tela condicional. Testar prazo livre, retorno, salvar e desfazer. |",
            "| JX008 | J042 → Seção do mercado | [Fonte](../../src/components/compras/Item.tsx#L137); mutação compartilhada. Testar segundo membro e autorização no banco de teste. |",
            "| JX009 | J042 → Anotar preço | [Fonte](../../src/components/compras/Item.tsx#L136); depende do item e histórico. V07 interrompe um dos pontos de entrada. Testar salvar preço, campo inválido e voltar. |",
            "| JX010 | Compras → scanner e permissão | [Ponto de entrada](../../src/app/(abas)/compras.tsx#L297); câmera nativa, negação, cancelamento e scanner web pendentes. |",
            "| JX011 | J061 → vigência e regras semanais | [Componente](../../src/components/tarefas/JanelaRemedio.tsx); V11 cobre regra, formulário, permissão de notificação, histórico e persistência pendentes. |",
            "", "A busca por tags não enumera todos os estados internos, diálogos com outros nomes ou prompts do sistema.", "",
            "A cobertura permanece aberta para interação web fora da rolagem exercitada, evidência visual recursiva, todas as variantes e acessibilidade nativa, e autorização com banco isolado.", ""])
(audit / "COVERAGE-RESULTS.md").write_text("\n".join(out))
