/* Uma porta só para personalizar (projeto de UX, Gus 12/11): antes eram 7 jeitos diferentes (Editar e Editar resumo no Hoje, a ficha
   Editar dos atalhos da Casa, de Finanças e do Pessoal, Editar Compras, Editar atalhos e linhas da Casa). Desde 13/12/2026 nada disso fica no corpo das telas
   (DEC-M-120): a porta é Ajustes › O que aparece nas telas. A página de cada seção
   mora em /eu/personalizar/[secao], e Ajustes › Personalizar junta todas, com a Aparência e O que você usa. */
import { Clock, House, ShoppingCart, type LucideIcon } from 'lucide-react-native';

import { Grupo, LinhaChave } from '@/components/ui';
import { BLOCOS_COMPRAS } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';

/* o Pessoal e Finanças na Seda não têm mais atalhos no alto (DEC-M-022): não há o que personalizar neles (varredura, Gus 04/12) */
export type SecaoPersonalizar = 'rotina' | 'casa' | 'compras';

/* a ordem do menu de baixo (o Pessoal fica depois do Hoje, como antes), com Compras logo depois da Casa (onde ela mora); a parte que a pessoa desligou sai da lista */
export const SECOES_PERSONALIZAR: { k: SecaoPersonalizar; titulo: string; icone: LucideIcon; parte?: 'bills' | 'goals'; frase: string }[] = [
  { k: 'rotina', titulo: 'Rotina', icone: Clock, frase: 'Os dias da rotina e o aviso antes de dormir.' },
  { k: 'casa', titulo: 'Casa', icone: House, frase: 'As linhas de Mais da Casa.' },
  { k: 'compras', titulo: 'Compras', icone: ShoppingCart, frase: 'O que aparece no Mercado.' },
];

export const ehSecaoPersonalizar = (x: unknown): x is SecaoPersonalizar => SECOES_PERSONALIZAR.some(s => s.k === x);

/* Compras: os blocos do Mercado (o antigo Editar Compras) */
export function EscolherCompras() {
  const tela = useTela('compras');
  const mostra = (k: string) => tela.ligado(k, true);
  return (
    <Grupo rotulo="No Mercado" nota="Só muda para você, em todos os seus aparelhos. O limite continua valendo no carrinho.">
      {BLOCOS_COMPRAS.filter(([k]) => k !== 'verba' || mostra('mercado')).map(([k, nome, padrao]) => (
        <LinhaChave key={k} titulo={nome} ligado={tela.ligado(k, padrao)} aoMudar={v => tela.trocar(k, v, padrao)} />
      ))}
    </Grupo>
  );
}
