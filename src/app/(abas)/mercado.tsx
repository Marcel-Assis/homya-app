/* Modo mercado: a lista por corredor, na ordem em que se anda no mercado, sem o menu de baixo (foco na compra).
   O círculo põe no carrinho; tocar no nome abre o preço. Embaixo, sempre à vista, o total do carrinho, a verba e Finalizar,
   que grava a compra pela mesma função do banco que o PWA usa (finish_purchase): ela aparece no Histórico dos dois. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShoppingCart } from 'lucide-react-native';

import { Botao, Campo, Grupo, Janela, LinhaItem, Segmentado, Tela, Texto, Vazio, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { chaveProduto } from '@/dados/regras/anotar';
import { fraseVerba, lerValor, porSecao, sobraDaVerba, totalCarrinho, ultimosPrecos, type ItemLista } from '@/dados/regras/compras';
import { brl, curto, hojeStr, somarDias } from '@/lib/datas';

type Preco = { preco: number; dia: string; qtd: string | null } | undefined;
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const valorEscrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));

export default function Mercado() {
  const { dados } = useDados();
  const { alternar } = useCompras();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [aberto, setAberto] = useState<ItemLista | null>(null);
  const [finalizando, setFinalizando] = useState(false);

  const precos = useMemo(() => ultimosPrecos(dados.itensIdas, dados.idas), [dados.itensIdas, dados.idas]);
  const faltam = dados.compras.filter(i => !i.checked);
  const carrinho = dados.compras.filter(i => i.checked).sort((a, b) => String(b.checked_at ?? '').localeCompare(String(a.checked_at ?? '')));
  const grupos = useMemo(() => porSecao(faltam, dados.secoes), [faltam, dados.secoes]);
  const total = totalCarrinho(dados.compras);
  const semPreco = carrinho.filter(i => i.price == null).length;
  const verba = sobraDaVerba(dados.mercado, total, dados.idas, hojeStr());
  const ultimo = (i: ItemLista) => precos.get(chaveProduto(i.title));

  return (
    <View className="flex-1 bg-background">
      <Tela titulo="No mercado" voltar={['Compras', '/compras']} direita={<View />}>
        {grupos.length ? (
          grupos.map(g => (
            <Grupo key={g.secao.id} rotulo={g.secao.nome}>
              {g.itens.map(i => {
                const u = ultimo(i);
                return (
                  <LinhaItem
                    key={i.id}
                    titulo={i.title}
                    detalhe={[i.quantity ?? '', u ? `${brl(u.preco)} da última vez` : '']}
                    rotuloConcluir={`Pôr ${i.title} no carrinho`}
                    aoConcluir={() => alternar(i)}
                    aoTocar={() => setAberto(i)}
                    rotuloTocar={`Preço de ${i.title}`}
                  />
                );
              })}
            </Grupo>
          ))
        ) : (
          <Grupo>
            <Vazio icone={ShoppingCart} titulo={carrinho.length ? 'Tudo no carrinho' : 'Lista vazia'} texto={carrinho.length ? 'Confira os preços e toque em Finalizar.' : 'Anote o que precisa em Compras.'} />
          </Grupo>
        )}

        {/* o que já está no carrinho fica no fim; tocar de novo no círculo volta para a lista */}
        {carrinho.length ? (
          <Grupo rotulo={`No carrinho · ${carrinho.length}`} nota="Toque no nome para pôr o preço.">
            {carrinho.map(i => (
              <LinhaItem
                key={i.id}
                titulo={i.title}
                detalhe={[i.quantity ?? '']}
                direita={i.price != null ? brl(Number(i.price)) : 'sem preço'}
                feito
                rotuloConcluir={`Tirar ${i.title} do carrinho`}
                aoDesmarcar={() => alternar(i)}
                aoTocar={() => setAberto(i)}
                rotuloTocar={`Preço de ${i.title}`}
              />
            ))}
          </Grupo>
        ) : null}
      </Tela>

      {/* a barra do carrinho, sempre à vista: total, verba e Finalizar */}
      <View className="absolute bottom-0 left-0 right-0 border-t border-vidro-borda bg-vidro px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Texto estilo="titulo" accessibilityLiveRegion="polite">
              {brl(total)}
            </Texto>
            <Texto estilo="detalhe" tom={verba && verba.sobra < 0 ? 'atrasado' : 'suave'} numberOfLines={2}>
              {fraseVerba(verba) ?? (carrinho.length ? `${n(carrinho.length, 'item', 'itens')} no carrinho${semPreco ? `, ${semPreco} sem preço` : ''}` : 'Carrinho vazio')}
            </Texto>
          </View>
          <Botao titulo="Finalizar" disabled={!carrinho.length} onPress={() => setFinalizando(true)} />
        </View>
      </View>

      <Janela aberta={!!aberto} titulo={aberto?.title ?? ''} aoFechar={() => setAberto(null)}>
        {aberto ? <PrecoDoItem key={aberto.id} item={aberto} ultimo={ultimo(aberto)} aoFechar={() => setAberto(null)} /> : null}
      </Janela>
      <Janela aberta={finalizando} titulo="Finalizar compra" aoFechar={() => setFinalizando(false)}>
        {finalizando ? (
          <Finalizar
            total={total}
            itens={carrinho.length}
            semPreco={semPreco}
            aoTerminar={() => {
              setFinalizando(false);
              router.navigate('/compras');
            }}
          />
        ) : null}
      </Janela>
    </View>
  );
}

