/* Os ícones do app (Seu perfil › Aparência › Ícone do app). O Preto é o ícone padrão (app.json, id null); os outros são os do plugin
   expo-alternate-app-icons no app.json, desenhados por lojas/icones.py com o H da marca (nada dentro do H). O id é o nome nativo
   do ícone e tem que ser igual ao "name" do app.json. plus: no Grátis, com os planos ligados, abre o convite do Plus. */
export type IconeApp = { id: string | null; nome: string; plus: boolean };

/* Identidade Suave (Gus 01/11): o Preto continua o padrão; os coloridos seguem as cores de destaque (PALETAS), lisos, no branco
   quente com o brilho do alto (Suave) e no azul-escuro (Noite). Os ids antigos (Sol, Magenta, Ameixa, Laranja) saíram e contam como o Preto */
const DESTAQUES: [string, string][] = [['Indigo', 'Índigo'], ['Verde', 'Verde'], ['Rosa', 'Rosa'], ['Azul', 'Azul'], ['Violeta', 'Violeta'], ['Grafite', 'Grafite']];
export const ICONES_APP: IconeApp[] = [
  { id: null, nome: 'Preto', plus: false },
  { id: 'Branco', nome: 'Branco', plus: false },
  ...DESTAQUES.map(([id, nome]) => ({ id: `Suave${id}`, nome: `${nome} claro`, plus: true })),
  ...DESTAQUES.map(([id, nome]) => ({ id, nome, plus: true })),
  { id: 'Noite', nome: 'Noite', plus: true },
  { id: 'NoiteAzul', nome: 'Noite azul', plus: true },
  { id: 'NoiteVioleta', nome: 'Noite violeta', plus: true },
];

/* na grade, só o Preto e o Branco (Gus, 04/12/2026, limpeza da Homya Seda): os coloridos do Suave saem da escolha e voltam como os
   ícones nas 4 cores da casa, desenhados para a Seda. Seguem no app.json até o build que trouxer os novos, para quem já usa um não perder */
export const ICONES_A_ESCOLHER = ICONES_APP.filter(i => !i.plus);

export const FRASE_ICONE = 'Os ícones coloridos ficam no Homya Plus. O Preto e o Branco são de todo mundo.';

/* o ícone que está no celular: o nativo devolve o nome (ou null no padrão); um nome que não é mais da lista conta como o Preto */
export const iconeDe = (nome: string | null | undefined): IconeApp => ICONES_APP.find(i => i.id === (nome ?? null)) ?? ICONES_APP[0];

/* o Grátis troca para os livres; o que já está no celular continua valendo (quem saiu do Plus não perde o ícone, só não troca para outro colorido) */
export const podeUsarIcone = (i: IconeApp, gratis: boolean) => !i.plus || !gratis;
