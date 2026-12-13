/* As gravações dos pets da casa (v229): o pet (pets), os cuidados (tarefas com opts.pet), a ração e o gasto do pet (expenses com
   pet_id), pela fila, com Desfazer. Funciona sem internet. As regras estão em src/dados/regras/pets.ts. */
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useCompras } from './compras';
import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import { CATEGORIA_PET, cuidadosDoPet, itemDaRacao, tarefaDoCuidado, tituloDoGasto, type GastoPet, type NovoCuidado, type Pet } from './regras/pets';
import type { Gasto } from './regras/dinheiro';
import type { Tarefa } from './regras/hoje';

export type PetNovo = Pick<Pet, 'name' | 'kind' | 'birth' | 'weight' | 'breed' | 'vet' | 'private'>;
export type RacaoNova = Pick<Pet, 'food_name' | 'food_days' | 'food_since' | 'food_price'>;

export function usePets() {
  const { dados, eu, casaId, mudar, concluir } = useDados();
  const { anotarItem } = useCompras();

  /* o pet novo ou mudado */
  const salvarPet = useCallback(
    (novo: PetNovo, antigo?: Pet | null): { p?: Pet; desfazer?: () => void } => {
      if (!eu || !casaId) return {};
      if (antigo) {
        const antes: PetNovo = { name: antigo.name, kind: antigo.kind, birth: antigo.birth, weight: antigo.weight, breed: antigo.breed, vet: antigo.vet, private: antigo.private };
        mudar(d => ({ ...d, pets: d.pets.map(x => (x.id === antigo.id ? { ...x, ...novo } : x)) }));
        gravarLinha('pets', { id: antigo.id }, { patch: novo, visto: antigo.updated_at ?? null }, casaId);
        return {
          p: { ...antigo, ...novo },
          desfazer: () => {
            mudar(d => ({ ...d, pets: d.pets.map(x => (x.id === antigo.id ? { ...x, ...antes } : x)) }));
            gravarLinha('pets', { id: antigo.id }, { patch: antes }, casaId);
          },
        };
      }
      const p: Pet = { id: novoId(), ...novo, food_name: null, food_days: null, food_since: null, food_price: null, created_by: eu, created_at: new Date().toISOString(), updated_at: null };
      mudar(d => ({ ...d, pets: [...d.pets, p] }));
      const { updated_at: _, ...linha } = p;
      gravarLinha('pets', { id: p.id }, { ins: { ...linha, household_id: casaId } }, casaId);
      return {
        p,
        desfazer: () => {
          mudar(d => ({ ...d, pets: d.pets.filter(x => x.id !== p.id) }));
          gravarLinha('pets', { id: p.id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, mudar],
  );

  /* apagar o pet: o banco tira os cuidados abertos dele (v229) e solta os gastos; aqui sai na hora também. Sem desfazer (a janela
     pergunta antes): os cuidados que o banco apagou não voltariam junto */
  const excluirPet = useCallback(
    (p: Pet) => {
      if (!casaId) return;
      const abertos = new Set(cuidadosDoPet(dados.tarefas, p.id).map(t => t.id));
      mudar(d => ({ ...d, pets: d.pets.filter(x => x.id !== p.id), tarefas: d.tarefas.filter(t => !abertos.has(t.id)), gastosPets: d.gastosPets.filter(g => g.pet_id !== p.id) }));
      gravarLinha('pets', { id: p.id }, { del: true }, casaId);
    },
    [casaId, dados.tarefas, mudar],
  );

  /* os cuidados viram tarefas (uma por cuidado), como o Anotar cria tarefa */
  const criarCuidados = useCallback(
    (pet: Pick<Pet, 'id' | 'name' | 'private'>, lista: NovoCuidado[]): { n: number; desfazer: () => void } => {
      if (!eu || !casaId || !lista.length) return { n: 0, desfazer: () => {} };
      const novas: Tarefa[] = lista.map(c => {
        const col = tarefaDoCuidado(pet, c);
        return { id: novoId(), household_id: casaId, ...col, points: 10, created_by: eu, status: 'open', completed_by: null, completed_at: null, subtasks: null, repeat_until: null, created_at: new Date().toISOString() };
      });
      mudar(d => ({ ...d, tarefas: [...d.tarefas, ...novas] }));
      for (const t of novas) {
        const { id, status: _s, completed_by: _c, completed_at: _a, created_at: _ca, ...linha } = t;
        gravarLinha('tasks', { id }, { ins: linha }, casaId);
      }
      return {
        n: novas.length,
        desfazer: () => {
          const ids = new Set(novas.map(t => t.id));
          mudar(d => ({ ...d, tarefas: d.tarefas.filter(t => !ids.has(t.id)) }));
          novas.forEach(t => gravarLinha('tasks', { id: t.id }, { del: true }, casaId));
        },
      };
    },
    [eu, casaId, mudar],
  );

  /* o gasto do pet: um gasto comum da Finanças (categoria Pet), com o pet; pago por quem anota, como o Novo gasto */
  const anotarGastoDoPet = useCallback(
    (pet: Pick<Pet, 'id' | 'name' | 'private'>, titulo: string, valor: number, dia = hojeStr()): (() => void) => {
      if (!eu || !casaId || !(valor > 0)) return () => {};
      const id = novoId(),
        title = tituloDoGasto(titulo, pet),
        amount = Math.round(valor * 100) / 100,
        agora = new Date().toISOString();
      const g: Gasto = { id, user_id: eu, title, amount, category: CATEGORIA_PET, day: dia, private: pet.private, bill_id: null, created_at: agora };
      const gp: GastoPet = { id, pet_id: pet.id, user_id: eu, title, amount, day: dia, private: pet.private };
      mudar(d => ({ ...d, gastos: [g, ...d.gastos], gastosPets: [gp, ...d.gastosPets] }));
      gravarLinha('expenses', { id }, { ins: { household_id: casaId, user_id: eu, title, amount, category: CATEGORIA_PET, day: dia, private: pet.private, bill_id: null, pet_id: pet.id } }, casaId);
      return () => {
        mudar(d => ({ ...d, gastos: d.gastos.filter(x => x.id !== id), gastosPets: d.gastosPets.filter(x => x.id !== id) }));
        gravarLinha('expenses', { id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  /* marcar o cuidado feito (a tarefa conclui e a próxima nasce no banco, como toda tarefa que repete) */
  const cuidadoFeito = useCallback((t: Tarefa) => concluir(t), [concluir]);

  /* a ração: contar o pacote (quantos dias dura, desde quando, quanto custa) */
  const salvarRacao = useCallback(
    (p: Pet, r: RacaoNova): (() => void) => {
      if (!casaId) return () => {};
      const antes: RacaoNova = { food_name: p.food_name, food_days: p.food_days, food_since: p.food_since, food_price: p.food_price };
      mudar(d => ({ ...d, pets: d.pets.map(x => (x.id === p.id ? { ...x, ...r } : x)) }));
      gravarLinha('pets', { id: p.id }, { patch: r, visto: p.updated_at ?? null }, casaId);
      return () => {
        mudar(d => ({ ...d, pets: d.pets.map(x => (x.id === p.id ? { ...x, ...antes } : x)) }));
        gravarLinha('pets', { id: p.id }, { patch: antes }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* "Comprei": o pacote novo começa hoje e, com o preço, o gasto entra na Finanças */
  const comprouRacao = useCallback(
    (p: Pet, valor: number | null): (() => void) => {
      const volta = salvarRacao(p, { food_name: p.food_name, food_days: p.food_days, food_since: hojeStr(), food_price: valor ?? p.food_price });
      const voltaGasto = valor && valor > 0 ? anotarGastoDoPet(p, 'Ração', valor) : null;
      return () => (voltaGasto?.(), volta());
    },
    [salvarRacao, anotarGastoDoPet],
  );

  /* pôr a ração na lista de compras */
  const racaoNaLista = useCallback((p: Pet) => anotarItem(itemDaRacao(p)), [anotarItem]);

  return { salvarPet, excluirPet, criarCuidados, anotarGastoDoPet, cuidadoFeito, salvarRacao, comprouRacao, racaoNaLista };
}
