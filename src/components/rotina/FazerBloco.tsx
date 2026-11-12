/* Fazer o bloco um passo por vez (TDAH, Gus 12/11): só o passo da vez na tela, com o tempo dele esvaziando numa barra (a percepção do
   tempo falha no TDAH), a deixa no alto ("Depois de chegar em casa") e o que vem depois em cinza. "Feito" marca a coisa do dia (o
   mesmo registro da linha no Hoje) e passa para a próxima; "Pular" deixa para depois sem marcar. No fim, a recompensa que a pessoa
   combinou com ela mesma. O tempo é só da tela: nada se grava além das coisas marcadas. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Gift, Link2, PartyPopper } from 'lucide-react-native';

import { Barra, Botao, Icone, Janela, Texto, useAviso, vibrar } from '@/components/ui';
import { hojeStr } from '@/lib/datas';
import { useGravarRotina } from '@/dados/rotina';
import { duracaoTexto, type Bloco } from '@/dados/regras/rotina';
import { minutosDoBloco, passoDaVez, passosDoBloco, tempoDoPasso, textoDoTempo } from '@/dados/regras/rotinaFoco';

/* os segundos desde `desde`, que andam a cada segundo enquanto a janela está aberta */
function useSegundos(desde: number, ligado: boolean) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!ligado) return;
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ligado, desde]);
  return Math.max(0, Math.floor((agora - desde) / 1000));
}

export function FazerBloco({ bloco, aoFechar }: { bloco: Bloco | null; aoFechar: () => void }) {
  const { marcar, feitasNoDia } = useGravarRotina();
  const aviso = useAviso();
  const hoje = hojeStr();
  const feitas = feitasNoDia(hoje);
  const [pulados, setPulados] = useState<Set<string>>(new Set());
  const [desde, setDesde] = useState(() => Date.now());
  useEffect(() => {
    if (bloco) {
      setPulados(new Set());
      setDesde(Date.now());
    }
  }, [bloco]);
  const vez = bloco ? passoDaVez(bloco, feitas, pulados) : null;
  const seg = useSegundos(desde, !!vez);
  if (!bloco) return <Janela aberta={false} titulo="" aoFechar={aoFechar}>{null}</Janela>;

  const passos = passosDoBloco(bloco);
  const t = tempoDoPasso(vez?.passo.min, seg);
  const proximos = vez ? passos.slice(vez.n).filter(x => !feitas.has(x.id) && !pulados.has(x.id)) : [];
  const total = minutosDoBloco(bloco);
  const proximo = () => setDesde(Date.now());

  return (
    <Janela aberta={!!bloco} titulo={bloco.t} aoFechar={aoFechar}>
      {bloco.deixa ? (
        <View className="mb-4 flex-row items-center gap-2 px-1">
          <Icone icone={Link2} tamanho={16} cor="muted-foreground" />
          <Texto estilo="detalhe" tom="suave" className="shrink">
            {bloco.deixa}
          </Texto>
        </View>
      ) : null}

      {vez ? (
        <>
          <View className="rounded-[24px] border border-border bg-capa p-5">
            <Texto estilo="rotulo" tom="suave">
              Passo {vez.n} de {vez.de}
            </Texto>
            <Texto estilo="titulo" className="mt-2" numberOfLines={3}>
              {vez.passo.t}
            </Texto>
            {t.pct != null ? (
              <View className="mt-5">
                <Barra pct={t.pct} rotulo={`Faltam ${textoDoTempo(t)} de ${duracaoTexto(vez.passo.min!)}`} cor={t.extra ? 'warning' : 'destaque'} />
              </View>
            ) : null}
            <View className="mt-2 flex-row items-baseline justify-between">
              <Texto estilo="detalhe" tom={t.extra ? 'atencao' : 'suave'}>
                {t.pct == null ? `começou há ${textoDoTempo(t)}` : t.extra ? textoDoTempo(t) : `faltam ${textoDoTempo(t)}`}
              </Texto>
              {vez.passo.min ? (
                <Texto estilo="detalhe" tom="suave">
                  de {duracaoTexto(vez.passo.min)}
                </Texto>
              ) : null}
            </View>
          </View>
          {proximos.length ? (
            <Texto estilo="detalhe" tom="suave" className="mt-3 px-1" numberOfLines={2}>
              Depois: {proximos.map(x => x.t).join(' · ')}
            </Texto>
          ) : null}
          <View className="mt-6">
            <Botao
              titulo="Feito"
              onPress={() => {
                vibrar();
                marcar(vez.passo.id, bloco.id);
                proximo();
              }}
            />
            <Botao
              titulo="Pular por agora"
              tipo="texto"
              onPress={() => {
                setPulados(s => new Set(s).add(vez.passo.id));
                proximo();
              }}
            />
          </View>
          {total ? (
            <Texto estilo="detalhe" tom="suave" className="mt-2 text-center">
              O bloco todo leva uns {duracaoTexto(total)}
            </Texto>
          ) : null}
        </>
      ) : (
        <>
          <View className="items-center rounded-[24px] border border-border bg-capa p-6">
            <Icone icone={PartyPopper} tamanho={36} cor="destaque" />
            <Texto estilo="titulo" className="mt-3 text-center">
              {pulados.size ? 'Quase tudo feito' : 'Bloco feito'}
            </Texto>
            <Texto estilo="detalhe" tom="suave" className="mt-1 text-center">
              {pulados.size
                ? `${pulados.size === 1 ? 'Ficou 1 passo' : `Ficaram ${pulados.size} passos`} para depois. Está no Hoje.`
                : `${passos.length} ${passos.length === 1 ? 'passo' : 'passos'} de ${passos.length}.`}
            </Texto>
            {bloco.premio ? (
              <View className="mt-5 w-full flex-row items-center gap-3 rounded-[20px] bg-secondary px-4 py-3">
                <Icone icone={Gift} tamanho={22} cor="secondary-foreground" />
                <View className="flex-1">
                  <Texto estilo="rotulo" className="text-secondary-foreground">
                    Sua recompensa
                  </Texto>
                  <Texto className="font-media text-secondary-foreground">{bloco.premio}</Texto>
                </View>
              </View>
            ) : null}
          </View>
          <View className="mt-6">
            <Botao
              titulo="Fechar"
              onPress={() => {
                vibrar('sucesso');
                aoFechar();
                aviso(`${bloco.t}: feito`);
              }}
            />
          </View>
        </>
      )}
    </Janela>
  );
}