/* o preço: valor e quantidade; o último preço pago fica à vista, como sugestão (Nielsen 6) */
function PrecoDoItem({ item, ultimo, aoFechar }: { item: ItemLista; ultimo: Preco; aoFechar: () => void }) {
  const { precificar } = useCompras();
  const aviso = useAviso();
  const [valor, setValor] = useState(valorEscrito(item.price));
  const [qtd, setQtd] = useState(item.quantity ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const salvar = () => {
    const v = lerValor(valor);
    if (Number.isNaN(v)) return setErro('Escreva só o número, como 12,90.');
    const desfazer = precificar(item, v, qtd.trim() || null);
    aoFechar();
    if (!item.checked) aviso(`No carrinho: ${item.title}`, { desfazer });
  };
  return (
    <>
      <Campo
        rotulo="Preço (R$)"
        value={valor}
        onChangeText={v => {
          setValor(v);
          setErro(null);
        }}
        keyboardType="decimal-pad"
        placeholder={ultimo ? valorEscrito(ultimo.preco) : '0,00'}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erro}
      />
      <Campo rotulo="Quanto" value={qtd} onChangeText={setQtd} placeholder="2 kg, 1 pacote, 12 un" returnKeyType="done" onSubmitEditing={salvar} />
      {ultimo ? (
        <Pressable accessibilityRole="button" onPress={() => setValor(valorEscrito(ultimo.preco))} className="mb-4 min-h-toque justify-center px-2">
          <Texto estilo="detalhe" tom="suave">
            {`Da última vez: ${brl(ultimo.preco)}${ultimo.qtd ? ` (${ultimo.qtd})` : ''}, em ${curto(ultimo.dia)}. `}
            <Texto estilo="detalhe" className="font-semi">
              Usar
            </Texto>
          </Texto>
        </Pressable>
      ) : null}
      <Botao titulo={item.checked ? 'Salvar' : 'Pôr no carrinho'} onPress={salvar} />
    </>
  );
}

/* finalizar: onde e quando; o resto (itens e preços) já está no carrinho */
function Finalizar({ total, itens, semPreco, aoTerminar }: { total: number; itens: number; semPreco: number; aoTerminar: () => void }) {
  const { dados } = useDados();
  const { finalizar } = useCompras();
  const aviso = useAviso();
  const [loja, setLoja] = useState(dados.mercado.loja ?? dados.idas[0]?.store ?? '');
  const [quando, setQuando] = useState<'hoje' | 'ontem'>('hoje');
  const terminar = () => {
    const ida = finalizar(loja, quando === 'hoje' ? hojeStr() : somarDias(hojeStr(), -1));
    if (!ida) return;
    aoTerminar();
    aviso(`Compra salva: ${brl(ida.total)}, em Últimas compras`);
  };
  return (
    <>
      <Texto estilo="numero" className="px-2">
        {brl(total)}
      </Texto>
      <Texto tom="suave" className="mb-5 px-2">
        {`${n(itens, 'item', 'itens')}${semPreco ? `, ${semPreco} sem preço (não entram no total)` : ''}`}
      </Texto>
      <Campo rotulo="Onde" value={loja} onChangeText={setLoja} placeholder="Nome do mercado" returnKeyType="done" />
      <View className="mb-6">
        <Segmentado
          rotulo="Quando"
          opcoes={[
            ['hoje', 'Hoje'],
            ['ontem', 'Ontem'],
          ]}
          valor={quando}
          aoMudar={setQuando}
        />
      </View>
      <Botao titulo="Finalizar compra" onPress={terminar} />
    </>
  );
}
