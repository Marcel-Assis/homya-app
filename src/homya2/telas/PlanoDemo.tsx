import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BotaoLab, TextoLab } from '../componentes/pecas';
import type { PlanoDemo } from '../lab/usePlanoDemo';
import { espacoLab, type CoresLab } from '../tema/tokens';

/** Conteúdo experimental usa os mesmos cartões e navegação do shell. */
export function HojePlanoDemo({ cores, demo, aoAbrirFerramentas }: { cores: CoresLab; demo: PlanoDemo; aoAbrirFerramentas: () => void }) {
  if (demo.persistencia && demo.persistencia !== 'pronto') return <EstadoPersistencia cores={cores} demo={demo} />;
  const hoje = demo.hoje;
  if (!hoje) return <>
    <TextoLab cores={cores}>{demo.plano?.instalacao.estado === 'pausado' ? 'O plano está pausado. Seus registros continuam na ferramenta.' : 'Nenhuma atividade de demonstração ativa neste dia.'}</TextoLab>
    <BotaoLab cores={cores} titulo="Abrir ferramentas" aoTocar={aoAbrirFerramentas} />
  </>;
  const feitas = hoje.atividades.filter(a => a.feita).length;
  return <>
    <TextoLab cores={cores} papel="legenda">Demonstração · Dia {hoje.numeroDia} · {feitas} de {hoje.atividades.length} concluídas</TextoLab>
    {hoje.atividades.map(a => <Pressable key={a.id} accessibilityRole="checkbox" accessibilityLabel={a.nome}
      aria-checked={a.feita} accessibilityState={{ checked: a.feita }} onPress={() => demo.marcar(a.id, !a.feita)}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: espacoLab.md, paddingVertical: espacoLab.sm }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: a.feita ? cores.destaque : cores.borda,
        backgroundColor: a.feita ? cores.destaque : cores.superficie, alignItems: 'center', justifyContent: 'center' }}>
        {a.feita && <Text style={{ color: cores.sobreDestaque, fontSize: 16 }}>✓</Text>}
      </View>
      <View style={{ flex: 1 }}>
        <TextoLab cores={cores}>{a.nome}</TextoLab>
        {a.horario && <TextoLab cores={cores} papel="legenda">{a.horario}</TextoLab>}
      </View>
    </Pressable>)}
    {hoje.indicadores.map(i => <IndicadorDemo key={i.id+':'+i.periodo} cores={cores} indicador={i} registrar={demo.registrar} />)}
  </>;
}
type Indicador = NonNullable<PlanoDemo['hoje']>['indicadores'][number];
function IndicadorDemo({ cores, indicador, registrar }: { cores: CoresLab; indicador: Indicador; registrar: PlanoDemo['registrar'] }) {
  // O modelo fixo tem uma contagem. Atalhos não fingem ser editor numérico genérico.
  const atual = indicador.valor;
  return <View style={{ borderTopWidth: 1, borderColor: cores.borda, paddingTop: espacoLab.md, gap: espacoLab.sm }}>
    <TextoLab cores={cores} papel="subtitulo">{indicador.nome}</TextoLab>
    <TextoLab cores={cores}>{atual === null ? 'Sem registro' : atual+' '+(atual === 1 ? 'página' : indicador.unidade)}</TextoLab>
    <BotaoLab cores={cores} titulo="Registrar zero" aoTocar={() => registrar(indicador.id, indicador.periodo, 0)} />
    {(atual ?? 0) < 100 && <BotaoLab cores={cores} titulo="Adicionar 1 página" aoTocar={() => registrar(indicador.id, indicador.periodo, (atual ?? 0)+1)} />}
    {atual !== null && <BotaoLab cores={cores} titulo="Limpar registro" aoTocar={() => registrar(indicador.id, indicador.periodo, null)} />}
  </View>;
}
export function FerramentaPlanoDemo({ cores, demo }: { cores: CoresLab; demo: PlanoDemo }) {
  const [confirmar, definirConfirmar] = useState<'ativar' | 'pausar' | 'reativar' | null>(null);
  if (demo.persistencia && demo.persistencia !== 'pronto') return <EstadoPersistencia cores={cores} demo={demo} />;
  const plano = demo.plano;
  const estado = plano?.instalacao.estado;
  const acao = estado === 'rascunho' ? 'ativar' : estado === 'ativo' ? 'pausar' : 'reativar';
  const nomes = { ativar: 'Ativar plano', pausar: 'Pausar plano', reativar: 'Reativar plano' };
  return <>
    <TextoLab cores={cores} papel="legenda">{demo.persistencia ? 'Exemplo fictício. Registros de teste podem sobreviver à remontagem.' : 'Exemplo fictício. Os registros são descartados ao sair do Lab.'}</TextoLab>
    <TextoLab cores={cores} papel="subtitulo">{plano?.modelo.name ?? 'Plano de demonstração'}</TextoLab>
    {!plano ? <BotaoLab cores={cores} titulo="Instalar demonstração" aoTocar={demo.instalar} /> : <>
      <TextoLab cores={cores}>Estado: {estado}</TextoLab>
      <TextoLab cores={cores} papel="legenda">{plano.marcacoes.filter(m => m.feita).length} atividades concluídas · {plano.registros.length} indicadores registrados</TextoLab>
      {confirmar === null ? <BotaoLab cores={cores} titulo={nomes[acao]} aoTocar={() => definirConfirmar(acao)} /> : <>
        <TextoLab cores={cores}>{confirmar === 'pausar' ? 'Retirar atividades do Hoje sem apagar os registros?' : 'Disponibilizar as atividades fictícias no Hoje?'}</TextoLab>
        <BotaoLab cores={cores} titulo="Confirmar" aoTocar={() => { demo.mudar(confirmar); definirConfirmar(null); }} />
        <BotaoLab cores={cores} titulo="Cancelar" aoTocar={() => definirConfirmar(null)} />
      </>}
    </>}
  </>;
}

function EstadoPersistencia({cores,demo}:{cores:CoresLab;demo:PlanoDemo}) {
  const estado=demo.persistencia;
  const mensagem=estado==='carregando'?'Carregando dados locais…':estado==='gravando'?'Salvando dados locais…':
    estado==='conflito'?'Os dados mudaram em outra sessão. Recarregue antes de editar.':
    estado==='removido'?'Instalação removida. Não será recriada automaticamente.':
    estado==='invalido'?'Dados locais inválidos ou incompatíveis. Nenhum registro foi substituído.':
    'Armazenamento local indisponível. Nenhuma gravação foi confirmada.';
  return <>
    <TextoLab cores={cores}>{mensagem}</TextoLab>
    {estado!=='carregando' && estado!=='gravando' && estado!=='removido' && <BotaoLab cores={cores} titulo="Recarregar dados locais" aoTocar={demo.recarregar} />}
  </>;
}
