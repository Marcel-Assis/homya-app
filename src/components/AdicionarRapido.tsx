/* A janela do + (Gus 21/12/2026, DEC-M-217; Marcel 31/12/2026, DEC-M-257): uma tela só, inteira, com Tarefa · Gasto · Conta · Compra no
   alto. Trocar de tipo muda os campos embaixo, na mesma janela, e leva o nome e o valor já escritos; cada tipo tem o formulário inteiro
   dele, com o cursor no primeiro campo. Embaixo, o "Mais" leva aos outros tipos (agenda, anotação…). */
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BotaoPilula } from '@/components/ui/SedaLista';
import { Quantidade } from '@/components/compras/pecas';
import { FormContaNova, FormGastoNovo } from '@/components/dinheiro/Janelas';
import { FormTarefaNova } from '@/components/tarefas/JanelaTarefa';
import { useNoAdicionar, type DentroDoAdicionar, type Escrito } from '@/components/noAdicionar';
import { Botao, Campo, EscolhaChave, useAviso, useNoTopo } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { TITULO_DO_TIPO, type TipoRapido } from '@/dados/regras/adicionar';
import type { Destino, OpcaoCriar } from '@/dados/regras/busca';
import { costumaAcabar, lerMedida, textoDaMedida } from '@/dados/regras/compras';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export function AdicionarRapido({
  inicial,
  tipos,
  outros,
  aoIr,
  aoFechar,
}: {
  inicial: TipoRapido;
  /* os tipos que esta pessoa vê (sem Finanças, sem o Gasto e a Conta) */
  tipos: TipoRapido[];
  /* os outros tipos do Criar, já na ordem (o "Mais") */
  outros: OpcaoCriar[];
  aoIr: (d: Destino) => void;
  aoFechar: () => void;
}) {
  const { cores } = useSeda();
  const [tipo, setTipo] = useState<TipoRapido>(inicial);
  /* o que já foi escrito, para o próximo tipo começar com o mesmo nome (e o mesmo valor, entre Gasto e Conta) */
  const escrito = useRef<Escrito>({});
  const aoEscrever = useCallback((e: Escrito) => {
    escrito.current = { titulo: e.titulo, valor: e.valor ?? escrito.current.valor };
  }, []);
  const [comeco, setComeco] = useState({ titulo: '', valor: '', espera: 350 });
  const trocar = (t: TipoRapido) => {
    setComeco({ titulo: escrito.current.titulo ?? '', valor: escrito.current.valor ?? '', espera: 0 });
    setTipo(t);
  };
  useNoTopo(tipo);
  const comum = { titulo: comeco.titulo, espera: comeco.espera, aoEscrever, aoFechar };

  return (
    <View>
      {tipos.length > 1 ? (
        <EscolhaChave<TipoRapido> rotulo="O que você quer adicionar" opcoes={tipos.map(t => ({ v: t, titulo: TITULO_DO_TIPO[t] }))} valor={tipo} aoMudar={trocar} compacta />
      ) : null}
      {tipo === 'tarefa' ? (
        <FormTarefaNova {...comum} />
      ) : tipo === 'gasto' ? (
        <FormGastoNovo {...comum} valor={comeco.valor} />
      ) : tipo === 'conta' ? (
        <FormContaNova {...comum} valor={comeco.valor} />
      ) : (
        <FormCompraNova {...comum} />
      )}
      {outros.length ? (
        <View style={s.mais}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
            Adicionar outra coisa
          </Text>
          <View style={s.outros}>
            {outros.map(o => (
              <BotaoPilula key={o.id} titulo={o.titulo} rotulo={`Criar: ${o.titulo}`} aoTocar={() => aoIr(o.ir)} />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

/* a compra: o nome, a quantidade e o que costuma acabar (um toque põe na lista e a janela fica aberta para o próximo) */
function FormCompraNova({ titulo, aoFechar, ...dentro }: { titulo: string; aoFechar: () => void } & DentroDoAdicionar) {
  const { cores } = useSeda();
  const { dados } = useDados();
  const { anotarItem } = useCompras();
  const aviso = useAviso();
  const [nome, setNome] = useState(titulo);
  const [medida, setMedida] = useState(() => lerMedida(null));
  const [erro, setErro] = useState<string | null>(null);
  const campo = useNoAdicionar(dentro, { titulo: nome });
  const faltam = costumaAcabar(dados.frequentes, dados.compras, 6);
  const por = (texto: string, qtd?: string | null) => {
    if (!texto.trim()) return setErro('Escreva o que comprar, como Leite.');
    const r = anotarItem(texto, qtd);
    if (r.ja) return setErro(`${r.ja.title} já está na lista.`);
    if (!r.desfazer) return;
    aviso(`${r.titulo} na lista`, { desfazer: r.desfazer });
    return true;
  };
  const salvar = () => por(nome, textoDaMedida(medida)) && aoFechar();
  return (
    <View>
      <Campo
        ref={campo}
        rotulo="O que comprar"
        value={nome}
        onChangeText={v => (setNome(v), setErro(null))}
        placeholder="Leite"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erro ?? undefined}
      />
      <Quantidade m={medida} aoMudar={setMedida} />
      {faltam.length ? (
        <>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Costuma acabar · um toque põe na lista</Text>
          <View style={[s.fileira, s.bloco]}>
            {faltam.map(f => (
              <BotaoPilula key={f.id} titulo={`+ ${f.title}`} rotulo={`Pôr ${f.title} na lista`} aoTocar={() => por(f.title)} />
            ))}
          </View>
        </>
      ) : null}
      <Botao titulo="Pôr na lista" onPress={salvar} />
    </View>
  );
}

const s = StyleSheet.create({
  rotulo: { fontFamily: FONTE.media, fontSize: tam(14), marginBottom: tam(8), marginLeft: 2, marginTop: tam(4) },
  fileira: { flexDirection: 'row', flexWrap: 'wrap', gap: tam(8) },
  bloco: { marginBottom: tam(16) },
  mais: { marginTop: tam(28) },
  outros: { flexDirection: 'row', flexWrap: 'wrap', gap: tam(8) },
});
