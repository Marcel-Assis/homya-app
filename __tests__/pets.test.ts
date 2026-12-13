/* Os pets da casa (v229): src/dados/regras/pets.ts, sem tela e sem rede */
import {
  cuidadoSemPet,
  cuidadosDaSemana,
  cuidadosDeSempre,
  cuidadosDoPet,
  custoDoAno,
  dataDoCampo,
  descricaoDoPet,
  emDiaDoPet,
  errosDoPet,
  gastoNoMes,
  gruposDoTipo,
  idadeDoPet,
  itemDaRacao,
  lembreteDaVacina,
  linhaDoPet,
  petDaTarefa,
  proximaDoCuidado,
  racaoAcabando,
  racaoDoPet,
  racoesAcabando,
  tarefaDoCuidado,
  textoDaRacao,
  textoDoRepete,
  tituloDaVacina,
  tituloDoCuidado,
  valorDosPets,
  type FormPet,
  type GastoPet,
  type Pet,
} from '../src/dados/regras/pets';
import type { Tarefa } from '../src/dados/regras/hoje';

const HOJE = '2026-12-13';
const pet = (p: Partial<Pet> = {}): Pet => ({
  id: 'mel', name: 'Mel', kind: 'cao', birth: null, weight: null, breed: null, vet: null, food_name: null, food_days: null, food_since: null, food_price: null,
  private: false, created_by: 'ana', created_at: '2026-12-01T00:00:00Z', updated_at: null, ...p,
});
const tarefa = (t: Partial<Tarefa> = {}): Tarefa => ({
  id: 't' + Math.random(), household_id: 'c', title: 'Banho · Mel', due_date: HOJE, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: 15,
  opts: { pet: { p: 'mel', k: 'banho' } }, ...t,
});

test('o cuidado vira tarefa com o pet em opts.pet, e o revezamento só no que repete e é da casa', () => {
  const t = tarefaDoCuidado(pet(), { k: 'vacina', titulo: 'Vacina V10', dia: '2026-12-20', cada: 365, quem: 'bia', revezar: [] });
  expect(t).toMatchObject({ title: 'Vacina V10 · Mel', due_date: '2026-12-20', recurrence_days: 365, assigned_to: 'bia', private: false, opts: { pet: { p: 'mel', k: 'vacina' } } });
  const r = tarefaDoCuidado(pet(), { k: 'banho', titulo: 'Banho', dia: HOJE, cada: 15, quem: null, revezar: ['ana', 'bia'] });
  expect(r.opts).toEqual({ pet: { p: 'mel', k: 'banho' }, r: ['ana', 'bia'] });
  expect(r.assigned_to).toBe('ana');
  // só meu: sem revezar e sem dono (o banco recusa opts.r no privado)
  const s = tarefaDoCuidado(pet({ private: true }), { k: 'banho', titulo: 'Banho', dia: HOJE, cada: 15, quem: 'bia', revezar: ['ana', 'bia'] });
  expect(s.opts).toEqual({ pet: { p: 'mel', k: 'banho' } });
  expect(s.assigned_to).toBeNull();
  expect(s.private).toBe(true);
  // sem repetir, sem revezar
  expect(tarefaDoCuidado(pet(), { k: 'consulta', titulo: 'Consulta', dia: HOJE, cada: 0, quem: null, revezar: ['ana', 'bia'] }).recurrence_days).toBeNull();
});

test('o pet da tarefa e o nome sem o pet', () => {
  expect(petDaTarefa(tarefa())).toEqual({ p: 'mel', k: 'banho' });
  expect(petDaTarefa(tarefa({ opts: { pet: { p: 'mel', k: 'tosa' } } }))).toEqual({ p: 'mel', k: 'outro' });
  expect(petDaTarefa(tarefa({ opts: null }))).toBeNull();
  expect(cuidadoSemPet({ title: tituloDoCuidado('Vacina V10', pet()) }, pet())).toBe('Vacina V10');
  expect(cuidadoSemPet({ title: 'Remédio' }, pet())).toBe('Remédio');
});

test('em dia: o que não venceu; os cuidados da semana para a linha da Casa', () => {
  const ts = [tarefa({ due_date: '2026-12-10' }), tarefa({ due_date: HOJE }), tarefa({ due_date: '2027-01-02' }), tarefa({ due_date: '2026-12-11', status: 'done' }), tarefa({ opts: { pet: { p: 'thor' } } })];
  expect(cuidadosDoPet(ts, 'mel').map(t => t.due_date)).toEqual(['2026-12-10', HOJE, '2027-01-02']);
  const e = emDiaDoPet(ts, 'mel', HOJE);
  expect([e.emDia, e.total, e.atrasados.length]).toEqual([2, 3, 1]);
  expect(cuidadosDaSemana(ts, [pet()], HOJE)).toBe(2);
  expect(valorDosPets([pet(), pet({ id: 'thor', name: 'Thor' })], ts, HOJE)).toBe('Mel e Thor · 3 cuidados na semana');
  expect(valorDosPets([], ts, HOJE)).toBe('');
});

