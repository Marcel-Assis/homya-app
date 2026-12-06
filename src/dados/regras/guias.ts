/* As regras do guia de uso das abas da Seda (components/previas/GuiasSeda.tsx), sem tela: quem já usava o app e as chaves.
   Quem criou a conta antes da Seda chegar (04/12/2026) já conhecia o app: vê uma vez a novidade "O Homya mudou de cara", e os guias
   das abas só pelo ? do alto. Quem chegou depois vê o guia de cada aba na primeira visita. */
export const INICIO_DA_SEDA = '2026-12-05';
export const jaUsava = (criadaEm: string | null | undefined) => !!criadaEm && criadaEm < INICIO_DA_SEDA;

/* as chaves ficam na conta (perfil.guias, até 20 letras minúsculas: CHAVE_DICA) */
export const CHAVES_DOS_GUIAS = { hoje: 'gshoje', eu: 'gseu', casa: 'gscasa', compras: 'gscompras', dinheiro: 'gsdin', mudou: 'gsmudou' } as const;
