/* Em casa (o estoque, viewShopBank do PWA): cada produto frequente diz se tem, se está acabando ou se acabou. O círculo (à direita,
   como o check de toda lista: pente fino de UX, Gus 13/12/2026)
   alterna (cheio = tem, metade = acabando, vazio = acabou); "Acabou" já põe na lista, com Desfazer. Com dois ou mais
   acabando, um toque põe todos na lista. Tocar no nome abre o produto: Repetir na lista e Tirar de Em casa. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { House, Plus, Receipt } from 'lucide-react-native';

import { Botao, Campo, FioDoAlto, Fichas, Grupo, Janela, Linha, Texto, Vazio, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { diasDeCompra, emCasa, fraseVolta, NOMES_ESTOQUE, nomeRepetirLista, sugestaoRepetir, type Frequente } from '@/dados/regras/compras';
import { hojeStr } from '@/lib/datas';
import { cn } from '@/lib/cn';

export function JanelaEmCasa({ aberta, aoFechar, aoNota }: { aberta: boolean; aoFechar: () => void; aoNota: () => void }) {
  const { dados } = useDados();
  const [aberto, setAberto] = useState<string | null>(null);
  const f = aberto ? (dados.frequentes.find(x => x.id === aberto) ?? null) : null;
  const fechar = () => (setAberto(null), aoFechar());
  return (
    <Janela aberta={aberta} titulo={f ? f.title : 'Em casa'} aoFechar={fechar} aoVoltar={f ? () => setAberto(null) : undefined}>
      {aberta ? f ? <Produto key={f.id} f={f} pronto={() => setAberto(null)} /> : <Lista abrir={setAberto} aoNota={aoNota} /> : null}
    </Janela>
  );
}

/* o círculo do estado: cheio, metade ou vazio (o que está na lista fica neutro) */
function Circulo({ nivel, naLista }: { nivel: number; naLista: boolean }) {
  return (
    /* as cores de estado, como em Para hoje: verde quando tem, o laranja de atenção quando está acabando, vazio quando já está na lista */
    <View className={cn('h-6 w-6 overflow-hidden rounded-full border-2', naLista ? 'border-border' : nivel === 2 ? 'border-success' : 'border-warning')}>
      {!naLista && nivel === 2 ? <View className="flex-1 bg-success" /> : null}
      {!naLista && nivel === 1 ? <View className="absolute bottom-0 left-0 right-0 h-1/2 bg-warning" /> : null}
    </View>
  );
}

