/* Reutiliza o canal de sugestões existente. Nenhuma transcrição é preenchida ou enviada automaticamente. */
import { useRef, useState } from 'react';
import { Botao, Campo, Fichas, Janela, Texto, useAviso } from '@/components/ui';
import { mandarSugestao } from '@/dados/equipe';
import { formatarRelatoLacuna, MAX_RELATO_LACUNA, type AreaLacuna } from '@/dados/regras/assistente/lacunas';
import { useSessao } from '@/dados/sessao';
import { supabase } from '@/dados/supabase';

export function JanelaLacuna({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { sessao } = useSessao();
  const conta = sessao?.user.id;
  const aviso = useAviso();
  const [area, setArea] = useState<AreaLacuna>('outro');
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const enviando = useRef(false);
  const fechar = () => { if (!enviando.current) { setDescricao(''); setArea('outro'); setErro(''); aoFechar(); } };
  const enviar = async () => {
    if (enviando.current) return;
    const msg = formatarRelatoLacuna(area, descricao);
    if (!msg) { setErro('Descreva a funcionalidade que gostaria de ter.'); return; }
    enviando.current = true;
    setOcupado(true);
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !conta || data.session?.user.id !== conta) { setErro('Entre novamente para enviar.'); return; }
      mandarSugestao('sugestao', msg, null);
      setDescricao(''); setArea('outro'); setErro(''); aoFechar();
      aviso('Envio solicitado. A entrega depende da conexão.');
    } catch { setErro('Não foi possível solicitar o envio. Tente novamente.'); }
    finally { enviando.current = false; setOcupado(false); }
  };
  return (
    <Janela aberta={aberta} titulo="Sugerir uma funcionalidade" aoFechar={fechar}>
      <Texto estilo="detalhe" tom="suave" className="mb-4">Conte apenas o recurso que gostaria de ter. A equipe não receberá automaticamente sua conversa, agenda ou outros registros.</Texto>
      <Fichas rotulo="Área" opcoes={[['agenda','Agenda'],['tarefas','Tarefas'],['habitos','Hábitos'],['rotinas','Rotinas'],['compras','Compras'],['financas','Finanças'],['personalizacao','Personalização'],['outro','Outra']]} valor={area} aoTocar={setArea} />
      <Campo rotulo="O que gostaria que o Homya fizesse?" value={descricao} onChangeText={t => { setDescricao(t); setErro(''); }} multiline maxLength={MAX_RELATO_LACUNA} erro={erro || null} className="min-h-[120px] rounded-lg" dica="Ex.: permitir repetir uma atividade somente nos dias de folga." />
      <Texto estilo="detalhe" tom="suave" className="mb-4">A sugestão é voluntária e vinculada à sua conta no canal de atendimento existente, que inclui dados de contato e versão do app. Não inclua informações pessoais ou sensíveis. Envie somente se quiser compartilhar o texto com a equipe.</Texto>
      <Botao titulo="Enviar sugestão" enviando={ocupado} disabled={!descricao.trim()} onPress={() => void enviar()} />
    </Janela>
  );
}
