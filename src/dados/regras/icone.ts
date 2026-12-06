/* Os ícones do app (Seu perfil › Aparência › Ícone do app). O Preto é o ícone padrão (app.json, id null); os outros são os do plugin
   expo-alternate-app-icons no app.json, desenhados por lojas/icones.py com o H da marca (nada dentro do H). O id é o nome nativo
   do ícone e tem que ser igual ao "name" do app.json. plus: no Grátis, com os planos ligados, abre o convite do Plus. */
export type IconeApp = { id: string | null; nome: string; plus: boolean };

/* Identidade Suave (Gus 01/11): o Preto continua o padrão; os coloridos seguem as cores de destaque (PALETAS), lisos, no branco
   quente com o brilho do alto (Suave) e no azul-escuro (Noite). Os ids antigos (Sol, Magenta, Ameixa, Laranja) saíram e contam como o Preto */
const DESTAQUES: [string, string][] = [['Indigo', 'Índigo'], ['Verde', 'Verde'], ['Rosa', 'Rosa'], ['Azul', 'Azul'], ['Violeta', 'Violeta'], ['Grafite', 'Grafite']];
/* O "homya." escrito (Gus 06/12/2026, desenhos em lojas/icones_homya.js): o padrão é o branco no preto com o ponto verde; o ponto nas
   outras cores da casa é do Plus; o fundo branco e o H (o ícone de antes) no preto e no branco são de todo mundo */
export const ICONES_APP: IconeApp[] = [
  { id: null, nome: 'Preto', plus: false },
  { id: 'HomyaAzul', nome: 'Ponto azul', plus: true },
  { id: 'HomyaAmbar', nome: 'Ponto âmbar', plus: true },
  { id: 'HomyaAmetista', nome: 'Ponto ametista', plus: true },
  { id: 'HomyaBranco', nome: 'Branco', plus: false },
  { id: 'HPreto', nome: 'H preto', plus: false },
  { id: 'Branco', nome: 'H branco', plus: false },
  ...DESTAQUES.map(([id, nome]) => ({ id: `Suave${id}`, nome: `${nome} claro`, plus: true })),
  ...DESTAQUES.map(([id, nome]) => ({ id, nome, plus: true })),
  { id: 'Noite', nome: 'Noite', plus: true },
  { id: 'NoiteAzul', nome: 'Noite azul', plus: true },
  { id: 'NoiteVioleta', nome: 'Noite violeta', plus: true },
];

/* na grade, só os da Seda (o "homya." e o H); os coloridos do Suave saíram da escolha (Gus, 04/12/2026) e seguem no app.json só para
   quem já usa um não perder o ícone */
const DA_SEDA = [null, 'HomyaAzul', 'HomyaAmbar', 'HomyaAmetista', 'HomyaBranco', 'HPreto', 'Branco'];
export const ICONES_A_ESCOLHER = ICONES_APP.filter(i => DA_SEDA.includes(i.id));

export const FRASE_ICONE = 'O ponto nas cores da casa fica no Homya Plus. O Preto, o Branco e o H são de todo mundo.';

/* o ícone que está no celular: o nativo devolve o nome (ou null no padrão); um nome que não é mais da lista conta como o Preto */
export const iconeDe = (nome: string | null | undefined): IconeApp => ICONES_APP.find(i => i.id === (nome ?? null)) ?? ICONES_APP[0];

/* o Grátis troca para os livres; o que já está no celular continua valendo (quem saiu do Plus não perde o ícone, só não troca para outro colorido) */
export const podeUsarIcone = (i: IconeApp, gratis: boolean) => !i.plus || !gratis;
