/* Personalizar › Rotina (Gus 13/11, a porta única do projeto de UX): o que se ajusta uma vez e quase nunca mais saiu do fim da aba Rotina e
   mora aqui, como nas outras seções: os dias da rotina (trocar não reescreve o passado), o aviso antes de dormir, as rotinas antigas e
   apagar a rotina. A aba fica só com os próximos dias, o dia escolhido inteiro e os seus tipos de dia. */
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Bell, Repeat } from 'lucide-react-native';

import { Botao, Escolha, Grupo, Linha, Texto, useAberta, useAviso } from '@/components/ui';
import { hojeStr } from '@/lib/datas';
import { useGravarRotina, useRotina } from '@/dados/rotina';
import { coisasDoTipo, escalaDoDia, horaCurta, limitesDoTipo, tiposAntigos, type TipoDia } from '@/dados/regras/rotina';
import { iconeDoDia } from '@/components/rotina/icones';
import { MontarRotina } from '@/components/rotina/MontarRotina';

const AVISOS: [string, string][] = [
  ['15', '15 min'],
  ['30', '30 min'],
  ['45', '45 min'],
  ['60', '1 hora'],
  ['90', '1h30'],
];

export const detalheDoTipo = (t: TipoDia) => {
  const n = coisasDoTipo(t),
    { dormir } = limitesDoTipo(t);
  return `${n} ${n === 1 ? 'coisa' : 'coisas'} · dormir ${horaCurta(dormir)}`;
};

export function EscolherRotina() {
  const router = useRouter();
  const { cfg } = useRotina();
  const { gravar, apagar } = useGravarRotina();
  const aviso = useAviso();
  const lin = useAberta();
  const [montar, setMontar] = useState(false);
  if (!cfg)
    return (
      <Texto tom="suave" className="px-1">
        Monte a rotina pelo Hoje (Montar rotina, ao lado da Linha do tempo) para ajustar aqui.
      </Texto>
    );
  const hoje = hojeStr();
  const escala = escalaDoDia(cfg, hoje) ?? [...cfg.escalas].sort((a, b) => a.desde.localeCompare(b.desde))[0] ?? null;
  const antigos = tiposAntigos(cfg);
  const abrirTipo = (id: string) => router.navigate({ pathname: '/rotina/[tipo]', params: { tipo: id } });
  return (
    <>
      <Grupo rotulo="Sua rotina" nota="Mudar isso não muda os dias que já passaram: cada um guarda o que tinha.">
        <Linha titulo="Dias da rotina" icone={Repeat} valor={escala?.nome} aoTocar={() => setMontar(true)} />
        <Escolha
          titulo="Avisar antes de dormir"
          icone={Bell}
          opcoes={AVISOS}
          valor={String(cfg.aviso ?? 45)}
          aoEscolher={v => (gravar({ ...cfg, aviso: +v }), lin.fechar())}
          aberta={lin.aberta === 'aviso'}
          aoAbrir={() => lin.abrir('aviso')}
        />
      </Grupo>

      {antigos.length ? (
        <Grupo rotulo="Rotinas antigas" nota="Fora da rotina de agora. Escolha uma delas em Dias da rotina para usar de novo.">
          {antigos.map(t => (
            <Linha key={t.id} titulo={t.nome} icone={iconeDoDia(t.icone)} detalhe={detalheDoTipo(t)} aoTocar={() => abrirTipo(t.id)} />
          ))}
        </Grupo>
      ) : null}

      <Botao
        titulo="Apagar a rotina"
        tipo="perigo"
        onPress={() => {
          const volta = apagar();
          aviso('Rotina apagada. O que você fez nas tarefas e hábitos continua.', { desfazer: volta });
          router.navigate('/rotina');
        }}
      />
      <MontarRotina aberta={montar} modo="escala" aoFechar={() => setMontar(false)} />
    </>
  );
}
