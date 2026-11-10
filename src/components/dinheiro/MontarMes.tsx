/* "Montar o seu mês" (Gus, 31/10): o Dinheiro configurado em etapas na primeira vez, como as boas-vindas. Renda → contas que
   chegam todo mês (fichas) → quanto e quando vence cada uma → verba do mercado → pronto, com quanto deve sobrar.
   Nada é gravado até o fim: voltar e fechar não deixam meio mês salvo. No fim, tudo entra pela fila (as mesmas funções da
   Nova conta, da renda e da verba) e o aviso tem Desfazer. As regras moram em dados/regras/montarMes.ts. */
import { useState } from 'react';
import { View } from 'react-native';
import { Check, Receipt, ShoppingCart, Wallet } from 'lucide-react-native';

import { Campo, Capa, Etapas, Fichas, Grupo, Linha, LinhaChave, Segmentado, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useDinheiro } from '@/dados/dinheiro';
import { useMercado } from '@/dados/mercado';
import { PERIODOS_VERBA } from '@/dados/regras/compras';
import {
  CONTAS_FIXAS,
  contaDaFicha,
  erroDaConta,
  ETAPAS_DO_MES,
  formDaConta,
  lerReais,
  outraEtapa,
  sobraDoMes,
  verbaNoMes,
  type ContaDoMes,
} from '@/dados/regras/montarMes';
import { brl, hojeStr } from '@/lib/datas';
import { usePerfil } from '@/dados/perfil';
import { limite, usado } from '@/dados/regras/planos';

const reais = (v: number) => brl(v).replace(/,00$/, '');

