/* A página de quem mora, como SHEETS.member do PWA (js/house.js), agora página (Gus, 25/10): a pessoa (avatar com a borda, título e
   nível), o que fez na semana e no mês, chamar de volta quem está parado, o nível de acesso (só um responsável vê e muda) e as
   conquistas. Abre ao tocar em alguém em "Quem mora", na Casa, e em Quem fez o quê. Título, nível, borda, pontos e conquistas só com
   "Pontos e ranking" ligado. */
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Award, CalendarCheck, CalendarDays, Lock, Send, Users } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Grupo, Icone, Linha, LinhaChave, Segmentado, Texto, Vazio, useAviso, Divisoria } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useMudarAcesso } from '@/dados/morador';
import { useParados } from '@/dados/parado';
import { ehDependente, haQuanto, regraDoParado } from '@/dados/regras/casa';
import { placarNaTela, quemFezAgora } from '@/dados/regras/pontos';
import { usePerfil } from '@/dados/perfil';
import { erroDoAcesso, PERMISSOES, permDe, podeMudarAcesso } from '@/dados/regras/acesso';
import { bordaDe, escolhaDoAnelDe, nivel, nomeDaBorda, selos, tituloDe } from '@/dados/regras/perfil';

/* a página de quem mora (/casa/morador/[id]), aberta em "Quem mora" da Casa e em Quem fez o quê */
export function PaginaMorador() {
  const { id: uid } = useLocalSearchParams<{ id: string }>();
  const { dados, eu } = useDados();
  const { ctx, jogo } = usePerfil();
  const mudarAcesso = useMudarAcesso();
  const aviso = useAviso();
  const { parados, chamar } = useParados();
  const m = uid ? dados.membros.find(x => x.user_id === uid) : undefined;
  const dep = m?.role === 'dependent';
  return (
    <Tela titulo={m ? (m.user_id === eu ? 'Você' : m.display_name) : 'Morador'} voltar={['Casa', '/casa']} aba="casa">
      {!m || !ctx || !eu ? (
        <Vazio icone={Users} titulo="Não mora mais aqui" texto="Esta pessoa saiu da casa. Volte para a Casa." />
      ) : (
        <>
          <View
            className="mb-6 flex-row items-center gap-4"
            accessible
            accessibilityLabel={[m.display_name, jogo ? tituloDe(ctx, m.user_id) : '', dep ? 'dependente' : ''].filter(Boolean).join(', ')}>
            <Avatar nome={m.display_name} tamanho={72} borda={jogo ? bordaDe(ctx, m.user_id) : null} escolha={jogo ? escolhaDoAnelDe(ctx, m.user_id) : null} foto={m.photo} emoji={m.avatar} />
            <View className="flex-1 items-start gap-0.5">
            {jogo ? (
              <>
                <Texto className="font-semi">{tituloDe(ctx, m.user_id)}</Texto>
                <Texto estilo="detalhe" tom="suave">{`Nível ${nivel(ctx, m.user_id).n} · borda ${nomeDaBorda(bordaDe(ctx, m.user_id))}`}</Texto>
              </>
            ) : (
              <Texto estilo="detalhe" tom="suave">{dep ? 'Dependente' : 'Responsável'}</Texto>
            )}
            {dep && jogo ? (
              <View className="mt-1 flex-row items-center gap-1 rounded-full border border-border px-3 py-1">
                <Icone icone={Lock} tamanho={12} cor="muted-foreground" />
                <Texto estilo="rotulo" tom="suave" className="normal-case tracking-normal">
                  Dependente
                </Texto>
              </View>
            ) : null}
            </View>
          </View>

          {/* não abre o app há 2 dias: chamar de volta, com a regra numa frase (só para quem é responsável) */}
          {parados.includes(m.user_id) && !ehDependente(dados.membros.find(x => x.user_id === eu)) ? (
            <Grupo nota={regraDoParado(m.display_name)}>
              <Linha icone={Send} titulo={`Chamar ${m.display_name} de volta`} aoTocar={() => chamar(m.display_name)} />
            </Grupo>
          ) : null}

          {podeMudarAcesso(dados.membros, eu, m.user_id) ? (
            <>
              <Divisoria titulo="Nível de acesso" />
              <Segmentado
                rotulo="Nível de acesso"
                opcoes={[
                  ['admin', 'Responsável'],
                  ['dependent', 'Dependente'],
                ]}
                valor={dep ? 'dependent' : 'admin'}
                aoMudar={p => {
                  const erro = erroDoAcesso(dados.membros, m.user_id, p);
                  if (erro) return aviso(erro);
                  mudarAcesso(m.user_id, p, m.perms ?? {});
                }}
              />
              <Texto estilo="detalhe" tom="suave" className="mb-6 mt-2 px-4">
                {dep
                  ? `Escolha o que ${m.display_name} pode fazer. Ver e concluir tarefas, cronômetro, pontos e títulos ficam sempre liberados.`
                  : 'Pode tudo: tarefas, compras, contas e configurações da casa. Para filhos ou quem não deve mexer em tudo, use Dependente.'}
              </Texto>
              {dep ? (
                <Grupo>
                  {PERMISSOES.map(([k, nome]) => (
                    <LinhaChave key={k} titulo={nome} ligado={permDe(m, k)} aoMudar={v => mudarAcesso(m.user_id, 'dependent', { ...(m.perms ?? {}), [k]: v })} />
                  ))}
                </Grupo>
              ) : null}
            </>
          ) : null}

          {/* o acompanhamento, no fim: o que fez e as conquistas */}
          <OQueFez uid={m.user_id} jogo={jogo} />
          {jogo ? <Conquistas feitas={selos(ctx, m.user_id).filter(s => s.on)} total={selos(ctx, m.user_id).length} /> : null}
        </>
      )}
    </Tela>
  );
}

