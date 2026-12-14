// Os campos da receita completa (v234) nos esquemas dos blocos: salvar_receita e mudar_receita (detalhes) e ver_receitas (filtros).
// Sem importar nada, para blocos.ts e modulos-receitas.ts usarem o mesmo sem se importarem um ao outro.
type Json = Record<string, unknown>;
const CATEGORIAS_MAX = 8; // o mesmo de receita-completa.ts
const TEXTO = (max: number, d: string) => ({ type: 'string', maxLength: max, description: d });
export const CAMPOS_DE_DETALHE: Json = {
  categorias: { type: 'array', items: { type: 'string', maxLength: 30 }, maxItems: CATEGORIAS_MAX, description: 'ex.: massa, sem glúten, rápida (a lista inteira)' },
  dificuldade: { type: 'string', enum: ['facil', 'media', 'dificil'] },
  preparo_minutos: { type: 'integer', minimum: 0, maximum: 1440 },
  cozimento_minutos: { type: 'integer', minimum: 0, maximum: 1440, description: 'no fogo ou no forno' },
  utensilios: { type: 'array', items: { type: 'string', maxLength: 40 }, maxItems: 15 },
  dicas: TEXTO(1500, 'dicas da receita'),
  erros_comuns: TEXTO(1500, 'o que costuma dar errado e como evitar'),
  notas: TEXTO(1500, 'notas da casa'),
  links: { type: 'array', items: { type: 'string', maxLength: 300, pattern: '^https://' }, maxItems: 5, description: 'links https (vídeo, site)' },
  foto: { type: 'string', maxLength: 500, pattern: '^https://', description: 'o link https de uma foto (o Homya não guarda arquivo)' },
  molho: { type: 'boolean', description: 'true: é um molho ou base que outras receitas usam' },
  proteina: { type: 'number', minimum: 0, maximum: 500, description: 'g por porção (escrito à mão; sem: o Homya conta pelos ingredientes)' },
  carboidrato: { type: 'number', minimum: 0, maximum: 500 },
  gordura: { type: 'number', minimum: 0, maximum: 500 },
};
export const FILTROS_RECEITAS: Json = {
  texto: { type: 'string', maxLength: 60, description: 'no nome ou no que vai' },
  categoria: { type: 'string', maxLength: 30 },
  favoritas: { type: 'boolean', description: 'true: só as suas favoritas' },
  molhos: { type: 'boolean', description: 'true: só molhos e bases' },
  ate_minutos: { type: 'integer', minimum: 1, maximum: 1440 },
  ate_kcal: { type: 'integer', minimum: 1, maximum: 5000, description: 'kcal da porção até' },
  dificuldade: { type: 'string', enum: ['facil', 'media', 'dificil'] },
};
