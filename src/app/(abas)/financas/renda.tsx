/* Sua renda (Finanças completa, lote 1, Gus 12/12/2026: "configurar entrada de salário em dias diferentes, caso receba em partes;
   eu recebo 2x no mês e ainda tenho outras fontes de renda, não é algo fixo"). No alto, quanto deve entrar no mês; embaixo, cada
   fonte (Salário em partes, Aluguel do quarto, Freelas) e "+ Outra fonte de renda". Quem recebe uma vez só preenche um valor e um
   dia. A fonte que varia pergunta "caiu quanto?" e prevê pela média dos últimos 3 meses. Tudo pode ser mudado depois: tocar na
   fonte abre a janela dela (o nome, o jeito de receber, os dias, os valores, as chaves e Excluir). As regras em regras/renda.ts. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';

import { BotaoPilula, BotaoSeda, Campo, CartaoVidro, ChaveSeda, DivisorSeda, JanelaSeda, LinhaPorta, LinhaSeda, PilulasEscolha, SecaoSeda, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { JanelaRenda } from '@/components/dinheiro/Janelas';
import { useDados } from '@/dados/dados';
import { useDinheiro } from '@/dados/dinheiro';
import { useFontes } from '@/dados/financas';
import { novoId } from '@/dados/fila';
import { lerValor } from '@/dados/regras/compras';
import { MOEDAS } from '@/dados/regras/dinheiro';
import {
  caiuNoMes, detalheDaFonte, deveEntrar, errosDaFonte, MAX_FONTES, MAX_PARTES, perguntaDoCaiu, previsaoDaFonte, resumoDasFontes,
  variavel, type Fonte, type JeitoDeReceber,
} from '@/dados/regras/renda';
import { gravar, ler } from '@/lib/guardado';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, type CorSeda } from '@/tema/seda';
import { FONTE, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const FAIXAS: CorSeda[] = ['cat-casa', 'cat-compras', 'cat-limpeza', 'cat-servicos', 'cat-transporte', 'cat-saude', 'cat-lazer', 'cat-outros'];
const escrito = (v: number | null | undefined) => (v == null || !v ? '' : v.toFixed(2).replace('.', ','));
const CHAVE_AINDA_NAO = 'homya-renda-ainda-nao';

export default function PaginaRenda() {
  const { dados, eu } = useDados();
  const { fontes, implicitas, caiu, casaVe, minha, salvarFontes, anotarCaiu } = useFontes();
  const { salvarRenda } = useDinheiro();
  const aviso = useAviso();
  const { cores } = useSeda();
  const hoje = hojeStr(),
    k = mesChave();
  const [aberta, setAberta] = useState<{ f: Fonte | null } | null>(null);
  const [outro, setOutro] = useState<Fonte | null>(null);
  const [quemVe, setQuemVe] = useState(false);
  const [antiga, setAntiga] = useState(false);
  const [aindaNao, setAindaNao] = useState<string[]>([]);
  useEffect(() => {
    ler<string[]>(CHAVE_AINDA_NAO, []).then(setAindaNao);
  }, []);
  const varios = dados.membros.length > 1;
  const emOutraMoeda = !!minha?.currency && !!MOEDAS[minha.currency] && !minha.sources;
  const total = useMemo(() => deveEntrar(fontes, caiu, k), [fontes, caiu, k]);
  const pergunta = useMemo(() => perguntaDoCaiu(fontes, caiu, hoje, aindaNao), [fontes, caiu, hoje, aindaNao]);
  const algumaVaria = fontes.some(variavel);

  const salvar = (fs: Fonte[], frase: string) => aviso(frase, { desfazer: salvarFontes(fs) });
  const caiuValor = (f: Fonte, v: number) => aviso(`${f.nome}: ${brl(v)} anotado em ${nomeMes(k)}`, { desfazer: anotarCaiu(f, v, k) });
  const dispensar = (f: Fonte) => {
    const chave = `${f.id}|${k}`;
    const l = [...aindaNao.filter(x => x !== chave), chave].slice(-40);
    setAindaNao(l);
    gravar(CHAVE_AINDA_NAO, l);
  };

  return (
    <Tela titulo="Sua renda" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        <CartaoVidro>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`Deve entrar em ${nomeMes(k)}`}</Text>
          <Text style={[s.numero, { color: cores.texto }]} accessibilityLiveRegion="polite">
            {brl(total)}
          </Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{fontes.length ? resumoDasFontes(fontes, k) : 'Nenhuma fonte ainda'}</Text>
        </CartaoVidro>

        {emOutraMoeda ? (
          <CartaoVidro>
            <LinhaSeda titulo={`Sua renda está em ${minha!.currency === 'USD' ? 'dólar' : 'euro'}`} detalhe="toque para mudar o valor ou a moeda" aoTocar={() => setAntiga(true)} />
          </CartaoVidro>
        ) : null}

        {fontes.length || fontes.length < MAX_FONTES ? (
          <CartaoVidro>
            {fontes.map((f, i) => {
              const p = previsaoDaFonte(f, caiu, k);
              const d = detalheDaFonte(f, p.media);
              const ja = caiuNoMes(f, caiu, k);
              return (
                <View key={f.id}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaPorta
                    faixa={FAIXAS[i % FAIXAS.length]}
                    titulo={f.nome}
                    detalhe={ja && variavel(f) ? `${d.detalhe} · caiu ${brl(ja)}` : d.detalhe}
                    valor={`${variavel(f) ? '~ ' : ''}${brl(p.v)}`}
                    abaixo={d.abaixo ?? undefined}
                    aoTocar={() => setAberta({ f })}
                  />
                </View>
              );
            })}
            {/* adicionar é a última linha da lista, com o + (pente fino de consistência, Gus 13/12/2026) */}
            {fontes.length < MAX_FONTES ? (
              <View>
                {fontes.length ? <DivisorSeda /> : null}
                <LinhaSeda icone={Plus} titulo="Outra fonte de renda" aoTocar={() => setAberta({ f: null })} fim={<View />} />
              </View>
            ) : null}
          </CartaoVidro>
        ) : null}
        {implicitas ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>Toque no Salário para dizer os dias em que cai e se vem em partes.</Text> : null}


        {pergunta ? (
          <CartaoVidro>
            <Text style={[s.pergunta, { color: cores['texto-suave'] }]}>
              <Text style={{ color: cores.texto, fontFamily: FONTE.media }}>{`${pergunta.f.nome} caiu? `}</Text>
              {`Você recebeu algo em ${nomeMes(k)}?`}
            </Text>
            <View style={s.pilulas}>
              {pergunta.sugestao ? <BotaoPilula titulo={`Caiu ${brl(pergunta.sugestao)}`} aoTocar={() => caiuValor(pergunta.f, pergunta.sugestao!)} /> : null}
              <BotaoPilula titulo="Outro valor" aoTocar={() => setOutro(pergunta.f)} />
              <BotaoPilula titulo="Ainda não" aoTocar={() => dispensar(pergunta.f)} />
            </View>
          </CartaoVidro>
        ) : null}

        {algumaVaria ? (
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>
            O que varia conta no mês quando você diz quanto caiu. Errou o valor? Mude ou apague em Gastos.
          </Text>
        ) : null}

        {varios && fontes.length ? (
          <SecaoSeda titulo="Na casa">
            <CartaoVidro>
              <LinhaSeda titulo="Quem vê a sua renda" valor={casaVe ? 'A casa' : 'Só eu'} tomValor="texto-suave" aoTocar={() => setQuemVe(true)} />
            </CartaoVidro>
          </SecaoSeda>
        ) : null}
      </View>

      <JanelaFonte alvo={aberta} fontes={fontes} aoFechar={() => setAberta(null)} aoSalvar={(fs, frase) => (setAberta(null), salvar(fs, frase))} />
      <JanelaOutroValor f={outro} aoFechar={() => setOutro(null)} aoSalvar={(f, v) => (setOutro(null), caiuValor(f, v))} />
      <JanelaQuemVe
        aberta={quemVe}
        casaVe={casaVe}
        naCasa={Number(dados.aportes.find(a => a.user_id === eu)?.amount) || null}
        aoFechar={() => setQuemVe(false)}
        aoSalvar={(ve, naCasa) => {
          setQuemVe(false);
          aviso(ve ? 'A casa vê a sua renda' : 'Só você vê a sua renda', { desfazer: salvarRenda(minha?.amount ?? 0, ve, naCasa, null) });
        }}
      />
      <JanelaRenda aberta={antiga} mes={k} aoFechar={() => setAntiga(false)} />
    </Tela>
  );
}

