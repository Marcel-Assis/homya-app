/* Os dados de exemplo das telas (os mesmos dos prints das propostas): uma sessão falsa e a cópia da casa guardada no aparelho,
   para a web abrir sem internet, como no celular. Roda dentro da página (page.evaluate). */
module.exports = function montar({ paleta, fake, casa, carrinho, dinheiro, habitos, hojex }) {

      const uid = '00000000-0000-4000-8000-000000000001', ref = 'btxhdniugpyfmhtspiqj';
      const sess = { access_token: 'x', refresh_token: 'y', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: uid, email: 'gus@exemplo.com', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01' } };
      localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(sess));
      localStorage.setItem(`homya-casas-${uid}`, JSON.stringify(fake === 'vazio' ? [] : [
        { id: 'c1', name: 'Casa do Gus e do Marcel', invite_code: 'ABC', display_name: 'Gus', avatar: null, member_count: 2, active: true },
        { id: 'c2', name: 'Casa da praia', invite_code: 'XYZ', display_name: 'Gus', avatar: null, member_count: 4, active: false }]));
      localStorage.setItem(`homya-casa-${uid}`, JSON.stringify('c1'));
      const H = new Date(), ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const hoje = ymd(H), ontem = ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - 1)), mes = hoje.slice(0, 8) + '01';
      const t = (title, o = {}) => ({ id: title, household_id: 'c1', title, due_date: hoje, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, ...o });
      const at = h => { const d = new Date(); d.setHours(h, 12, 0, 0); return d.toISOString(); };
      const dados = fake === 'livre' ? { tarefas: [], conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: uid, display_name: 'Gus', avatar: null }], compras: [], frequentes: [], idas: [], itensIdas: [], mercado: { valor: null, periodo: null, loja: null }, secoes: {}, outros: [], eans: {} } : {
        tarefas: [t('Tirar o lixo reciclável', { due_date: ontem }), t('Regar as plantas da varanda'), t('Levar o Thor para passear', { due_time: '19:00:00' }), t('Tomar remédio', { due_time: '21:00:00', private: true }), t('Trocar a roupa de cama'), t('Limpar o banheiro', { assigned_to: 'ma' })],
        conclusoes: [{ id: 'k1', task_id: 'x', title: 'Lavar a louça', user_id: uid, completed_at: at(8) }, { id: 'k2', task_id: 'y', title: 'Varrer a sala', user_id: 'ma', completed_at: at(9) }],
        contas: [{ id: 'b1', title: 'Internet', amount: 119.9, due_day: H.getDate(), recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01T00:00:00Z' }],
        pagamentos: [],
        compromissos: [{ id: 'e1', title: 'Dentista da Ana', on_day: hoje, at_time: '15:30:00', end_day: null, private: false, created_by: 'ma', yearly: false }],
        membros: [{ user_id: uid, display_name: 'Gus', avatar: null }, { user_id: 'ma', display_name: 'Marcel', avatar: null }],
        compras: (carrinho ? [['Leite', '12 un', 52.9], ['Banana', '1 kg', 6.99], ['Pão de forma', null, null]] : []).map(([title, quantity, price], k) => ({ id: 'k' + k, title, quantity, price, checked: true, checked_at: at(10 + k) }))
          .concat([['Leite', null], ['Banana', '1 kg'], ['Tomate', '6 un'], ['Pão de forma', null], ['Frango', '1 kg'], ['Queijo mussarela', '300 g'], ['Arroz', '5 kg'], ['Café', null], ['Detergente', '2 un'], ['Papel higiênico', '12 rolos'], ['Ração do Thor', null]].filter(([t]) => !carrinho || !['Leite', 'Banana', 'Pão de forma'].includes(t)).map(([title, quantity], k) => ({ id: 's' + k, title, quantity, checked: false }))),
        frequentes: [['Ovos', '30 un', 9], ['Feijão', '1 kg', 7], ['Iogurte', null, 6], ['Sabão em pó', null, 4], ['Leite', null, 12], ['Alface', null, 3]].map(([title, quantity, uses]) => ({ id: 'f' + title, title, quantity, uses })),
        idas: [{ id: 'p1', purchased_on: ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - 5)), store: 'Pão de Açúcar', total: 287.4, item_count: 14, priced_count: 14, created_by: uid }, { id: 'p2', purchased_on: ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - 12)), store: 'Atacadão', total: 412.15, item_count: 22, priced_count: 21, created_by: 'ma' }],
        itensIdas: [['Café', '500 g', 19.9, 'p2'], ['Leite', '12 un', 51.6, 'p2'], ['Arroz', '5 kg', 29.5, 'p2']].map(([title, quantity, price, purchase_id], k) => ({ id: 'j' + k, purchase_id, title, quantity, price })).concat([['Leite', '12 un', 54.9], ['Banana', '1 kg', 6.49], ['Tomate', '6 un', 8.9], ['Frango', '1 kg', 18.9], ['Arroz', '5 kg', 27.9], ['Café', '500 g', 21.5], ['Detergente', '2 un', 5.98]].map(([title, quantity, price], k) => ({ id: 'i' + k, purchase_id: 'p1', title, quantity, price }))),
        mercado: { valor: 800, periodo: 'month', loja: null }, secoes: {},
        outros: [['Farmácia', 'Protetor solar', 59.9, null, false], ['Farmácia', 'Dipirona', 12.5, 30, false], ['Farmácia', 'Fio dental', null, null, false], ['Farmácia', 'Vitamina D', 42, 30, true], ['Pet', 'Areia do gato', 34.9, 15, false], ['Presentes', 'Livro para a Ana', null, null, false]]
          .map(([list, title, price, repeat_days, done], k) => ({ id: 'o' + k, list, title, price, link: null, done, done_at: done ? at(9) : null, created_by: uid, repeat_days, repeat_until: null, private: list === 'Presentes', room: null })),
        eans: {},
        receitas: [{ id: 'rc1', title: 'Strogonoff de frango', items: ['600 g de peito de frango', '1 creme de leite', '1 vidro de champignon', 'Arroz'], servings: 4, minutes: 35, kcal: 520, steps: 'Corte o frango em cubos.\nDoure o frango por 10 minutos.\nJunte o creme de leite e o champignon.', private: false, created_by: uid, created_at: at(8), updated_at: null }],
        pets: [{ id: 'pt1', household_id: 'c1', name: 'Mel', kind: 'cao', birth: '2022-03-10', weight: 12.5, breed: 'Vira-lata', vet: null, food_name: 'Ração Premier 10 kg', food_days: 40, food_since: ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - 37)), food_price: 189.9, private: false, created_by: uid, created_at: at(8), updated_at: null }],
        pratos: [{ id: 'pr1', day: hoje, meal: 'jantar', recipe_id: 'rc1', title: 'Strogonoff de frango', cook: uid, eaten: false, private: false, created_by: uid, created_at: at(8), updated_at: null }],
      };
      if (dinheiro) {
        const mk = n => { const d = new Date(H.getFullYear(), H.getMonth() + n, 1); return ymd(d); };
        const ant = mk(-1), tres = mk(-3);
        const c = (id, title, o = {}) => ({ id, title, amount: null, due_day: 10, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: tres, assigned_to: null, currency: null, split: null, yearly: false, created_at: tres + 'T12:00:00Z', created_by: uid, category: null, amount_hist: null, ...o });
        dados.contas = [c('b1', 'Internet', { amount: 119.9, due_day: H.getDate() }), c('a1', 'Aluguel', { amount: 2400, due_day: 5, assigned_to: 'ma' }), c('a2', 'Condomínio', { amount: 650, due_day: 10, split: { mode: 'eq', parts: [{ u: uid }, { u: 'ma' }] } }),
          c('a3', 'Luz', { variable: true, due_day: 24 }), c('a4', 'Água', { variable: true, due_day: 27 }), c('a5', 'Netflix', { amount: 55.9, due_day: 25, private: false }),
          c('a6', 'Celular novo', { amount: 189.9, due_day: 28, installments: 10 }), c('a7', 'Academia', { amount: 119, due_day: 18, private: true })];
        const pg = (id, bill_id, month, amount, paid_by, paid_on) => ({ id, bill_id, month, amount, paid: true, paid_by, paid_on });
        dados.pagamentos = [pg('p1', 'a1', mes, 2400, 'ma', mes.slice(0, 8) + '05'), 
          pg('q1', 'a1', ant, 2400, 'ma', ant.slice(0, 8) + '05'), pg('q2', 'a2', ant, 650, uid, ant.slice(0, 8) + '10'), pg('q3', 'a3', ant, 182.4, uid, ant.slice(0, 8) + '24'),
          pg('q4', 'a4', ant, 96.3, 'ma', ant.slice(0, 8) + '27'), pg('q5', 'b1', ant, 119.9, uid, ant.slice(0, 8) + '21'), pg('q6', 'a5', ant, 55.9, uid, ant.slice(0, 8) + '25'), pg('q7', 'a6', ant, 189.9, uid, ant.slice(0, 8) + '28')];
        const g = (id, title, amount, dias, category, user_id = uid) => ({ id, user_id, title, amount, category, day: ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - dias)), private: false, bill_id: null, created_at: at(9) });
        dados.gastos = [g('g1', 'Padaria', 18.5, 0, '🍽️ Comer fora'), g('g2', 'Uber', 32.4, 1, 'Transporte', 'ma'), g('g3', 'Farmácia', 47.9, 3, 'Saúde'), g('g4', 'iFood', 64, 6, '🍽️ Comer fora', 'ma'), g('g5', 'Cinema', 58, 9, '🎉 Lazer')];
        dados.rendas = dinheiro === 'semrenda' ? [] : [{ user_id: uid, amount: 3500, shared: true, currency: null, months: {}, sources: [
          { id: 's1', nome: 'Salário', jeito: 'partes', partes: [{ dia: 5, v: 2000 }, { dia: 20, v: 1100 }], util: true },
          { id: 's2', nome: 'Aluguel do quarto', jeito: 'uma', partes: [{ dia: 10, v: 400 }] },
          { id: 's3', nome: 'Freelas', jeito: 'cai', partes: [{ dia: 1, v: 500 }] }] }, { user_id: 'ma', amount: 5800, shared: true, currency: null, months: {} }];
        dados.extras = [[1, 700], [2, 900], [3, 800]].map(([n, amount]) => ({ id: 'x' + n, user_id: uid, title: 'Freelas', amount, currency: null, month: mk(-n), recurring: false, private: false, source: 's3', created_at: mk(-n) + 'T12:00:00Z' })); dados.aportes = [];
        dados.partes = [{ id: 'sh1', bill_id: 'a2', month: mes, user_id: 'ma', amount: 325, paid_on: mes.slice(0, 8) + '09' }, { id: 'sh2', bill_id: 'a2', month: ant, user_id: uid, amount: 650, paid_on: ant.slice(0, 8) + '10' }];
        dados.gastos[3] = { ...dados.gastos[3], split: true };
        /* compras parceladas no cartão (Finanças completa, lote 1b): TV 10x com 7 faltando, Celular 6x com 2 faltando */
        const parc = (gid, nome, n, i0, v) => Array.from({ length: n }, (_, j) => j + 1).filter(i => i >= i0 - 2).map(i => { const m = mk(i - i0); return { id: `${gid}${i}`, user_id: uid, title: `${nome} (${i}/${n})`, amount: v, category: 'Casa', day: m.slice(0, 8) + '08', private: true, bill_id: null, created_at: at(9), parcela: { g: gid, i, n } }; });
        dados.gastos.push(...parc('tv', 'TV', 10, 4, 150), ...parc('ce', 'Celular', 6, 5, 150), ...parc('ge', 'Geladeira', 12, 6, 170));
        dados.acertos = [];
        dados.membros = [{ user_id: uid, display_name: 'Gus', avatar: null, role: 'adult', pix: 'gus@exemplo.com' }, { user_id: 'ma', display_name: 'Marcel', avatar: null, role: 'adult', pix: '11999990000' }];
        dados.carros = [{ id: 'car', name: 'Gol', active: true, private: false, kind: 'car', budget: 40, budget_unit: 'l', budget_period: 'week', created_by: uid }];
        const dd = n => ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - n));
        dados.abastecimentos = [[200, 41000, 120, 5.89, 'g'], [210, 41470, 60, 5.99, 'g'], [150, 41720, 40, 3.99, 'e'], [220, 42210, 15, 6.09, 'g'], [190, 42660, 4, 6.19, 'g']].map(([amount, km, n, price, fuel], i) => ({ id: 'f' + i, car_id: 'car', on_day: dd(n), amount, km, price, fuel, full_tank: fuel === 'g', paid_by: i % 2 ? 'ma' : uid, created_by: uid, created_at: dd(n) + 'T10:00:00Z' }));
        dados.itensCarro = [{ id: 'oleo', car_id: 'car', title: 'Troca de óleo', active: true, every_months: 6, every_km: 5000, warn_days: 7, hist: [{ d: dd(150), v: 280, km: 38200 }] }];
        dados.itensCarro.push({ id: 'pneu', car_id: 'car', title: 'Alinhamento e balanceamento', active: true, every_months: 6, every_km: 10000, warn_days: 7, hist: [{ d: dd(60), v: 160 }] });
        dados.cotacaoCasa = null; dados.planoDinheiro = null;
        const ob = (id, title, kind, target, o = {}) => ({ id, title, emoji: null, kind, target, due: null, private: false, contrib: 'all', contributors: [], bill_id: null, status: 'active', created_by: uid, created_at: dd(70) + 'T10:00:00Z', ...o });
        dados.objetivos = [ob('o1', 'Viagem para o Nordeste', 'save', 8000, { due: ymd(new Date(H.getFullYear() + 1, 6, 31)), bill_id: 'gv' }), ob('o2', 'Reserva de emergência', 'save', 15000, { private: true, contrib: 'me' }), ob('o3', 'Cartão Nubank', 'debt', 3200, { cfg: { juros: 12, minimo: 380, dia: 15 } }),
          ob('o4', 'Empréstimo', 'debt', 2400, { private: true, contrib: 'me', cfg: { juros: 3, minimo: 150, dia: 10 } }), ob('o5', 'Crediário da loja', 'debt', 600, { private: true, contrib: 'me', cfg: { minimo: 100 } })];
        // Finanças completa: o plano das dívidas (money_coach, v217)
        dados.coach = { porMes: 1000, ordem: 'juros', checkup: { r: { objetivo: 'dividas', fim: 'cartao', dividas: 'cartao', imprevisto: 'parcelo', anota: 'as-vezes' }, em: '2026-12-12T10:00:00Z' } };
        dados.contas.push(c('gv', 'Guardar: Viagem para o Nordeste', { amount: 600, due_day: 15, category: 'Guardar', start_month: ant }));
        dados.pagamentosGuardar = [pg('gp1', 'gv', ant, 600, uid, ant.slice(0, 8) + '15')]; dados.pagamentos.push(dados.pagamentosGuardar[0]);
        const le = (id, goal_id, user_id, amount, n) => ({ id, goal_id, user_id, amount, note: null, on_day: dd(n), created_at: dd(n) + 'T10:00:00Z' });
        dados.lancamentos = [le('l1', 'o1', 'ma', 900, 20), le('l2', 'o1', uid, 400, 8), le('l3', 'o2', uid, 4200, 30), le('l4', 'o2', uid, -300, 5), le('l5', 'o3', uid, 800, 25), le('l6', 'o3', 'ma', 400, 3)];
      }
      if (habitos) {
        const dd = n => ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - n));
        const h = (id, title, kind, target, o = {}) => ({ id, title, emoji: null, kind, target, start_value: null, unit: null, period: 'week', due: null, private: false, contrib: 'me', contributors: [], bill_id: null, task_title: null, steps: null, status: 'active', done_at: null, created_by: uid, created_at: dd(60) + 'T10:00:00Z', sleep: null, cfg: null, ...o });
        dados.habitos = [
          h('hw', 'Beber água', 'water', 2000, { unit: 'ml', period: 'day', cfg: { cup: 250, every: 120, from: '08:00', to: '22:00' } }),
          h('hr', 'Leitura', 'read', 20, { unit: 'páginas', period: 'day', cfg: { books: [{ id: 'b1', t: 'Torto arado', n: 264, at: 118 }], cur: 'b1' } }),
          h('hc', 'Corrida', 'run', 15, { unit: 'km', cfg: { mode: 'km' } }),
          h('hg', 'Treino', 'gym', 3, { unit: 'treinos', cfg: { ex: [{ id: 'e1', n: 'Supino' }, { id: 'e2', n: 'Remada' }, { id: 'e3', n: 'Agachamento' }], plan: [{ id: 'p1', n: 'Superiores', wd: [1, 4], ex: ['e1', 'e2'] }, { id: 'p2', n: 'Pernas', wd: [2, 5], ex: ['e3'] }] } }),
          h('hs', 'Dormir melhor', 'sleep', 8, { unit: 'h', sleep: { mode: 'hours', bed: '23:00', wake: '07:00', days: [0, 1, 2, 3, 4, 5, 6] } }),
          h('hm', 'Humor', 'mood', 7, { private: true }),
          h('hh', 'Meditar', 'habit', 5, { emoji: '🧘' }),
          h('hk', 'Respirar', 'calm', 1, { unit: 'vezes', period: 'day', cfg: { mode: 'breathe', min: 5 } }),
          h('hp', 'Inglês', 'habit', 3, { emoji: '🇬🇧', status: 'paused', cfg: { pauses: [[dd(2), null]] } }),
          h('hd', 'Dieta', 'diet', 1, { period: 'day', cfg: { body: { kg: 78, cm: 178, age: 34, sex: 'm', obj: 'perder' }, meals: [
            { id: 'm1', n: 'Café da manhã', at: '07:30', foods: [{ id: 'a1', n: 'Pão francês', q: 2, u: 'un' }, { id: 'a2', n: 'Ovo', q: 2, u: 'un' }, { id: 'a3', n: 'Leite', q: 200, u: 'ml' }] },
            { id: 'm2', n: 'Almoço', at: '12:30', foods: [{ id: 'a4', n: 'Arroz', q: 150, u: 'g', cz: true }, { id: 'a5', n: 'Feijão', q: 100, u: 'g', cz: true }, { id: 'a6', n: 'Peito de frango', q: 150, u: 'g', cz: true }] },
            { id: 'm3', n: 'Lanche', at: '', foods: [{ id: 'a7', n: 'Banana', q: 1, u: 'un' }, { id: 'a8', n: 'Iogurte natural', q: 170, u: 'g' }] },
            { id: 'm4', n: 'Jantar', at: '20:00', foods: [{ id: 'a9', n: 'Batata-doce', q: 200, u: 'g', cz: true }, { id: 'a10', n: 'Carne moída', q: 150, u: 'g', cz: true }] }] } }),
          h('hl', 'Muay thai', 'fight', 3, { unit: 'dias', cfg: { rounds: 5, work: 180, rest: 60, warn: true, wd: [] } }),
        ];
        // a rotina (12x36): hoje é Trabalho; o treino do bloco da folga mostra o plano da semana
        const B = (id, t, o = {}) => ({ id, t, ...o });
        dados.habitos.push(h('rt', 'Rotina', 'rotina', null, { private: true, contrib: 'me', cfg: { v: 1, aviso: 45, escalas: [{ desde: dd(20), nome: '12x36', ciclo: ['trab', 'folga'] }], tipos: [
          { id: 'trab', nome: 'Trabalho', icone: 'trabalho', blocos: [B('ta', 'Acordar', { papel: 'acordar', h: '05:30' }), B('ti', 'Ir para o trabalho', { h: '06:10', dur: 50, itens: [B('i1', 'Levar a marmita')] }),
            B('tt', 'Plantão', { papel: 'turno', h: '07:00', dur: 720 }), B('tv', 'Voltar para casa', { h: '19:00', dur: 50 }), B('tj', 'Jantar', { h: '20:00', dur: 45 }),
            B('tb', 'Antes de dormir', { papel: 'antes', antes: 45, itens: [B('i2', 'Separar o uniforme'), B('i3', 'Tomar o remédio')] }), B('td', 'Dormir', { papel: 'dormir', h: '22:30' })] },
          { id: 'folga', nome: 'Folga', icone: 'folga', blocos: [B('fa', 'Acordar', { papel: 'acordar', h: '08:00' }), B('fr', 'Treino', { h: '09:00', dur: 60, liga: { k: 'habito', id: 'hg', plano: 'semana' } }),
            B('fq', 'Tarefas da casa', { h: '14:00', qd: true }), B('fm', 'Mercado', { h: '17:00', dur: 60, liga: { k: 'mercado' } }),
            B('fb', 'Antes de dormir', { papel: 'antes', antes: 45, itens: [B('i4', 'Ler 20 páginas')] }), B('fd', 'Dormir', { papel: 'dormir', h: '23:00' })] }] } }));
        const e = (id, goal_id, amount, n, o = {}) => ({ id, goal_id, user_id: uid, amount, note: null, on_day: dd(n), created_at: dd(n) + 'T10:00:00Z', ...o });
        dados.entradas = [e('w0', 'hw', 1250, 0)];
        for (let i = 1; i < 40; i++) dados.entradas.push(e('w' + i, 'hw', 1500 + (i * 137) % 900, i));
        /* fazer junto (v224): a Corrida com o Marcel (o resumo dele é só o que ele mostra) e o convite dele para a água */
        const seg = (H.getDay() + 6) % 7, dsem = Array.from({ length: 7 }, (_, i) => (i > seg ? '-' : i % 3 === 2 ? '0' : '1')).join('');
        dados.duplas = [
          { id: 'du1', household_id: 'c1', created_by: uid, partner: 'ma', goal_a: 'hc', goal_b: 'mc', kind: 'run', title: 'Corrida', status: 'active', view_a: null,
            view_b: { p: 0.6, t: '6 de 10 km', e: '2 km a mais que na semana passada', d: dsem, h: 1, q: hoje }, cheer_a: null, cheer_b: hoje, created_at: dd(20) + 'T10:00:00Z', accepted_at: dd(20) + 'T10:05:00Z' },
          { id: 'du2', household_id: 'c1', created_by: 'ma', partner: uid, goal_a: 'mw', goal_b: null, kind: 'water', title: 'Beber água', status: 'open', view_a: null, view_b: null, cheer_a: null, cheer_b: null, created_at: dd(0) + 'T09:00:00Z', accepted_at: null },
        ];
        for (let i = 1; i < 30; i += 1) if (i % 4) dados.entradas.push(e('r' + i, 'hr', 12 + (i * 7) % 20, i, { note: 'b1' }));
        [1, 3, 6, 8, 10, 13, 15, 17, 20, 22].forEach((n, i) => dados.entradas.push(e('c' + n, 'hc', 4 + (i % 3) * 1.5, n, { note: String(26 + i % 4 * 3) })));
        [1, 3, 8, 10].forEach(n => dados.entradas.push(e('g' + n, 'hg', 60 + n, n, { note: 'e1|3|10', info: { s: [[60, 10], [60, 10], [62, 8]] } })));
        // a dieta: as refeições marcadas de cada dia (hoje, café e almoço); a corrida de hoje com as kcal do relógio; a luta em dias soltos
        for (let i = 0; i < 16; i++) if (i % 5 !== 4) { const m = i === 0 ? ['m1', 'm2'] : ['m1', 'm2', 'm3', 'm4'].filter((_, k) => (i + k) % 6); dados.entradas.push(e('d' + i, 'hd', m.length, i, { info: { m } })); }
        dados.entradas.push(e('c0', 'hc', 5, 0, { note: '29', info: { kc: 410 } }));
        [0, 2, 4, 7, 9, 11].forEach(n => dados.entradas.push(e('l' + n, 'hl', 1, n, n === 4 ? { info: { kc: 620 } } : {})));
        for (let i = 1; i < 21; i++) dados.entradas.push(e('s' + i, 'hs', 6.5 + (i % 5) * 0.4, i, { note: '23:10|07:00' }));
        for (let i = 0; i < 20; i++) dados.entradas.push(e('m' + i, 'hm', 2 + (i % 4), i, { note: i % 3 ? 'Trabalho' : 'Sono, Família' }));
        [0, 2, 3, 5, 9, 11].forEach(n => dados.entradas.push(e('h' + n, 'hh', 1, n)));
        dados.notasSemana = [];
        dados.perfil = { stats: { members: [{ user_id: uid, total_points: 742, tasks_done: 86, best_streak: 12, streak: { n: 5 } }, { user_id: 'ma', total_points: 610, tasks_done: 70, best_streak: 9 }], weeks_hit: 3, weeks: 6, purchases_priced: 4, badges: [] },
          presente: { from: dd(2), carry: 40, owned: [103, 118, 131], today: false }, planos: [], flags: { planos: true }, ocultos: [], nomeRanking: null };
        dados.membros = [{ user_id: uid, display_name: 'Gus', avatar: null, border: 118, title: null, steps_stage: 2 }, { user_id: 'ma', display_name: 'Marcel', avatar: null }];
      }
      if (casa) {
        const dd = n => ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() - n));
        const seg = dd((H.getDay() + 6) % 7), ago = m => new Date(Date.now() - m * 6e4).toISOString();
        const atDia = (n, h) => { const d = new Date(H.getFullYear(), H.getMonth(), H.getDate() - n, h, 10); return d.toISOString(); };
        dados.membros = [{ user_id: uid, display_name: 'Gus', avatar: null, role: 'adult', border: 118 }, { user_id: 'ma', display_name: 'Marcel', avatar: null, role: 'adult' }, { user_id: 'an', display_name: 'Ana', avatar: null, role: 'adult' }];
        const T = (id, title, c, o = {}) => ({ id, household_id: 'c1', title, due_date: hoje, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: 7, points: 10, created_by: uid, created_at: dd(60) + 'T10:00:00Z', opts: { c }, ...o });
        dados.tarefas = [T('t1', 'Lavar a louça', 'cozinha', { recurrence_days: 1, assigned_to: uid }), T('t2', 'Limpar o fogão', 'cozinha', { due_date: dd(-3) }), T('t3', 'Lavar o box', 'banheiro', { due_date: dd(-2), assigned_to: 'an' }),
          T('t4', 'Aspirar a sala', 'sala', { due_date: dd(-4) }), T('t5', 'Trocar a roupa de cama', 'quartos', { due_date: dd(1) }), T('t6', 'Lavar a roupa', 'servico', { due_date: dd(-1), assigned_to: 'ma' }),
          T('t7', 'Regar as plantas', 'varanda', { recurrence_days: 2, due_date: dd(-1) }), T('t8', 'Tirar o lixo', 'cozinha', { recurrence_days: 2, due_date: dd(-2) })];
        const C = (id, task_id, title, user_id, n, h, o = {}) => ({ id, task_id, title, user_id, completed_at: atDia(n, h), points: 10, on_time: true, private: false, ...o });
        dados.conclusoes = [];
        const quem = [uid, 'ma', 'an'], tk = ['t1', 't8', 't3', 't4', 't6', 't7', 't5', 't2'];
        for (let n = 0; n < 24; n++) for (let k = 0; k < 3; k++) if ((n + k) % 2 === 0) { const t = dados.tarefas.find(x => x.id === tk[(n + k) % tk.length]); dados.conclusoes.push(C('c' + n + k, t.id, t.title, quem[(n * 2 + k) % 3], n, 8 + k * 3, { on_time: (n + k) % 7 !== 0 })); }
        dados.conclusoes.push({ id: 'cm1', task_id: 't1', title: 'Lavar a louça', user_id: 'ma', completed_at: ago(40), points: 10, on_time: true, private: false });
        dados.conclusoes.sort((a, b) => b.completed_at.localeCompare(a.completed_at));
        dados.casa = { nome: 'Casa do Gus e do Marcel', convite: 'ABC123', metaFixa: null, modoMeta: 'auto', premio: 'Pizza na sexta', modoPremio: 'goal', regras: null, comodos: null, liga: 2, ligaPublica: true, harmonia: null, sozinho: false };
        dados.metasSemana = {};
        dados.votos = [{ id: 'v1', kind: 'goal', task_id: null, change: { goal_mode: 'fixed', week_goal: 300 }, created_by: 'ma', yes_ids: ['ma'], no_ids: [], status: 'open', created_at: ago(90), ends_at: new Date(Date.now() + 864e5).toISOString() }];
        dados.recados = [{ id: 'r1', user_id: 'an', body: 'Chego tarde hoje, guardem janta!', created_at: ago(200) }];
        dados.compras = dados.compras.map((i, k) => k < 3 ? { ...i, added_by: 'an', created_at: ago(12) } : i);
        dados.contas = [{ id: 'bi', title: 'Internet', amount: 99.9, due_day: 21, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: null }];
        dados.pagamentos = [{ id: 'pi', bill_id: 'bi', month: hoje.slice(0, 8) + '01', amount: 99.9, paid: true, paid_by: 'ma', paid_on: hoje }];
        dados.perfil = { ...(dados.perfil || {}), stats: null, presente: null, planos: [], flags: {}, ocultos: [], nomeRanking: null };
      }
      if (hojex) {
        const am = ymd(new Date(H.getFullYear(), H.getMonth(), H.getDate() + 1));
        dados.contas.push({ id: 'b2', title: 'Luz', amount: null, due_day: H.getDate(), recurring: true, month: null, active: true, variable: true, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01T00:00:00Z' });
        dados.tarefas.push(t('Levar o carro na revisão', { due_date: am, due_time: '09:00:00' }), t('Lavar a louça', { recurrence_days: 1 }));
        dados.compromissos.push({ id: 'e2', title: 'Reunião da escola', on_day: am, at_time: '18:30:00', end_day: null, private: false, created_by: uid, yearly: false });
        dados.contas.push({ id: 'b3', title: 'Condomínio', amount: 650, due_day: +am.slice(8), recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01T00:00:00Z' });
        dados.casa = { nome: 'Casa do Gus e do Marcel', convite: 'ABC123', metaFixa: 200, modoMeta: 'fixed', premio: 'Pizza na sexta', modoPremio: 'goal', regras: null, comodos: null, liga: 2, ligaPublica: true, harmonia: null, sozinho: false, avatar: '🏡', moldura: null };
        dados.metasSemana = {}; dados.votos = []; dados.recados = []; dados.habitos = []; dados.entradas = [];
        dados.membros = [{ user_id: uid, display_name: 'Gus', avatar: null, role: 'adult', steps_stage: hojex === '2' ? 2 : 0, border: null }, { user_id: 'ma', display_name: 'Marcel', avatar: null, role: 'adult' }];
        dados.perfil = { stats: null, presente: null, planos: [], flags: {}, ocultos: [], nomeRanking: null, guias: ['ppshop'], telas: {} };
      }
      localStorage.setItem(`homya-dados-${uid}-c1`, JSON.stringify(dados)); // a cópia é por pessoa e casa (R1, src/dados/copiaLocal.ts)
      localStorage.setItem('homya-aparencia', JSON.stringify({ modo: 'auto', paleta }));
};
