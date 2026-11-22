/* Análises de Dinheiro, sem tela (js/bills.js do PWA: as Análises do mês e o período Ano). Mês: para onde foi o dinheiro
   (por tipo, os 5 maiores e Outros), o que já saiu até hoje contra o mesmo dia do mês passado, os últimos 6 meses e quem
   pagou quanto. Ano: o que saiu em cada mês, a média, o que sobrou e para onde foi no ano. Os números são os do Mês
   (totalDoMes) só com o que já saiu (soReal: sem a conta a pagar nem o mercado previsto, Gus 22/11), e o Guardar fica fora. */
import { deYmd, diasNoMes, mesChave, somarMeses } from '@/lib/datas';
import { carroDe, itensDo } from './carro';
import { centavos, contasDoMes, ehDividida, gastoNoCartao, idasDaVista, pagamentoDe, paga, totalDoMes, type DadosDinheiro, type Vista } from './dinheiro';
import { vencimento } from './hoje';

/* porcentagens que somam exatamente 100, com dec casas (pcts) */
export function porcentagens(vals: number[], dec = 1) {
  const t = vals.reduce((a, b) => a + b, 0), f = 10 ** dec;
  if (!t) return vals.map(() => 0);
  const raw = vals.map(v => (v / t) * 100 * f), base = raw.map(Math.floor);
  let falta = 100 * f - base.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => [r - base[i], i] as const)
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (falta > 0) (base[i]++, falta--);
    });
  return base.map(v => v / f);
}

/* os 5 tipos que mais levaram e o resto em Outros, com a porcentagem de cada. O que não tem tipo já é "Outros": entra no mesmo
   Outros do fim, para o nome não aparecer duas vezes (Gus 22/11) */
export type Fatia = { tipo: string; v: number; pct: number; antes?: number };
export function fatias(tipos: Record<string, number>, antes?: Record<string, number>): Fatia[] {
  const l = Object.entries(tipos)
    .filter(([c, v]) => v > 0 && c !== 'Outros')
    .sort((a, b) => b[1] - a[1]);
  const top = l.slice(0, 5), resto = l.slice(5);
  if ((tipos.Outros || 0) > 0) resto.push(['Outros', tipos.Outros]);
  const out: Fatia[] = top.map(([tipo, v]) => ({ tipo, v: centavos(v), pct: 0, antes: antes ? antes[tipo] || 0 : undefined }));
  if (resto.length)
    out.push({ tipo: 'Outros', v: centavos(resto.reduce((s, [, v]) => s + v, 0)), pct: 0, antes: antes ? resto.reduce((s, [c]) => s + (antes[c] || 0), 0) : undefined });
  const pc = porcentagens(out.map(x => x.v));
  out.forEach((x, i) => (x.pct = pc[i]));
  return out;
}

/* o mesmo dia no mês anterior (no fim de um mês mais curto, o último dia dele) */
export const mesmoDiaAntes = (k: string, hoje: string) => {
  const pk = somarMeses(k, -1);
  return pk.slice(0, 8) + String(Math.min(deYmd(hoje).getDate(), diasNoMes(pk))).padStart(2, '0');
};

/* o que já saiu no mês até o dia "ate", sem previsão e sem o Guardar, na visão aberta (spentUpTo) */
export function saiuAte(d: DadosDinheiro, k: string, ate: string, eu: string, vista: Vista) {
  const dentro = (x: string | null | undefined) => !!x && String(x).slice(0, 10) <= ate, fim = somarMeses(k, 1);
  let v = 0;
  for (const c of contasDoMes(d.contas, k, d.pagamentos, vista)) {
    if (c.category === 'Guardar') continue;
    if (ehDividida(c)) {
      d.partes.forEach(x => x.bill_id === c.id && x.month === k && dentro(x.paid_on) && (v += Number(x.amount)));
      continue;
    }
    const p = pagamentoDe(c, k, d.pagamentos);
    if (paga(p) && dentro(p!.paid_on || vencimento(c, k))) v += Number(p!.amount);
  }
  d.gastos
    .filter(x => x.day.slice(0, 7) === k.slice(0, 7) && (!x.private || x.user_id === eu) && (vista === 'casa' ? !x.private : vista === 'eu' ? x.user_id === eu : true))
    .forEach(x => !gastoNoCartao(x, d.contas) && dentro(x.day) && (v += Number(x.amount)));
  idasDaVista(d, vista, eu).forEach(p => p.purchased_on >= k && p.purchased_on < fim && dentro(p.purchased_on) && (v += Number(p.total || 0)));
  const c = carroDe(d.carros);
  if (c && (vista === 'tudo' || (vista === 'eu') === !!c.private)) {
    d.abastecimentos.forEach(l => l.car_id === c.id && l.on_day >= k && l.on_day < fim && dentro(l.on_day) && (v += Number(l.amount)));
    itensDo(c, d.itensCarro).forEach(it => (it.hist ?? []).forEach(h => h.d >= k && h.d < fim && dentro(h.d) && (v += Number(h.v) || 0)));
  }
  return centavos(v);
}

/* o mês nas Análises: o que já saiu por tipo (com o mês anterior, nos meses que passaram), a comparação e os últimos 6 meses.
   Nada de previsão aqui (Gus 22/11): a previsão mora na Sobra de Dinheiro */