type ParteEscrita = { dia: string; v: string };
const JEITOS: { v: JeitoDeReceber; titulo: string }[] = [
  { v: 'uma', titulo: 'Uma vez' },
  { v: 'partes', titulo: 'Em partes' },
  { v: 'cai', titulo: 'Quando cair' },
];

function JanelaFonte({ alvo, fontes, aoFechar, aoSalvar }: { alvo: { f: Fonte | null } | null; fontes: Fonte[]; aoFechar: () => void; aoSalvar: (fs: Fonte[], frase: string) => void }) {
  return (
    <JanelaSeda aberta={!!alvo} titulo={alvo?.f?.nome ?? 'Nova fonte de renda'} aoFechar={aoFechar}>
      {alvo ? <FormFonte key={alvo.f?.id ?? 'nova'} f={alvo.f} fontes={fontes} aoSalvar={aoSalvar} /> : null}
    </JanelaSeda>
  );
}

function FormFonte({ f, fontes, aoSalvar }: { f: Fonte | null; fontes: Fonte[]; aoSalvar: (fs: Fonte[], frase: string) => void }) {
  const { cores } = useSeda();
  const [nome, setNome] = useState(f?.nome ?? (fontes.length ? '' : 'Salário'));
  const [jeito, setJeito] = useState<JeitoDeReceber>(f?.jeito ?? 'uma');
  const [partes, setPartes] = useState<ParteEscrita[]>(f?.partes.length ? f.partes.map(p => ({ dia: String(p.dia), v: escrito(p.v) })) : [{ dia: '5', v: '' }]);
  const [varia, setVaria] = useState(!!f?.varia);
  const [util, setUtil] = useState(!!f?.util);
  const [erros, setErros] = useState<ReturnType<typeof errosDaFonte> | null>(null);

  const mudarJeito = (j: JeitoDeReceber) => {
    setJeito(j);
    setErros(null);
    if (j === 'partes' && partes.length < 2) setPartes([...partes, { dia: '20', v: '' }]);
    if (j !== 'partes' && partes.length > 1) setPartes(partes.slice(0, 1));
  };
  const mudarParte = (i: number, x: Partial<ParteEscrita>) => (setPartes(ps => ps.map((p, j) => (j === i ? { ...p, ...x } : p))), setErros(null));

  const salvar = () => {
    const lidas = partes.map(p => ({ dia: p.dia, v: p.v.trim() ? lerValor(p.v) : null }));
    const e = errosDaFonte(nome, jeito, lidas);
    if (e.nome || Object.keys(e.partes).length) return setErros(e);
    const nova: Fonte = {
      id: f && f.id !== 'salario' ? f.id : novoId(),
      nome: nome.trim().slice(0, 40),
      jeito,
      partes: lidas.map(p => ({ dia: jeito === 'cai' ? 1 : Number(p.dia), v: Number(p.v) || 0 })),
      ...(jeito !== 'cai' && varia ? { varia: true } : {}),
      ...(jeito !== 'cai' && util ? { util: true } : {}),
    };
    const fs = f ? fontes.map(x => (x.id === f.id ? nova : x)) : [...fontes, nova];
    aoSalvar(fs, f ? `${nova.nome} salvo` : `${nova.nome} entrou na sua renda`);
  };

  return (
    <View>
      <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setErros(null))} placeholder="Salário, Freelas, Aluguel" maxLength={40} erro={erros?.nome} />
      <PilulasEscolha rotulo="Como você recebe?" opcoes={JEITOS} valor={jeito} aoEscolher={mudarJeito} />
      {jeito === 'cai'
        ? (
            <Campo
              rotulo="Quanto costuma cair por mês (R$, se souber)"
              value={partes[0]?.v ?? ''}
              onChangeText={v => mudarParte(0, { v })}
              mascara="decimal"
              placeholder="0,00"
              erro={erros?.partes[0]?.v}
              dica="Depois de 3 meses, o Homya usa a média do que caiu."
            />
          )
        : partes.map((p, i) => (
            <View key={i} style={s.parte}>
              <View style={s.dia}>
                <Campo rotulo="Dia" value={p.dia} onChangeText={dia => mudarParte(i, { dia: dia.replace(/\D/g, '').slice(0, 2) })} keyboardType="number-pad" maxLength={2} erro={erros?.partes[i]?.dia} />
              </View>
              <View style={s.flex}>
                <Campo rotulo="Valor (R$)" value={p.v} onChangeText={v => mudarParte(i, { v })} mascara="decimal" placeholder="0,00" erro={erros?.partes[i]?.v} />
              </View>
              {jeito === 'partes' && partes.length > 2 ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Tirar a parte do dia ${p.dia}`} onPress={() => setPartes(ps => ps.filter((_, j) => j !== i))} style={s.tirar}>
                  <Trash2 color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>
          ))}
      {jeito === 'partes' && partes.length < MAX_PARTES ? (
        <Pressable accessibilityRole="button" onPress={() => setPartes([...partes, { dia: '', v: '' }])} style={s.mais}>
          <Plus color={cores.texto} size={tam(18)} strokeWidth={2} />
          <Text style={[s.maisTexto, { color: cores.texto }]}>Mais uma parte</Text>
        </Pressable>
      ) : null}
      {jeito !== 'cai' ? (
        <View style={s.chaves}>
          <LinhaSeda
            titulo="O valor muda de mês a mês"
            detalhe="Pergunto quanto caiu quando chegar o dia"
            fim={<ChaveSeda ligado={varia} aoMudar={setVaria} rotulo="O valor muda de mês a mês" />}
          />
          <LinhaSeda titulo="Dia útil" detalhe="Se cair no fim de semana, conto na sexta" fim={<ChaveSeda ligado={util} aoMudar={setUtil} rotulo="Dia útil" />} />
        </View>
      ) : null}
      <View style={s.botoes}>
        <BotaoSeda titulo="Salvar" onPress={salvar} />
        {f && f.id !== 'salario' ? (
          <BotaoSeda titulo="Excluir esta fonte" contorno onPress={() => aoSalvar(fontes.filter(x => x.id !== f.id), `${f.nome} saiu da sua renda`)} />
        ) : null}
      </View>
    </View>
  );
}

function JanelaOutroValor({ f, aoFechar, aoSalvar }: { f: Fonte | null; aoFechar: () => void; aoSalvar: (f: Fonte, v: number) => void }) {
  const [v, setV] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (f) (setV(''), setErro(null));
  }, [f]);
  const salvar = () => {
    const n = lerValor(v);
    if (n == null || Number.isNaN(n) || n <= 0) return setErro('Escreva quanto caiu, como 650,00.');
    aoSalvar(f!, n);
  };
  return (
    <JanelaSeda aberta={!!f} titulo={f ? `Quanto caiu de ${f.nome}?` : ''} aoFechar={aoFechar}>
      <Campo rotulo="Valor (R$)" value={v} onChangeText={x => (setV(x), setErro(null))} mascara="decimal" placeholder="0,00" autoFocus erro={erro} onSubmitEditing={salvar} />
      <BotaoSeda titulo="Anotar" onPress={salvar} />
    </JanelaSeda>
  );
}

function JanelaQuemVe({ aberta, casaVe, naCasa, aoFechar, aoSalvar }: { aberta: boolean; casaVe: boolean; naCasa: number | null; aoFechar: () => void; aoSalvar: (ve: boolean, naCasa: number | null) => void }) {
  const [ve, setVe] = useState(casaVe);
  const [poe, setPoe] = useState(escrito(naCasa));
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (aberta) (setVe(casaVe), setPoe(escrito(naCasa)), setErro(null));
  }, [aberta, casaVe, naCasa]);
  const { cores } = useSeda();
  const salvar = () => {
    const n = poe.trim() ? lerValor(poe) : null;
    if (n != null && Number.isNaN(n)) return setErro('Escreva só o número, como 1.500,00.');
    aoSalvar(ve, ve ? null : n);
  };
  return (
    <JanelaSeda aberta={aberta} titulo="Quem vê a sua renda" aoFechar={aoFechar}>
      <PilulasEscolha
        rotulo="Quem vê"
        opcoes={[
          { v: 'casa', titulo: 'A casa' },
          { v: 'eu', titulo: 'Só eu' },
        ]}
        valor={ve ? 'casa' : 'eu'}
        aoEscolher={x => setVe(x === 'casa')}
      />
      <Text style={[s.nota, s.notaJanela, { color: cores['texto-suave'] }]}>
        {ve ? 'A casa soma a sua renda para saber quanto sobra no mês.' : 'Só você vê. Diga quanto põe na casa, e a casa conta só com esse valor.'}
      </Text>
      {!ve ? <Campo rotulo="Quanto você põe na casa (R$)" value={poe} onChangeText={x => (setPoe(x), setErro(null))} mascara="decimal" placeholder="0,00" erro={erro} /> : null}
      <BotaoSeda titulo="Salvar" onPress={salvar} />
    </JanelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  rotulo: ROTULO_DO_CARTAO,
  numero: { fontSize: tam(38), lineHeight: tam(46), letterSpacing: -tam(1), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'], marginTop: ESPACO_SEDA[2] },
  detalhe: { fontSize: tam(15), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1] },
  nota: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
  notaJanela: { marginBottom: ESPACO_SEDA[4] },
  pergunta: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  pilulas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  parte: { flexDirection: 'row', gap: ESPACO_SEDA[3], alignItems: 'flex-start' },
  dia: { width: tam(84) },
  flex: { flex: 1 },
  tirar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: tam(26) },
  mais: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: 44, marginBottom: ESPACO_SEDA[2] },
  maisTexto: { fontSize: tam(16), fontFamily: FONTE.media },
  chaves: { marginBottom: ESPACO_SEDA[4] },
  botoes: { gap: ESPACO_SEDA[2] },
});
