/* A regra permanente do conector (Gus 14/12/2026, DEC-M-204): toda tabela que o app lê (TABELA_PARTES) tem um bloco do conector
   que a lê, ou está aqui embaixo com o motivo de ficar fora. Tabela nova no app sem bloco e sem motivo quebra este teste. */
import { TABELA_PARTES } from '@/dados/regras/leitura';

const fs = require('fs');
const path = require('path');
const PASTA: string = path.join(process.cwd(), 'supabase', 'functions', 'homya-mcp');
const codigo: string = (fs.readdirSync(PASTA) as string[])
  .filter(f => f.endsWith('.ts'))
  .map(f => fs.readFileSync(path.join(PASTA, f), 'utf8') as string)
  .join('\n');

/* fora do conector, com o motivo (o que não faz sentido pedir por conversa, ou o que vem junto de outro bloco) */
const FORA: Record<string, string> = {
  shop_lists: 'as abas das listas são da tela; as outras listas saem por ver_outras_listas (shopping_others)',
  shop_aisles: 'a seção do corredor é escolha da tela',
  shop_eans: 'código de barras, lido pela câmera',
  store_prices: 'preço por mercado vem junto das compras registradas (ver_precos)',
  house_contribs: 'a parte de cada um na casa sai junto da divisão (ver_divisao)',
  bill_shares: 'a parte de cada um da conta sai junto da divisão (ver_divisao, acertar)',
  car_items: 'manutenção do carro ainda pendente (carro.gastos no catálogo)',
  week_checks: 'marca interna do resumo da semana',
  semanas_ia: 'a semana com a Mya é feita pela própria Mya',
  nivo_hoje: 'o que é do Nivo, só da pessoa: a Mya e o conector não leem (DEC-M-241)',
  nivo_ligacao: 'a ligação do Hoje junto com o Nivo, só da pessoa (DEC-M-241)',
  house_weeks: 'meta da semana do jogo, fora de vista (DEC-M-033)',
  duo_missions: 'missões do jogo, fora de vista (DEC-M-033)',
  movie_people: 'quem viu o filme sai junto de ver_filmes',
  templates: 'modelos da tela de criar',
  perfil: 'não é tabela: a parte do perfil (ver_perfil lê o que importa)',
  day_closes: 'fechar_o_dia grava pela função close_day',
};

describe('cobertura do conector (DEC-M-204)', () => {
  test.each(Object.keys(TABELA_PARTES))('%s: um bloco do conector lê, ou está em FORA com o motivo', t => {
    const lida = new RegExp(`from\\(["']${t}["']\\)`).test(codigo);
    expect(lida || !!FORA[t]).toBe(true);
  });
  test('o que está em FORA ainda existe no app (a lista não guarda tabela velha)', () => {
    for (const t of Object.keys(FORA)) expect(Object.keys(TABELA_PARTES)).toContain(t);
  });
});
