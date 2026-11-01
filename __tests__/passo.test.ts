/* O Próximo passo: a trilha do fim do Hoje, os mesmos ids do PWA, e a borda Estreia ao terminar. */
import { novaEtapa, paraMarcar, progressoDaTrilha, ROTA_DO_PASSO, trilha, type EntradaTrilha } from '../src/dados/regras/passo';

const base = (o: Partial<EntradaTrilha> = {}): EntradaTrilha => ({ conclusoes: 0, compras: 0, membros: 1, sozinho: false, contasDaCasa: false, habitos: 0, avisos: false, guias: [], aparencia: false, ...o });

test('a trilha em ordem, um passo por vez, com os ids do PWA', () => {
  const xs = trilha(base());
  expect(xs.map(x => x.id)).toEqual(['ppnote', 'pptask', 'ppshop', 'ppinvite', 'ppbill', 'goal', 'pppush', 'pplook']);
  expect(xs.find(x => !x.feito)?.titulo).toBe('Anotar a sua primeira tarefa');
  expect(trilha(base({ tarefas: 1 })).find(x => !x.feito)?.titulo).toBe('Concluir uma tarefa');
});

test('o que não se aplica sai: dependente (sem conta da casa), sem avisos no aparelho, sem Hábitos', () => {
  const xs = trilha(base({ contasDaCasa: null, avisos: null, habitos: null }));
  expect(xs.map(x => x.id)).toEqual(['ppnote', 'pptask', 'ppshop', 'ppinvite', 'pplook']);
  // o hábito que a pessoa já fez continua contando, mesmo com Hábitos desligado depois
  expect(trilha(base({ habitos: null, guias: ['goal'] })).some(x => x.id === 'goal' && x.feito)).toBe(true);
});

test('passo feito uma vez fica feito (na conta), e o feito agora vai para a conta', () => {
  const xs = trilha(base({ conclusoes: 3, guias: ['ppshop'] }));
  expect(xs.filter(x => x.feito).map(x => x.id)).toEqual(['ppnote', 'pptask', 'ppshop']);
  expect(paraMarcar(xs, ['ppshop'])).toEqual(['ppnote', 'pptask']);
});

test('quem mora sozinho conclui o passo do convite', () => {
  const p = trilha(base({ sozinho: true })).find(x => x.id === 'ppinvite')!;
  expect(p).toMatchObject({ titulo: 'Contar que você mora sozinho', feito: true });
});

test('tudo feito: a etapa sobe para 2 (borda Estreia), uma vez', () => {
  const tudo = trilha(base({ conclusoes: 1, compras: 1, membros: 2, contasDaCasa: true, habitos: 1, avisos: true, aparencia: true }));
  expect(novaEtapa(tudo, 0)).toBe(2);
  expect(novaEtapa(tudo, 2)).toBeNull();
  expect(novaEtapa(trilha(base()), 0)).toBeNull();
});

test('a casa criada conta como o primeiro passo feito', () => {
  const xs = trilha(base());
  expect(progressoDaTrilha(xs)).toEqual({ feitos: 1, total: xs.length + 1 });
});

test('o "Me mostre" do convite abre a janela de convidar, não só a Casa', () => {
  expect(ROTA_DO_PASSO.convidar).toBe('/casa?abrir=convite');
  // anotar, avisos e aparência não são só uma tela: o Hoje cuida deles
  expect(ROTA_DO_PASSO.anotar).toBeUndefined();
});
