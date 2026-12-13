/* Receitas no conector e na Mya (Gus 13/12/2026, DEC-M-170): as MESMAS regras do app, copiadas porque a função não importa src/.
   - dobrar, chaveProduto e lerQtd: src/dados/regras/anotar.ts
   - a base de alimentos (BASE, daBase, buscarAlimentos, gramas, nutrientes): src/dados/regras/habitos/alimentos.ts
   - lerMedida e paraComparar: src/dados/regras/medidas.ts
   - o que vai, o que falta, kcal e macros, passos e custo: src/dados/regras/cardapio.ts
   __tests__/mcp-receitas.test.ts confere que dão o mesmo resultado do app: mudou lá, mude aqui. */

// @ts-ignore o Deno exige a extensão .ts; o tsc do app só aceitaria com allowImportingTsExtensions
import { somarDias } from './blocos.ts';

/* ---------- anotar.ts ---------- */
export const dobrar = (s: string) => s.split('').map(c => c.normalize('NFD')[0] || c).join('').toLowerCase();
/* chave do produto (pkey do PWA): "Ovos" = "ovo", "Molho de tomate" = "molho tomate" */
const sing = (w: string) =>
  w.length < 4 ? w : /(oes|aes|aos)$/.test(w) ? w.slice(0, -3) + 'ao' : /[aeo]is$/.test(w) && w.length > 4 ? w.slice(0, -2) + 'l' : /[rz]es$/.test(w) ? w.slice(0, -2) : /[aeiou]s$/.test(w) ? w.slice(0, -1) : w;
export const chaveProduto = (t: string) =>
  dobrar(String(t).trim()).replace(/\s+/g, ' ').replace(/[-–]/g, ' ').split(' ').filter(w => w && !['de', 'da', 'do', 'das', 'dos', 'e'].includes(w)).map(sing).join(' ');
const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const UNID_QTD: Record<string, string> = { kg: 'kg', quilo: 'kg', quilos: 'kg', g: 'g', gramas: 'g', l: 'L', litro: 'L', litros: 'L', ml: 'ml', un: 'un', unidade: 'un', unidades: 'un', pacote: 'pct', pacotes: 'pct', pct: 'pct', caixa: 'cx', caixas: 'cx', cx: 'cx', duzia: 'dz', dz: 'dz', lata: 'lata', latas: 'lata' };
export function lerQtd(texto: string) {
  const t = String(texto).replace(/^\s*(?:comprar|compra|pegar|falta|acabou(?:\s+o|\s+a)?)\s+/i, '').trim().replace(/\s+/g, ' ');
  const limpo = (s: string) => maiuscula(s.replace(/^(?:de|da|do|das|dos)\s+/i, '').trim());
  const un = (n: string, w: string) => {
    const u = UNID_QTD[dobrar(w).replace(/\.$/, '')];
    if (!u) return null;
    const v = Number(n.replace(',', '.'));
    return u === 'dz' ? `${v * 12} un` : `${n.replace('.', ',')} ${u}`;
  };
  let m = t.match(/^(\d+(?:[.,]\d+)?)\s*([a-zà-ú]+\.?)\s+(.+)$/i); // "2 kg de batata"
  if (m) { const q = un(m[1], m[2]); if (q) return { titulo: limpo(m[3]), qtd: q }; }
  m = t.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*([a-zà-ú]+\.?)$/i); // "arroz 5 kg"
  if (m) { const q = un(m[2], m[3]); if (q) return { titulo: limpo(m[1]), qtd: q }; }
  m = t.match(/^(\d{1,2})(?:\s*[x×])?\s+(\D.*)$/i); // "2 limões"
  if (m && +m[1] > 0) return { titulo: limpo(m[2]), qtd: `${+m[1]} un` };
  m = t.match(/^(.+?)\s+(\d{1,2})$/); // "ovos 30"; "tipo 1" e "fase 2" são nome
  if (m && !/(?:tipo|fase|n|nº|numero|tam|tamanho|modelo|volume)$/i.test(m[1]) && +m[2] > 0) return { titulo: limpo(m[1]), qtd: `${+m[2]} un` };
  return { titulo: limpo(t), qtd: '' };
}


