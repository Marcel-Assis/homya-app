/* Saldo informado agora, não a renda do mês. O calendário mensal continua independente. */
import { deYmd, mesChave, somarDias, somarMeses } from '@/lib/datas';
import { aPagarDoMes, atrasadas, centavos, gastoNoCartao, mesDinheiro, semBolsosCriados, type DadosDinheiro } from './dinheiro';
import { deixada, vencimento } from './hoje';
import { diaDaParte, variavel, type Fonte } from './renda';
import { carroDe, itensDo, proximaVez, valorDoItem } from './carro';
import type { Movimento } from './mesFlexivel';

const chave = (dia: string) => mesChave(deYmd(dia));

export function movimentosPessoais(dados: DadosDinheiro, eu: string, fontes: Fonte[], hoje: string, fim: string) {
  const d = semBolsosCriados(dados);
  const vista = d.membros.length > 1 ? 'eu' : 'tudo';
  const movs: Movimento[] = [];
  let semValor = 0,
    estimativa = false;
  // Uma renda no primeiro dia útil pode ser antecipada para a sexta do mês anterior.
  for (let k = chave(hoje); k <= somarMeses(chave(fim), 1); k = somarMeses(k, 1)) {
    for (const f of fontes) {
      if (variavel(f)) continue;
      for (const p of f.partes) {
        const dia = diaDaParte(f, p, k);
        if (dia > hoje && dia <= fim && p.v > 0) movs.push({ dia, nome: f.nome, v: p.v });
      }
    }
  }
  const conta = (dia: string, nome: string, valor: number, faltaValor?: boolean, est?: boolean) => {
    if (dia > fim) return;
    if (faltaValor) semValor++;
    if (valor <= 0) return;
    if (est) estimativa = true;
    movs.push({ dia: dia < hoje ? hoje : dia, nome: dia < hoje ? nome + ' (atrasada)' : nome, v: -valor });
  };
  for (const x of atrasadas(d, hoje, eu, vista)) conta(x.venc, x.c.title, x.falta, x.a.nada, x.a.est);
  for (let k = chave(hoje); k <= fim; k = somarMeses(k, 1)) {
    const m = mesDinheiro(d, k, eu, hoje, false, vista);
    for (const x of aPagarDoMes(d, m, eu, hoje)) {
      if (!deixada(x.p)) conta(vencimento(x.c, k), x.c.title, x.falta, x.a.nada, x.a.est);
    }
  }
  // A próxima manutenção já conhecida pode vencer depois da virada do mês.
  const carro = carroDe(d.carros);
  if (carro && (vista === 'tudo' || carro.private)) {
    for (const item of itensDo(carro, d.itensCarro)) {
      const vence = proximaVez(item, carro, d.abastecimentos, d.itensCarro, hoje)?.vence;
      if (vence) conta(vence, item.title, valorDoItem(item), !valorDoItem(item), true);
    }
  }
  for (const g of d.gastos) {
    if (g.user_id === eu && g.day > hoje && g.day <= fim && !gastoNoCartao(g, dados.contas)) conta(g.day, g.title, Number(g.amount));
  }
  return { movs, semValor, estimativa };
}

type MesPrevisto = { mes: string; saldo: number; itens: Movimento[] };

export function preverSaldo(hoje: string, fim: string, inicial: number, movimentos: Movimento[]) {
  let saldo = centavos(inicial),
    menor = saldo,
    diaMenor = hoje,
    entradas = 0,
    gastos = 0;
  const meses: MesPrevisto[] = [];
  const dias: { dia: string; saldo: number; minimo: number }[] = [];
  // Se ambos caem no mesmo dia, teste primeiro se o saldo cobre os vencimentos.
  const itens = movimentos.filter((x) => x.dia >= hoje && x.dia <= fim).sort((a, b) => a.dia.localeCompare(b.dia) || a.v - b.v);
  let i = 0;
  for (let dia = hoje; dia <= fim; dia = somarDias(dia, 1)) {
    const mes = chave(dia);
    if (meses[meses.length - 1]?.mes !== mes) meses.push({ mes, saldo, itens: [] });
    const grupo = meses[meses.length - 1];
    let minimo = saldo;
    while (i < itens.length && itens[i].dia === dia) {
      const x = itens[i++];
      grupo.itens.push(x);
      if (x.v > 0) entradas = centavos(entradas + x.v);
      else gastos = centavos(gastos - x.v);
      saldo = centavos(saldo + x.v);
      minimo = Math.min(minimo, saldo);
    }
    if (minimo < menor) {
      menor = minimo;
      diaMenor = dia;
    }
    grupo.saldo = saldo;
    dias.push({ dia, saldo, minimo });
  }
  return { saldo, menor, diaMenor, entradas, gastos, resultado: centavos(entradas - gastos), meses, dias };
}
