/* Homya Plus (a janela dos planos do PWA; no Eu, uma página): sempre no escuro, com a paleta da pessoa. No alto, o que muda; o período (Mensal ·
   Anual, com quanto economiza); um cartão só, o Homya Plus de quem assina, em todas as casas dela (Gus, 25/10); o que o Grátis tem; as perguntas. No celular, a assinatura é pela
   loja (src/dados/loja.ts): o preço vem da loja, o botão compra, e embaixo ficam Restaurar compras, Gerenciar assinatura e a
   frase da renovação, como a Apple e a Play pedem. Sem a loja (site, Expo Go), "Testar 7 dias grátis" só anota o interesse. */
import { useAnuncios } from '@/dados/anuncios';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Check, ChevronDown, Sparkles } from 'lucide-react-native';

import { Botao, Grupo, Icone, Janela, Segmentado, Texto, useAviso } from '@/components/ui';
import { abrirPrivacidade, abrirTermos } from '@/components/eu/Conta';
import { useDados } from '@/dados/dados';
import { lojaComprar, lojaDisponivel, lojaGerenciar, lojaPacotes, lojaRestaurar, type Pacote } from '@/dados/loja';
import { nivelDaLoja, pacoteDe, precoDaLoja, temTeste, type Periodo } from '@/dados/regras/loja';
import { usePerfil } from '@/dados/perfil';
import { medir } from '@/dados/uso';
import { portaDoPlus } from '@/dados/uso-regras';
import { economiaDoAnual, PLAN_FAQ, PLAN_GRATIS, PLAN_MONEY, PLAN_NAME, PLAN_COM_ANUNCIOS, PLAN_PITCH, PLAN_PLUS, PLAN_SEM_ANUNCIOS, PLAN_TRIAL, type Nivel } from '@/dados/regras/planos';
import { brl } from '@/lib/datas';

/* a janela, para quem bate numa trava (Ver com o Plus) e volta para onde estava */
export function JanelaPlanos({ aberta, motivo, aoFechar }: { aberta: boolean; motivo?: string; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Homya Plus" aoFechar={aoFechar} escuro>
      <Planos ativo={aberta} motivo={motivo} aoFim={aoFechar} />
    </Janela>
  );
}