/* ---------- habitos/alimentos.ts ---------- */
export type ItemBase = { n: string; k: number; p: number; c: number; g: number; u: 'g' | 'ml' | 'un'; q: number; w?: number };
type L = [string, number, number, number, number, 'g' | 'ml' | 'un', number, number?];
const LINHAS: L[] = [
  // arroz, massas, pães e cereais
  ['Arroz', 128, 2.5, 28.1, 0.2, 'g', 150],
  ['Arroz integral', 124, 2.6, 25.8, 1, 'g', 150],
  ['Macarrão', 158, 5.8, 30.9, 0.9, 'g', 150],
  ['Macarrão integral', 124, 5.3, 26.5, 0.5, 'g', 150],
  ['Lasanha', 160, 8, 16, 7, 'g', 250],
  ['Nhoque', 133, 3.2, 28, 0.6, 'g', 200],
  ['Cuscuz', 113, 2.2, 25.3, 0.7, 'g', 150],
  ['Tapioca', 240, 0.5, 59, 0.3, 'g', 60],
  ['Pão francês', 300, 8, 58.6, 3.1, 'un', 1, 50],
  ['Pão de forma', 253, 9.4, 49, 2.7, 'un', 2, 25],
  ['Pão integral', 253, 9.4, 49.9, 3.7, 'un', 2, 25],
  ['Pão de queijo', 363, 5.1, 34.2, 24.6, 'un', 3, 20],
  ['Pão sírio', 275, 9, 55.7, 1.2, 'un', 1, 60],
  ['Bisnaguinha', 310, 8.4, 54, 6.5, 'un', 2, 20],
  ['Torrada', 400, 11, 75, 6, 'un', 3, 8],
  ['Biscoito cream cracker', 432, 10.1, 68.7, 14.4, 'un', 5, 6],
  ['Biscoito de maisena', 443, 8.1, 75.2, 12, 'un', 5, 5],
  ['Biscoito recheado', 472, 6.4, 70.5, 19.6, 'un', 3, 13],
  ['Bolacha de arroz', 380, 8, 80, 3, 'un', 2, 9],
  ['Aveia', 394, 13.9, 66.6, 8.5, 'g', 30],
  ['Granola', 420, 10, 66, 13, 'g', 40],
  ['Cereal matinal', 380, 7, 84, 1.5, 'g', 30],
  ['Farofa', 406, 2.1, 80, 9, 'g', 30],
  ['Farinha de mandioca', 361, 1.6, 87.9, 0.3, 'g', 20],
  ['Polenta', 70, 1.6, 15, 0.3, 'g', 150],
  ['Milho verde', 98, 3.2, 17.1, 2.4, 'g', 100],
  ['Pipoca', 448, 9.9, 70.3, 15.9, 'g', 30],
  ['Wrap', 300, 8, 50, 7, 'un', 1, 40],
  ['Panqueca', 220, 6.4, 28, 9, 'un', 1, 60],
  ['Crepioca', 180, 9, 18, 8, 'un', 1, 100],
  ['Pizza', 270, 11, 30, 11, 'un', 2, 110],
  ['Esfiha', 280, 9, 38, 10, 'un', 1, 60],
  ['Coxinha', 290, 8, 32, 14, 'un', 1, 80],
  ['Pastel', 330, 7, 33, 19, 'un', 1, 100],
  ['Hambúrguer de lanchonete', 260, 13, 25, 12, 'un', 1, 200],
  ['Misto quente', 280, 13, 28, 13, 'un', 1, 120],
  ['Sanduíche natural', 200, 10, 24, 7, 'un', 1, 150],
  // raízes e legumes
  ['Batata', 52, 1.2, 11.9, 0.1, 'g', 150],
  ['Batata-doce', 77, 0.6, 18.4, 0.1, 'g', 150],
  ['Batata frita', 267, 5, 35.6, 13.1, 'g', 100],
  ['Purê de batata', 106, 2, 15, 4.5, 'g', 150],
  ['Mandioca', 125, 0.6, 30.1, 0.3, 'g', 150],
  ['Mandioquinha', 80, 0.9, 18.9, 0.2, 'g', 150],
  ['Inhame', 97, 2.1, 23.2, 0.2, 'g', 150],
  ['Abóbora', 48, 1.4, 10.8, 0.7, 'g', 100],
  ['Cenoura', 34, 1.3, 7.7, 0.2, 'g', 80],
  ['Beterraba', 49, 1.9, 11.1, 0.1, 'g', 80],
  ['Chuchu', 19, 0.4, 4.8, 0.1, 'g', 80],
  ['Abobrinha', 15, 1.1, 3, 0.2, 'g', 80],
  ['Berinjela', 19, 0.7, 4.5, 0.1, 'g', 80],
  ['Brócolis', 25, 2.1, 4.4, 0.5, 'g', 80],
  ['Couve-flor', 19, 1.2, 3.9, 0.3, 'g', 80],
  ['Vagem', 25, 1.4, 5.3, 0.3, 'g', 80],
  ['Quiabo', 30, 1.9, 6.4, 0.3, 'g', 80],
  ['Legumes', 35, 1.5, 7, 0.3, 'g', 100],
  ['Tomate', 15, 1.1, 3.1, 0.2, 'g', 60],
  ['Pepino', 10, 0.9, 2, 0.1, 'g', 60],
  ['Cebola', 39, 1.7, 8.9, 0.1, 'g', 30],
  ['Pimentão', 21, 1.1, 4.9, 0.2, 'g', 30],
  ['Alface', 11, 1.3, 1.7, 0.2, 'g', 40],
  ['Rúcula', 13, 1.8, 2.2, 0.1, 'g', 30],
  ['Couve', 27, 2.9, 4.3, 0.5, 'g', 40],
  ['Espinafre', 17, 2, 2.6, 0.2, 'g', 40],
  ['Repolho', 17, 0.9, 3.9, 0.1, 'g', 40],
  ['Salada', 15, 1.2, 2.5, 0.2, 'g', 80],
  // feijões e grãos
  ['Feijão', 76, 4.8, 13.6, 0.5, 'g', 90],
  ['Feijão preto', 77, 4.5, 14, 0.5, 'g', 90],
  ['Feijoada', 117, 8.7, 11.6, 6.5, 'g', 250],
  ['Lentilha', 93, 6.3, 16.3, 0.5, 'g', 90],
  ['Grão-de-bico', 164, 8.9, 27.4, 2.6, 'g', 90],
  ['Ervilha', 88, 7.5, 14.2, 0.4, 'g', 60],
  ['Soja', 151, 12.4, 10, 6.8, 'g', 60],
  ['Quinoa', 120, 4.4, 21.3, 1.9, 'g', 100],
  ['Tofu', 64, 6.6, 2.1, 4, 'g', 100],
  // carnes, aves, peixes e ovos
  ['Peito de frango', 159, 32, 0, 2.5, 'g', 120],
  ['Frango', 190, 28, 0, 8, 'g', 120],
  ['Coxa de frango', 215, 26, 0, 12, 'g', 120],
  ['Sobrecoxa', 233, 25, 0, 14.7, 'g', 120],
  ['Frango desfiado', 165, 31, 0, 3.6, 'g', 100],
  ['Carne moída', 212, 26.7, 0, 10.9, 'g', 120],
  ['Patinho', 219, 35.9, 0, 7.3, 'g', 120],
  ['Alcatra', 241, 31.9, 0, 11.6, 'g', 120],
  ['Contrafilé', 278, 32.4, 0, 15.5, 'g', 120],
  ['Picanha', 289, 26.4, 0, 19.5, 'g', 120],
  ['Acém', 215, 27.3, 0, 10.9, 'g', 120],
  ['Músculo', 194, 31.2, 0, 6.7, 'g', 120],
  ['Costela', 373, 28.8, 0, 27.7, 'g', 120],
  ['Bife', 219, 32, 0, 9, 'g', 120],
  ['Fígado', 225, 29.9, 4.2, 9, 'g', 100],
  ['Lombo de porco', 210, 35.7, 0, 6.4, 'g', 120],
  ['Bisteca de porco', 311, 28.9, 0, 20.8, 'g', 120],
  ['Linguiça', 296, 18.2, 0, 24.5, 'g', 80],
  ['Salsicha', 257, 12, 3, 22, 'un', 2, 50],
  ['Bacon', 541, 37, 1.4, 42, 'g', 20],
  ['Hambúrguer de carne', 260, 17, 5, 19, 'un', 1, 90],
  ['Almôndega', 220, 15, 9, 14, 'un', 4, 25],
  ['Tilápia', 128, 26.2, 0, 2.7, 'g', 120],
  ['Salmão', 211, 22.7, 0, 13.4, 'g', 120],
  ['Merluza', 122, 26.6, 0, 1.2, 'g', 120],
  ['Pescada', 154, 27, 0, 4.9, 'g', 120],
  ['Sardinha', 164, 32.2, 0, 3, 'g', 100],
  ['Sardinha em lata', 208, 24.6, 0, 11.5, 'g', 60],
  ['Atum em lata', 166, 26.2, 0, 6, 'g', 60],
  ['Camarão', 90, 19, 0, 1, 'g', 100],
  ['Bacalhau', 140, 24, 0, 4.5, 'g', 120],
  ['Ovo', 146, 13.3, 0.6, 9.5, 'un', 2, 50],
  ['Ovo frito', 240, 15.6, 1.2, 18.6, 'un', 1, 50],
  ['Omelete', 180, 11, 1, 14, 'un', 1, 120],
  ['Clara de ovo', 52, 10.9, 0.7, 0.2, 'un', 3, 33],
  ['Presunto', 94, 14.3, 2, 2.7, 'g', 30],
  ['Peito de peru', 110, 18, 2.7, 3, 'g', 30],
  ['Mortadela', 269, 12, 5.8, 21.6, 'g', 30],
  ['Salame', 398, 25.8, 2.9, 30.9, 'g', 20],
  // leite e derivados
  ['Leite', 61, 3.2, 4.6, 3.3, 'ml', 200],
  ['Leite desnatado', 35, 3.4, 4.9, 0.2, 'ml', 200],
  ['Leite semidesnatado', 45, 3.2, 4.8, 1.5, 'ml', 200],
  ['Leite sem lactose', 45, 3.1, 4.8, 1.5, 'ml', 200],
  ['Leite em pó', 497, 25.4, 39.2, 26.9, 'g', 26],
  ['Leite de soja', 40, 3.3, 2.5, 1.8, 'ml', 200],
  ['Leite de aveia', 45, 0.7, 7, 1.5, 'ml', 200],
  ['Leite de amêndoas', 20, 0.5, 1.5, 1.2, 'ml', 200],
  ['Café com leite', 40, 2, 3, 2, 'ml', 200],
  ['Iogurte natural', 51, 4.1, 1.9, 3, 'g', 170],
  ['Iogurte grego', 120, 6, 13, 5, 'g', 100],
  ['Iogurte de frutas', 70, 2.7, 11, 1.6, 'g', 170],
  ['Iogurte proteico', 60, 10, 4.5, 0.2, 'g', 160],
  ['Bebida láctea', 60, 2, 9, 1.7, 'ml', 200],
  ['Queijo muçarela', 330, 22.6, 3, 25.2, 'g', 30],
  ['Queijo minas', 264, 17.4, 3.2, 20.2, 'g', 30],
  ['Queijo minas frescal', 264, 17.4, 3.2, 20.2, 'g', 30],
  ['Queijo cottage', 98, 11, 3.4, 4.3, 'g', 50],
  ['Queijo parmesão', 453, 35.6, 1.7, 33.5, 'g', 10],
  ['Queijo prato', 360, 22.7, 1.9, 29.1, 'g', 30],
  ['Ricota', 140, 12.6, 3.8, 8.1, 'g', 40],
  ['Requeijão', 257, 9.6, 2.4, 23.4, 'g', 30],
  ['Requeijão light', 180, 11, 3, 13, 'g', 30],
  ['Cream cheese', 290, 6, 3.5, 28, 'g', 30],
  ['Manteiga', 726, 0.4, 0.1, 82.4, 'g', 10],
  ['Margarina', 596, 0, 0, 67, 'g', 10],
  ['Leite condensado', 313, 7.7, 57, 6.7, 'g', 20],
  ['Creme de leite', 221, 1.5, 4.5, 22.5, 'g', 20],
  // frutas
  ['Banana', 98, 1.3, 26, 0.1, 'un', 1, 100],
  ['Maçã', 56, 0.3, 15.2, 0, 'un', 1, 150],
  ['Laranja', 37, 1, 8.9, 0.1, 'un', 1, 180],
  ['Tangerina', 38, 0.8, 9.6, 0.1, 'un', 1, 120],
  ['Pera', 53, 0.6, 14, 0.1, 'un', 1, 160],
  ['Kiwi', 51, 1.3, 11.5, 0.6, 'un', 1, 80],
  ['Mamão', 40, 0.5, 10.4, 0.1, 'g', 150],
  ['Manga', 64, 0.4, 16.7, 0.3, 'g', 150],
  ['Abacaxi', 48, 0.9, 12.3, 0.1, 'g', 150],
  ['Melancia', 33, 0.9, 8.1, 0, 'g', 200],
  ['Melão', 29, 0.7, 7.5, 0, 'g', 150],
  ['Uva', 53, 0.7, 13.6, 0.2, 'g', 100],
  ['Morango', 30, 0.9, 6.8, 0.3, 'g', 100],
  ['Abacate', 96, 1.2, 6, 8.4, 'g', 100],
  ['Goiaba', 54, 1.1, 13, 0.4, 'un', 1, 170],
  ['Maracujá', 68, 2, 12.3, 2.1, 'g', 100],
  ['Caqui', 71, 0.4, 19.3, 0.1, 'un', 1, 150],
  ['Ameixa', 53, 0.8, 13.9, 0, 'un', 2, 50],
  ['Açaí na tigela', 247, 2.5, 38, 9.5, 'g', 300],
  ['Salada de frutas', 55, 0.7, 14, 0.2, 'g', 150],
  ['Uva-passa', 299, 3.1, 79, 0.5, 'g', 20],
  ['Coco ralado', 590, 5.7, 15, 57, 'g', 15],
  // oleaginosas, gorduras e doces
  ['Castanha-do-pará', 643, 14.5, 15.1, 63.5, 'g', 15],
  ['Castanha de caju', 570, 18.5, 29.1, 46.3, 'g', 20],
  ['Amendoim', 544, 27.2, 20.3, 43.9, 'g', 20],
  ['Pasta de amendoim', 588, 25, 20, 50, 'g', 15],
  ['Amêndoas', 581, 18.6, 29.5, 47.3, 'g', 20],
  ['Nozes', 620, 14, 18.4, 59.4, 'g', 20],
  ['Chia', 486, 16.5, 42, 30.7, 'g', 10],
  ['Linhaça', 495, 14.1, 43.3, 32.3, 'g', 10],
  ['Azeite', 884, 0, 0, 100, 'ml', 10],
  ['Óleo', 884, 0, 0, 100, 'ml', 10],
  ['Açúcar', 387, 0, 99.5, 0, 'g', 10],
  ['Mel', 309, 0, 84, 0, 'g', 15],
  ['Geleia', 260, 0.4, 65, 0.1, 'g', 20],
  ['Doce de leite', 306, 5.5, 55, 7, 'g', 20],
  ['Chocolate ao leite', 540, 7.2, 59.6, 30.3, 'g', 25],
  ['Chocolate amargo', 550, 7.8, 46, 37, 'g', 25],
  ['Achocolatado', 401, 4.2, 91, 2.2, 'g', 20],
  ['Brigadeiro', 400, 4, 60, 16, 'un', 1, 20],
  ['Bolo', 340, 4.5, 52, 13, 'g', 60],
  ['Bolo de chocolate', 410, 6.2, 54.7, 18.5, 'g', 60],
  ['Pudim', 210, 5, 33, 6.5, 'g', 100],
  ['Sorvete', 200, 3.5, 24, 10, 'g', 100],
  ['Paçoca', 487, 16, 52, 24, 'un', 1, 20],
  ['Barra de cereal', 390, 5, 70, 10, 'un', 1, 25],
  // suplementos e proteicos
  ['Whey', 400, 80, 8, 6, 'g', 30],
  ['Barra de proteína', 380, 33, 37, 13, 'un', 1, 45],
  ['Albumina', 380, 82, 6, 0, 'g', 30],
  ['Creatina', 0, 0, 0, 0, 'g', 5],
  ['Hipercalórico', 380, 15, 72, 3, 'g', 100],
  ['Shake proteico pronto', 60, 6.5, 6, 1, 'ml', 250],
  ['Bebida proteica', 60, 6.5, 6, 1, 'ml', 250],
  // bebidas
  ['Café', 2, 0.1, 0.3, 0, 'ml', 50],
  ['Chá', 1, 0, 0.2, 0, 'ml', 200],
  ['Água', 0, 0, 0, 0, 'ml', 250],
  ['Água de coco', 22, 0, 5.3, 0, 'ml', 300],
  ['Suco de laranja', 45, 0.7, 10.4, 0.1, 'ml', 200],
  ['Suco de uva', 58, 0.3, 14.5, 0, 'ml', 200],
  ['Suco natural', 45, 0.5, 11, 0.1, 'ml', 200],
  ['Suco de caixinha', 50, 0.2, 12, 0, 'ml', 200],
  ['Vitamina de banana', 80, 3, 13, 2, 'ml', 300],
  ['Refrigerante', 42, 0, 10.6, 0, 'ml', 350],
  ['Refrigerante zero', 0, 0, 0, 0, 'ml', 350],
  ['Cerveja', 43, 0.5, 3.6, 0, 'ml', 350],
  ['Vinho', 83, 0.1, 2.6, 0, 'ml', 150],
  ['Energético', 45, 0, 11, 0, 'ml', 250],
  ['Isotônico', 24, 0, 6, 0, 'ml', 500],
  ['Caldo de cana', 75, 0.2, 18.6, 0, 'ml', 300],
  // pratos prontos
  ['Estrogonofe de frango', 157, 13, 3, 10, 'g', 200],
  ['Frango à parmegiana', 230, 18, 10, 13, 'g', 200],
  ['Bife à milanesa', 280, 22, 12, 16, 'g', 150],
  ['Escondidinho', 140, 8, 12, 7, 'g', 250],
  ['Arroz carreteiro', 160, 9, 20, 5, 'g', 250],
  ['Baião de dois', 150, 6, 22, 4.5, 'g', 250],
  ['Sopa de legumes', 40, 1.5, 6, 1, 'ml', 300],
  ['Caldo verde', 60, 2, 6, 3, 'ml', 300],
  ['Moqueca de peixe', 120, 13, 3, 6, 'g', 250],
  ['Yakissoba', 130, 7, 16, 4, 'g', 300],
  ['Sushi', 150, 5, 28, 1.5, 'un', 8, 25],
  ['Temaki', 190, 7, 28, 5, 'un', 1, 180],
  ['Marmita', 140, 9, 16, 4.5, 'g', 400],
  ['Prato feito', 140, 8, 17, 4.5, 'g', 450],
  ['Self-service', 150, 8, 16, 6, 'g', 400],
  ['Cachorro-quente', 240, 9, 26, 11, 'un', 1, 180],
  ['Tapioca com queijo', 260, 9, 40, 7, 'un', 1, 100],
  ['Pão com ovo', 250, 11, 28, 10, 'un', 1, 90],
  ['Pão com manteiga', 330, 7.5, 50, 11, 'un', 1, 55],
  ['Ketchup', 100, 1, 24, 0, 'g', 15],
  ['Maionese', 680, 1, 1, 75, 'g', 15],
];