test('a ração: quanto falta do pacote e quando avisa', () => {
  const r = racaoDoPet(pet({ food_days: 30, food_since: '2026-11-17' }), HOJE)!;
  expect(r).toEqual({ resta: 4, parte: 26 / 30, acabaEm: '2026-12-17' });
  expect(racaoAcabando(r)).toBe(true);
  expect(textoDaRacao(r)).toBe('acaba em ~4 dias');
  expect(textoDaRacao({ ...r, resta: 0 })).toBe('acaba hoje');
  expect(textoDaRacao({ ...r, resta: -2 })).toBe('já acabou');
  expect(racaoDoPet(pet(), HOJE)).toBeNull();
  expect(racaoAcabando(racaoDoPet(pet({ food_days: 30, food_since: HOJE }), HOJE))).toBe(false);
  expect(itemDaRacao(pet())).toBe('Ração da Mel');
  expect(itemDaRacao(pet({ food_name: 'Ração Premier 10 kg' }))).toBe('Ração Premier 10 kg');
  expect(racoesAcabando([pet({ food_days: 30, food_since: '2026-11-17' }), pet({ id: 'b', food_days: 30, food_since: HOJE })], HOJE).map(x => x.p.id)).toEqual(['mel']);
});

test('a idade e a descrição', () => {
  expect(idadeDoPet('2022-03-15', HOJE)).toBe('4 anos');
  expect(idadeDoPet('2025-12-13', HOJE)).toBe('1 ano');
  expect(idadeDoPet('2026-04-20', HOJE)).toBe('7 meses');
  expect(idadeDoPet('2026-11-20', HOJE)).toBe('3 semanas');
  expect(idadeDoPet('2027-01-01', HOJE)).toBeNull();
  expect(descricaoDoPet(pet({ birth: '2022-03-15', weight: 12.5 }), HOJE)).toBe('cachorro · 4 anos · 12,5 kg');
  expect(descricaoDoPet(pet({ kind: 'gato', breed: 'Siamês' }), HOJE)).toBe('Siamês');
});

test('os cuidados de sempre por tipo de pet', () => {
  expect(cuidadosDeSempre('cao').vacinas.map(c => c.titulo)).toEqual(['Vacina V10', 'Vacina antirrábica']);
  expect(cuidadosDeSempre('gato').banho).toEqual([]);
  expect(gruposDoTipo('cao').map(g => g[0])).toEqual(['vacinas', 'vermifugo', 'banho', 'pulga']);
  expect(gruposDoTipo('peixe')).toEqual([]);
  expect(textoDoRepete(365)).toBe('todo ano');
  expect(textoDoRepete(21)).toBe('a cada 21 dias');
  expect(textoDoRepete(null)).toBe('não repete');
});

test('a próxima data depois de feito (a mesma conta do banco)', () => {
  expect(proximaDoCuidado({ due_date: HOJE, recurrence_days: 365 }, HOJE)).toBe('2027-12-13');
  expect(proximaDoCuidado({ due_date: '2026-12-01', recurrence_days: 15 }, HOJE)).toBe('2026-12-16');
  expect(proximaDoCuidado({ due_date: '2026-12-20', recurrence_days: 15 }, HOJE)).toBe('2027-01-04');
  expect(proximaDoCuidado({ due_date: HOJE, recurrence_days: null }, HOJE)).toBeNull();
});

test('os gastos do mês e o custo do ano por parte', () => {
  const g = (title: string, amount: number, day: string, pet_id = 'mel'): GastoPet => ({ id: title + day, pet_id, user_id: 'ana', title, amount, day, private: false });
  const gs = [g('Ração · Mel', 129, '2026-12-02'), g('Banho · Mel', 60, '2026-12-10'), g('Vacina V10 · Mel', 120, '2026-06-01'), g('Brinquedo · Mel', 30.5, '2026-08-01'), g('Ração · Mel', 129, '2025-11-01'), g('Ração · Thor', 80, '2026-12-01', 'thor')];
  expect(gastoNoMes(gs, 'mel', '2026-12')).toBe(189);
  const a = custoDoAno(gs, 'mel', HOJE);
  expect(a.total).toBe(339.5);
  expect(a.partes.map(p => [p.k, p.valor])).toEqual([['racao', 129], ['saude', 120], ['banho', 60], ['outros', 30.5]]);
});