function Lista({ abrir, aoNota }: { abrir: (id: string) => void; aoNota: () => void }) {
  const { dados } = useDados();
  const { marcarEstoque, anotarItem } = useCompras();
  const aviso = useAviso();
  const linhas = useMemo(() => emCasa(dados.frequentes, dados.compras, dados.itensIdas, dados.idas), [dados.frequentes, dados.compras, dados.itensIdas, dados.idas]);
  const acabando = linhas.filter(l => l.nivel < 2 && !l.naLista);
  const marcar = (f: Frequente, nivel: number) => {
    const r = marcarEstoque(f, nivel);
    if (r.naLista) aviso(`${f.title} foi para a lista`, { desfazer: r.desfazer });
  };
  return (
    <>
      <Grupo>
        <Linha icone={Receipt} titulo="Registrar pela nota fiscal" aoTocar={aoNota} />
      </Grupo>
      {!linhas.length ? (
        <Grupo>
          <Vazio icone={House} titulo="Nada em casa ainda" texto="Anote itens na lista: eles ficam aqui, e o que acabar volta para a lista com um toque." />
        </Grupo>
      ) : (
        <>
          {acabando.length > 1 ? (
            <View className="mb-6 overflow-hidden flex-row items-center gap-3 rounded-[20px] bg-card p-4">
              <FioDoAlto quente />
              <View className="flex-1">
                <Texto className="font-semi">{`${acabando.length} produtos acabando`}</Texto>
                <Texto estilo="detalhe" tom="suave">
                  e ainda não estão na lista
                </Texto>
              </View>
              <Botao
                titulo="Pôr na lista"
                icone={Plus}
                pequeno
                onPress={() => {
                  const ds = acabando.map(l => anotarItem(l.f.title, l.f.quantity).desfazer).filter(Boolean) as (() => void)[];
                  aviso(ds.length === 1 ? `${acabando[0].f.title} foi para a lista` : `${ds.length} produtos foram para a lista`, { desfazer: () => ds.forEach(d => d()) });
                }}
              />
            </View>
          ) : (
            <Texto estilo="detalhe" tom="suave" className="mb-3 px-4">
              Toque no círculo quando estiver acabando; de novo, quando acabar: vai direto para a lista.
            </Texto>
          )}
          <Grupo rotulo="Produtos">
            {linhas.map(({ f, nivel, naLista }) => {
              const prox = nivel === 2 ? 1 : nivel === 1 ? 0 : 2;
              return (
                <View key={f.id} className="min-h-toque flex-row items-center">
                  <Pressable accessibilityRole="button" accessibilityLabel={`${f.title}: abrir`} onPress={() => abrir(f.id)} className="min-h-toque flex-1 justify-center py-2 pl-4 active:bg-accent">
                    <Texto numberOfLines={1}>{f.title}</Texto>
                    <Texto estilo="detalhe" tom={naLista ? 'suave' : nivel === 0 ? 'atrasado' : nivel === 1 ? 'atencao' : 'suave'} numberOfLines={1}>
                      {naLista ? 'Na lista' : nivel < 2 ? NOMES_ESTOQUE[nivel] : f.repeat_days != null ? `Repete: ${nomeRepetirLista(f.repeat_days).toLowerCase()}` : 'Tem'}
                    </Texto>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${f.title}: ${naLista ? 'na lista' : NOMES_ESTOQUE[nivel]}. Tocar para marcar ${NOMES_ESTOQUE[prox].toLowerCase()}`}
                    disabled={naLista}
                    onPress={() => marcar(f, prox)}
                    className="h-12 w-14 items-center justify-center">
                    <Circulo nivel={nivel} naLista={naLista} />
                  </Pressable>
                </View>
              );
            })}
          </Grupo>
        </>
      )}
    </>
  );
}

/* o produto: o mesmo Repetir na lista do item, e Tirar de Em casa (com Desfazer) */
function Produto({ f, pronto }: { f: Frequente; pronto: () => void }) {
  const { dados } = useDados();
  const { repetirNaLista, tirarDeEmCasa } = useCompras();
  const aviso = useAviso();
  const dias = useMemo(() => diasDeCompra(f.title, dados.itensIdas, dados.idas), [f.title, dados.itensIdas, dados.idas]);
  const sug = sugestaoRepetir(dias, f.title, dados.membros.length);
  const [rep, setRep] = useState<number | null>(f.repeat_days ?? null);
  const [outro, setOutro] = useState(rep != null && rep !== 0 && rep !== sug?.dias ? String(rep) : '');
  const [erro, setErro] = useState<string | null>(null);
  const ops: [string, string][] = [['nao', 'Não'], ['0', 'Toda compra'], ...(sug ? [[String(sug.dias), nomeRepetirLista(sug.dias)] as [string, string]] : []), ['outro', 'Outro prazo']];
  const sel = outro ? 'outro' : rep == null ? 'nao' : String(rep);
  return (
    <>
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
        Repetir na lista
      </Texto>
      <Fichas rotulo="Repetir na lista" opcoes={ops} valor={sel} aoTocar={v => (setErro(null), v === 'outro' ? setOutro(outro || ' ') : (setOutro(''), setRep(v === 'nao' ? null : Number(v))))} className="mb-4" />
      {sel === 'outro' ? <Campo rotulo="A cada quantos dias" value={outro.trim()} onChangeText={x => (setOutro(x.replace(/\D/g, '') || ' '), setErro(null))} keyboardType="number-pad" maxLength={3} placeholder="15" autoFocus erro={erro} /> : null}
      <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
        {fraseVolta(outro ? parseInt(outro, 10) || null : rep, dias.at(-1), hojeStr()) ?? 'O item volta sozinho para a lista no prazo, contado da última compra.'}
      </Texto>
      <Botao
        titulo="Salvar"
        onPress={() => {
          let r = rep;
          if (outro) {
            const x = parseInt(outro, 10);
            if (!(x >= 1 && x <= 365)) return setErro('Escreva de 1 a 365 dias.');
            r = x;
          }
          if (r !== (f.repeat_days ?? null)) {
            repetirNaLista(f.title, r);
            aviso(r == null ? `${f.title} não repete mais` : `${f.title} volta para a lista ${nomeRepetirLista(r).toLowerCase()}`);
          }
          pronto();
        }}
      />
      <Botao titulo="Tirar de Em casa" tipo="perigo" className="mt-2" onPress={() => (pronto(), aviso(`${f.title} saiu de Em casa`, { desfazer: tirarDeEmCasa(f) }))} />
    </>
  );
}