export const BASE: ItemBase[] = LINHAS.map(([n, k, p, c, g, u, q, w]) => ({ n, k, p, c, g, u, q, ...(w ? { w } : {}) }));

const limpo = (s: string) =>
  dobrar(String(s || ''))
    .replace(/[-–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const PELO_NOME = new Map(BASE.map(x => [limpo(x.n), x]));
/* o item da base pelo nome (o que a pessoa escolheu ou escreveu igual) */
export const daBase = (n: string) => PELO_NOME.get(limpo(n)) ?? null;

/* as sugestões enquanto a pessoa digita: primeiro o que começa com o texto, depois o que tem uma palavra que começa com ele */
export function buscarAlimentos(t: string, max = 6): ItemBase[] {
  const q = limpo(t);
  if (q.length < 2) return [];
  const ini: ItemBase[] = [],
    pal: ItemBase[] = [];
  for (const x of BASE) {
    const n = limpo(x.n);
    if (n === q) continue;
    if (n.startsWith(q)) ini.push(x);
    else if (n.split(' ').some(w => w.startsWith(q)) || (q.length >= 4 && n.includes(q))) pal.push(x);
  }
  return [...ini, ...pal].slice(0, max); // na ordem da base: o mais comum primeiro (o pão francês antes do sírio)
}

/* o quanto em gramas (ou ml) de uma porção: "2 un" de ovo são 100 g */
export const gramas = (x: Pick<ItemBase, 'u' | 'w'>, q: number) => (x.u === 'un' ? q * (x.w || 0) : q);
/* kcal e macros de uma quantidade do item (q na medida dele) */
export function nutrientes(x: ItemBase, q: number) {
  const f = gramas(x, q) / 100;
  return { k: Math.round(x.k * f), p: Math.round(x.p * f * 10) / 10, c: Math.round(x.c * f * 10) / 10, g: Math.round(x.g * f * 10) / 10 };
}
export const porcaoTexto = (x: Pick<ItemBase, 'u' | 'q'>, q = x.q) => `${String(q).replace('.', ',')} ${x.u}`;

/* ---------- medidas.ts ---------- */
export type Dim = 'm' | 'v' | 'u' | 'p' | 'c';
const UNID: Record<string, [string, Dim, number]> = {
  kg: ['kg', 'm', 1],
  kilo: ['kg', 'm', 1],
  kilos: ['kg', 'm', 1],
  quilo: ['kg', 'm', 1],
  quilos: ['kg', 'm', 1],
  g: ['g', 'm', 0.001],
  gr: ['g', 'm', 0.001],
  grama: ['g', 'm', 0.001],
  gramas: ['g', 'm', 0.001],
  l: ['L', 'v', 1],
  lt: ['L', 'v', 1],
  litro: ['L', 'v', 1],
  litros: ['L', 'v', 1],
  ml: ['ml', 'v', 0.001],
  un: ['un', 'u', 1],
  und: ['un', 'u', 1],
  unid: ['un', 'u', 1],
  unidade: ['un', 'u', 1],
  unidades: ['un', 'u', 1],
  '': ['un', 'u', 1],
  lata: ['un', 'u', 1],
  latas: ['un', 'u', 1],
  garrafa: ['un', 'u', 1],
  garrafas: ['un', 'u', 1],
  rolo: ['un', 'u', 1],
  rolos: ['un', 'u', 1],
  dz: ['dz', 'u', 12],
  duzia: ['dz', 'u', 12],
  duzias: ['dz', 'u', 12],
  pct: ['pct', 'p', 1],
  pcts: ['pct', 'p', 1],
  pc: ['pct', 'p', 1],
  pacote: ['pct', 'p', 1],
  pacotes: ['pct', 'p', 1],
  cx: ['un', 'c', 1],
  caixa: ['un', 'c', 1],
  caixas: ['un', 'c', 1],
};
export const DIM_NOME: Record<Dim, string> = { m: 'kg', v: 'L', u: 'un', p: 'pct', c: 'cx' };

/* "500 g" → { dim: 'm', amt: 0.5 }; "2 x 1 L" → { dim: 'v', amt: 2 }; null quando não é medida */
export function lerMedida(q: string | null | undefined): { dim: Dim; amt: number } | null {
  let s = dobrar(String(q || ''))
    .replace(/×/g, 'x')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return null;
  s = s.replace(/\b(\d{1,3})\.(\d{3})(?!\d)(?=\s?(g|gr|grama|gramas|ml|un|und)\b)/g, '$1$2').replace(',', '.'); // "1.000 g" é mil gramas
  let m = s.match(/^(\d+(?:\.\d+)?) ?x ?(\d+(?:\.\d+)?) ?([a-z]*)\.?$/),
    mult = 1,
    n: number,
    unit: string;
  if (m) {
    mult = +m[1];
    n = +m[2];
    unit = m[3];
  } else {
    m = s.match(/^(\d+(?:\.\d+)?) ?([a-z]*)\.?$/);
    if (!m) return null;
    n = +m[1];
    unit = m[2];
  }
  const e = UNID[unit];
  if (!e) return null;
  const amt = n * mult * e[2];
  return amt > 0 ? { dim: e[1], amt } : null;
}

/* um item comprado pronto para comparar: a chave do produto, a medida e o preço por kg, L ou un */
export type ItemPreco = { key: string; dim: Dim | null; amt: number | null; up: number | null; price: number | null; quantity: string | null; date: string; title: string };
export function paraComparar(i: { title: string; quantity: string | null; price: number | null }, date: string): ItemPreco {
  const key = chaveProduto(i.title),
    q = lerMedida(i.quantity),
    price = i.price == null ? null : Number(i.price);
  return { key, dim: q?.dim ?? null, amt: q?.amt ?? null, up: q && price != null ? price / q.amt : null, price, quantity: i.quantity, date, title: i.title };
}


/* ---------- cardapio.ts ---------- */
const ITENS_MAX = 40;
type ItemLista = { title: string; checked: boolean };
export type Receita = { id: string; title: string; items: string[]; servings: number | null; minutes: number | null; kcal: number | null; steps?: string | null; private?: boolean };
export type Prato = { day: string; recipe_id: string | null; eaten: boolean };

/* ---------- o que vai: o nome do produto e a quantidade de cada linha ---------- */
/* as medidas de cozinha e as embalagens que ficam na quantidade, não no nome: "1 vidro de champignon" é champignon, "2 dentes de alho" é alho */
const MEDIDA_DE_COZINHA =
  /^(\d+(?:[.,]\d+)?|½|¼|meia|meio|uma?)\s+(vidros?|caixinhas?|latas?|pacotes?|sach[eê]s?|potes?|x[ií]caras?(?:\s+\(?(?:de\s+)?ch[aá]\)?)?|colher(?:es)?(?:\s+de\s+(?:sopa|ch[aá]|sobremesa))?|dentes?|ma[cç]os?|fatias?|pitadas?|copos?|ramos?|folhas?|tabletes?|cubos?)\s+(?:de\s+|do\s+|da\s+)?(.+)$/i;
export function lerIngrediente(linha: string) {
  const t = String(linha).replace(/\s+/g, ' ').trim();
  const m = t.match(MEDIDA_DE_COZINHA);
  if (m) {
    const titulo = maiuscula(m[3]!.trim());
    return { titulo, qtd: `${m[1]} ${m[2]!.toLowerCase()}`, chave: chaveProduto(titulo) };
  }
  const l = lerQtd(t);
  return { titulo: l.titulo || t, qtd: l.qtd || null, chave: chaveProduto(l.titulo || t) };
}
/* o que quase toda casa tem e ninguém põe na lista do mercado a cada receita */
const BASICOS = new Set(['sal', 'agua', 'oleo', 'azeite', 'pimenta', 'pimenta reino', 'acucar', 'tempero', 'temperos', 'agua quente', 'sal gosto', 'sal pimenta'].map(chaveProduto));
export const ehBasico = (chave: string) => BASICOS.has(chave) || /\ba gosto\b/.test(chave) || /^(sal|agua|oleo|azeite|pimenta)\b/.test(chave);

export type EstadoIngrediente = 'lista' | 'tem' | 'falta';
/* o que a casa sabe de cada produto: na lista (sem riscar), tem em casa (Em casa ou comprado nos últimos dias) */
export type SabeDaCasa = { naLista: Set<string>; temEmCasa: Set<string>; acabou: Set<string> };
export function sabeDaCasa(lista: ItemLista[], emCasa: { chave: string; nivel: number }[], compradosRecentes: string[]): SabeDaCasa {
  const acabou = new Set(emCasa.filter(x => x.nivel === 0).map(x => x.chave));
  return {
    naLista: new Set(lista.filter(i => !i.checked).map(i => chaveProduto(i.title))),
    temEmCasa: new Set([...emCasa.filter(x => x.nivel > 0).map(x => x.chave), ...compradosRecentes.map(chaveProduto).filter(k => !acabou.has(k))]),
    acabou,
  };
}
/* procura também pelo começo do nome ("creme leite" acha "creme leite caixinha"). O fim do nome não conta: "creme de leite" não é "leite" */
const temChave = (s: Set<string>, k: string) => s.has(k) || [...s].some(x => x && (x.startsWith(k + ' ') || k.startsWith(x + ' ')));
export function estadoDoIngrediente(linha: string, casa: SabeDaCasa): EstadoIngrediente {
  const { chave } = lerIngrediente(linha);
  if (!chave) return 'tem';
  if (temChave(casa.naLista, chave)) return 'lista';
  if (casa.acabou.has(chave)) return 'falta';
  if (ehBasico(chave) || temChave(casa.temEmCasa, chave)) return 'tem';
  return 'falta';
}
/* o que falta de uma receita, sem repetir o mesmo produto */
export function faltaDaReceita(r: Pick<Receita, 'items'>, casa: SabeDaCasa) {
  const vistos = new Set<string>();
  return r.items
    .filter(l => l.trim() && estadoDoIngrediente(l, casa) === 'falta')
    .map(lerIngrediente)
    .filter(i => (vistos.has(i.chave) ? false : (vistos.add(i.chave), true)));
}
/* o que falta para a semana: dos pratos de hoje em diante, com receita, que ainda não comeram */
export function faltaDaSemana(pratos: Prato[], receitas: Receita[], hoje: string, casa: SabeDaCasa) {
  const fim = somarDias(hoje, 6),
    porId = new Map(receitas.map(r => [r.id, r])),
    vistos = new Set<string>(),
    falta: { titulo: string; qtd: string | null; chave: string; receita: string }[] = [];
  for (const p of [...pratos].filter(p => p.day >= hoje && p.day <= fim && !p.eaten && p.recipe_id).sort((a, b) => a.day.localeCompare(b.day))) {
    const r = porId.get(p.recipe_id!);
    if (!r) continue;
    for (const i of faltaDaReceita(r, casa)) if (!vistos.has(i.chave)) vistos.add(i.chave), falta.push({ ...i, receita: r.title });
  }
  return falta;
}

/* ---------- kcal pelos alimentos que a dieta conhece ---------- */
/* o peso comum de uma embalagem, para "1 creme de leite" ou "1 lata de milho" de um alimento que a base mede em gramas */
const PESO_DA_EMBALAGEM: [RegExp, number][] = [
  [/creme de leite/, 200],
  [/leite condensado/, 395],
  [/leite de coco/, 200],
  [/requeij/, 200],
  [/milho|ervilha/, 170],
  [/atum/, 120],
  [/sardinha/, 125],
  [/extrato de tomate/, 140],
  [/molho de tomate|passata/, 340],
  [/champignon|cogumelo/, 100],
];
const UNIDADE_DE_EMBALAGEM = /^(?:vidros?|caixinhas?|caixas?|latas?|pacotes?|sach[eê]s?|potes?|tabletes?)$/;
const pesoDaEmbalagem = (nome: string) => PESO_DA_EMBALAGEM.find(([r]) => r.test(nome.toLowerCase()))?.[1] ?? null;
/* o peso de um ingrediente que a dieta não conhece, só para o peso da porção: "200 g", "1 kg" ou embalagem comum; null quando não dá */
function pesoSemBase(titulo: string, qtd: string | null): number | null {
  const m = qtd?.match(/^(\d+(?:[.,]\d+)?)\s*(\w+)?/);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.')),
    u = (m[2] || '').toLowerCase();
  if (!(v > 0)) return null;
  if (u === 'kg' || u === 'l') return v * 1000;
  if (u === 'g' || u === 'ml') return v;
  const e = pesoDaEmbalagem(titulo);
  return e && (u === 'un' || UNIDADE_DE_EMBALAGEM.test(u)) ? v * e : null;
}
/* a quantidade na medida do alimento da base: "600 g" de frango = 600; "1 kg" = 1000; "2 un" de ovo = 2; "1 creme de leite" = 200 g;
   sem medida ("Arroz"), a porção comum de cada pessoa */
function quantoNaBase(b: ItemBase, qtd: string | null, porcoes = 1): number | null {
  if (!qtd) return b.q * Math.max(1, porcoes);
  const m = qtd.match(/^(\d+(?:[.,]\d+)?)\s*(\w+)?/);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.')),
    u = (m[2] || '').toLowerCase();
  if (!(v > 0)) return null;
  if (u === 'kg' || u === 'l') return b.u === 'un' ? null : v * 1000;
  if (u === 'g' || u === 'ml') return b.u === 'un' ? (b.w ? v / b.w : null) : v;
  if (UNIDADE_DE_EMBALAGEM.test(u)) {
    // "1 pacote de pão de forma" não é uma fatia: só conta com o peso comum da embalagem
    const e = pesoDaEmbalagem(b.n);
    if (!e) return null;
    return b.u === 'un' ? (b.w ? (v * e) / b.w : null) : v * e;
  }
  if (u === 'un') {
    if (b.u === 'un') return v;
    if (b.w) return v * b.w;
    const e = pesoDaEmbalagem(b.n);
    return e ? v * e : null;
  }
  return null;
}
export const alimentoDaLinha = (linha: string) => {
  const { titulo } = lerIngrediente(linha);
  const um = titulo.replace(/(?<=\S{3})(?:ões|ães)$/i, 'ão').replace(/(?<=\S{3})s$/i, ''); // "ovos" acha o ovo
  return daBase(titulo) ?? daBase(um) ?? buscarAlimentos(titulo, 1)[0] ?? (um !== titulo ? buscarAlimentos(um, 1)[0] : null) ?? null;
};
/* as kcal de uma porção pelo que dá para contar; null quando nada do "o que vai" diz quanto de um alimento conhecido */
/** kcal, proteína, carboidrato e gordura de uma porção pelos alimentos que a dieta conhece (Gus 13/12: "Comi isto" com macros),
    e quantos gramas tem a porção (só quando todo o que conta tem peso). `contados` de `linhas`: o resto (sal, temperos…) fica fora. */
export type Macros = { k: number; p: number; c: number; g: number };
export function nutrientesDaReceita(
  items: string[],
  porcoes: number | null,
): { porcao: Macros; gramas: number | null; contados: number; linhas: number; fora: string[] } | null {
  const t: Macros = { k: 0, p: 0, c: 0, g: 0 };
  let contados = 0,
    linhas = 0,
    peso = 0,
    semPeso = false;
  const fora: string[] = [];
  for (const l of items) {
    if (!l.trim()) continue;
    const ing = lerIngrediente(l),
      basico = ehBasico(ing.titulo);
    if (!basico) linhas++;
    const b = alimentoDaLinha(l);
    const q = b ? quantoNaBase(b, ing.qtd, porcoes ?? 1) : null;
    if (!b || q == null) {
      if (!basico) {
        fora.push(ing.titulo);
        // o peso da porção precisa do peso de tudo: sem ele, nada de "Em gramas" (senão 250 g contariam como várias porções)
        const w = pesoSemBase(ing.titulo, ing.qtd);
        if (w) peso += w;
        else semPeso = true;
      }
      continue;
    }
    const n = nutrientes(b, q);
    t.k += n.k;
    t.p += n.p;
    t.c += n.c;
    t.g += n.g;
    const gr = gramas(b, q);
    if (gr > 0) peso += gr;
    else semPeso = true;
    contados++;
  }
  if (!contados) return null;
  const d = Math.max(1, porcoes || 1),
    um = (v: number) => Math.round((v / d) * 10) / 10;
  return { porcao: { k: Math.round(t.k / d), p: um(t.p), c: um(t.c), g: um(t.g) }, gramas: semPeso || !peso ? null : Math.round(peso / d), contados, linhas: Math.max(linhas, contados), fora };
}
export function kcalPelosIngredientes(items: string[], porcoes: number | null) {
  const n = nutrientesDaReceita(items, porcoes);
  return n ? { porcao: n.porcao.k, contados: n.contados } : null;
}
/** o que se anota no "Comi isto": a porção vezes o quanto comeu (em porções, ou em gramas sobre o peso da porção). */
export function macrosDoQueComeu(porcao: Macros, vezes: number): Macros {
  const um = (v: number) => Math.round(v * vezes * 10) / 10;
  return { k: Math.round(porcao.k * vezes), p: um(porcao.p), c: um(porcao.c), g: um(porcao.g) };
}

/* ---------- passo a passo: um passo por linha, sem o número que a pessoa (ou a Mya) escreveu na frente ---------- */
export function passosDe(steps: string | null | undefined): string[] {
  return String(steps || '')
    .split(/\n+/)
    .map(l => l.replace(/^\s*(?:\d{1,2}\s*[.)\-–:]|passo\s*\d{1,2}\s*[.):\-–]?|[-•*])\s*/i, '').trim())
    .filter(Boolean)
    .slice(0, 40);
}
/* um tempo dito no passo ("por 20 minutos", "10 min"), para o modo passo a passo oferecer o cronômetro */
export function minutosDoPasso(passo: string): number | null {
  const m = passo.match(/(\d{1,3})\s*(?:minutos?|min)\b/i);
  const v = m ? +m[1] : 0;
  return v > 0 && v <= 600 ? v : null;
}