test('o formulário do pet', () => {
  const f: FormPet = { nome: '  Mel ', kind: 'cao', nascimento: '15/03/2022', peso: '12,5', raca: '', vet: ' Dra. Ana ', soEu: false };
  expect(errosDoPet(f, HOJE)).toEqual({});
  expect(linhaDoPet(f)).toEqual({ name: 'Mel', kind: 'cao', birth: '2022-03-15', weight: 12.5, breed: null, vet: 'Dra. Ana', private: false });
  expect(errosDoPet({ ...f, nome: ' ' }, HOJE).nome).toBeTruthy();
  expect(errosDoPet({ ...f, nascimento: '31/02/2022' }, HOJE).nascimento).toBeTruthy();
  expect(errosDoPet({ ...f, nascimento: '01/01/2027' }, HOJE).nascimento).toBeTruthy();
  expect(errosDoPet({ ...f, peso: '0' }, HOJE).peso).toBeTruthy();
  expect(dataDoCampo('29/02/2024')).toBe('2024-02-29');
  expect(dataDoCampo('29/02/2025')).toBeNull();
});

test('a vacina lida da carteirinha vira lembrete', () => {
  expect(lembreteDaVacina({ ultima: '2026-03-03', proxima: null }, HOJE)).toBe('2027-03-03');
  expect(lembreteDaVacina({ ultima: '2025-01-10', proxima: null }, HOJE)).toBe(HOJE); // já passou: atrasada, para hoje
  expect(lembreteDaVacina({ ultima: null, proxima: '2027-05-10' }, HOJE)).toBe('2027-05-10');
  expect(lembreteDaVacina({ ultima: null, proxima: null }, HOJE)).toBe('2026-12-20');
  expect(tituloDaVacina('V10')).toBe('Vacina V10');
  expect(tituloDaVacina('vacina antirrábica')).toBe('Vacina antirrábica');
});

/* a carteirinha por foto (servidor, supabase/functions/homya-mcp/carteirinha.ts) e o que o app aceita de volta */
import { lerPedidoDaCarteirinha, lerVacinasDaResposta } from '../supabase/functions/homya-mcp/carteirinha';
import { lerVacinas } from '../src/dados/regras/pets';

describe('carteirinha de vacina por foto', () => {
  const JPEG = '/9j/' + 'A'.repeat(200);
  test('só aceita imagem em base64 de tamanho razoável', () => {
    expect(lerPedidoDaCarteirinha({ foto: JPEG, especie: 'gato' })).toEqual({ foto: JPEG, tipo: 'image/jpeg', especie: 'gato' });
    expect(lerPedidoDaCarteirinha({ foto: 'data:image/jpeg;base64,' + JPEG })?.especie).toBe('outro');
    expect(lerPedidoDaCarteirinha({ foto: 'texto qualquer <script>' })).toBeNull();
    expect(lerPedidoDaCarteirinha({ foto: 'R0lGOD' + 'A'.repeat(200) })).toBeNull(); // GIF não
    expect(lerPedidoDaCarteirinha({ foto: '/9j/' + 'A'.repeat(2_100_000) })).toBeNull();
  });
  test('lê as vacinas da resposta: sem repetir, sem data do futuro na última dose', () => {
    const txt = 'Aqui: {"vacinas":[{"nome":" V10 ","ultima":"2026-03-10","proxima":"2027-03-10"},{"nome":"v10","ultima":"2025-03-10"},{"nome":"Antirrábica","ultima":"2027-01-01","proxima":"31/12/2026"}]}';
    expect(lerVacinasDaResposta(txt, '2026-12-13')).toEqual([
      { nome: 'V10', ultima: '2026-03-10', proxima: '2027-03-10' },
      { nome: 'Antirrábica', ultima: null, proxima: null },
    ]);
    expect(lerVacinasDaResposta('não consegui', '2026-12-13')).toEqual([]);
  });
  test('o app confere de novo o que chegou', () => {
    expect(lerVacinas({ vacinas: [{ nome: 'V10', ultima: '2026-03-10', proxima: 'x' }, { nome: '' }] })).toEqual([{ nome: 'V10', ultima: '2026-03-10', proxima: null }]);
    expect(lerVacinas(null)).toEqual([]);
  });
});

describe('carteirinha: o tipo de cada cuidado (revisão do Codex)', () => {
  const { cuidadoDaCarteirinha, lembreteDaVacina } = require('../src/dados/regras/pets');
  test('vermífugo a cada 3 meses, antipulgas todo mês, o resto vacina de todo ano', () => {
    expect(cuidadoDaCarteirinha('Vermífugo')).toEqual({ k: 'vermifugo', cada: 90, titulo: 'Vermífugo' });
    expect(cuidadoDaCarteirinha('antipulgas e carrapatos')).toEqual({ k: 'pulga', cada: 30, titulo: 'Antipulgas' });
    expect(cuidadoDaCarteirinha('V10')).toEqual({ k: 'vacina', cada: 365, titulo: 'Vacina V10' });
    expect(lembreteDaVacina({ ultima: '2026-12-01', proxima: null }, '2026-12-13', 30)).toBe('2026-12-31');
  });
});
