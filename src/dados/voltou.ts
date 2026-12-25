/* Quem volta depois de um tempo (Gus 25/12/2026, "parei de usar por um tempo, agora preciso atualizar o app com a minha vida atual"):
   quantos dias a pessoa ficou sem abrir o Homya neste aparelho, lido uma vez ao abrir, antes de gravar o dia de hoje (o last_seen do
   banco é trocado pelo touch_seen logo ao abrir, então não serve para isso). Sem registro neste aparelho, null: o cartão de volta
   aparece só pelo que ficou velho, sem dizer "faz X dias". "Agora não" esconde o cartão por 1 dia; "Pôr em dia" de cada área abre
   sozinho uma vez por volta. As regras do que ficou velho moram em regras/comecar.ts. */
import { useEffect, useSyncExternalStore } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { diasEntre, hojeStr, somarDias } from '@/lib/datas';
import type { Area } from './regras/comecar';

const ULTIMA = (eu: string) => `homya-ultima-vez-${eu}`;
const DEPOIS = (eu: string) => `homya-volta-depois-${eu}`;

type Estado = { eu: string | null; lido: boolean; dias: number | null; depois: string | null; abertas: Area[]; pedidas: Area[] };
let estado: Estado = { eu: null, lido: false, dias: null, depois: null, abertas: [], pedidas: [] };
const ouvintes = new Set<() => void>();
const trocar = (e: Partial<Estado>) => ((estado = { ...estado, ...e }), ouvintes.forEach(f => f()));

function lerUmaVez(eu: string | null) {
  if (!eu || estado.eu === eu) return;
  estado = { eu, lido: false, dias: null, depois: null, abertas: [], pedidas: [] };
  const hoje = hojeStr();
  void Promise.all([ler<string | null>(ULTIMA(eu), null), ler<string | null>(DEPOIS(eu), null)]).then(([ultima, depois]) => {
    if (estado.eu !== eu) return;
    trocar({ lido: true, dias: ultima && /^\d{4}-\d{2}-\d{2}$/.test(ultima) ? Math.max(0, diasEntre(ultima, hoje)) : null, depois });
    void gravar(ULTIMA(eu), hoje);
  });
}

export function useVoltou(eu: string | null) {
  useEffect(() => lerUmaVez(eu), [eu]);
  const e = useSyncExternalStore(
    f => (ouvintes.add(f), () => ouvintes.delete(f)),
    () => estado,
  );
  const meu = e.eu === eu && e.lido;
  return {
    lido: meu,
    dias: meu ? e.dias : null,
    /* "Agora não": o cartão volta amanhã */
    escondido: meu && !!e.depois && e.depois > hojeStr(),
    agoraNao: () => {
      if (!eu) return;
      const amanha = somarDias(hojeStr(), 1);
      trocar({ depois: amanha });
      void gravar(DEPOIS(eu), amanha);
    },
    /* a folha "Pôr em dia" de cada área abre sozinha uma vez por volta (só nesta abertura do app) */
    jaAbriu: (a: Area) => e.abertas.includes(a),
    marcarAberta: (a: Area) => (estado.abertas.includes(a) ? undefined : trocar({ abertas: [...estado.abertas, a] })),
    /* a linha da área no cartão do Hoje: a folha da área abre sozinha ao chegar lá (mesmo para quem não ficou 14 dias fora) */
    pedida: (a: Area) => e.pedidas.includes(a),
    pedir: (a: Area) => trocar({ pedidas: [...estado.pedidas.filter(x => x !== a), a], abertas: estado.abertas.filter(x => x !== a) }),
  };
}
