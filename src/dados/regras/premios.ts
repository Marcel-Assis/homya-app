/* O vídeo premiado (Gus, 01/11: "coloca como premiação assistir vídeos de anúncio, pro usuário ganhar personalização de perfil e
   de casa"; "a premiação dos presentes por pontos ficaria só no Plus e pro usuário conseguir encher a barrinha do presente só
   assistindo vídeo"). A pessoa escolhe assistir; nunca abre sozinho e nunca dá pontos (os pontos são da casa e da liga):
   - Seu perfil › Bordas, a surpresa do dia: no Plus, a barra enche com o uso do app, como antes (os pontos da surpresa); no
     Grátis, só com vídeos (VIDEOS_DA_SURPRESA por dia abrem a surpresa; uma por dia, como no Plus);
   - Editar casa › Borda: a surpresa da casa, que enche com os vídeos dos moradores (um por pessoa por dia) e dá uma borda da
     casa que só sai ali (MOLDURAS_DO_VIDEO). As bordas da liga, do pódio e da harmonia continuam só pelo jogo.
   No Plus não há anúncio: o mesmo toque vale sem o vídeo. Dependente não vê anúncio, então não tem o botão. */

export const VIDEOS_DA_CASA = 3;
export const VIDEOS_DA_SURPRESA = 3;

/* a surpresa do dia no Grátis: o que a frase embaixo da barra diz */
export function fraseDaSurpresaDoVideo(feitos: number, abriuHoje: boolean): string {
  if (abriuHoje) return 'Você já abriu a de hoje. Amanhã a barra começa de novo.';
  if (feitos >= VIDEOS_DA_SURPRESA) return 'Pronta para abrir.';
  const f = VIDEOS_DA_SURPRESA - feitos;
  return `${f === 1 ? 'Falta 1 vídeo curto' : `Faltam ${f} vídeos curtos`} para abrir. No Plus, a barra enche só de usar o app.`;
}

/* as bordas da casa que só saem na surpresa da casa, em ordem (a próxima é a primeira que a casa ainda não tem) */
export const MOLDURAS_DO_VIDEO: [string, string][] = [
  ['vd1', 'Bolhas'],
  ['vd2', 'Maré'],
  ['vd3', 'Neblina'],
  ['vd4', 'Pétala'],
  ['vd5', 'Brisa'],
  ['vd6', 'Vitral'],
  ['vd7', 'Órbita'],
  ['vd8', 'Constelação'],
];

/* como a surpresa enche para esta pessoa: com vídeos (Grátis, no celular), com o uso (Plus) ou não há vídeo (null: a web e o
   dependente seguem com a barra do uso, até a regra do banco mudar) */
export type ModoDoPremio = 'video' | 'plus' | null;
export function modoDoPremio(o: { plano: 'free' | 'plus'; flag: boolean; web: boolean; dependente: boolean }): ModoDoPremio {
  if (!o.flag || o.dependente) return null;
  if (o.plano === 'plus') return 'plus';
  return o.web ? null : 'video';
}

/* a surpresa da casa: quantos vídeos já entraram nesta rodada, se você já viu o seu hoje e quantas bordas ainda saem */
export type SurpresaDaCasa = { feitos: number; euHoje: boolean; restam: number };
export function fraseDaSurpresaDaCasa(s: SurpresaDaCasa, modo: ModoDoPremio): string {
  if (!s.restam) return 'A casa já tem todas as bordas da surpresa.';
  const falta = VIDEOS_DA_CASA - s.feitos;
  if (s.euHoje) return `Você já somou a sua parte de hoje. ${falta === 1 ? 'Falta 1 vídeo' : `Faltam ${falta} vídeos`} de qualquer morador.`;
  return modo === 'plus'
    ? 'No Plus, a sua parte do dia entra sem vídeo. Com 3, a casa ganha uma borda que só sai aqui.'
    : 'Cada morador pode ver um vídeo por dia. Com 3, a casa ganha uma borda que só sai aqui.';
}
