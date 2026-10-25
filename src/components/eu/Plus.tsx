/* As travas do Homya Plus (chartsLocked, planHistOk e planFull do PWA): no Grátis, com os planos ligados no admin, o gráfico vira
   uma linha que leva aos planos, o histórico vai até 3 meses para trás e criar além do limite abre os planos com a frase do
   limite. Nada abre sozinho: a oferta fica no lugar do que a pessoa tocou. */
import { useState } from 'react';
import { ChartColumn, Gem } from 'lucide-react-native';

import { Grupo, Linha, Vazio } from '@/components/ui';
import { usePerfil } from '@/dados/perfil';
import { PLAN_HIST_MESES } from '@/dados/regras/planos';
import { mesChave, somarMeses } from '@/lib/datas';
import { JanelaPlanos } from './Planos';

/* criar além do limite de hábitos (que conta também os projetos e o juntar dinheiro), em qualquer porta: o Eu, o + e a Busca */
export const FRASE_HABITOS = 'Você chegou ao limite de hábitos do Grátis. O que já existe continua igual.';

/* gratis: no Grátis com os planos ligados (mais de uma casa, bordas); graficos: os gráficos e as análises estão trancados;
   histDesde: o primeiro mês que o Grátis vê ("AAAA-MM-01"), ou null */
export function useTravas() {
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  return { gratis, graficos: gratis, histDesde: gratis ? somarMeses(mesChave(), -PLAN_HIST_MESES) : null };
}

/* a janela dos planos para abrir de um toque (criar além do limite): abrir(frase) e o elemento para pôr na tela */
export function useJanelaPlanos() {
  const [motivo, setMotivo] = useState<string | null>(null);
  return {
    abrir: (frase: string) => setMotivo(frase),
    janela: <JanelaPlanos aberta={motivo != null} motivo={motivo || undefined} aoFechar={() => setMotivo(null)} />,
  };
}

/* no lugar de um gráfico ou de meses antigos: uma linha com o que o Plus mostra */
export function LinhaPlus({ titulo, motivo }: { titulo: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Grupo>
        <Linha icone={Gem} titulo={titulo} aoTocar={() => setAberta(true)} />
      </Grupo>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}

/* no lugar de uma tela inteira de análise */
export function VazioPlus({ titulo, texto, motivo }: { titulo: string; texto: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Vazio icone={ChartColumn} titulo={titulo} texto={texto} botao={{ titulo: 'Ver o Homya Plus', aoTocar: () => setAberta(true) }} />
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}
