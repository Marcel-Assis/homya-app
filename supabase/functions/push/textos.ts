// Os textos dos avisos, num tom amigável (Gus aprovou em 12/12/2026, print notificacoes-mya/3-avisos-mais-amigaveis.png, DEC-M-107):
// o título já diz o que aconteceu e o texto fala como gente; curto, claro, sem emoji e sem termo técnico.
// Sem Deno nem rede: testado em __tests__/push-textos.test.ts. O index.ts decide quando e para quem; aqui só o que se lê.

export type Texto = { title: string; body: string };

export const limpo = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
/** "19:00" → "19h"; "19:30" → "19h30" */
export const hora = (t: unknown) => {
  const [h, m] = limpo(t).slice(0, 5).split(":");
  return !h ? "" : `${Number(h)}h${m && m !== "00" ? m : ""}`;
};
/** "A", "A e B", "A, B e C", "A, B, C e mais 2" */
export const lista = (xs: string[], max = 3) => {
  const v = xs.map(limpo).filter(Boolean);
  if (v.length <= 1) return v[0] ?? "";
  if (v.length <= max) return `${v.slice(0, -1).join(", ")} e ${v.at(-1)}`;
  return `${v.slice(0, max).join(", ")} e mais ${v.length - max}`;
};
/** o primeiro nome, para o "Bom dia, Ana" (vazio sem nome) */
export const primeiroNome = (n: unknown) => limpo(n).split(" ")[0].slice(0, 20);
export const bomDia = (nome: unknown) => (primeiroNome(nome) ? `Bom dia, ${primeiroNome(nome)}` : "Bom dia");
const reais = (v: number) => "R$ " + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vezes = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** 8h: as tarefas do dia (as de antes primeiro) */
export function tarefasDoDia(nome: unknown, titulos: string[], deAntes: number): Texto {
  const antes = deAntes === 0 ? "" : deAntes === 1 ? " Uma ficou de antes." : ` ${deAntes} ficaram de antes.`;
  return { title: bomDia(nome), body: `Hoje tem ${lista(titulos)}.${antes}` };
}

/** o resumo da manhã (quem ligou): "Seu dia: 3 tarefas (1 de antes), 1 conta vence hoje e amanhã é dia de mercado." */
export function resumoDaManha(nome: unknown, partes: string[]): Texto {
  return { title: bomDia(nome), body: `Seu dia: ${lista(partes, 9)}.` };
}

/** o horário da tarefa (na hora ou o aviso antes, em minutos que faltam) */
export function horarioDaTarefa(titulo: string, quando: "" | "amanhã" | string, at: string, faltam: number, porque?: string | null): Texto {
  const dia = quando ? `${quando} às` : "às";
  const corpo = faltam <= 5 ? "Chegou a hora. Toque quando terminar." : faltam < 60 ? `Daqui a ${faltam} minutos.` : "Para você já se planejar.";
  return { title: `${limpo(titulo).slice(0, 60)}, ${dia} ${hora(at)}`, body: porque ? `${corpo} Lembra por quê: ${limpo(porque)}` : corpo };
}

/** 18h: o que é para hoje e não tem horário */
export function prazoDeHoje(titulos: string[]): Texto {
  return titulos.length === 1
    ? { title: "Ainda dá tempo", body: `${limpo(titulos[0])} é para hoje. Que tal antes do jantar?` }
    : { title: "Ainda dá tempo", body: `${titulos.length} tarefas são para hoje: ${lista(titulos, 2)}.` };
}

/** alguém passou uma tarefa para você ("para hoje", "para amanhã", "atrasada"...) */
export function tarefaParaVoce(quem: string, titulo: string, quando: string): Texto {
  return { title: `${quem} pediu uma ajuda`, body: `“${limpo(titulo)}” ficou com você${quando === "atrasada" ? ", e já está atrasada" : `, ${quando}`}.` };
}

/** o que a casa concluiu (o resumo de 15 em 15 min); pts = "" quando a pessoa não usa os pontos */
export function feitoPor(quem: string, titulos: string[], pts: string, suaVez = false): Texto {
  if (suaVez && titulos.length === 1) return { title: `${quem} fez ${limpo(titulos[0])}`, body: `Era a sua vez. Uma coisa a menos para você${pts}.` };
  return titulos.length === 1
    ? { title: `Feito por ${quem}`, body: `${limpo(titulos[0])}. Uma coisa a menos na casa${pts}.` }
    : { title: `Feito por ${quem}`, body: `${titulos.length} tarefas: ${lista(titulos)}${pts}.` };
}

