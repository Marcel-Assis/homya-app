/* Conferir com o banco (Gus 10/11): a pessoa diz quanto tem no banco agora e o Homya mostra quanto ele esperava (o começo do mês,
   mais o que entrou, menos o que já saiu no Extrato). A diferença se lança num toque, como gasto ou entrada do mês, com Desfazer.
   Abre pela página Gastos, no mês atual. A conta mora em conferirBanco (regras/dinheiro.ts). */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Check } from 'lucide-react-native';

import { Botao, Campo, Grupo, Janela, Texto, useAviso } from '@/components/ui';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { lerValor } from '@/dados/regras/compras';
import { BOLSO_CASA, BOLSO_PESSOAL, bolsoParaGravar, conferirBanco, extratoDoMes, mesDinheiro, type Vista } from '@/dados/regras/dinheiro';
import { brl, hojeStr, nomeMes } from '@/lib/datas';

export function JanelaBanco({ aberta, mes, vista, aoFechar }: { aberta: boolean; mes: string; vista: Vista; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Conferir com o banco" aoFechar={aoFechar}>
      {aberta ? <Banco mes={mes} vista={vista} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}

function Linha({ titulo, valor, forte, tom }: { titulo: string; valor: string; forte?: boolean; tom?: 'atrasado' | 'feito' }) {
  return (
    <View className="min-h-toque flex-row items-center gap-3 px-4 py-2">
      <Texto className={`flex-1 ${forte ? 'font-semi' : ''}`}>{titulo}</Texto>
      <Texto className="font-semi" tom={tom}>
        {valor}
      </Texto>
    </View>
  );
}

function Banco({ mes, vista, aoFechar }: { mes: string; vista: Vista; aoFechar: () => void }) {
  const { eu } = useDados();
  const d = useDadosDinheiro();
  const { anotarGasto, salvarExtra } = useDinheiro();
  const aviso = useAviso();
  const hoje = hojeStr();
  const E = useMemo(() => extratoDoMes(d, mesDinheiro(d, mes, eu ?? '', hoje, false, vista), eu ?? ''), [d, mes, eu, hoje, vista]);
  const [banco, setBanco] = useState('');
  const [inicio, setInicio] = useState('');
  const vb = banco.trim() ? lerValor(banco) : null,
    vi = inicio.trim() ? (lerValor(inicio) ?? 0) : 0;
  const R = vb == null ? null : conferirBanco(E, vb, vi);
  const nome = nomeMes(mes);
  // a diferença entra no bolso da vista aberta: na Casa, da casa; no resto, Pessoal
  const bolso = bolsoParaGravar(vista === 'casa' ? BOLSO_CASA : BOLSO_PESSOAL);
  const lancar = () => {
    if (!R || R.tipo === 'igual') return;
    const desfazer =
      R.tipo === 'gasto'
        ? anotarGasto({ title: 'Diferença com o banco', amount: R.v, category: 'Outros', day: hoje, ...bolso })
        : salvarExtra({ title: 'Diferença com o banco', amount: R.v, currency: null, recurring: false, ...bolso }, mes);
    aviso(R.tipo === 'gasto' ? `Gasto de ${brl(R.v)} anotado: o Homya agora bate com o banco` : `Entrada de ${brl(R.v)} anotada: o Homya agora bate com o banco`, { desfazer });
    aoFechar();
  };
  return (
    <View>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        {`Abra o app do banco e escreva o saldo de agora. O Homya compara com o que entrou e saiu em ${nome}.`}
      </Texto>
      <Campo rotulo="Quanto tem no banco agora (R$)" value={banco} onChangeText={setBanco} mascara="decimal" placeholder="0,00" />
      <Campo
        rotulo={`No dia 1º de ${nome} havia (R$), se tinha`}
        value={inicio}
        onChangeText={setInicio}
        mascara="decimal"
        placeholder="0,00"
        dica="O saldo que veio do mês passado. Deixe vazio se começou do zero."
      />
      <Grupo rotulo="O Homya conta">
        {vi ? <Linha titulo={`No dia 1º`} valor={brl(vi)} /> : null}
        <Linha titulo="Entrou" valor={`+ ${brl(E.totalEntrou)}`} tom="feito" />
        <Linha titulo="Já saiu" valor={`− ${brl(E.totalSaiu)}`} />
        <Linha titulo="Deveria ter" valor={brl(R?.app ?? vi + E.totalEntrou - E.totalSaiu)} forte />
      </Grupo>
      {R ? (
        R.tipo === 'igual' ? (
          <Grupo nota="O que entrou e saiu no Homya é o mesmo que no banco.">
            <Linha titulo="Bate com o banco" valor={brl(R.app)} tom="feito" />
          </Grupo>
        ) : (
          <>
            <Grupo
              nota={
                R.tipo === 'gasto'
                  ? `O banco tem ${brl(R.v)} a menos: saiu algo que não está no Homya (Pix, cartão de débito, saque). Procure no extrato do banco e anote aqui, ou anote a diferença de uma vez.`
                  : `O banco tem ${brl(R.v)} a mais: entrou algo que não está no Homya, ou um gasto no cartão de crédito ainda não foi cobrado. Anote aqui, ou anote a diferença de uma vez.`
              }>
              <Linha titulo={R.tipo === 'gasto' ? 'Falta anotar de saída' : 'Falta anotar de entrada'} valor={brl(R.v)} forte tom={R.tipo === 'gasto' ? 'atrasado' : undefined} />
            </Grupo>
            <Botao titulo={R.tipo === 'gasto' ? `Anotar ${brl(R.v)} como gasto` : `Anotar ${brl(R.v)} como entrada`} icone={Check} onPress={lancar} />
          </>
        )
      ) : null}
    </View>
  );
}