/* o "o que vai" escrito, um por linha: tira linhas vazias, corta o comprido e fica nas 40 */
export const itensDoTexto = (t: string) =>
  String(t || '')
    .split(/\n+/)
    .map(l => l.replace(/^\s*[-•*]\s*/, '').trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, ITENS_MAX);

/* o resumo da receita: "4 porções · 40 min · 520 kcal a porção" */
export function resumoDaReceita(r: Pick<Receita, 'servings' | 'minutes' | 'kcal'>) {
  return [r.servings ? `${r.servings} ${r.servings === 1 ? 'porção' : 'porções'}` : '', r.minutes ? `${r.minutes} min` : '', r.kcal != null ? `${r.kcal} kcal a porção` : '']
    .filter(Boolean)
    .join(' · ');
}

/* ---------- quanto a receita custa (Gus 13/12/2026): só quando todo o "o que vai" tem preço registrado numa compra ---------- */
/* o último preço do produto: a compra mais nova com o mesmo nome (ou o nome começando igual) e preço */
function ultimoPreco(chave: string, precos: ItemPreco[]) {
  const comPreco = precos.filter(p => p.price != null && p.price > 0);
  return comPreco.find(p => p.key === chave) ?? comPreco.find(p => p.key.startsWith(chave + ' ') || chave.startsWith(p.key + ' ')) ?? null;
}
/* "1 vidro", "2 latas": a embalagem inteira da última compra */
const EMBALAGEM = /^(\d+(?:[.,]\d+)?|½|¼)\s+(?:vidros?|caixinhas?|latas?|pacotes?|sach[eê]s?|potes?|tabletes?)$/i;
/* a medida de colher, xícara, dente, pitada: a parte é pequena e não dá para saber do pacote; não entra na conta (a tela avisa) */
const MEDIDA_PEQUENA = /\b(?:x[ií]caras?|colher(?:es)?|dentes?|pitadas?|fatias?|folhas?|ramos?|cubos?|ma[cç]os?|copos?)\b/i;
/* precos: os itens das compras registradas (paraComparar), do mais novo para o mais velho. O básico (sal, óleo) não conta.
   Sem quantidade na linha, conta o pacote inteiro da última compra; com quantidade, a parte dela pelo preço por medida. */
