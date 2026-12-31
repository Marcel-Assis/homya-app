/* As frases do campo da Mya (ui/CampoMya.tsx): "Mya, " + o exemplo, um de cada vez. O campo mora só nas abas (DEC-M-255); nas páginas
   de dentro ele saiu, e a Mya fica a um toque no menu de baixo. Escreva o exemplo como a pessoa falaria, curto e em linguagem simples. */

/** O exemplo como chamado: "Mya, " e o pedido (a 1ª letra minúscula, menos numa sigla como "TV"). */
export function chamandoAMya(exemplo: string): string {
  const t = exemplo.trim();
  if (!t) return 'Mya';
  const minuscula = t.length > 1 && t[1] === t[1].toUpperCase() && /[A-Z]/.test(t[1]) ? t : t[0].toLowerCase() + t.slice(1);
  return `Mya, ${minuscula}`;
}

/* as frases do campo: as da aba chamando a Mya, só as que cabem numa linha no celular estreito (o resto fica para o chat);
   sem nenhuma curta, ficam todas (cortadas com …) para o campo nunca ficar vazio */
export const CABE_NO_CAMPO = 30;
export function frasesDoCampo(sugestoes: string[]): string[] {
  const todas = sugestoes.length ? sugestoes.map(chamandoAMya) : ['Mya, o que eu faço agora?'];
  const curtas = todas.filter(f => f.length <= CABE_NO_CAMPO);
  return curtas.length ? curtas : todas;
}
