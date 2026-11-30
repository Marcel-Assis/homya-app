/* Homya 2.0 — o que o assistente lembra (F03, M-02, M-14): só da pessoa, nunca da casa. Ver, acrescentar e apagar; apagar vale
   mesmo sem a flag (direito do titular). Nada de saúde, dinheiro, documento ou dado de outra pessoa (a IA recusa guardar). */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Brain, Trash2 } from 'lucide-react-native';

import { Botao, Campo, Divisoria, Fichas, Grupo, Icone, Linha, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { apagarFato, lerMemoria, salvarFato, useAssistenteLiberado, type Fato } from '@/dados/assistente';

const CATEGORIAS: [string, string][] = [
  ['rotina', 'Rotina'],
  ['preferencia', 'Preferência'],
  ['restricao', 'Restrição'],
  ['objetivo', 'Objetivo'],
  ['recurso', 'Recurso'],
  ['outro', 'Outro'],
];
const nomeDa = (c: string) => CATEGORIAS.find(([k]) => k === c)?.[1] ?? 'Outro';
const quando = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7);

export default function PaginaMemoria() {
  const liberado = useAssistenteLiberado();
  const aviso = useAviso();
  const [fatos, setFatos] = useState<Fato[] | null | 'erro'>(null);
  const [categoria, setCategoria] = useState('preferencia');
  const [chave, setChave] = useState('');
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState<{ campo: 'chave' | 'valor' | 'geral'; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const reler = useCallback(async () => setFatos((await lerMemoria()) ?? 'erro'), []);
  useEffect(() => { void reler(); }, [reler]);

  const salvar = async () => {
    if (!chave.trim()) { setErro({ campo: 'chave', texto: 'Dê um nome curto, como "Horário de acordar".' }); return; }
    if (!valor.trim()) { setErro({ campo: 'valor', texto: 'Escreva o que o assistente deve lembrar.' }); return; }
    setOcupado(true); setErro(null);
    const r = await salvarFato({ categoria, chave: chave.trim(), valor: valor.trim() });
    setOcupado(false);
    if (!r.ok) { setErro({ campo: 'geral', texto: r.erro }); return; }
    setChave(''); setValor('');
    void reler();
  };
  const apagar = async (f: Fato) => {
    setFatos(l => (Array.isArray(l) ? l.filter(x => x.id !== f.id) : l));
    if (!(await apagarFato(f.id))) { aviso('Não deu para apagar. Confira a conexão.'); void reler(); return; }
    aviso(`"${f.chave}" apagado`, liberado ? { desfazer: () => void salvarFato({ categoria: f.categoria, chave: f.chave, valor: f.valor, valido_ate: f.valido_ate }).then(reler) } : undefined);
  };

  const lista = Array.isArray(fatos) ? fatos : [];
  return (
    <Tela titulo="O que o assistente lembra" tituloBarra="Memória" voltar={['Assistente', '/hoje/assistente']} aba="index">
      <Texto estilo="detalhe" tom="suave" className="mb-6">
        Só você vê. O assistente usa isto para entender seus pedidos. Saúde, dinheiro, documentos e dados de outras pessoas não ficam aqui.
      </Texto>
      {fatos === 'erro' ? (
        <Vazio icone={Brain} titulo="Não deu para abrir" texto="Confira a conexão e tente de novo." botao={{ titulo: 'Tentar de novo', aoTocar: () => void reler() }} />
      ) : fatos && !lista.length ? (
        <Vazio icone={Brain} titulo="Nada guardado ainda" texto="Acrescente abaixo o que ajuda no seu dia, como o horário em que você acorda." />
      ) : lista.length ? (
        <Grupo rotulo="Guardado" className="mb-6">
          {lista.map(f => (
            <Linha
              key={f.id}
              titulo={`${f.chave}: ${f.valor}`}
              detalhe={`${nomeDa(f.categoria)} · ${f.fonte === 'usuario' ? 'você escreveu' : 'você confirmou'} em ${quando(f.updated_at)}${f.valido_ate ? ` · até ${quando(f.valido_ate)}` : ''}`}
              direita={
                <Pressable accessibilityRole="button" accessibilityLabel={`Apagar ${f.chave}`} onPress={() => void apagar(f)} className="min-h-toque min-w-toque items-center justify-center">
                  <Icone icone={Trash2} cor="muted-foreground" tamanho={20} />
                </Pressable>
              }
            />
          ))}
        </Grupo>
      ) : null}

      {liberado ? (
        <View className="mt-2">
          <Divisoria titulo="Acrescentar" />
          <Fichas rotulo="Tipo" opcoes={CATEGORIAS} valor={categoria} aoTocar={setCategoria} className="mb-4" />
          <Campo rotulo="Nome" value={chave} onChangeText={t => { setChave(t.slice(0, 60)); if (erro?.campo === 'chave') setErro(null); }} maxLength={60} erro={erro?.campo === 'chave' ? erro.texto : null} className="mb-3" />
          <Campo rotulo="O que lembrar" value={valor} onChangeText={t => { setValor(t.slice(0, 280)); if (erro?.campo === 'valor') setErro(null); }} maxLength={280} multiline erro={erro?.campo === 'valor' ? erro.texto : null} className="mb-4" />
          <Botao titulo="Guardar" enviando={ocupado} onPress={() => void salvar()} />
          {erro?.campo === 'geral' ? <Texto estilo="detalhe" tom="atrasado" accessibilityLiveRegion="polite" className="mt-3">{erro.texto}</Texto> : null}
        </View>
      ) : null}
    </Tela>
  );
}