export function custoDaReceita(items: string[], precos: ItemPreco[]): { total: number | null; semPreco: string[] } {
  let total = 0;
  const semPreco: string[] = [];
  for (const l of items) {
    const i = lerIngrediente(l);
    if (!i.chave || ehBasico(i.chave) || (i.qtd && MEDIDA_PEQUENA.test(i.qtd))) continue;
    const p = ultimoPreco(i.chave, precos);
    if (!p) {
      semPreco.push(i.titulo);
      continue;
    }
    const m = i.qtd ? lerMedida(i.qtd) : null,
      emb = i.qtd?.match(EMBALAGEM);
    if (!i.qtd) total += p.price!;
    else if (emb) total += Number(emb[1]!.replace(',', '.').replace('½', '0.5').replace('¼', '0.25')) * p.price!; // "1 vidro": o pacote inteiro
    else if (m && p.up != null && p.dim === m.dim) total += m.amt * p.up;
    // "1 creme de leite" comprado em "200 g": cada unidade da receita é um pacote daquela compra
    else if (m && m.dim === 'u' && p.dim !== 'u') total += m.amt * p.price!;
    else semPreco.push(i.titulo);
  }
  return { total: semPreco.length ? null : Math.round(total * 100) / 100, semPreco };
}


/* ======================= só do conector e da Mya (DEC-M-170) ======================= */
/* mudar as porções: o número da frente ("600 g", "2 dentes", "½ xícara", "uma cebola") ou o de trás ("arroz 5 kg") vezes a conta;
   linha sem quantidade ("sal a gosto", "Arroz") fica como está */
