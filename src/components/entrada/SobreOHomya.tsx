/* O que é o Homya, embaixo dos botões de entrar, só no site: quem chega sem conhecer entende o que o app faz antes de criar o cadastro.
   É também o que o Google confere para mostrar "Homya" na janela de login: o nome, para que serve, o uso dos dados do login e a
   privacidade, tudo à vista sem entrar. O mesmo texto está no <noscript> do public/index.html: mudou aqui, muda lá. */
import { StyleSheet, Text, View } from 'react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export const PARTES_DO_HOMYA: [CorSeda, string, string][] = [
  ['cat-servicos', 'Contas', 'O que vence, quanto é e quem paga. Quando alguém paga, a casa recebe um aviso.'],
  ['cat-limpeza', 'Tarefas', 'Quem faz o quê, e quando. O app reveza e lembra de quem é a vez.'],
  ['cat-compras', 'Compras', 'Uma lista só para todo mundo. O que um anota em casa, o outro vê no mercado.'],
  ['cat-casa', 'Dinheiro do mês', 'Quanto entra na casa, quanto já saiu e quanto ainda dá para gastar.'],
];
const LINKS: [string, string][] = [
  ['Política de privacidade', '/privacidade.html'],
  ['Termos de uso', '/termos.html'],
  ['Excluir minha conta', '/excluir-conta.html'],
  ['Homya no Google Play', 'https://play.google.com/store/apps/details?id=app.homya'],
];

/* link de verdade (<a href>): dá para abrir em outra aba, e quem confere o site encontra */
export function LinkDoSite({ titulo, href, cor }: { titulo: string; href: string; cor: string }) {
  return (
    <Text style={[s.link, { color: cor }]} accessibilityRole="link" {...({ href } as object)}>
      {titulo}
    </Text>
  );
}

export function SobreOHomya({ largo }: { largo: boolean }) {
  const { cores } = useSeda();
  const titulo = [s.titulo, { color: cores.texto }];
  const corpo = [s.corpo, { color: cores['texto-suave'] }];
  return (
    <View style={[s.tudo, largo && s.largo]}>
      <View style={[s.abre, largo && s.coluna]}>
        <Text style={[s.grande, { color: cores.texto }]} accessibilityRole="header">
          O que é o Homya
        </Text>
        <Text style={corpo}>
          O Homya é um aplicativo para quem mora junto organizar a casa. Cada pessoa entra com a sua conta, e todos veem as mesmas contas, tarefas e
          compras, no celular e no computador.
        </Text>
      </View>
      <View style={[s.partes, largo && s.partesLargo]}>
        {PARTES_DO_HOMYA.map(([cor, nome, texto]) => (
          <View key={nome} style={[s.parte, largo && s.parteLargo]}>
            <View style={[s.faixa, { backgroundColor: cores[cor] }]} />
            <View style={s.flex}>
              <Text style={titulo} accessibilityRole="header">
                {nome}
              </Text>
              <Text style={corpo}>{texto}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={[s.partes, largo && s.partesLargo]}>
        <View style={largo && s.parteLargo}>
          <Text style={titulo} accessibilityRole="header">
            Quanto custa
          </Text>
          <Text style={corpo}>
            O Homya é grátis. O Homya Plus, pago, tira os limites do Grátis e traz a Mya, a assistente que organiza a casa a partir de uma frase.
          </Text>
        </View>
        <View style={largo && s.parteLargo}>
          <Text style={titulo} accessibilityRole="header">
            Os dados do seu login
          </Text>
          <Text style={corpo}>
            Ao entrar com o Google ou a Apple, o Homya recebe o seu nome, o seu e-mail e a sua foto de perfil, se houver. Eles servem para criar a sua conta e
            reconhecer você quando voltar.
          </Text>
        </View>
      </View>
      <View style={[s.links, { borderTopColor: cores.linha }]}>
        {LINKS.map(([t, href]) => (
          <LinkDoSite key={href} titulo={t} href={href} cor={cores.texto} />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tudo: { gap: tam(40), paddingTop: tam(48), paddingBottom: tam(24) },
  largo: { width: '100%', maxWidth: 1040, alignSelf: 'center', paddingTop: tam(96), paddingBottom: tam(64), gap: tam(56) },
  abre: { gap: ESPACO_SEDA[3] },
  coluna: { maxWidth: 620 },
  grande: { fontFamily: FONTE.semi, fontSize: tam(30), lineHeight: tam(36), letterSpacing: -tam(0.8) },
  titulo: { fontFamily: FONTE.semi, fontSize: tam(20), lineHeight: tam(26) },
  corpo: { fontFamily: FONTE.regular, fontSize: tam(18), lineHeight: tam(26), marginTop: ESPACO_SEDA[1] },
  partes: { gap: ESPACO_SEDA[7] },
  partesLargo: { flexDirection: 'row', flexWrap: 'wrap', columnGap: tam(56), rowGap: tam(40) },
  parte: { flexDirection: 'row', gap: ESPACO_SEDA[4] },
  parteLargo: { flexBasis: '45%', flexGrow: 1 },
  faixa: { width: RAIO_SEDA.faixa, borderRadius: RAIO_SEDA.faixa },
  flex: { flex: 1 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: ESPACO_SEDA[7], borderTopWidth: 1, paddingTop: ESPACO_SEDA[3] },
  link: { fontFamily: FONTE.media, fontSize: tam(17), lineHeight: ESPACO_SEDA.toque, textDecorationLine: 'underline' },
});
