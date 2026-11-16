/* A fileira de atalhos de uma seção com a ficha "Editar" no fim (o padrão dos atalhos da Casa, Gus 01/11, levado ao Dinheiro e ao
   Pessoal em 02/11): a pessoa escolhe quais aparecem, acrescenta outros e muda a ordem. Só muda para ela, em todos os aparelhos
   (a tela "hoje" de set_tela, com o prefixo da seção; as regras em regras/atalhos.ts). Desde o projeto de UX (Gus 12/11), o "Editar"
   abre a página Personalizar da seção (uma porta só), e a escolha mora em EscolherAtalhosDaSecao. */
import { useRouter, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';

import { Atalhos, Grupo, LinhaChave, ListaOrdenar } from '@/components/ui';
import { aVistaNaSecao, chaveDoAtalho, comOrdemNaSecao, ligadoNaSecao, naOrdemDaSecao, nomeDoAtalho, type Secao } from '@/dados/regras/atalhos';
import { useTela } from '@/dados/telas';

type Props<K extends string> = {
  secao: Secao<K>;
  existem: K[];
  icones: Record<K, LucideIcon>;
  valores?: Partial<Record<K, string | undefined>>;
  aoTocar: (k: K) => void;
  /* "Atalhos do Dinheiro": o nome da fileira (leitor de tela) */
  titulo: string;
  /* a página Personalizar da seção ('/eu/personalizar/dinheiro') */
  personalizar: Href;
};

export function AtalhosEditaveis<K extends string>({ secao, existem, icones, valores, aoTocar, titulo, personalizar }: Props<K>) {
  const router = useRouter();
  const tela = useTela('hoje');
  const aVista = aVistaNaSecao(tela.cfg, secao, existem);
  return (
    <Atalhos
      rotulo={titulo}
      aVista={4}
      itens={aVista.map(k => ({ icone: icones[k], titulo: nomeDoAtalho(secao, k), valor: valores?.[k], aoTocar: () => aoTocar(k) }))}
      editar={{ rotulo: `Editar ${titulo.toLowerCase()}`, aoTocar: () => router.push(personalizar) }}
    />
  );
}

/* a ordem (arrastando) e quais aparecem (uma chave por atalho), na página Personalizar da seção */
export function EscolherAtalhosDaSecao<K extends string>({ secao, icones, existem = secao.defs.map(a => a[0]) }: { secao: Secao<K>; icones: Record<K, LucideIcon>; existem?: K[] }) {
  const tela = useTela('hoje');
  const aVista = aVistaNaSecao(tela.cfg, secao, existem);
  return (
    <>
      {aVista.length > 1 ? (
        <Grupo rotulo="Ordem dos atalhos" nota="Arraste pela alça para mudar a ordem.">
          <ListaOrdenar
            itens={aVista.map(k => ({ id: k, titulo: nomeDoAtalho(secao, k) }))}
            aoMudar={ids => tela.gravar(comOrdemNaSecao(tela.cfg, secao, [...(ids as K[]), ...naOrdemDaSecao(tela.cfg, secao, existem).filter(k => !ids.includes(k))]))}
          />
        </Grupo>
      ) : null}
      <Grupo rotulo="Atalhos" nota="Só muda para você, em todos os seus aparelhos.">
        {naOrdemDaSecao(tela.cfg, secao, existem).map(k => (
          <LinhaChave
            key={k}
            icone={icones[k]}
            titulo={nomeDoAtalho(secao, k)}
            ligado={ligadoNaSecao(tela.cfg, secao, k)}
            aoMudar={v => tela.trocar(chaveDoAtalho(secao, k), v, secao.defs.find(a => a[0] === k)![2])}
          />
        ))}
      </Grupo>
    </>
  );
}
