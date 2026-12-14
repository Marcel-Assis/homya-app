/* O campo da Mya no alto das 5 abas (Gus 13/12/2026, DEC-M-171, prints em project-files/mya-no-topo): uma linha fina logo abaixo do
   título, que rola junto com a tela. Mostra só as sugestões da aba ou da página, uma de cada vez, como quem chama: "Mya, o que falta
   hoje?" (Gus 13/12/2026). Sem convite fixo (Gus 14/12/2026, DEC-M-177: "tire a frase 'Em que a Mya te ajuda hoje?' do campo, deixe
   somente as sugestões baseadas nos dados atuais de cada seção"); cada aba monta as dela com o que a casa já tem. À esquerda, a estrelinha da IA (ícone do Lucide, no mesmo traço dos outros); a Mya em si não se repete aqui, porque já fica no
   alto, ao lado do troféu, e abre a área dela. O toque no campo abre o chat pronto para escrever; o microfone (quando o aparelho
   transcreve a fala e a aba passa aoFalar) abre o chat já ouvindo.
   O campo que anota (Gus aprovou os prints em 14/12/2026, DEC-M-189): com `anotar`, o campo é de escrever ali mesmo. A primeira frase
   parada é o exemplo de anotar da aba ("Anotar: leite, arroz…", com o + no lugar da estrelinha); escrevendo, a linha de baixo diz o
   que o Enter faz ("Põe 3 itens na lista · sem a Mya" ou "Pergunta à Mya"); o que falta para gravar fica embaixo, no tom do erro.
   Quem escreve no campo e quem lê a frase moram em components/CampoDoAlto.tsx e regras/campoDoAlto.ts. */

import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowUp, Check, Mic, Plus, Sparkle } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, TROCA_DA_SUGESTAO_MS } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { LETRA_DO_CAMPO, tam } from '@/tema/escala';
import { falaDisponivel } from '@/dados/fala';
import { chamandoAMya } from '@/dados/regras/myaDasPaginas';
import type { LeituraDoCampo } from '@/dados/regras/campoDoAlto';
import { useMenosMovimento } from './Movimento';
import { EntradaDeTexto } from './Teclado';
import { aoDigitar } from './rolagem';
import type { CampoRef } from './Campo';

/* a altura do campo: uma linha, com folga para o toque de 44 px */
export const ALTURA_DO_CAMPO_MYA = 48;

/* o que a aba passa para o campo anotar (useCampoDoAlto) */
export type AnotarNoCampo = { exemplo: string | null; ler: (t: string) => LeituraDoCampo; enviar: (t: string) => void };

