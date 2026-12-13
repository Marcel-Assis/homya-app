/* Link que veio de dado só abre página da web (pente fino de segurança, 13/12/2026): um "javascript:" que alguém da casa gravasse
   no "Link da loja" rodaria código no navegador de quem tocasse em "Abrir o link". */
import { linkSeguro } from '@/lib/abrirLink';

describe('linkSeguro', () => {
  it('deixa passar http e https', () => {
    expect(linkSeguro('https://loja.com.br/produto?x=1')).toBe('https://loja.com.br/produto?x=1');
    expect(linkSeguro('  http://loja.com  ')).toBe('http://loja.com/');
  });
  it('barra javascript:, data:, intent: e outros esquemas', () => {
    for (const ruim of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', ' javascript:alert(1)', 'data:text/html,<b>x</b>', 'intent://x#Intent;end', 'tel:123', 'file:///etc/passwd', 'homya://pagar']) {
      expect(linkSeguro(ruim)).toBeNull();
    }
  });
  it('barra vazio e texto que não é endereço', () => {
    expect(linkSeguro('')).toBeNull();
    expect(linkSeguro(null)).toBeNull();
    expect(linkSeguro(undefined)).toBeNull();
    expect(linkSeguro('loja.com')).toBeNull();
    expect(linkSeguro('https://')).toBeNull();
  });
});
