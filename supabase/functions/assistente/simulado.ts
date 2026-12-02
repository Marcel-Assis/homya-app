// Homya 2.0 — intérprete local, sem IA e sem rede (F15). Entende só frases comuns em português e devolve a mesma intenção v1
// que a IA devolveria. Serve de adaptador "simulado" no servidor enquanto não há chave, e no app quando a IA está indisponível.
// O que não reconhece vira "nao_suportado": nunca inventa.
import type { Intencao, Pedido } from './contrato.ts';

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const NUM: Record<string, number> = { uma: 1, um: 1, duas: 2, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, meia: 0.5 };
const numero = (s: string) => (s in NUM ? NUM[s] : Number(s.replace(',', '.')));
const pad = (n: number) => String(n).padStart(2, '0');

export function interpretarLocal(texto: string, hoje: string, itensConhecidos: readonly { ref: string; titulo: string; origem: string }[] = []): Pedido {
  const t = semAcento(texto).slice(0, 500);
  const intencoes: Intencao[] = [];
  // Só resolver referências pelo título exato; ambiguidades ficam para a pessoa.
  const nome = (s: string) => semAcento(s).trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim();
  const porNome = (titulo: string, origem: string) => itensConhecidos.filter(i => i.origem === origem && nome(i.titulo) === nome(titulo));
  const pausar = t.match(/^(?:quero |preciso )?pausar (?:o |a )?(?:plano|programa|rotina)\s*(.*)$/);
  if (pausar) {
    const planos = pausar[1].trim() ? porNome(pausar[1], 'plano') : itensConhecidos.filter(i => i.origem === 'plano');
    return { versao: 1, intencoes: planos.length === 1 ? [{ tipo: 'pausar_plano', ref: planos[0].ref }] : [{ tipo: 'pergunta', texto: 'Qual plano ativo você quer pausar?' }] };
  }
  const comprado = t.match(/^comprei\s+(.+)$/);
  if (comprado) {
    const xs = porNome(comprado[1], 'compra');
    return { versao: 1, intencoes: xs.length === 1 ? [{ tipo: 'marcar_comprado', ref: xs[0].ref }] : [{ tipo: 'pergunta', texto: 'Qual item da lista de compras você comprou?' }] };
  }
  const dia: Extract<Intencao, { tipo: 'replanejar_dia' }> = { tipo: 'replanejar_dia', data: hoje };
  let replanejar = false;

  const sono = t.match(/dormi (?:so |apenas )?(\d+(?:[.,]\d)?|uma|duas|tres|quatro|cinco|seis) ?(?:h\b|horas?)/);
  if (sono && numero(sono[1]) >= 0 && numero(sono[1]) <= 24) { dia.sonoHoras = numero(sono[1]); replanejar = true; }
  if (/(nao vou conseguir|nao consigo fazer|sem condicoes|estou (muito )?mal|to (muito )?mal)/.test(t)) { dia.semCondicoes = true; replanejar = true; }
  if (/(cansad|exaust|sem energia)/.test(t)) { dia.energia = 'baixa'; replanejar = true; }

  const hora = t.match(/(?:as|a partir das|para as) (\d{1,2})(?:[:h](\d{2}))?\s*(?:h|horas)?/);
  if (hora && /(resolver|compromisso|imprevisto|reuniao|consulta|preciso|tenho que|vou ter)/.test(t)) {
    const h = Number(hora[1]), m = Number(hora[2] ?? 0);
    const dur = t.match(/(?:por|durante|leva|demora) (?:umas? |cerca de )?(\d+(?:[.,]\d)?|uma|duas|tres|meia) ?(hora|horas|h\b|min|minutos)/);
    let min = 60;
    if (dur) min = /min/.test(dur[2]) ? numero(dur[1]) : Math.round(numero(dur[1]) * 60);
    if (h <= 23 && m <= 59 && min >= 5) { dia.imprevistos = [{ inicio: `${pad(h)}:${pad(m)}`, duracaoMin: Math.min(min, 960), titulo: 'Compromisso' }]; replanejar = true; }
  }
  if (replanejar) intencoes.push(dia);

  const compra = t.match(/(?:preciso comprar|comprar|acabou o|acabou a|falta) ([a-z0-9 ,]+?)(?:\.|$| e depois| para )/);
  if (compra && !/comprei/.test(t)) {
    const itens = compra[1].split(/,| e /).map(s => s.trim()).filter(s => s.length > 1 && s.length <= 80).slice(0, 20);
    if (itens.length) intencoes.push({ tipo: 'adicionar_compra', itens: itens.map(nome => ({ nome })) });
  }
  if (!intencoes.length) intencoes.push({ tipo: 'nao_suportado', motivo: 'Sem a IA, entendo só pedidos simples: imprevisto com horário, pouco sono, "hoje não consigo" e compras.' });
  return { versao: 1, intencoes: intencoes.slice(0, 5) };
}


/** Caminho econômico deliberadamente estreito. Só evita a IA se a frase inteira
 * foi reconhecida como operação inequívoca; não descarta um segundo pedido. */
export function pedidoSemIA(texto: string, hoje: string, itens: readonly { ref: string; titulo: string; origem: string }[]): Pedido | null {
  const t = semAcento(texto).trim();
  if (!/^(?:comprei\s+.+|(?:quero |preciso )?pausar (?:o |a )?(?:plano|programa|rotina)\s*.*)$/.test(t)) return null;
  // "pausar plano" sem nome é ambíguo se a lista de planos foi truncada ou indisponível.
  if (/^(?:quero |preciso )?pausar (?:o |a )?(?:plano|programa|rotina)[.!?\s]*$/.test(t)) return null;
  const p = interpretarLocal(texto, hoje, itens);
  return p.intencoes.length === 1 && ['marcar_comprado','pausar_plano'].includes(p.intencoes[0].tipo) ? p : null;
}
