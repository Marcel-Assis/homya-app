/* Os ícones do app (Seu perfil › Aparência › Ícone do app). O H preto é o ícone padrão (app.json, id null); os outros são os do plugin
   expo-alternate-app-icons no app.json, desenhados por lojas/icones.py com o H da marca (nada dentro do H). O id é o nome nativo
   do ícone e tem que ser igual ao "name" do app.json. plus: no Grátis, com os planos ligados, abre o convite do Plus. */
export type IconeApp = { id: string | null; nome: string; plus: boolean };

/* Identidade Suave (Gus 01/11): o Preto continua o padrão; os coloridos seguem as cores de destaque (PALETAS), lisos, no branco
   quente com o brilho do alto (Suave) e no azul-escuro (Noite). Os ids antigos (Sol, Magenta, Ameixa, Laranja) saíram e contam como o Preto */
const DESTAQUES: [string, string][] = [['Indigo', 'Índigo'], ['Verde', 'Verde'], ['Rosa', 'Rosa'], ['Azul', 'Azul'], ['Violeta', 'Violeta'], ['Grafite', 'Grafite']];
/* O H no preto é o padrão (Gus 07/12/2026, DEC-M-055: voltou depois de um dia com o "homya." escrito). O "homya." escrito (desenhos em
   lojas/icones_homya.js) fica para escolher: o ponto verde e o fundo branco são de todo mundo; o ponto azul, âmbar e ametista é do Plus.
   O HPreto (o mesmo H no preto, de quando o padrão era o "homya.") sai da grade e segue na lista só para quem já usa um não perder */
export const ICONES_APP: IconeApp[] = [
  { id: null, nome: 'H preto', plus: false },
  { id: 'HomyaVerde', nome: 'Ponto verde', plus: false },
  { id: 'HomyaAzul', nome: 'Ponto azul', plus: true },
  { id: 'HomyaAmbar', nome: 'Ponto âmbar', plus: true },
  { id: 'HomyaAmetista', nome: 'Ponto ametista', plus: true },
  { id: 'HomyaBranco', nome: 'Fundo branco', plus: false },
  { id: 'HPreto', nome: 'H preto', plus: false },
  { id: 'Branco', nome: 'H branco', plus: false },
  ...DESTAQUES.map(([id, nome]) => ({ id: `Suave${id}`, nome: `${nome} claro`, plus: true })),
  ...DESTAQUES.map(([id, nome]) => ({ id, nome, plus: true })),
  { id: 'Noite', nome: 'Noite', plus: true },
  { id: 'NoiteAzul', nome: 'Noite azul', plus: true },
  { id: 'NoiteVioleta', nome: 'Noite violeta', plus: true },
  /* a Mya (Gus 10/12/2026): só o Seixo, um em cada cor da casa; ficam no Plus, como os coloridos */
  { id: 'MyaVerde', nome: 'Mya verde', plus: true },
  { id: 'MyaAzul', nome: 'Mya azul', plus: true },
  { id: 'MyaAmbar', nome: 'Mya âmbar', plus: true },
  { id: 'MyaAmetista', nome: 'Mya ametista', plus: true },
];

/* "Sua Mya" no ícone: o celular só troca para ícones prontos no build, então vale o Seixo na cor do brilho da Mya da pessoa
   (a cor da casa quando ela segue a casa; uma cor que ainda não tem ícone cai no verde). Forma, olhos, lugar do brilho e enfeite
   não entram no ícone (cada mistura seria mais um ícone pronto). Prints: redesenho/etapa2/24b-mya-icone-seixo.jpg */
const ICONE_DA_COR: Record<string, string> = { verde: 'MyaVerde', azul: 'MyaAzul', ambar: 'MyaAmbar', ametista: 'MyaAmetista' };
export const iconeDaMya = (corDaMya: string, corDaCasa: string): IconeApp => {
  const id = ICONE_DA_COR[corDaMya === 'casa' ? corDaCasa : corDaMya] ?? 'MyaVerde';
  return ICONES_APP.find(i => i.id === id)!;
};
export const ehIconeDaMya = (id: string | null) => !!id && id.startsWith('Mya');

/* na grade, só os da Seda: o H (no preto, o padrão, e no branco) e o "homya." escrito; os coloridos do Suave saíram da escolha
   (Gus, 04/12/2026) e seguem no app.json só para quem já usa um não perder o ícone */
const DA_SEDA: (string | null)[] = [null, 'Branco', 'HomyaVerde', 'HomyaAzul', 'HomyaAmbar', 'HomyaAmetista', 'HomyaBranco'];
export const ICONES_A_ESCOLHER = DA_SEDA.map(id => ICONES_APP.find(i => i.id === id)!);

export const FRASE_ICONE = 'A Mya e o ponto azul, âmbar e ametista ficam no Homya Plus. Os outros são de todo mundo.';

/* o ícone que está no celular: o nativo devolve o nome (ou null no padrão); um nome que não é mais da lista conta como o H preto */
export const iconeDe = (nome: string | null | undefined): IconeApp => ICONES_APP.find(i => i.id === (nome ?? null)) ?? ICONES_APP[0];

/* o Grátis troca para os livres; o que já está no celular continua valendo (quem saiu do Plus não perde o ícone, só não troca para outro colorido) */
export const podeUsarIcone = (i: IconeApp, gratis: boolean) => !i.plus || !gratis;