/* aoSalvo: o mês em que a primeira conta começa (no fim do mês, todas podem começar no próximo: a tela vai até lá) */
export function MontarMes({ aberta, mes, aoFechar, aoSalvo }: { aberta: boolean; mes: string; aoFechar: () => void; aoSalvo?: (k: string) => void }) {
  const { dados, eu } = useDados();
  const { salvarConta, salvarRenda } = useDinheiro();
  const { ligados, plano } = usePerfil();
  const { mudarVerba } = useMercado();
  const aviso = useAviso();
  const varias = dados.membros.length > 1;

  const [i, setI] = useState(0);
  const [renda, setRenda] = useState('');
  const [casaVe, setCasaVe] = useState<'casa' | 'eu'>('casa');
  const [contas, setContas] = useState<ContaDoMes[]>([]);
  const [outra, setOutra] = useState('');
  const [verba, setVerba] = useState(dados.mercado.valor ? String(dados.mercado.valor).replace('.', ',') : '');
  const [periodo, setPeriodo] = useState(dados.mercado.periodo && dados.mercado.periodo !== 'trip' ? dados.mercado.periodo : 'month');
  const [erros, setErros] = useState<Record<string, string>>({});

  const etapas = ETAPAS_DO_MES;
  const etapa = etapas[i];
  const vRenda = lerReais(renda);
  const vVerba = lerReais(verba);
  const R = sobraDoMes(Number.isNaN(vRenda) ? null : vRenda, contas, Number.isNaN(vVerba) ? null : vVerba, periodo);

  const fechar = () => {
    setI(0);
    setErros({});
    aoFechar();
  };
  const voltar = () => (setErros({}), setI(n => outraEtapa(n, -1, contas.length > 0)));
  const seguir = (temContas = contas.length > 0) => setI(n => outraEtapa(n, 1, temContas));
  const marcar = (nome: string) =>
    setContas(cs => (cs.some(c => c.titulo === nome) ? cs.filter(c => c.titulo !== nome) : [...cs, contaDaFicha(nome)]));
  const mudarConta = (k: number, p: Partial<ContaDoMes>) => {
    setContas(cs => cs.map((c, j) => (j === k ? { ...c, ...p } : c)));
    setErros(e => ({ ...e, [`v${k}`]: '', [`d${k}`]: '' }));
  };

  const continuar = () => {
    if (etapa === 'renda') {
      if (Number.isNaN(vRenda)) return setErros({ renda: 'Escreva só o número, como 4500 ou 4.500,00.' });
      return (setErros({}), seguir());
    }
    if (etapa === 'contas') {
      const nome = outra.trim();
      const nova = !!nome && !contas.some(c => c.titulo.toLowerCase() === nome.toLowerCase());
      if (nova) setContas(cs => [...cs, contaDaFicha(nome)]);
      setOutra('');
      return (setErros({}), seguir(nova || contas.length > 0));
    }
    if (etapa === 'valores') {
      const e: Record<string, string> = {};
      contas.forEach((c, k) => {
        const x = erroDaConta(c);
        if (x) e[`${x[0] === 'valor' ? 'v' : 'd'}${k}`] = x[1];
      });
      if (Object.keys(e).length) return setErros(e);
      return (setErros({}), seguir());
    }
    if (etapa === 'verba') {
      if (Number.isNaN(vVerba)) return setErros({ verba: 'Escreva só o número, como 800.' });
      return (setErros({}), seguir());
    }
    /* pronto: grava tudo de uma vez, com um Desfazer só */
    const volta: (() => void)[] = [];
    if (vRenda) volta.push(salvarRenda(vRenda, !varias || casaVe === 'casa', null));
    /* no Grátis, até 3 contas se repetem (Gus, 02/11): as que passam entram só neste mês, e o aviso diz isso */
    const folga = eu ? limite('bills', ligados, plano) - usado('bills', eu, dados, hojeStr()) : Infinity;
    const forms = contas.map(c => formDaConta(c, mes, new Date().getDate())).map((f, k) => (k < folga ? f : { ...f, repete: '0' as const }));
    const soNoMes = Math.max(0, forms.length - Math.max(0, folga));
    for (const f of forms) volta.push(salvarConta(f).desfazer);
    if (vVerba) volta.push(mudarVerba(vVerba, periodo));
    aviso(soNoMes ? `Seu mês está montado. No Grátis, ${soNoMes === 1 ? '1 conta entrou' : `${soNoMes} contas entraram`} só neste mês; no Homya Plus, todas se repetem` : 'Seu mês está montado', { desfazer: () => [...volta].reverse().forEach(f => f()) });
    fechar();
    if (forms.length) aoSalvo?.(forms.map(f => f.mes).sort()[0]);
  };
  const pular = () => {
    if (etapa === 'renda') setRenda('');
    if (etapa === 'verba') setVerba('');
    setErros({});
    seguir();
  };

  let pergunta = '';
  let sub = '';
  let corpo: React.ReactNode = null;
  if (etapa === 'renda') {
    pergunta = 'Quanto entra por mês?';
    sub = 'Com a renda, o Homya mostra quanto sobra depois das contas. Você muda quando quiser.';
    corpo = (
      <>
        <Campo
          rotulo="Sua renda por mês (R$)"
          value={renda}
          onChangeText={v => (setRenda(v), setErros({}))}
          keyboardType="decimal-pad"
          mascara="decimal"
          placeholder="0,00"
          erro={erros.renda}
        />
        {varias ? (
          <View className="mb-6">
            <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
              Quem vê
            </Texto>
            <Segmentado
              rotulo="Quem vê a renda"
              opcoes={[
                ['casa', 'A casa'],
                ['eu', 'Só eu'],
              ]}
              valor={casaVe}
              aoMudar={setCasaVe}
            />
          </View>
        ) : null}
      </>
    );
  } else if (etapa === 'contas') {
    pergunta = 'Quais contas chegam todo mês?';
    sub = 'Toque em todas que você tem. Na próxima etapa você diz o valor e o dia.';
    corpo = (
      <>
        <Fichas
          rotulo="Contas do mês"
          opcoes={[...CONTAS_FIXAS.map(c => [c[0], c[0]] as [string, string]), ...contas.filter(c => !CONTAS_FIXAS.some(f => f[0] === c.titulo)).map(c => [c.titulo, c.titulo] as [string, string])]}
          valores={contas.map(c => c.titulo)}
          aoTocar={marcar}
          className="mb-6"
        />
        <Campo rotulo="Outra conta (se tiver)" value={outra} onChangeText={setOutra} placeholder="Ex.: Faculdade" returnKeyType="done" />
      </>
    );
  } else if (etapa === 'valores') {
    pergunta = 'Quanto e quando vence?';
    sub = 'Luz e água mudam todo mês: deixe "Varia" ligado e o Homya pede o valor quando chegar.';
    corpo = contas.map((c, k) => (
      <Grupo key={c.titulo} rotulo={c.titulo}>
        <View className="flex-row gap-3 px-4 pt-4">
          <View className="flex-1">
            <Campo
              rotulo={c.varia ? 'Valor, se souber' : 'Valor (R$)'}
              value={c.valor}
              onChangeText={v => mudarConta(k, { valor: v })}
              keyboardType="decimal-pad"
              mascara="decimal"
              placeholder={c.varia ? 'varia' : '0,00'}
              erro={erros[`v${k}`] || null}
            />
          </View>
          <View className="w-24">
            <Campo
              rotulo="Dia"
              value={c.dia}
              onChangeText={v => mudarConta(k, { dia: v.replace(/\D/g, '').slice(0, 2) })}
              keyboardType="number-pad"
              placeholder="10"
              erro={erros[`d${k}`] || null}
            />
          </View>
        </View>
        <LinhaChave titulo="Varia todo mês" ligado={c.varia} aoMudar={v => mudarConta(k, { varia: v })} />
      </Grupo>
    ));
  } else if (etapa === 'verba') {
    pergunta = 'Quanto vai para o mercado?';
    sub = 'A verba aparece na lista de compras e no mercado, com quanto ainda dá para gastar.';
    corpo = (
      <>
        <Campo
          rotulo="Verba do mercado (R$)"
          value={verba}
          onChangeText={v => (setVerba(v), setErros({}))}
          keyboardType="decimal-pad"
          mascara="decimal"
          placeholder="0,00"
          erro={erros.verba}
        />
        <View className="mb-6">
          <Segmentado rotulo="A verba vale" opcoes={PERIODOS_VERBA.map(p => [p[0], p[1]] as [string, string])} valor={periodo} aoMudar={setPeriodo} />
        </View>
      </>
    );
  } else {
    pergunta = 'Seu mês está pronto';
    sub = 'Confira e salve. Tudo continua em Dinheiro, e cada coisa se muda tocando nela.';
    const mercado = verbaNoMes(vVerba || null, periodo);
    corpo = (
      <>
        {R.sobra != null ? (
          <Capa rotulo="Deve sobrar por mês" className="mb-6">
            <Texto estilo="tituloGrande" className="-mt-1 text-capa-texto">
              {reais(R.sobra)}
            </Texto>
            <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
              {`Da renda de ${reais(vRenda || 0)}, saem ${reais(R.contas)} em contas${mercado ? ` e ${reais(mercado)} de mercado` : ''}.`}
            </Texto>
          </Capa>
        ) : null}
        <Grupo rotulo="O que vai entrar">
          {vRenda ? <Linha icone={Wallet} titulo="Renda" valor={reais(vRenda)} /> : null}
          {contas.map(c => (
            <Linha key={c.titulo} icone={Receipt} titulo={c.titulo} valor={`${lerReais(c.valor) ? reais(lerReais(c.valor)!) : 'varia'} · dia ${c.dia}`} />
          ))}
          {vVerba ? <Linha icone={ShoppingCart} titulo="Verba do mercado" valor={`${reais(vVerba)} ${PERIODOS_VERBA.find(p => p[0] === periodo)?.[2] ?? ''}`} /> : null}
          {!vRenda && !contas.length && !vVerba ? <Linha icone={Check} titulo="Nada por enquanto" valor="dá para voltar" /> : null}
        </Grupo>
      </>
    );
  }

  return (
    <Etapas
      aberta={aberta}
      i={i}
      n={etapas.length}
      pergunta={pergunta}
      sub={sub}
      botao={etapa === 'pronto' ? 'Salvar o meu mês' : 'Continuar'}
      aoContinuar={continuar}
      aoVoltar={voltar}
      aoFechar={fechar}
      aoPular={etapa === 'renda' || etapa === 'verba' ? pular : undefined}>
      {corpo}
    </Etapas>
  );
}
