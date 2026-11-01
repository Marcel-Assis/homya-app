/* Pedir a avaliação nas lojas: guarda no aparelho quantas tarefas a pessoa marcou e quando o Homya pediu, e chama a janela
   de estrelas do sistema (expo-store-review) no momento bom. As regras (quando pode pedir) moram em regras/avaliar.ts.
   A janela é do iPhone ou do Android: o sistema decide se mostra (no TestFlight e no Expo Go não aparece), e o app nunca
   sabe se a pessoa avaliou nem quantas estrelas deu. Nada vai para o banco. */
import { Linking, Platform } from 'react-native';
import * as StoreReview from 'expo-store-review';

import { gravar, ler } from '@/lib/guardado';
import { medir } from './uso';
import { contarFeita, ESPERA_DO_PEDIDO_MS, ESTADO_INICIAL, linkDeAvaliar, marcarPedido, podePedirAvaliacao, type EstadoDaAvaliacao } from './regras/avaliar';

const CHAVE = 'homya-avaliar';

async function estado() {
  return { ...ESTADO_INICIAL, ...(await ler<EstadoDaAvaliacao | null>(CHAVE, null)) };
}

/* uma tarefa feita pela pessoa (chamado por concluir, em dados.tsx): conta e, se é a hora, pede depois do aviso "Feita".
   aindaVale confere, na hora de pedir, que a tarefa não foi desfeita no aviso. */
export function tarefaFeita(o: { dependente: boolean; aindaVale: () => boolean }) {
  if (Platform.OS === 'web') return;
  void (async () => {
    const e = contarFeita(await estado());
    await gravar(CHAVE, e);
    const primeiroUso = await ler<string | null>('homya-primeiro-uso', null);
    if (!podePedirAvaliacao(e, { primeiroUso, agora: new Date(), web: false, dependente: o.dependente })) return;
    if (!(await StoreReview.isAvailableAsync().catch(() => false))) return;
    setTimeout(() => {
      if (!o.aindaVale()) return;
      void (async () => {
        await gravar(CHAVE, marcarPedido(await estado(), new Date()));
        medir('avaliar', { de: 'feita' });
        await StoreReview.requestReview().catch(() => {});
      })();
    }, ESPERA_DO_PEDIDO_MS);
  })();
}

/* a linha "Avaliar o Homya" em Seu perfil: abre a página da loja em escrever a avaliação; sem o endereço da loja (o app ainda
   não publicado), a janela de estrelas do sistema. Devolve false quando nenhuma das duas existe, para a tela explicar. */
export async function abrirAvaliacao(): Promise<boolean> {
  await gravar(CHAVE, marcarPedido(await estado(), new Date()));
  medir('avaliar', { de: 'perfil' });
  const link = linkDeAvaliar(StoreReview.storeUrl(), Platform.OS);
  if (link && (await Linking.openURL(link).then(() => true, () => false))) return true;
  if (await StoreReview.isAvailableAsync().catch(() => false)) {
    await StoreReview.requestReview().catch(() => {});
    return true;
  }
  return false;
}
