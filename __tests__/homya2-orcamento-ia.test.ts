import { iniciarLivroIA, reservarIA, reconciliarIA, type LimitesIA, type PedidoIA } from '../src/homya2/inteligencia/orcamento';
const limites:LimitesIA={contaDia:10,contaMes:20,globalDia:15,globalMes:30,proativoDia:3,simultaneasConta:2};
const p:PedidoIA={id:'a1',conta:'lab-a',finalidade:'assistencia',provedor:'fake',maximo:6,agora:new Date('2026-11-29T12:00:00Z'),consentimento:true,provedoresPermitidos:['fake']};
describe('simulador de orçamento IA',()=>{
  it('reserva máximo, não autoriza duplicata e aplica limites por conta e global',()=>{
    const a=reservarIA(iniciarLivroIA(),limites,p);
    expect(a.estado).toBe('reservado');
    expect(reservarIA(a.livro,limites,p).estado).toBe('duplicado');
    expect(reservarIA(a.livro,limites,{...p,id:'a2'}).estado).toBe('limite');
    const b=reservarIA(a.livro,limites,{...p,id:'b1',conta:'lab-b'});
    expect(b.estado).toBe('reservado');
    expect(reservarIA(b.livro,limites,{...p,id:'c1',conta:'lab-c'}).estado).toBe('limite');
  });
  it('não chama sem consentimento, fornecedor permitido ou custo conhecido; separa proatividade',()=>{
    const l=iniciarLivroIA();
    expect(reservarIA(l,limites,{...p,consentimento:false}).estado).toBe('negado');
    expect(reservarIA(l,limites,{...p,provedor:'outro'}).estado).toBe('negado');
    expect(reservarIA(l,limites,{...p,maximo:NaN}).estado).toBe('negado');
    expect(reservarIA(l,limites,{...p,finalidade:'proatividade'}).estado).toBe('limite');
  });
  it('mantém reserva sem recibo, reconcilia uma vez, libera saldo e isola conta',()=>{
    const a=reservarIA(iniciarLivroIA(),limites,p);
    expect(reconciliarIA(a.livro,p.id,'lab-b',0).estado).toBe('pendente');
    expect(reconciliarIA(a.livro,p.id,p.conta,null).livro).toBe(a.livro);
    const b=reconciliarIA(a.livro,p.id,p.conta,2);
    expect(b.estado).toBe('reconciliado');
    expect(reconciliarIA(b.livro,p.id,p.conta,2).estado).toBe('duplicado');
    expect(reconciliarIA(b.livro,p.id,p.conta,3).estado).toBe('divergente');
    expect(reservarIA(b.livro,limites,{...p,id:'a2'}).estado).toBe('reservado');
  });
  it('registra excesso real e bloqueia novas reservas sem apagar custo',()=>{
    const a=reservarIA(iniciarLivroIA(),limites,p);
    const b=reconciliarIA(a.livro,p.id,p.conta,7);
    expect(b.estado).toBe('excesso');
    expect(b.livro.reservas[0].real).toBe(7);
    expect(reservarIA(b.livro,limites,{...p,id:'a2'}).estado).toBe('bloqueado');
  });
  it('janela diária reseta mas mensal permanece; pendências limitam simultaneidade',()=>{
    const a=reservarIA(iniciarLivroIA(),limites,p);
    const b=reservarIA(a.livro,limites,{...p,id:'a2',agora:new Date('2026-11-30T12:00:00Z')});
    expect(b.estado).toBe('reservado');
    expect(reservarIA(b.livro,limites,{...p,id:'a3',agora:new Date('2026-12-01T12:00:00Z')}).estado).toBe('limite');
    const c=reconciliarIA(b.livro,p.id,p.conta,6);
    expect(reservarIA(c.livro,{...limites,contaMes:10},{...p,id:'a3',agora:new Date('2026-11-30T12:00:00Z'),maximo:1}).estado).toBe('limite');
  });
});
