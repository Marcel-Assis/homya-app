/* retenção 21/12/2026 (DEC-M-205/206): botões no próprio aviso e o exemplo do lembrete pedido depois da 1ª tarefa feita */
import { CATEGORIAS, chaveDaResposta, ehAcaoDoAviso, lerDadosDaAcao, passoDoAviso } from '../src/dados/regras/acaoDoAviso';
import { exemploDaManha } from '../src/dados/regras/avisos';

const casa = '11111111-1111-4111-8111-111111111111';
const t = '22222222-2222-4222-8222-222222222222';
const b = '33333333-3333-4333-8333-333333333333';

describe('botões do aviso', () => {
  it('as categorias que a função push manda existem, com textos curtos', () => {
    expect(Object.keys(CATEGORIAS).sort()).toEqual(['homya_conta', 'homya_tarefa', 'homya_tarefa_conta']);
    for (const bs of Object.values(CATEGORIAS)) for (const x of bs) expect(x.titulo.length).toBeLessThanOrEqual(16);
  });
  it('só os botões do Homya contam; o toque comum abre o app', () => {
    expect(ehAcaoDoAviso('feita')).toBe(true);
    expect(ehAcaoDoAviso('expo.modules.notifications.actions.DEFAULT')).toBe(false);
  });
  it('Feito conclui e Amanhã adia a tarefa do aviso', () => {
    expect(passoDoAviso('feita', { casa, t })).toEqual({ tipo: 'concluir', casa, tarefa: t });
    expect(passoDoAviso('amanha', { casa, t })).toEqual({ tipo: 'adiar', casa, tarefa: t });
  });
  it('Paguei paga a conta do mês com o valor', () => {
    expect(passoDoAviso('paguei', { casa, b, mes: '2026-12-01', v: 142 })).toEqual({ tipo: 'pagar', casa, conta: b, mes: '2026-12-01', valor: 142 });
    expect(passoDoAviso('paguei', { casa, b, mes: '2026-12-01' })).toBeNull(); // sem valor não paga
  });
  it('dados estranhos não viram gravação', () => {
    expect(lerDadosDaAcao({ casa: 'x', t })).toBeNull();
    expect(passoDoAviso('feita', { casa, t: "1; drop table" })).toBeNull();
    expect(passoDoAviso('paguei', { casa, b, mes: '2026-12-15', v: 10 })).toBeNull();
    expect(passoDoAviso('feita', null)).toBeNull();
  });
  it('a mesma resposta não marca duas vezes', () => {
    expect(chaveDaResposta('n1', 'feita')).toBe(chaveDaResposta('n1', 'feita'));
  });
});

describe('exemplo do lembrete da manhã (1ª tarefa feita)', () => {
  const hoje = new Date(2026, 11, 21, 10);
  const tarefa = (title: string, due_date: string, x: Record<string, unknown> = {}) => ({ title, due_date, status: 'open', assigned_to: null, ...x });
  it('usa as tarefas de verdade de hoje e amanhã, sem a que acabou de ser feita', () => {
    const ts = [tarefa('Lavar a louça', '2026-12-21'), tarefa('Tirar o lixo', '2026-12-22'), tarefa('Faxina', '2026-12-28'), tarefa('Arrumar a cama', '2026-12-21')];
    expect(exemploDaManha(ts, 'eu', 'Arrumar a cama', hoje)).toBe('Hoje: lavar a louça e tirar o lixo.');
  });
  it('não mostra a tarefa de outra pessoa nem a privada de outra pessoa', () => {
    const ts = [tarefa('Do Léo', '2026-12-21', { assigned_to: 'leo' }), tarefa('Segredo', '2026-12-21', { private: true, created_by: 'ana' })];
    expect(exemploDaManha(ts, 'eu', 'x', hoje)).toBe('Hoje: as tarefas do dia e as contas que vencem.');
  });
});