export function analiseDoMes(d: DadosDinheiro, k: string, eu: string, hoje: string, vista: Vista) {
  const T = totalDoMes(d, k, eu, hoje, vista, true), agora = mesChave(deYmd(hoje)), atual = k === agora;
  const A = totalDoMes(d, somarMeses(k, -1), eu, hoje, vista, true);
  const partes = fatias(T.tipos, atual ? undefined : A.tipos); // no mês atual, o mês inteiro de antes contra o começo deste não diz nada
  const total = centavos(partes.reduce((s, x) => s + x.v, 0));
  const ate = atual ? { agora: saiuAte(d, k, hoje, eu, vista), antes: saiuAte(d, somarMeses(k, -1), mesmoDiaAntes(k, hoje), eu, vista), dia: mesmoDiaAntes(k, hoje) } : null;
  const seis = Array.from({ length: 6 }, (_, i) => somarMeses(k, i - 5)).map(x => {
    const t = x === k ? T : totalDoMes(d, x, eu, hoje, vista, true);
    return { k: x, saiu: t.saiu, est: t.est, contas: centavos(t.M.contas - t.M.guardado), gastos: t.M.gastos, mercado: t.mercado, carro: t.M.carro, parteCasa: t.M.parteCasa?.v ?? 0 };
  });
  // da renda: o que saiu da casa (sem o guardado) sobre a renda
  const daRenda = T.M.renda ? ((T.saiuCasa - T.M.guardar) / T.M.renda) * 100 : null;
  return { T, partes, total, ate, antes: atual ? null : A.saiu, seis, daRenda };
}

/* quem pagou quanto no mês (o "Por pessoa"), com o que falta de cada um nas contas que têm "quem paga" */
export function porPessoa(d: DadosDinheiro, k: string, eu: string, hoje: string, vista: Vista, M = totalDoMes(d, k, eu, hoje, vista).M) {
  const agora = mesChave(deYmd(hoje)), pc = porcentagens(d.membros.map(m => M.por[m.user_id] || 0));
  const falta: Record<string, { v: number; n: number }> = {};
  if (k <= agora)
    M.lista.forEach((c, i) => {
      const quem = !paga(M.pgs[i]) && !M.vals[i].nada && c.assigned_to && !c.private && d.membros.some(m => m.user_id === c.assigned_to) ? c.assigned_to : null;
      if (quem) {
        const o = (falta[quem] ||= { v: 0, n: 0 });
        o.v = centavos(o.v + M.vals[i].v);
        o.n++;
      }
    });
  return d.membros.map((m, i) => ({ u: m.user_id, v: M.por[m.user_id] || 0, pct: pc[i], falta: falta[m.user_id] ?? null }));
}

/* o ano (billYearHtml): cada mês até agora com o que saiu e, nos meses com conta paga ou renda do mês, o que sobrou */
export function anoDinheiro(d: DadosDinheiro, Y: number, eu: string, hoje: string, vista: Vista, soReal = false) {
  const agora = mesChave(deYmd(hoje));
  const minha = d.rendas.find(r => r.user_id === eu);
  const linhas = Array.from({ length: 12 }, (_, i) => `${Y}-${String(i + 1).padStart(2, '0')}-01`).map(k => {
    if (k > agora) return { k, T: null, tem: false, sobra: null as number | null };
    const T = totalDoMes(d, k, eu, hoje, vista, soReal), M = T.M;
    const tem = T.saiu > 0 || M.guardado > 0 || M.xs.length > 0 || minha?.months?.[k] != null;
    const rendaOk = k === agora || M.pgs.some(Boolean) || minha?.months?.[k] != null; // só uma compra não diz quanto entrou
    return { k, T, tem, sobra: rendaOk ? centavos(M.renda - T.saiuCasa) : null };
  });
  const feitos = linhas.filter(r => r.tem) as { k: string; T: ReturnType<typeof totalDoMes>; tem: true; sobra: number | null }[];
  const primeiro = linhas.findIndex(r => r.tem), mostra = linhas.slice(Math.max(0, primeiro));
  const comRenda = feitos.some(r => r.sobra != null && r.T.M.renda > 0);
  const total = centavos(feitos.reduce((s, r) => s + r.T.saiu, 0)), media = centavos(total / (feitos.length || 1));
  const guardou = centavos(feitos.reduce((s, r) => s + r.T.M.guardado, 0));
  const sobrou = centavos(feitos.reduce((s, r) => s + (r.sobra || 0), 0)), nSobra = feitos.filter(r => r.sobra != null).length;
  // o mês atual só concorre a "mais caro" depois do dia 20: antes disso ele é quase todo previsão
  const caro = feitos.filter(r => r.k !== agora || deYmd(hoje).getDate() >= 20).reduce<(typeof feitos)[number] | null>((m, r) => (!m || r.T.saiu > m.T.saiu ? r : m), null);
  const tipos: Record<string, number> = {};
  feitos.forEach(r => Object.entries(r.T.tipos).forEach(([c, v]) => (tipos[c] = (tipos[c] || 0) + v)));
  // o que puxou o mês mais caro: o tipo que mais passou da própria média no ano
  const puxou =
    caro && feitos.length > 1
      ? Object.keys(caro.T.tipos)
          .map(c => [c, caro.T.tipos[c] - feitos.reduce((s, r) => s + (r.T.tipos[c] || 0), 0) / feitos.length] as const)
          .sort((a, b) => b[1] - a[1])[0] ?? null
      : null;
  return {
    linhas: mostra, feitos, total, media, guardou, sobrou, nSobra, comRenda, caro, puxou: puxou && puxou[1] >= 1 ? { tipo: puxou[0], v: centavos(puxou[1]) } : null,
    semDados: mostra.filter(r => r.T && !r.tem).length, partes: fatias(tipos),
  };
}
