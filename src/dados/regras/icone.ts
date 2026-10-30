/* Os ícones do app (Seu perfil › Aparência › Ícone do app). O Preto é o ícone padrão (app.json, id null); os outros são os do plugin
   expo-alternate-app-icons no app.json, desenhados por lojas/icones.py com o H da marca (nada dentro do H). O id é o nome nativo
   do ícone e tem que ser igual ao "name" do app.json. plus: no Grátis, com os planos ligados, abre o convite do Plus. */
export type IconeApp = { id: string | null; nome: string; plus: boolean };

export const ICONES_APP: IconeApp[] = [
  { id: null, nome: 'Preto', plus: false },
  { id: 'Branco', nome: 'Branco', plus: false },
  { id: 'Sol', nome: 'Sol', plus: true },
  { id: 'Noite', nome: 'Noite', plus: true },
  { id: 'Indigo', nome: 'Índigo', plus: true },
  { id: 'Magenta', nome: 'Magenta', plus: true },
  { id: 'Ameixa', nome: 'Ameixa', plus: true },
  { id: 'Laranja', nome: 'Laranja', plus: true },
];

export const FRASE_ICONE = 'Os ícones coloridos ficam no Homya Plus. O Preto e o Branco são de todo mundo.';

/* o ícone que está no celular: o nativo devolve o nome (ou null no padrão); um nome que não é mais da lista conta como o Preto */
export const iconeDe = (nome: string | null | undefined): IconeApp => ICONES_APP.find(i => i.id === (nome ?? null)) ?? ICONES_APP[0];

/* o Grátis troca para os livres; o que já está no celular continua valendo (quem saiu do Plus não perde o ícone, só não troca para outro colorido) */
export const podeUsarIcone = (i: IconeApp, gratis: boolean) => !i.plus || !gratis;
