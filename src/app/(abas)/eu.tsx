/* Você (Gus, 22/12/2026, DEC-M-228: "no Homya tudo será compartilhado; no Nivo tudo será individual"; print 1-menu-voce). A aba
   Pessoal virou Você: o seu perfil, a sua parte na casa (as suas tarefas de hoje e quanto você pagou no mês), o "Seu lado pessoal"
   só para quem já tinha coisas só suas (hábitos, tarefas e anotações "Só eu", contas pessoais…: ficam guardadas, dá para baixar e
   vão para o Nivo), a linha que abre o Nivo e, embaixo, Sua Mya, Ajustes, Ajuda e Relatar. Hábitos, rotina, dupla, evolução e o
   resto do que era só da pessoa saíram da vista; nada foi apagado no banco. A versão antiga (Pessoal com hábitos) está no histórico do git. */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bug, CircleHelp, Download, ExternalLink, ListChecks, SlidersHorizontal, Wallet } from 'lucide-react-native';

import { CartaoVoce } from '@/components/eu/CartaoVoce';
import { JanelaFale } from '@/components/eu/Ajuda';
import { useBaixarDados } from '@/components/eu/Conta';
import { useAbrirCriar } from '@/components/CriarJanela';
import { CartaoVidro, DivisorSeda, LinhaSeda, MarcaIA, SecaoSeda } from '@/components/ui';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { useDados } from '@/dados/dados';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { useIALiberada } from '@/dados/homya2';
import { secaoDaAba } from '@/dados/regras/busca';
import { ehMinha, tarefasDeHoje } from '@/dados/regras/hoje';
import { quemPagouNoMes } from '@/dados/regras/resultadoPlus';
import { enderecoDoNivo, ladoPessoal, textoDoLadoPessoal, textoDoLevado } from '@/dados/regras/soCasa';
import { useSessao } from '@/dados/sessao';
import { abrirLink } from '@/lib/abrirLink';
import { brl, mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

type Linha = { k: string; icone?: typeof Bug; marca?: React.ReactNode; titulo: string; detalhe?: string; valor?: string; aoTocar: () => void };

export default function Voce() {
  const router = useRouter();
  const { casa, sessao } = useSessao();
  const { dados, dadosInteiros, eu } = useDados();
  const { cores } = useSeda();
  const abrirCriar = useAbrirCriar();
  const comIA = useIALiberada();
  const baixar = useBaixarDados();
  const [relatar, setRelatar] = useState(false);
  if (!casa) return null;

  /* a sua parte na casa: as suas tarefas de hoje e o que você pagou de contas e gastos da casa neste mês */
  const T = tarefasDeHoje(dados.tarefas, dados.conclusoes, eu ?? '', t => !!eu && ehMinha(t, eu, dados.membros));
  const tarefasDetalhe = T.atrasadas ? `${T.atrasadas} ${T.atrasadas === 1 ? 'atrasada' : 'atrasadas'}` : T.proxima ? `Próxima: ${T.proxima}` : T.total ? 'Tudo feito hoje' : 'Nada para hoje';
  const pagou = quemPagouNoMes(dados.pagamentos, dados.gastos, mesChave(), dados.contas).find(p => p.user_id === eu)?.v ?? 0;
  const pessoal = ladoPessoal(dadosInteiros, eu);
  const nivo = enderecoDoNivo(dados.perfil.flags);
  const levado = textoDoLevado(sessao?.user.user_metadata);

  const linhas = (L: Linha[]) => (
    <CartaoVidro>
      {L.map((l, i) => (
        <View key={l.k}>
          {i ? <DivisorSeda /> : null}
          <LinhaSeda icone={l.icone} marca={l.marca} titulo={l.titulo} detalhe={l.detalhe} valor={l.valor} tomValor="texto-suave" aoTocar={l.aoTocar} />
        </View>
      ))}
    </CartaoVidro>
  );

  return (
    <TelaSeda
      contexto={casa.name}
      titulo="Você"
      ia={{ sugestoes: ['O que é meu para fazer hoje?', 'Quanto eu já paguei este mês?'], aba: 'pessoal', dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push({ pathname: '/pedir', params: { de: 'eu' } })) : abrirCriar(secaoDaAba('eu'))), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push({ pathname: '/pedir', params: { de: 'eu' } })) : undefined }}>
      <View style={s.blocos}>
        <CartaoVoce />

        <SecaoSeda titulo="Sua parte na casa">
          {linhas([
            { k: 'tarefas', icone: ListChecks, titulo: 'Suas tarefas de hoje', detalhe: tarefasDetalhe, valor: T.total ? `${T.feitas} de ${T.total}` : undefined, aoTocar: () => router.push({ pathname: '/tarefas', params: { ver: String(Date.now()) } }) },
            { k: 'pagou', icone: Wallet, titulo: 'Você pagou este mês', detalhe: 'contas e gastos da casa', valor: brl(pagou), aoTocar: () => router.navigate('/financas') },
          ])}
        </SecaoSeda>

        {/* só para quem já tinha coisas só suas: ficam guardadas, a pessoa baixa e leva para o Nivo (Gus 22/12/2026, cartão 08:27Z) */}
        {pessoal.total ? (
          <SecaoSeda titulo="Seu lado pessoal">
            <CartaoVidro>
              <Text style={[s.texto, { color: cores.texto }]}>{textoDoLadoPessoal(pessoal)}</Text>
              <Text style={[s.nota, { color: cores['texto-suave'] }]}>
                {levado
                  ? `${levado}. Nada foi apagado daqui.`
                  : 'O Homya agora é só da casa. O que é só seu mora no Nivo, o app pessoal. Nada é apagado daqui.'}
              </Text>
              <DivisorSeda />
              {/* Gus 24/12/2026 (print nivo-marketing/aviso-no-homya): a porta para o Nivo dentro do próprio cartão */}
              <LinhaSeda icone={ExternalLink} titulo="Abrir o Nivo" detalhe={levado ? 'seu lado pessoal continua lá' : 'planos e hábitos só seus; leva tudo num toque'} aoTocar={() => void abrirLink(nivo)} />
              <DivisorSeda />
              <LinhaSeda icone={Download} titulo="Baixar o que é meu" detalhe="uma cópia em arquivo, para guardar" aoTocar={() => void baixar()} />
            </CartaoVidro>
          </SecaoSeda>
        ) : null}

        <SecaoSeda titulo="Mais">
          {linhas([
            { k: 'nivo', icone: ExternalLink, titulo: 'Abrir o Nivo', detalhe: 'o app para o que é só seu', aoTocar: () => void abrirLink(nivo) },
            ...(comIA ? [{ k: 'mya', marca: <MarcaIA tamanho={tam(20)} />, titulo: 'Sua Mya', detalhe: 'como ela está e a aparência', aoTocar: () => router.push('/eu/mya') }] : []),
            { k: 'ajustes', icone: SlidersHorizontal, titulo: 'Ajustes', detalhe: 'avisos, aparência, privacidade e conta', aoTocar: () => router.navigate('/voce') },
            { k: 'ajuda', icone: CircleHelp, titulo: 'Ajuda', aoTocar: () => router.push('/eu/ajuda') },
            { k: 'relatar', icone: Bug, titulo: 'Relatar um problema', aoTocar: () => setRelatar(true) },
          ])}
        </SecaoSeda>
      </View>
      <JanelaFale aberta={relatar} aoFechar={() => setRelatar(false)} problema onde="Você" />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  texto: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  nota: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[3] },
});