const NUM_FRENTE = /^(?:\d+(?:[.,]\d+)?(?=[a-zà-ú\s]|$)|(?:½|¼|meia|meio|uma?)(?=\s|$))/i; // "600g" também (Codex #494)
const valorDoNumero = (t: string) => ({ '½': 0.5, '¼': 0.25, meia: 0.5, meio: 0.5, um: 1, uma: 1 } as Record<string, number>)[t.toLowerCase()] ?? Number(t.replace(',', '.'));
const numeroBr = (v: number) => String(v >= 10 ? Math.round(v) : Math.round(v * 100) / 100).replace('.', ',');
export function escalarLinha(linha: string, fator: number): string {
  const t = String(linha).replace(/\s+/g, ' ').trim();
  if (!t || !(fator > 0) || fator === 1) return t;
  const m = t.match(NUM_FRENTE);
  if (m) return numeroBr(valorDoNumero(m[0]) * fator) + t.slice(m[0].length);
  const n = lerQtd(t).qtd ? t.match(/^(.*\s)(\d+(?:[.,]\d+)?)(\s*[a-zà-ú]+\.?)?$/i) : null;
  return n ? n[1] + numeroBr(Number(n[2].replace(',', '.')) * fator) + (n[3] ?? '') : t;
}

export type CasaDaReceita = { casa: SabeDaCasa; precos: ItemPreco[] };
const NOME_ESTADO: Record<EstadoIngrediente, string> = { lista: 'na lista', tem: 'tem em casa', falta: 'falta' };
const reaisBr = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
/** ver_receita: a receita inteira (os passos numerados), nas porções pedidas, com kcal e macros de uma porção, o custo pelos preços
    das compras (só quando todo o que vai tem preço, como no app) e o que tem em casa, o que está na lista e o que falta. */