/** contas que vencem hoje ou amanhã (valor já formatado, ou vazio) */
export function contaVencendo(contas: { titulo: string; hoje: boolean; valor: string }[]): Texto {
  if (contas.length === 1) {
    const c = contas[0];
    return { title: `${limpo(c.titulo)} vence ${c.hoje ? "hoje" : "amanhã"}`, body: `${c.valor ? `${c.valor}. ` : ""}Se já pagou, toque e a casa fica sabendo.` };
  }
  return { title: `${contas.length} contas vencem até amanhã`, body: `${lista(contas.map((c) => c.titulo))}. Toque para ver quem paga cada uma.` };
}

/** alguém pagou uma conta da casa; suaVez = a conta era de quem recebe o aviso (DEC-M-127: dizer por que importa) */
export function contaPaga(quem: string, titulo: string, valor: number, suaVez = false): Texto {
  const v = valor > 0 ? `${reais(valor)}. ` : "";
  return suaVez
    ? { title: `${quem} pagou ${limpo(titulo)}`, body: `${v}Era a sua vez: não precisa fazer nada.` }
    : { title: `${quem} pagou: ${limpo(titulo)}`, body: `${v}Uma conta a menos este mês.` };
}

/** alguém comprou o que você pôs na lista (DEC-M-127) */
export function comprouOSeu(quem: string, itens: string[]): Texto {
  return itens.length === 1
    ? { title: `${quem} comprou ${limpo(itens[0])}`, body: "O que você pôs na lista. Um item a menos." }
    : { title: `${quem} comprou o que você pôs na lista`, body: `${lista(itens, 4)}.` };
}

/** fechar o dia (DEC-M-128): só quando sobrou algo de hoje */
export function fecharODia(titulos: string[]): Texto {
  const n = titulos.length;
  return { title: "Fechar o dia?", body: n === 1 ? `Falta ${limpo(titulos[0])}. Marque o que fez, o resto vai para amanhã.` : `Faltam ${n} coisas: ${lista(titulos, 2)}. Leva uns segundos.` };
}

/** itens novos na lista de compras */
export function itensNaLista(quem: string, itens: string[]): Texto {
  return itens.length === 1
    ? { title: `${quem} pôs ${limpo(itens[0])} na lista`, body: "Se passar no mercado, já sabe." }
    : { title: `${quem} pôs ${itens.length} itens na lista`, body: `${lista(itens, 4)}. Se passar no mercado, já sabe.` };
}

/** dia (ou hora) do mercado */
export function diaDeMercado(itens: number, naHora = false): Texto {
  return { title: naHora ? "Hora do mercado" : "Hoje é dia de mercado", body: itens ? `A lista já tem ${vezes(itens, "item esperando", "itens esperando")}.` : "A lista está vazia. Que tal montar agora?" };
}

/** compra finalizada */
export function compraFeita(quem: string, itens: number, loja: string, total: number): Texto {
  const partes = [itens ? `${vezes(itens, "item", "itens")}${loja ? ` no ${limpo(loja).slice(0, 30)}` : ""}` : loja ? `No ${limpo(loja).slice(0, 30)}` : "", total > 0 ? reais(total) : ""].filter(Boolean);
  return { title: `${quem} fez as compras`, body: `${partes.length ? `${partes.join(", ")}. ` : ""}A lista já foi atualizada.` };
}

/** recado no mural */
export const recado = (quem: string, texto: string): Texto => ({ title: `Recado de ${quem}`, body: limpo(texto).slice(0, 200) });

/** compromisso: quando = "hoje às 15h", "amanhã às 9h", "20/12", "agora" */
export function compromisso(titulo: string, quando: string, lugar?: string | null): Texto {
  return { title: `${limpo(titulo).slice(0, 60)}, ${quando}`, body: lugar ? `Lugar: ${limpo(lugar)}.` : "Toque para ver os detalhes." };
}

/** documento da pasta da casa vencendo (dias que faltam) */
export function documentoVencendo(titulo: string, dias: number): Texto {
  const quando = dias <= 0 ? "vence hoje" : dias === 1 ? "vence amanhã" : `vence em ${dias} dias`;
  return { title: `${limpo(titulo).slice(0, 60)} ${quando}`, body: dias <= 7 ? "Vale resolver logo para não ficar sem." : "Dá tempo de renovar com calma." };
}

/** lembrete de água (já bebido e a meta, formatados) */
export function agua(bebeu: string, meta: string, porque?: string | null): Texto {
  return { title: "Um copo de água?", body: `Você já bebeu ${bebeu} de ${meta} hoje.${porque ? ` Lembra por quê: ${limpo(porque)}` : ""}` };
}

