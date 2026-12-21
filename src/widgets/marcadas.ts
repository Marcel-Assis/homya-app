/* O círculo de marcar do widget Hoje (Gus 21/12/2026, DEC-M-214, prints em project-files/widget-adicionar-marcar).
   O toque no círculo roda no próprio widget, sem o app: ele só guarda a marca na foto do widget (marcadas) e risca a linha na hora.
   Quem grava no banco é o app, pela fila, na próxima vez que abrir (escolha do Gus no mesmo dia: "Quando o Homya abrir"). Aqui ficam
   as regras sem tela (testadas em __tests__/widgets.test.ts): o que fazer com cada marca quando o app lê os dados do banco.
   - a tarefa ainda aberta: conclui, no dia do toque (o banco aceita até 7 dias para trás, complete_task);
   - a tarefa que outra pessoa da casa já concluiu (ou que você já marcou no app): não marca de novo, só avisa quem fez;
   - a tarefa que sumiu (excluída): só avisa;
   - o toque de mais de 7 dias, que o banco recusaria: abre a tarefa, para a pessoa marcar no dia certo. */
import type { Tarefa } from '@/dados/regras/hoje';
import { somarDias } from '@/lib/datas';

/* a marca que o widget guarda: a tarefa (cada repetição tem o seu id: concluir cria a próxima) e o dia do toque */
export type MarcaW = { id: string; dia: string };
export const ALVO_MARCAR = 'marcar:';
export const DIAS_PARA_TRAS = 7;

export type PlanoDasMarcas = {
  concluir: { t: Tarefa; dia: string }[];
  /* já feita por alguém: o nome de quem fez (vazio quando foi você) */
  jaFeitas: { titulo: string; por: string }[];
  sumiram: number;
  abrir: Tarefa[];
};

/* junta as marcas de várias fotos (o iPhone guarda uma por momento da linha do tempo), sem repetir a mesma tarefa */
export function juntarMarcas(...listas: (MarcaW[] | null | undefined)[]): MarcaW[] {
  const vistas = new Set<string>();
  const saida: MarcaW[] = [];
  for (const l of listas)
    for (const m of l ?? []) {
      if (!m || typeof m.id !== 'string' || !m.id || vistas.has(m.id)) continue;
      vistas.add(m.id);
      saida.push({ id: m.id, dia: typeof m.dia === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.dia) ? m.dia : '' });
    }
  return saida;
}

export function planoDasMarcas(marcas: MarcaW[], tarefas: Tarefa[], eu: string, hoje: string, nome: (u: string) => string): PlanoDasMarcas {
  const plano: PlanoDasMarcas = { concluir: [], jaFeitas: [], sumiram: 0, abrir: [] };
  const limite = somarDias(hoje, -DIAS_PARA_TRAS);
  for (const m of juntarMarcas(marcas)) {
    const t = tarefas.find(x => x.id === m.id);
    if (!t) plano.sumiram++;
    else if (t.status !== 'open') plano.jaFeitas.push({ titulo: t.title, por: t.completed_by && t.completed_by !== eu ? nome(t.completed_by) : '' });
    else {
      /* sem dia (foto antiga) ou dia no futuro (relógio do celular errado): hoje */
      const dia = !m.dia || m.dia > hoje ? hoje : m.dia;
      if (dia < limite) plano.abrir.push(t);
      else plano.concluir.push({ t, dia });
    }
  }
  return plano;
}

/* o aviso depois de gravar: uma frase só, simples */
export function avisoDasMarcas(p: PlanoDasMarcas): string {
  const n = p.concluir.length;
  const partes: string[] = [];
  if (n) partes.push(n === 1 ? `Feita pelo widget: ${p.concluir[0].t.title}` : `${n} tarefas feitas pelo widget`);
  const j = p.jaFeitas[0];
  if (p.jaFeitas.length === 1) partes.push(j.por ? `${j.por} já tinha feito ${j.titulo}` : `${j.titulo} já estava feita`);
  else if (p.jaFeitas.length > 1) partes.push(`${p.jaFeitas.length} já estavam feitas`);
  if (p.sumiram) partes.push(p.sumiram === 1 ? 'Uma tarefa marcada no widget foi apagada' : `${p.sumiram} tarefas marcadas no widget foram apagadas`);
  return partes.join('. ');
}
