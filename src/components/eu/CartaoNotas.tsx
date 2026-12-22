/* As suas anotações no Eu (Gus 31/10): um cartão igual aos dos hábitos, o primeiro depois da capa. O número é quantas
   anotações "Só eu" você tem; o detalhe, a mais importante agora (a que vence, o lembrete, a fixada ou a mudada por último,
   notasDoHoje); o + do canto abre a Nova anotação e o toque no cartão abre as Anotações em Só eu, com o voltar para o Eu. */
import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { NotebookPen, Plus } from 'lucide-react-native';

import { Cartao } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { notasDoHoje, tituloDa } from '@/dados/regras/notas';
import type { Cor } from '@/tema/tokens';

export function CartaoNotas({ cor, largo }: { cor: Cor; largo?: boolean }) {
  const { dados, eu } = useDados();
  const router = useRouter();
  const minhas = useMemo(() => dados.notas.filter(n => n.private && n.created_by === eu && !n.archived), [dados.notas, eu]);
  const primeira = useMemo(() => notasDoHoje(minhas, eu ?? '', undefined, undefined, 1).notas[0], [minhas, eu]);
  const nova = () => router.push({ pathname: '/nota/[id]', params: { id: 'nova', v: 'house', de: 'eu' } });
  const n = minhas.length;
  return (
    <Cartao
      nome="Anotações"
      icone={NotebookPen}
      cor={cor}
      largo={largo}
      numero={String(n)}
      unidade={n === 1 ? 'só sua' : 'só suas'}
      detalhe={primeira ? tituloDa(primeira) : 'Ideias, senhas, presentes'}
      acao={{ icone: Plus, rot: 'Nova anotação', fn: nova }}
      aoTocar={() => router.push({ pathname: '/notas', params: { v: 'house', de: 'eu' } })}
      aria={`Suas anotações: ${n}${primeira ? `. ${tituloDa(primeira)}` : ''}`}
    />
  );
}