export function detalheDaReceita(r: Receita, porcoes: number | null, d: CasaDaReceita) {
  const base = r.servings && r.servings > 0 ? r.servings : null;
  const fator = porcoes && base ? porcoes / base : 1;
  const itens = (r.items ?? []).filter(l => String(l).trim()).map(l => escalarLinha(l, fator));
  const conta = nutrientesDaReceita(r.items ?? [], base);
  const k = r.kcal ?? conta?.porcao.k ?? null;
  const custo = custoDaReceita(r.items ?? [], d.precos);
  const total = custo.total == null ? null : Math.round(custo.total * fator * 100) / 100;
  const falta = faltaDaReceita({ items: itens }, d.casa).map(i => ({ nome: i.titulo, quantidade: i.qtd }));
  return {
    id: r.id,
    nome: r.title,
    porcoes_da_receita: base,
    porcoes: porcoes && base ? porcoes : base,
    minutos: r.minutes,
    so_minha: !!r.private,
    ingredientes: itens.map(l => {
      const i = lerIngrediente(l);
      return { linha: l, nome: i.titulo, quantidade: i.qtd, estado: NOME_ESTADO[estadoDoIngrediente(l, d.casa)] };
    }),
    passos: passosDe(r.steps).map((t, i) => ({ n: i + 1, texto: t, minutos: minutosDoPasso(t) })),
    porcao: k == null ? null : { kcal: k, proteina: conta?.porcao.p ?? null, carboidrato: conta?.porcao.c ?? null, gordura: conta?.porcao.g ?? null, gramas: conta?.gramas ?? null },
    macros_pelos_ingredientes: conta ? { contados: conta.contados, de: conta.linhas, fora: conta.fora } : null,
    custo: { total, por_porcao: total != null && (porcoes || base) ? Math.round((total / (porcoes && base ? porcoes : base!)) * 100) / 100 : null, sem_preco: custo.semPreco },
    falta,
    mudou_porcoes: !!(porcoes && !base),
  };
}
export function textoDaReceita(x: ReturnType<typeof detalheDaReceita>): string {
  const p = x.porcao;
  return [
    `${x.nome}${x.porcoes ? ` (${x.porcoes} ${x.porcoes === 1 ? 'porção' : 'porções'}${x.porcoes_da_receita && x.porcoes !== x.porcoes_da_receita ? `, a receita é para ${x.porcoes_da_receita}` : ''})` : ''}${x.minutos ? ` · ${x.minutos} min` : ''} [${x.id}]`,
    x.mudou_porcoes ? 'A receita não diz para quantas porções é: as quantidades ficaram como estão.' : '',
    `O que vai:\n${x.ingredientes.map(i => `- ${i.linha} (${i.estado})`).join('\n') || '- nada anotado'}`,
    x.passos.length ? `Passo a passo:\n${x.passos.map(s => `${s.n}. ${s.texto}`).join('\n')}` : 'Sem passo a passo salvo.',
    p ? `Uma porção: ${p.kcal} kcal${p.proteina != null ? ` · P ${p.proteina} g · C ${p.carboidrato} g · G ${p.gordura} g` : ''}${p.gramas ? ` · uns ${p.gramas} g` : ''}${x.macros_pelos_ingredientes?.fora.length ? ` (sem contar: ${x.macros_pelos_ingredientes.fora.join(', ')})` : ''}.` : 'Sem kcal: nada do que vai está na base de alimentos.',
    x.custo.total != null ? `Custo pelos preços das compras: ${reaisBr(x.custo.total)}${x.custo.por_porcao != null ? ` (${reaisBr(x.custo.por_porcao)} a porção)` : ''}.` : `Custo: falta o preço de ${x.custo.sem_preco.join(', ')} (registre uma compra com eles).`,
    x.falta.length ? `Falta comprar: ${x.falta.map(f => f.nome + (f.quantidade ? ` (${f.quantidade})` : '')).join(', ')}. Para pôr na lista, mande esses itens em adicionar_compras.` : 'Tem tudo em casa ou na lista.',
  ].filter(Boolean).join('\n');
}
/** O que falta para o cardápio dos próximos 7 dias (das receitas que ainda não comeram), sem repetir produto. */
export function faltaDoCardapio(pratos: Prato[], receitas: Receita[], hoje: string, casa: SabeDaCasa) {
  return faltaDaSemana(pratos, receitas, hoje, casa).map(f => ({ nome: f.titulo, quantidade: f.qtd, receita: f.receita }));
}

