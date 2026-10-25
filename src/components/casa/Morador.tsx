/* O perfil de outro morador, como SHEETS.member do PWA (js/house.js): a pessoa (avatar com a borda, nome, título e nível), o nível de
   acesso (só um responsável vê e muda) e as conquistas. Abre ao tocar em alguém em "Quem mora", na Casa. Título, nível, borda e
   conquistas só com "Pontos e ranking" ligado. */
import { View } from 'react-native';
import { Award, Lock, Send } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Grupo, Icone, Janela, Linha, LinhaChave, Segmentado, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useMudarAcesso } from '@/dados/morador';
import { useParados } from '@/dados/parado';
import { ehDependente, regraDoParado } from '@/dados/regras/casa';
import { usePerfil } from '@/dados/perfil';
import { erroDoAcesso, PERMISSOES, permDe, podeMudarAcesso } from '@/dados/regras/acesso';
import { bordaDe, nivel, nomeDaBorda, selos, tituloDe } from '@/dados/regras/perfil';

export function JanelaMorador({ uid, aoFechar }: { uid: string | null; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { ctx, jogo } = usePerfil();
  const mudarAcesso = useMudarAcesso();
  const aviso = useAviso();
  const { parados, chamar } = useParados();
  const m = uid ? dados.membros.find(x => x.user_id === uid) : undefined;
  const dep = m?.role === 'dependent';
  return (
    <Janela aberta={!!m} titulo="Morador" aoFechar={aoFechar}>
      {!m || !ctx || !eu ? null : (
        <>
          <View
            className="mb-6 items-center gap-1"
            accessible
            accessibilityLabel={[m.display_name, jogo ? tituloDe(ctx, m.user_id) : '', dep ? 'dependente' : ''].filter(Boolean).join(', ')}>
            <Avatar nome={m.display_name} tamanho={88} borda={jogo ? bordaDe(ctx, m.user_id) : null} foto={m.photo} emoji={m.avatar} />
            <Texto estilo="titulo" className="mt-2 text-center" numberOfLines={2}>
              {m.display_name}
            </Texto>
            {jogo ? (
              <>
                <Texto>{tituloDe(ctx, m.user_id)}</Texto>
                <Texto estilo="detalhe" tom="suave">{`Nível ${nivel(ctx, m.user_id).n} · borda ${nomeDaBorda(bordaDe(ctx, m.user_id))}`}</Texto>
              </>
            ) : null}
            {dep ? (
              <View className="mt-2 flex-row items-center gap-1 rounded-full border border-border px-3 py-1">
                <Icone icone={Lock} tamanho={12} cor="muted-foreground" />
                <Texto estilo="rotulo" tom="suave" className="normal-case tracking-normal">
                  Dependente
                </Texto>
              </View>
            ) : null}
          </View>

          {/* não abre o app há 2 dias: chamar de volta, com a regra numa frase (só para quem é responsável) */}
          {parados.includes(m.user_id) && !ehDependente(dados.membros.find(x => x.user_id === eu)) ? (
            <Grupo nota={regraDoParado(m.display_name)}>
              <Linha icone={Send} titulo={`Chamar ${m.display_name} de volta`} aoTocar={() => chamar(m.display_name)} />
            </Grupo>
          ) : null}

          {podeMudarAcesso(dados.membros, eu, m.user_id) ? (
            <>
              <Texto estilo="rotulo" tom="suave" className="mb-2 px-4" accessibilityRole="header">
                Nível de acesso
              </Texto>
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

          {jogo ? <Conquistas feitas={selos(ctx, m.user_id).filter(s => s.on)} total={selos(ctx, m.user_id).length} /> : null}
        </>
      )}
    </Janela>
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