/** a sequência de dias: em risco hoje, com dias livres guardados, ou ontem ficou sem (faltam = tarefas para recuperar) */
export function sequencia(dias: number, jeito: { livres?: number; recuperar?: number } = {}): Texto {
  const title = `Seus ${dias} dias seguidos`;
  if (jeito.recuperar) return { title, body: `Ontem ficou sem tarefa. ${jeito.recuperar === 1 ? "Mais uma" : "Duas tarefas"} hoje e a sequência continua.` };
  if (jeito.livres) return { title, body: `Você tem ${jeito.livres === 1 ? "um dia livre guardado" : `${jeito.livres} dias livres guardados`}, mas uma tarefa hoje mantém a sequência sem gastar.` };
  return { title, body: "Uma tarefa rapidinha hoje e a sequência continua." };
}

/** quem sumiu do app (3, 7 ou 14 dias) */
export function sumiu(dias: number, tarefas: number): Texto {
  const title = dias === 7 ? "Faz uma semana" : dias === 14 ? "Faz duas semanas" : `Faz ${dias} dias`;
  return { title, body: tarefas ? `Tem ${vezes(tarefas, "tarefa esperando", "tarefas esperando")}. Uma rapidinha já ajuda.` : "Que tal planejar a semana? Leva um minuto." };
}

/** o resumo da semana da casa, domingo 19h (Gus 27/12/2026, DEC-M-247): o essencial que a página Resumo mostra (tarefas, contas pagas,
    idas ao mercado), em conversa com quem lê ("Vocês fizeram…", Gus: "conversando com o usuário em vez de termos técnicos"); o toque
    abre o Resumo. Semana vazia = sem aviso (null). Quem fez segue a regra do Resumo (quemFezNoPeriodo em src/dados/regras/resumo.ts):
    bem dividido ou quem puxou a fila. */
export type SemanaDaCasa = { tarefas: number; por: { nome: string; n: number }[]; atrasadas: number; contas: number; idas: number; sozinho: boolean };
export function resumoDaSemana(s: SemanaDaCasa): Texto | null {
  if (!s.tarefas && !s.contas && !s.idas) return null;
  const mercado = (n: number) => (n === 1 ? "1 vez" : `${n} vezes`);
  const extra: string[] = [];
  if (s.sozinho) {
    const feito = [s.tarefas ? `fez ${vezes(s.tarefas, "tarefa", "tarefas")}` : "", s.contas ? `pagou ${vezes(s.contas, "conta", "contas")}` : "", s.idas ? `foi ${mercado(s.idas)} ao mercado` : ""].filter(Boolean);
    if (s.tarefas && !s.atrasadas) extra.push("Nada ficou para trás.");
    return { title: "Como foi a sua semana", body: `Você ${lista(feito)}. ${extra.join(" ") || "Quer ver como foi?"}` };
  }
  const feito = [s.tarefas ? `fizeram ${vezes(s.tarefas, "tarefa", "tarefas")}` : "", s.contas ? `pagaram ${vezes(s.contas, "conta", "contas")}` : "", s.idas ? `foram ${mercado(s.idas)} ao mercado` : ""].filter(Boolean);
  if (s.tarefas) {
    const por = [...s.por].sort((a, b) => b.n - a.n), ativos = por.filter((p) => p.n > 0);
    const dif = por.length ? por[0].n - por[por.length - 1].n : 0;
    if (ativos.length >= 2 && dif <= Math.max(1, Math.round(s.tarefas * 0.2))) extra.push("Tudo bem dividido.");
    else if (ativos[0] && por.length >= 2) extra.push(`${ativos[0].nome} puxou a fila.`);
    if (!s.atrasadas) extra.push("Nada ficou para trás.");
  }
  return { title: "Como foi a semana de vocês", body: `Vocês ${lista(feito)}. ${extra.join(" ") || "Quer ver como foi?"}` };
}

/** votação: tirar uma tarefa ou mudar a meta (o que muda, já em palavras) */
export function votacao(quem: string, tarefa: string | null, mudanca: string): Texto {
  return { title: `${quem} quer sua opinião`, body: tarefa ? `Tirar “${limpo(tarefa)}” das tarefas da casa? Toque para responder.` : `Mudar para ${mudanca}? Toque para responder.` };
}

/* fazer um hábito junto (v224, DEC-M-121): o convite, o aceite e o "Dar força". Nunca um número da outra pessoa: só o nome do hábito */
export function duplaConvite(quem: string, habito: string): Texto {
  return { title: `${quem} te chamou para fazer junto`, body: `“${limpo(habito)}”: cada um faz a sua parte. Toque para ver.` };
}
export function duplaAceite(quem: string, habito: string): Texto {
  return { title: `${quem} topou fazer junto`, body: `“${limpo(habito)}” agora é de vocês dois.` };
}
export function duplaForca(quem: string, habito: string): Texto {
  return { title: `${quem} te deu força`, body: `Para “${limpo(habito)}” hoje. Bora?` };
}
