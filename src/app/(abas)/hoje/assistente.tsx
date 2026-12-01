/* Homya 2.0 — o Assistente (ADR 0005 e 0006), só para quem tem a flag. Três passos numa página só: contar o que aconteceu,
   revisar o que muda (cada mudança com a sua chave; nada se aplica sem o toque em Aplicar) e o resultado com o Desfazer e o
   retorno (resolveu / em parte / não). Sem a IA ou sem rede, o intérprete local entende as frases comuns (F15). */
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Brain, CalendarClock, Moon, ShoppingCart, BatteryLow } from 'lucide-react-native';

import { Atalhos, Botao, Campo, Capa, Divisoria, Fichas, Grupo, Linha, LinhaChave, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { JanelaLacuna } from '@/components/assistente/JanelaLacuna';
import { hojeStr } from '@/lib/datas';
import { chatGPTLocalDisponivel } from '@/dados/regras/assistente/chatgptLocal';
import { fatosValidos } from '@/dados/regras/assistente/dia';
import { useSessao } from '@/dados/sessao';
import { metricasConsumo, type ConsumoMes } from '@/dados/regras/assistente/consumo';
import { darRetorno, lerConsumoIA, lerMemoria, useAssistente, type Entendido, type Fato, type Resultado } from '@/dados/assistente';

const EXEMPLOS = [
  { icone: CalendarClock, titulo: 'Imprevisto', texto: 'Tenho que resolver uma coisa às 14h, leva umas 2 horas' },
  { icone: Moon, titulo: 'Dormi pouco', texto: 'Dormi só 4 horas' },
  { icone: BatteryLow, titulo: 'Hoje não dá', texto: 'Hoje não vou conseguir fazer tudo' },
  { icone: ShoppingCart, titulo: 'Comprar', texto: 'Preciso comprar leite e pão' },
];
const MAX = 500;

export default function PaginaAssistente() {
  const { sessao } = useSessao();
  return <AssistenteDaConta key={sessao?.user.id ?? 'sem-conta'} />;
}
function AssistenteDaConta() {
  const router = useRouter();
  const aviso = useAviso();
  const { liberado, entender, aplicar } = useAssistente();
  const [texto, setTexto] = useState('');
  const [lacunaAberta, setLacunaAberta] = useState(false);
  const [codigoChatGPT, setCodigoChatGPT] = useState('');
  const [erroChatGPT, setErroChatGPT] = useState('');
  const chatLocal = chatGPTLocalDisponivel();
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [e, setE] = useState<Entendido | null>(null);
  const [fora, setFora] = useState<Set<string>>(new Set()); // operações que a pessoa desligou
  const [res, setRes] = useState<Resultado | null>(null);
  const [retorno, setRetorno] = useState<'resolveu' | 'em_parte' | 'nao' | null>(null);
  const { sessao } = useSessao();
  const conta = sessao?.user.id;
  const contaAtual = useRef(conta);
  contaAtual.current = conta;
  const [consumo, setConsumo] = useState<{ conta: string; dados: ConsumoMes | null } | null>(null);
  const [consumoAberto, setConsumoAberto] = useState(false);
  const [consumoOcupado, setConsumoOcupado] = useState(false);
  const carregarConsumo = async () => {
    if (!conta) return;
    setConsumoAberto(true);
    setConsumoOcupado(true);
    try {
      const dados = await lerConsumoIA();
      if (contaAtual.current === conta) setConsumo({ conta, dados });
    } finally { if (contaAtual.current === conta) setConsumoOcupado(false); }
  };
  useEffect(() => { setConsumo(null); setConsumoAberto(false); setConsumoOcupado(false); }, [conta]);
  const [memoria, setMemoria] = useState<Fato[]>([]); // o que a pessoa guardou ajuda a entender o pedido; sem rede, segue sem
  useEffect(() => {
    if (liberado) void lerMemoria().then(m => setMemoria(m ? fatosValidos(m, hojeStr()) : []));
  }, [liberado]);

  if (!liberado)
    return (
      <Tela titulo="Assistente" voltar={['Hoje', '/']} aba="index">
        <Vazio icone={Brain} titulo="Ainda não liberado" texto="O assistente está em teste e ainda não está ligado na sua conta." botao={{ titulo: 'Voltar para o Hoje', aoTocar: () => router.navigate('/') }} />
      </Tela>
    );

  const recomecar = () => { setE(null); setRes(null); setRetorno(null); setFora(new Set()); setTexto(''); };
  const enviar = async (usarIA: boolean, usarChatGPT = false) => {
    const t = texto.trim();
    if (ocupado) return;
    if (!t) { setErro('Conte o que aconteceu ou o que você precisa.'); return; }
    setErro(''); setOcupado(true);
    try {
      setErroChatGPT('');
      setE(await entender(t, memoria, usarIA, usarChatGPT ? codigoChatGPT.trim() : undefined));
      setFora(new Set());
    } catch {
      if (usarChatGPT) setErroChatGPT('O ChatGPT não confirmou a proposta. Confira a ponte, o pareamento e os limites do seu plano. Nenhum outro fornecedor foi acionado.');
      else setErro('Não foi possível entender o pedido. Tente novamente.');
    } finally { setOcupado(false); }
  };
  const confirmar = async () => {
    if (!e) return;
    setOcupado(true);
    try {
      const r = await aplicar(e, e.revisao.operacoes.filter(o => !fora.has(o.id)).map(o => o.id));
      setRes(r);
      // Desfazer é explícito no resultado: operações privadas exigem confirmação assíncrona.
    } finally { setOcupado(false); }
  };
  const responder = (v: 'resolveu' | 'em_parte' | 'nao') => {
    if (!e || retorno) return;
    setRetorno(v);
    darRetorno(e.execucao, v);
  };

  // 3. o resultado
  if (e && res)
    return (
      <Tela titulo="Assistente" voltar={['Hoje', '/']} aba="index">
        <Capa rotulo="Feito" className="mb-6">
          <Texto estilo="titulo">{res.aplicadas ? (res.aplicadas === 1 ? 'Uma mudança aplicada' : `${res.aplicadas} mudanças aplicadas`) : res.falhas.length ? 'Não há mudanças confirmadas' : 'Nada foi mudado'}</Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-1">Confira as mudanças nas telas correspondentes do Homya.</Texto>
        </Capa>
        {res.falhas.length ? (
          <Grupo rotulo="Não deu certo" className="mb-6">
            {res.falhas.map((f, k) => <Linha key={k} titulo={f} />)}
          </Grupo>
        ) : null}
        {res.desfazer ? <Botao titulo="Desfazer tudo" tipo="contorno" className="mb-6" enviando={ocupado} onPress={async () => {
          if (!res.desfazer || ocupado) return;
          setOcupado(true);
          try {
            const erros = await res.desfazer();
            setRes({ ...res, aplicadas: erros.length ? res.aplicadas : 0, falhas: [...res.falhas, ...erros], desfazer: null });
            aviso(erros.length ? 'Confira as mudanças que não puderam ser desfeitas.' : 'Desfazer solicitado; alterações locais voltaram.');
          } finally { setOcupado(false); }
        }} /> : null}
        {res.aplicadas || res.falhas.length ? (
          <View className="mb-6">
            <Divisoria titulo="Isso resolveu?" />
            <Fichas rotulo="Isso resolveu?" opcoes={[['resolveu', 'Resolveu'], ['em_parte', 'Em parte'], ['nao', 'Não']]} valor={retorno ?? undefined} aoTocar={responder} />
            {retorno ? <Texto estilo="detalhe" tom="suave" className="mt-2">Obrigado. Isso ajuda a melhorar as próximas sugestões.</Texto> : null}
          </View>
        ) : null}
        <Botao titulo="Contar outra coisa" tipo="suave" disabled={ocupado} onPress={recomecar} />
      </Tela>
    );

  // 2. a revisão
  if (e) {
    const { revisao: r } = e;
    const n = r.operacoes.filter(o => !fora.has(o.id)).length;
    const nada = !r.operacoes.length;
    return (
      <Tela titulo="Assistente" voltar={['Hoje', '/']} aba="index">
        <Capa rotulo="O que eu entendi" className="mb-6">
          <Texto estilo="corpo">{nada ? (r.orientacoes?.length ? 'Aqui estão os próximos passos que posso sugerir.' : 'Não encontrei nada para mudar.') : `Proponho ${r.operacoes.length === 1 ? 'uma mudança' : `${r.operacoes.length} mudanças`}. Desligue o que não quiser.`}</Texto>
          {e.fonte === 'chatgpt-local' ? <Texto estilo="detalhe" tom="suave" className="mt-1">Usando seu plano ChatGPT · não entra no consumo Gemini do Homya.</Texto> : e.fonte !== 'ia' ? <Texto estilo="detalhe" tom="suave" className="mt-1">{e.limite ? 'O orçamento não comporta outra chamada de IA. Usei apenas as regras locais.' : 'Entendido sem a IA, só pelas frases comuns.'}</Texto> : null}
        </Capa>
        {r.orientacoes?.map((o, k) => (
          <View key={k} className="mb-6 gap-3">
            <Capa rotulo="Entendendo o problema"><Texto estilo="corpo">{o.resumo}</Texto></Capa>
            {o.possibilidades.length ? <Grupo rotulo="Possibilidades a verificar">{o.possibilidades.map((p, j) => <Linha key={j} titulo={p} />)}</Grupo> : null}
            <Grupo rotulo="Próximos passos sugeridos">{o.proximosPassos.map((p, j) => <Linha key={j} titulo={p} />)}</Grupo>
            <Texto estilo="detalhe" tom="suave">Orientação da IA, sem pesquisa externa confirmada. Nenhuma ação foi executada.</Texto>
          </View>
        ))}
        {r.operacoes.length ? (
          <Grupo rotulo="O que muda" className="mb-6">
            {r.operacoes.map(o => (
              <LinhaChave key={o.id} titulo={o.frase} ligado={!fora.has(o.id)} aoMudar={v => setFora(s => { const x = new Set(s); if (v) { x.delete(o.id); } else { x.add(o.id); } return x; })} />
            ))}
          </Grupo>
        ) : null}
        {r.perguntas.length ? (
          <Grupo rotulo="Preciso saber" className="mb-6">{r.perguntas.map((p, k) => <Linha key={k} titulo={p} />)}</Grupo>
        ) : null}
        {r.observacoes.length ? (
          <Grupo rotulo="Para você saber" className="mb-6">{r.observacoes.map((p, k) => <Linha key={k} titulo={p} />)}</Grupo>
        ) : null}
        {r.naoSuportado.length ? (
          <Grupo rotulo="Isso eu não faço" className="mb-6">{r.naoSuportado.map((p, k) => <Linha key={k} titulo={p} />)}</Grupo>
        ) : null}
        <View className="gap-3">
          {nada ? null : <Botao titulo={n ? `Aplicar ${n === 1 ? 'a mudança' : `${n} mudanças`}` : 'Escolha ao menos uma'} disabled={!n} enviando={ocupado} onPress={() => void confirmar()} />}
          <Botao titulo={nada ? 'Contar de outro jeito' : 'Agora não'} tipo="suave" disabled={ocupado} onPress={recomecar} />
          <Botao titulo="Faltou uma funcionalidade?" tipo="suave" disabled={ocupado} onPress={() => setLacunaAberta(true)} />
        </View>
        <JanelaLacuna aberta={lacunaAberta} aoFechar={() => setLacunaAberta(false)} />
      </Tela>
    );
  }

  // 1. contar
  return (
    <Tela titulo="Assistente" voltar={['Hoje', '/']} aba="index" contexto="Seu dia mudou? Eu ajusto com você">
      <Atalhos rotulo="Exemplos" itens={EXEMPLOS.map(x => ({ icone: x.icone, titulo: x.titulo, aoTocar: () => { setTexto(x.texto); setErro(''); } }))} />
      <Campo
        rotulo="O que você precisa resolver?"
        value={texto}
        onChangeText={t => { setTexto(t.slice(0, MAX)); if (erro) setErro(''); }}
        multiline
        maxLength={MAX}
        erro={erro || null}
        dica="Ex.: dormi mal, surgiu um compromisso às 15h, preciso comprar arroz"
        className="mb-4"
      />
      {chatLocal ? <View className="gap-2 mb-6">
        <Divisoria titulo="Meu plano ChatGPT · teste local" />
        <Texto estilo="detalhe" tom="suave">A ponte local utiliza sua assinatura. Seu pedido, títulos do dia e memórias relevantes são enviados ao ChatGPT após seu toque. O código de pareamento não é a sua chave de API nem senha.</Texto>
        <Campo rotulo="Código da ponte local" value={codigoChatGPT} onChangeText={setCodigoChatGPT} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={64} erro={erroChatGPT || null} />
        <Botao titulo="Usar meu plano ChatGPT" disabled={!/^[0-9a-f]{64}$/.test(codigoChatGPT.trim()) || ocupado} onPress={() => void enviar(false, true)} />
      </View> : null}
      <Texto estilo="detalhe" tom="suave" className="mb-3">Ao usar Gemini, seu pedido, títulos dos itens do dia e memórias relevantes podem ser enviados ao Gemini. O Google pode reter conteúdo por período limitado para segurança. Evite dados sensíveis e informações de terceiros. Nada muda sem sua aprovação.</Texto>
      <Botao titulo="Usar Gemini" enviando={ocupado} onPress={() => void enviar(true)} />
      <Botao titulo="Continuar sem IA" tipo="suave" disabled={ocupado} onPress={() => void enviar(false)} className="mb-6" />
      <Texto estilo="detalhe" tom="suave">Sem IA, o texto é interpretado no aparelho e não consome o orçamento. O Homya não registra o texto do pedido.</Texto>
      <Grupo className="mt-6" junto>
        <Linha titulo="Consumo de inteligência artificial" aoTocar={() => void carregarConsumo()} />
        <Linha titulo="O que o assistente lembra" icone={Brain} aoTocar={() => router.navigate('/hoje/memoria')} />
      </Grupo>
      {consumoAberto ? <PainelConsumo consumo={consumo?.conta === conta ? consumo?.dados ?? null : null} ocupado={consumoOcupado} atualizar={() => void carregarConsumo()} fechar={() => setConsumoAberto(false)} /> : null}
    </Tela>
  );
}


const dolares = (micro: number) => 'US$ ' + (micro / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
function PainelConsumo({ consumo, ocupado, atualizar, fechar }: { consumo: ConsumoMes | null; ocupado: boolean; atualizar: () => void; fechar: () => void }) {
  const m = consumo ? metricasConsumo(consumo) : null;
  return (
    <View className="mt-6 gap-3">
      <Capa rotulo="Consumo neste mês">
        {consumo && m ? <>
          <Texto estilo="titulo">{dolares(consumo.custoMicro)} / {dolares(consumo.tetoMicro)}</Texto>
          <Texto estilo="detalhe" tom="suave">{Math.round(m.percentual)}% utilizado · {dolares(m.restanteMicro)} restantes</Texto>
          {m.faixa !== 'normal' ? <Texto estilo="corpo" className="mt-2">{m.faixa === 'limite' ? 'Orçamento atingido. Continue usando os recursos sem IA.' : m.faixa === 'prioritario' ? 'Você está muito perto do limite.' : m.faixa === 'atencao' ? 'Você já utilizou 80% ou mais do orçamento.' : 'Você já utilizou metade do orçamento.'}</Texto> : null}
        </> : <Texto estilo="corpo">{ocupado ? 'Consultando consumo…' : 'Consumo indisponível. Tente novamente.'}</Texto>}
      </Capa>
      {consumo && m ? <Grupo rotulo="Detalhes">
        <Linha titulo={`Solicitações: ${consumo.chamadas}`} />
        <Linha titulo={`Custo médio: ${m.medioMicro === null ? '—' : dolares(m.medioMicro)}`} />
        <Linha titulo={`Projeção: ${m.projecaoMicro === null ? '—' : dolares(m.projecaoMicro)}`} />
        <Linha titulo={`Reservas pendentes: ${dolares(consumo.reservadoMicro)}`} />
        <Linha titulo={`Falhas: ${consumo.falhas} · Bloqueios: ${consumo.bloqueadas}`} />
        <Linha titulo={`Tokens: ${m.tokensTotal.toLocaleString('pt-BR')}`} />
      </Grupo> : null}
      <Texto estilo="detalhe" tom="suave">Estimativa interna, incluindo reservas. Não é a fatura do Google. O limite pode impedir chamadas antes de 100%.</Texto>
      <Botao titulo="Atualizar consumo" tipo="contorno" enviando={ocupado} onPress={atualizar} />
      <Botao titulo="Fechar" tipo="suave" onPress={fechar} />
    </View>
  );
}
