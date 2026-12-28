/* O que a planilha fazia, dentro de Finanças (Gus, 06/12/2026, "Finanças à altura do nome"):
   - Levar para a planilha: o mês do Extrato num arquivo que abre no Excel e no Google Planilhas (regras/exportar.ts);
   - Colar o extrato do banco: as linhas copiadas do app do banco viram gastos de uma vez, conferidos antes (regras/extrato.ts).
   As duas abrem pelo "Mais de Finanças", no fim da aba. */
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { useAviso } from '@/components/ui';
import { nomeDoTipo } from '@/components/dinheiro/tipos';
import { compartilharArquivo } from '@/dados/compartilharArquivo';
import { useDados } from '@/dados/dados';
import { extratoDoMes, mesDinheiro, type DadosDinheiro, type Vista } from '@/dados/regras/dinheiro';
import { csvDoMes } from '@/dados/regras/planilha';
import { hojeStr, nomeMes } from '@/lib/datas';

/* baixa (web) ou compartilha (celular) o CSV do mês, na vista aberta: d são os dados já recortados pelo bolso da aba
   (useFiltroDeBolso), para a planilha ter só o que a tela mostra (Codex no #385) */
export function useLevarParaPlanilha(d: DadosDinheiro, mes: string, vista: Vista) {
  const { eu } = useDados();
  const aviso = useAviso();
  return useCallback(async () => {
    const texto = csvDoMes(extratoDoMes(d, mesDinheiro(d, mes, eu ?? '', hojeStr(), false, vista), eu ?? ''), nomeDoTipo);
    const nome = `homya-financas-${mes.slice(0, 7)}.csv`;
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
      return aviso(`Planilha de ${nomeMes(mes)} baixada. Abra no Excel ou no Google Planilhas.`);
    }
    await compartilharArquivo(nome, texto, 'text/csv', 'public.comma-separated-values-text').catch(() => aviso('Não deu para abrir o Compartilhar. Tente de novo.'));
  }, [d, eu, mes, vista, aviso]);
}