export function CampoMya({ sugestoes, aoTocar, aoFalar, anotar }: { sugestoes: string[]; aoTocar: () => void; aoFalar?: () => void; anotar?: AnotarNoCampo }) {
  const { cores } = useSeda();
  const menos = useMenosMovimento();
  const [i, setI] = useState(0);
  const [fala] = useState(falaDisponivel);
  const [texto, setTexto] = useState('');
  const [foco, setFoco] = useState(false);
  const campo = useRef<CampoRef>(null);
  const daMya = sugestoes.length ? sugestoes.map(chamandoAMya) : ['Mya, o que eu faço agora?'];
  /* o exemplo de anotar vem primeiro: é o que diz que o campo também é de escrever */
  const frases = anotar?.exemplo ? [anotar.exemplo, ...daMya] : daMya;
  const n = frases.length;
  const escrevendo = foco || !!texto;
  useEffect(() => {
    if (menos || n < 2 || escrevendo) return;
    const t = setInterval(() => setI(x => (x + 1) % n), TROCA_DA_SUGESTAO_MS);
    return () => clearInterval(t);
  }, [menos, n, escrevendo]);
  /* saiu da tela com o foco no campo: o + e o menu voltam */
  useEffect(() => () => aoDigitar(false), []);
  const atual = frases[i % n];
  const ehAnotar = !!anotar?.exemplo && atual === anotar.exemplo;
  const tamIcone = tam(20);
  const Esquerda = ehAnotar && !escrevendo ? Plus : Sparkle;

  if (!anotar)
    return (
      <View style={[s.campo, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
        <Pressable
          onPress={aoTocar}
          accessibilityRole="search"
          accessibilityLabel={`Pedir à Mya. Exemplo: ${frases[0]}`}
          accessibilityHint="Abre a conversa com a Mya"
          style={s.toque}>
          <Sparkle color={cores['texto-suave']} size={tamIcone} strokeWidth={2} />
          <Text numberOfLines={1} style={[s.texto, { color: cores['texto-suave'] }]}>
            {atual}
          </Text>
        </Pressable>
        {aoFalar && fala ? (
          <Pressable onPress={aoFalar} accessibilityRole="button" accessibilityLabel="Falar com a Mya" hitSlop={4} style={s.mic}>
            <Mic color={cores['texto-suave']} size={tamIcone} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
    );

  const leitura = texto.trim() ? anotar.ler(texto) : null;
  const enviar = () => {
    if (!leitura || leitura.tipo === 'vazio' || (leitura.tipo === 'anotar' && leitura.falta)) return;
    anotar.enviar(texto);
    setTexto('');
    if (leitura.tipo === 'mya') campo.current?.blur();
  };
  const frase = !leitura || leitura.tipo === 'vazio' ? null : leitura.tipo === 'mya' ? leitura.frase : leitura.falta ?? leitura.frase;
  const falta = leitura?.tipo === 'anotar' && !!leitura.falta;
  return (
    <View>
      {/* o foco aparece na borda do campo inteiro, no tom do texto suave (3:1), como no Anotar item */}
      <View style={[s.campo, { backgroundColor: cores.superficie, borderColor: foco ? cores['texto-suave'] : cores.borda }]}>
        <View style={s.icone}>
          <Esquerda color={cores['texto-suave']} size={tamIcone} strokeWidth={2} />
        </View>
        <EntradaDeTexto
          ref={campo}
          semContorno
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={enviar}
          onFocus={() => (setFoco(true), aoDigitar(true))}
          onBlur={() => (setFoco(false), aoDigitar(false))}
          submitBehavior="submit"
          returnKeyType="send"
          placeholder={atual}
          placeholderTextColor={cores['texto-suave']}
          accessibilityLabel="Anotar ou pedir à Mya"
          accessibilityHint={`Exemplo: ${frases[0]}. O simples entra na hora; pergunta vai para a Mya`}
          style={[s.entrada, { color: cores.texto }]}
        />
        {texto.trim() ? (
          <Pressable
            onPress={enviar}
            disabled={falta}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={frase ?? 'Enviar'}
            style={({ pressed }) => [s.enviar, { backgroundColor: cores.acao }, (pressed || falta) && { opacity: 0.4 }]}>
            <ArrowUp color={cores['acao-texto']} size={tamIcone} strokeWidth={2} />
          </Pressable>
        ) : aoFalar && fala ? (
          <Pressable onPress={aoFalar} accessibilityRole="button" accessibilityLabel="Falar com a Mya" hitSlop={4} style={s.mic}>
            <Mic color={cores['texto-suave']} size={tamIcone} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
      {frase ? (
        <View style={s.saida} accessibilityLiveRegion="polite">
          {falta ? null : leitura?.tipo === 'mya' ? (
            <Sparkle color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
          ) : (
            <Check color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
          )}
          <Text style={[s.saidaTexto, { color: falta ? cores.erro : cores.texto }]} numberOfLines={2}>
            {frase}
            {leitura?.tipo === 'anotar' && !falta ? <Text style={{ color: cores['texto-suave'] }}> · sem a Mya</Text> : null}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  campo: { minHeight: ALTURA_DO_CAMPO_MYA, borderRadius: RAIO_SEDA.pilula, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingRight: ESPACO_SEDA[1] },
  toque: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingLeft: ESPACO_SEDA[4] },
  texto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.regular },
  icone: { paddingLeft: ESPACO_SEDA[4], paddingRight: ESPACO_SEDA[3] },
  entrada: { flex: 1, minWidth: 0, minHeight: 46, fontSize: LETRA_DO_CAMPO, fontFamily: FONTE.regular },
  mic: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  /* o círculo tem 40 px; o hitSlop de 4 leva o toque a 48 px (AGENTS.md: toque com pelo menos 44 px) */
  enviar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', margin: 2 },
  saida: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[3] },
  saidaTexto: { flex: 1, fontSize: tam(14), fontFamily: FONTE.media },
});