/** anotar_comida com receita_id: o "Comi isto" do cardápio (JanelaComi no app). A porção tem as kcal da receita (ou as dos ingredientes)
    e os macros pelos ingredientes; come-se em porções (padrão 1) ou em gramas, só quando o peso de todo ingrediente é conhecido. */
export function comidaDaReceita(r: Receita, porcoes: unknown, gramas: unknown):
  { nome: string; quantidade: number; unidade: 'g' | 'un'; kcal: number; proteina: number; carboidrato: number; gordura: number } | { erro: string } {
  const conta = nutrientesDaReceita(r.items ?? [], r.servings);
  const k = r.kcal ?? conta?.porcao.k ?? null;
  if (k == null || !(k > 0)) return { erro: `"${r.title}" não tem kcal (e nada do que vai está na base de alimentos): anote com nome e kcal, ou salve a receita com kcal.` };
  const porcao: Macros = { k, p: conta?.porcao.p ?? 0, c: conta?.porcao.c ?? 0, g: conta?.porcao.g ?? 0 };
  let vezes: number, q: number, u: 'g' | 'un';
  if (gramas !== undefined && gramas !== null) {
    const g = Number(gramas);
    if (!conta?.gramas) return { erro: `Não dá para contar "${r.title}" em gramas: falta o peso de algum ingrediente. Mande porcoes.` };
    if (!(Number.isFinite(g) && g >= 1 && g <= 3000)) return { erro: 'gramas: de 1 a 3000.' };
    vezes = g / conta.gramas; q = Math.round(g); u = 'g';
  } else {
    const p = porcoes === undefined || porcoes === null ? 1 : Number(porcoes);
    if (!(Number.isFinite(p) && p >= 0.25 && p <= 20)) return { erro: 'porcoes: de 0,25 a 20.' };
    vezes = p; q = Math.round(p * 100) / 100; u = 'un';
  }
  const m = macrosDoQueComeu(porcao, vezes);
  return { nome: r.title.slice(0, 30), quantidade: q, unidade: u, kcal: m.k, proteina: m.p, carboidrato: m.c, gordura: m.g };
}