/* o conteúdo, na janela e na página Seu perfil › Homya Plus (app/(abas)/eu/plus.tsx); aoFim sai depois de assinar */
export function Planos({ ativo = true, motivo, aoFim }: { ativo?: boolean; motivo?: string; aoFim: () => void }) {
  const aoFechar = aoFim;
  const { plano } = usePerfil();
  const { mostra: anuncios } = useAnuncios();
  const aviso = useAviso();
  const [per, setPer] = useState<Periodo>('mes');
  const [faq, setFaq] = useState<number | null>(null);
  const { recarregar } = useDados();
  const loja = lojaDisponivel();
  const [pacotes, setPacotes] = useState<Pacote[] | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  useEffect(() => {
    if (ativo && loja && !pacotes) lojaPacotes().then(setPacotes);
  }, [ativo, loja, pacotes]);
  /* para o painel (Marketing › Homya Plus): abriu, e por qual porta */
  useEffect(() => {
    if (ativo) medir('planos', { k: portaDoPlus(motivo) });
  }, [ativo]); // eslint-disable-line react-hooks/exhaustive-deps
  /* o servidor grava o plano quando a loja confirma; relê logo e mais uma vez, para o aviso chegar */
  const pronto = (n: Nivel) => {
    recarregar(['perfil']);
    setTimeout(() => recarregar(['perfil']), 4000);
    if (n !== 'free') {
      aoFechar();
      aviso(`Pronto, você está no ${PLAN_NAME[n]}.`);
    }
  };
  const testar = async () => {
    const t = 'plus';
    medir('plan_want', { v: t, per });
    const p = pacoteDe(pacotes, per);
    if (!loja || !p) {
      aoFechar();
      aviso(loja ? 'A assinatura ainda não abriu na loja. Tente de novo mais tarde.' : `Anotamos que você quer o ${PLAN_NAME[t]}. Avisamos quando a assinatura abrir no app.`);
      return;
    }
    setEnviando(t);
    const r = await lojaComprar(p);
    setEnviando(null);
    if (r.ok) pronto(nivelDaLoja(r.ativos));
    else if (r.erro) aviso(r.erro);
  };
  const restaurar = async () => {
    setEnviando('restaurar');
    const r = await lojaRestaurar();
    setEnviando(null);
    if (!r.ok) return aviso(r.erro || 'Não deu para falar com a loja.');
    const n = nivelDaLoja(r.ativos);
    n === 'free' ? aviso('Não achamos assinatura nesta conta da loja.') : pronto(n);
  };
  return (
    <>
      <View className="mb-6 items-center gap-2 pt-2">
        <Icone icone={Sparkles} tamanho={32} cor="destaque" />
        <Texto estilo="tituloGrande" className="text-center font-leve">
          O seu Plus, em todas as suas casas
        </Texto>
        <Texto tom="suave" className="text-center">
          {motivo || (plano === 'free' ? `Você está no ${PLAN_NAME.free}. Teste ${PLAN_TRIAL} dias grátis e cancele quando quiser.` : `Você está no ${PLAN_NAME[plano]}.`)}
        </Texto>
      </View>

      <Segmentado
        rotulo="Período"
        opcoes={[
          ['mes', 'Mensal'],
          ['ano', `Anual · ${brl(PLAN_MONEY.plus.ano / 12)}/mês`],
        ]}
        valor={per}
        aoMudar={setPer}
      />

      <View className="mb-6 mt-4 gap-3">
        {(() => {
          const v = PLAN_MONEY.plus[per],
            atual = plano === 'plus',
            p = pacoteDe(pacotes, per),
            /* sem a loja, o teste da tabela; com ela, só se o produto tem os dias grátis */
            teste = !loja || !p || temTeste(p);
          return (
            <View className="rounded-lg border border-primary bg-card p-4">
              <View className="flex-row items-baseline justify-between">
                <Texto estilo="titulo">{PLAN_NAME.plus}</Texto>
                <Texto estilo="botao">{`${precoDaLoja(p, brl(v))}/${per === 'ano' ? 'ano' : 'mês'}`}</Texto>
              </View>
              {per === 'ano' ? (
                <Texto estilo="detalhe" className="text-right font-forte">
                  {`Só ${brl(v / 12)} por mês`}
                </Texto>
              ) : null}
              <Texto estilo="detalhe" tom="suave" className="mb-3">
                {per === 'ano' ? `${PLAN_PITCH} · −${economiaDoAnual()}% no ano` : PLAN_PITCH}
              </Texto>
              {(anuncios ? [PLAN_SEM_ANUNCIOS, ...PLAN_PLUS] : PLAN_PLUS).map(x => (
                <View key={x} className="flex-row items-center gap-2 py-1">
                  <Icone icone={Check} tamanho={16} cor="success" />
                  <Texto estilo="detalhe" className="flex-1">
                    {x}
                  </Texto>
                </View>
              ))}
              {atual ? (
                <Texto estilo="detalhe" tom="feito" className="mt-3 text-center">
                  Você já tem o Plus
                </Texto>
              ) : (
                <Botao
                  className="mt-3"
                  titulo={teste ? `Testar ${PLAN_TRIAL} dias grátis` : 'Assinar o Homya Plus'}
                  enviando={enviando === 'plus'}
                  disabled={!!enviando}
                  onPress={testar}
                />
              )}
            </View>
          );
        })()}
      </View>

      {loja ? (
        <View className="mb-6 gap-1">
          <Texto estilo="detalhe" tom="suave" className="mb-2 text-center">
            {`A assinatura renova sozinha ao fim de cada período, pelo preço da loja, e é cobrada na sua conta da ${Platform.OS === 'ios' ? 'Apple' : 'Google Play'} depois dos ${PLAN_TRIAL} dias grátis. Cancele na loja até 24 horas antes da renovação.`}
          </Texto>
          <Botao titulo="Restaurar compras" tipo="texto" pequeno enviando={enviando === 'restaurar'} disabled={!!enviando} onPress={restaurar} />
          {plano !== 'free' ? <Botao titulo="Gerenciar assinatura" tipo="texto" pequeno onPress={lojaGerenciar} /> : null}
          <View className="flex-row justify-center gap-4">
            <Botao titulo="Termos" tipo="texto" pequeno onPress={abrirTermos} />
            <Botao titulo="Privacidade" tipo="texto" pequeno onPress={abrirPrivacidade} />
          </View>
        </View>
      ) : null}

      <Grupo rotulo="No Grátis" nota="Nada some: no limite, você só não cria mais.">
        <View className="px-4 py-2">
          {(anuncios ? [...PLAN_GRATIS, PLAN_COM_ANUNCIOS] : PLAN_GRATIS).map(x => (
            <Texto key={x} estilo="detalhe" tom="suave" className="py-1">
              {x}
            </Texto>
          ))}
        </View>
      </Grupo>

      <Grupo rotulo="Perguntas">
        {PLAN_FAQ.map(([q, r], i) => (
          <Pressable
            key={q}
            accessibilityRole="button"
            accessibilityState={{ expanded: faq === i }}
            onPress={() => setFaq(faq === i ? null : i)}
            className="min-h-toque px-4 py-3 active:bg-accent">
            <View className="flex-row items-center gap-2">
              <Texto className="flex-1">{q}</Texto>
              <View style={{ transform: [{ rotate: faq === i ? '180deg' : '0deg' }] }}>
                <Icone icone={ChevronDown} tamanho={18} cor="muted-foreground" />
              </View>
            </View>
            {faq === i ? (
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                {r}
              </Texto>
            ) : null}
          </Pressable>
        ))}
      </Grupo>
    </>
  );
}