/* o que a pessoa fez: a semana e o mês de agora em números e as últimas tarefas (livre, como o resto do que aconteceu) */
function OQueFez({ uid, jogo }: { uid: string; jogo: boolean }) {
  const ctx = useCtxCasa();
  if (!ctx) return null;
  const sem = quemFezAgora(ctx, 'semana').find(x => x.m.user_id === uid),
    mes = quemFezAgora(ctx, 'mes').find(x => x.m.user_id === uid);
  const ultimas = ctx.conclusoes.filter(x => x.user_id === uid && !x.private).slice(0, 5);
  const det = (x?: { n: number; p: number }) => (x?.n ? `${x.n} ${x.n === 1 ? 'tarefa' : 'tarefas'}${placarNaTela(jogo) ? ` · ${x.p} pts` : ''}` : 'nada ainda');
  return (
    <>
      <Grupo rotulo="O que fez">
        <Linha icone={CalendarCheck} titulo="Esta semana" valor={det(sem)} />
        <Linha icone={CalendarDays} titulo="Este mês" valor={det(mes)} />
      </Grupo>
      {ultimas.length ? (
        <Grupo rotulo="Últimas">
          {ultimas.map(x => (
            <Linha key={x.id} titulo={x.title} detalhe={haQuanto(x.completed_at, ctx.agora)} valor={jogo && x.points ? `+${x.points}` : undefined} />
          ))}
        </Grupo>
      ) : null}
    </>
  );
}

function Conquistas({ feitas, total }: { feitas: { id: string; nome: string; como: string }[]; total: number }) {
  if (!feitas.length)
    return (
      <Grupo rotulo="Conquistas">
        <Linha titulo="Nenhuma conquista ainda" detalhe="A primeira vem com a primeira tarefa concluída." />
      </Grupo>
    );
  return (
    <Grupo rotulo={`Conquistas · ${feitas.length} de ${total}`}>
      {feitas.map(s => (
        <Linha key={s.id} icone={Award} titulo={s.nome} detalhe={s.como} />
      ))}
    </Grupo>
  );
}
