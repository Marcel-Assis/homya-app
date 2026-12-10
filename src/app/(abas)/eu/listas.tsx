/* Minhas listas (Gus 31/10): as listas de compras só suas (Quem vê: Só eu), no Eu, como as Minhas anotações. São as mesmas
   outras listas de Compras (shop_others com private), que continuam lá com o cadeado; a lista nova daqui já vem em Só eu.
   O mercado da casa fica em Compras: o carrinho, a verba e o histórico são de todos. */
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Plus, ShoppingBag } from 'lucide-react-native';

import { JanelaNovaLista } from '@/components/compras/Outras';
import { Grupo, Linha, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { minhasListas } from '@/dados/regras/compras';

export default function MinhasListas() {
  const { dados, eu } = useDados();
  const router = useRouter();
  const [nova, setNova] = useState(false);
  const [nome, setNome] = useState('');
  const listas = minhasListas(dados.outros, eu, dados.listasProntas);
  const abrir = (l: string) => router.navigate({ pathname: '/compras/lista/[k]', params: { k: l, de: 'eu' } });
  const sozinho = dados.membros.length < 2;
  return (
    <Tela titulo="Minhas listas" voltar={['Pessoal', '/eu']} aba="eu">
      {listas.length ? (
        <Grupo
          rotulo="Só você vê"
          nota={sozinho ? 'Se alguém entrar na sua casa, estas listas continuam só suas.' : 'Ninguém da casa vê estas listas. Elas também aparecem em Compras, com o cadeado.'}>
          {listas.map(l => (
            <Linha key={l.lista} titulo={l.lista} icone={ShoppingBag} valor={l.falta ? `${l.falta} para comprar` : 'Tudo comprado'} aoTocar={() => abrir(l.lista)} />
          ))}
          <Linha titulo="Nova lista" icone={Plus} aoTocar={() => setNova(true)} />
        </Grupo>
      ) : (
        <Grupo>
          <Vazio
            icone={ShoppingBag}
            titulo="Nenhuma lista ainda"
            texto="Listas só suas, que ninguém da casa vê: presentes, viagem, filmes para ver."
            exemplos={['Presentes', 'Viagem', 'Farmácia', 'Filmes']}
            aoExemplo={n => (setNome(n), setNova(true))}
            botao={{ titulo: 'Criar lista', aoTocar: () => (setNome(''), setNova(true)) }}
            pedido="lista para a viagem"
            pedidoDe="eu"
          />
        </Grupo>
      )}
      <JanelaNovaLista
        aberta={nova}
        soEu
        nome={nome}
        aoFechar={() => setNova(false)}
        aoCriar={l => {
          setNova(false);
          abrir(l);
        }}
      />
    </Tela>
  );
}
