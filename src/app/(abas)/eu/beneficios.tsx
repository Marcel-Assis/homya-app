/* Seu perfil › Benefícios (só admin, Gus 01/11): o catálogo das moedas do Plus. A capa diz quantos estão em Recompensas e as
   trocas do mês; depois os ligados (com o aviso de quem está sem código) e os desligados. Um toque abre a janela do item;
   "Novo" cria. O banco confere de novo que a pessoa é admin (v171). */
import { useState } from 'react';
import { View } from 'react-native';
import { Gift, Plus } from 'lucide-react-native';

import { Capa, Divisoria, Grupo, Linha, Texto, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { ICONE_DO_ITEM } from '@/components/eu/Moedas';
import { JanelaBeneficio } from '@/components/eu/Beneficios';
import { useAdminDoApp, useBeneficios } from '@/dados/beneficios';
import { avisoDoBeneficio, detalheDoBeneficio, precisaDeCodigo, type Beneficio } from '@/dados/regras/beneficios';
import { milhar } from '@/dados/regras/moedas';

export default function Beneficios() {
  const admin = useAdminDoApp();
  const { itens, falhou, reler, salvar, colar } = useBeneficios();
  const [aberto, setAberto] = useState<Beneficio | 'novo' | null>(null);
  const lista = itens ?? [];
  const ligados = lista.filter(i => i.active);
  const desligados = lista.filter(i => !i.active);
  const trocas = lista.reduce((s, i) => s + i.noMes, 0);
  const livres = lista.filter(i => precisaDeCodigo(i.kind)).reduce((s, i) => s + i.livres, 0);
  const linha = (i: Beneficio) => (
    <Linha
      key={i.id}
      icone={ICONE_DO_ITEM[i.kind]}
      titulo={i.name}
      detalhe={avisoDoBeneficio(i) ?? detalheDoBeneficio(i)}
      aoTocar={() => setAberto(i)}
    />
  );
  return (
    <Tela titulo="Benefícios" voltar={['Seu perfil', '/voce']}>
      {!admin ? (
        <Vazio icone={Gift} titulo="Só para o admin" texto="Esta página cadastra os benefícios das moedas do Plus." />
      ) : falhou ? (
        <Vazio icone={Gift} titulo="Não deu para abrir os benefícios" texto="Confira a internet e tente de novo." botao={{ titulo: 'Tentar de novo', aoTocar: reler }} />
      ) : itens ? (
        <>
          <Capa rotulo="Em Recompensas" className="mb-6">
            <View className="flex-row items-baseline gap-2">
              <Texto estilo="tituloGrande">{ligados.length}</Texto>
              <Texto tom="suave">{ligados.length === 1 ? 'benefício' : 'benefícios'}</Texto>
            </View>
            <Texto estilo="detalhe" tom="suave" className="mt-1">
              {`${milhar(trocas)} ${trocas === 1 ? 'troca' : 'trocas'} neste mês · ${milhar(livres)} códigos livres`}
            </Texto>
          </Capa>

          <Divisoria titulo="Ligados" />
          {ligados.length ? (
            <Grupo nota="O que está ligado aparece em Recompensas para quem tem o Plus." acao={{ titulo: 'Novo benefício', aoTocar: () => setAberto('novo'), icone: Plus }}>
              {ligados.map(linha)}
            </Grupo>
          ) : (
            <Vazio icone={Gift} titulo="Nada em Recompensas" texto="Crie um benefício, cole os códigos do parceiro e ligue." botao={{ titulo: 'Novo benefício', aoTocar: () => setAberto('novo') }} />
          )}
          {desligados.length ? <Grupo rotulo="Desligados">{desligados.map(linha)}</Grupo> : null}
        </>
      ) : null}
      <JanelaBeneficio
        aberta={!!aberto}
        item={aberto && aberto !== 'novo' ? aberto : null}
        ids={lista.map(i => i.id)}
        aoFechar={() => setAberto(null)}
        salvar={salvar}
        colar={colar}
      />
    </Tela>
  );
}
