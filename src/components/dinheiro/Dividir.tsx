/* A conta dividida entre moradores (rateio do homya.app, js/bills.js): a página Dividir da janela da conta (Igual, R$ ou %, e
   entre quem), a janela de pagar com a parte de cada um (o círculo marca a parte de quem pagou, "A sua parte" quando ficou em
   branco, "Alguém pagou outro valor" e os acertos da conta) e o Pix ou código de barras com Copiar. */
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Plus, Receipt, Send, User, X } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Barra, Botao, Campo, Escolha, Grupo, Icone, LinhaChave, LinhaItem, Segmentado, Texto, useAberta, useAviso, EntradaDeTexto } from '@/components/ui';
import { CONTA_MAX, useDadosDinheiro, useDinheiro, type Divisao } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { lerValor } from '@/dados/regras/compras';
import { avisoPouco, dividasDaConta, MOEDAS, pagamentoDe, partesDaConta } from '@/dados/regras/dinheiro';
import { calcDivGasto, FORA_MAX, idCurto, pctPelaRenda, type FormDivGasto } from '@/dados/regras/dividirGasto';
import type { Conta } from '@/dados/regras/hoje';
import { centavos } from '@/dados/regras/partes';
import { brl, nomeMes } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';

const escrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));

/* ---------- Pix ou código de barras: um toque copia ---------- */
export function CodigoParaPagar({ codigo }: { codigo: string }) {
  const aviso = useAviso();
  return (
    <Grupo>
      <View className="min-h-toque flex-row items-center gap-3 px-4 py-3">
        <View className="flex-1">
          <Texto estilo="detalhe" tom="suave">
            Pix ou código
          </Texto>
          <Texto numberOfLines={2} selectable>
            {codigo}
          </Texto>
        </View>
        <Botao
          titulo="Copiar"
          icone={Copy}
          tipo="contorno"
          pequeno
          onPress={async () => {
            try {
              await Clipboard.setStringAsync(codigo);
              aviso('Copiado: cole no app do banco');
            } catch {
              aviso('Não deu para copiar. Toque e segure o código para copiar.');
            }
          }}
        />
      </View>
    </Grupo>
  );
}

/* ---------- a página Dividir da janela da conta ---------- */
export type FormDivisao = { modo: '' | Divisao['mode']; quem: string[]; valores: Record<string, string>; mexeu: string[] };
export const divisaoDoForm = (c: Conta | null, membros: { user_id: string }[]): FormDivisao => {
  const sp = c?.split as Divisao | null | undefined;
  if (!sp || !Array.isArray(sp.parts) || sp.parts.length < 2) return { modo: '', quem: membros.map(m => m.user_id), valores: {}, mexeu: [] };
  const valores: Record<string, string> = {};
  sp.parts.forEach(p => {
    if (p.v != null) valores[p.u] = sp.mode === 'val' ? escrito(Number(p.v)) : String(p.v).replace('.', ',');
  });
  return { modo: sp.mode, quem: sp.parts.map(p => p.u), valores, mexeu: sp.parts.filter(p => p.v != null).map(p => p.u) };
};
const lerParte = (s: string, modo: FormDivisao['modo']) => {
  const r = (s ?? '').trim();
  if (!r) return null;
  return modo === 'pct' ? Number(r.replace(',', '.')) : lerValor(r);
};
/* o total que a divisão precisa fechar: 100 no %, o valor da conta no R$ (sem valor, a que varia, não confere) */
const totalDe = (modo: FormDivisao['modo'], valor: number | null) => (modo === 'pct' ? 100 : modo === 'val' ? valor : null);

/* o Homya já divide igual: mudou uma parte, as que a pessoa não mexeu se ajustam para fechar o total (splitAuto) */
export function ajustarDivisao(f: FormDivisao, valor: number | null): FormDivisao {
  const T = totalDe(f.modo, valor);
  if (f.modo !== 'val' && f.modo !== 'pct') return f;
  if (!(T && T > 0) || f.quem.length < 2) return f;
  const livres = f.quem.filter(u => !f.mexeu.includes(u));
  if (!livres.length) return f;
  const fixo = f.quem.filter(u => f.mexeu.includes(u)).reduce((s, u) => s + (lerParte(f.valores[u], f.modo) || 0), 0);
  const resto = Math.max(0, T - fixo),
    cada = Math.floor((resto / livres.length) * 100) / 100,
    sobra = centavos(resto - cada * livres.length);
  const valores = { ...f.valores };
  livres.forEach((u, i) => {
    const v = centavos(cada + (i === 0 ? sobra : 0));
    valores[u] = f.modo === 'pct' ? String(v).replace('.', ',') : escrito(v);
  });
  return { ...f, valores };
}

/* a divisão do formulário → bills.split; texto = o erro (fica embaixo das pessoas) */
export function divisaoParaGravar(f: FormDivisao, valor: number | null, membros: { user_id: string }[]): Divisao | null | string {
  if (!f.modo) return null;
  const quem = f.quem.filter(u => membros.some(m => m.user_id === u));
  if (quem.length < 2) return 'Escolha pelo menos duas pessoas para dividir.';
  const parts: Divisao['parts'] = [];
  for (const u of quem) {
    const v = f.modo === 'eq' ? null : lerParte(f.valores[u], f.modo);
    if (v != null && (Number.isNaN(v) || v < 0 || (f.modo === 'pct' && v > 100)))
      return f.modo === 'pct' ? 'Escreva cada porcentagem de 0 a 100.' : 'Escreva cada parte em reais, como 120,00.';
    parts.push({ u, v });
  }
  const postos = parts.filter(p => p.v != null),
    soma = centavos(postos.reduce((s, p) => s + (p.v as number), 0));
  if (f.modo === 'pct' && (soma > 100.001 || (postos.length === parts.length && Math.abs(soma - 100) > 0.01)))
    return `As porcentagens somam ${String(soma).replace('.', ',')}%: precisam dar 100%.`;
  if (f.modo === 'val' && valor != null && postos.length === parts.length && Math.abs(soma - valor) > 0.009)
    return `As partes somam ${brl(soma)}, e a conta é ${brl(valor)}.`;
  return { mode: f.modo, parts };
}

export function PaginaDividir({ f, aoMudar, valor, erro }: { f: FormDivisao; aoMudar: (f: FormDivisao) => void; valor: number | null; erro?: string | null }) {
  const { dados, eu } = useDados();
  const { cores } = useTema();
  const aviso = useAviso();
  const T = totalDe(f.modo, valor);
  const soma = f.quem.reduce((s, u) => s + (lerParte(f.valores[u], f.modo) || 0), 0);
  const fmt = (v: number) => (f.modo === 'pct' ? `${String(centavos(v)).replace('.', ',')}%` : brl(centavos(v)));
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  return (
    <View className="mb-4">
      <Segmentado<FormDivisao['modo']>
        rotulo="Como dividir"
        opcoes={[
          ['', 'Não'],
          ['eq', 'Igual'],
          ['val', 'R$'],
          ['pct', '%'],
        ]}
        valor={f.modo}
        aoMudar={modo => aoMudar(ajustarDivisao({ ...f, modo, mexeu: [] }, valor))}
      />
      {f.modo ? (
        <>
          <Grupo rotulo="Entre quem" className="mt-4" nota={erro ?? undefined}>
            {dados.membros.map(m => {
              const on = f.quem.includes(m.user_id);
              return (
                <View key={m.user_id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${on ? 'Tirar' : 'Pôr'} ${nome(m.user_id).toLowerCase() === 'você' ? 'você' : nome(m.user_id)} na divisão`}
                    onPress={() => aoMudar(ajustarDivisao({ ...f, quem: on ? f.quem.filter(u => u !== m.user_id) : [...f.quem, m.user_id] }, valor))}
                    className="min-h-toque flex-1 flex-row items-center gap-3">
                    <View className={`h-6 w-6 items-center justify-center rounded-full border-2 ${on ? 'border-primary bg-primary' : 'border-input'}`}>
                      {on ? <Icone icone={Check} tamanho={14} cor="primary-foreground" /> : null}
                    </View>
                    <Avatar nome={m.display_name} tamanho={28} foto={m.photo} emoji={m.avatar} />
                    <Texto className="flex-1" numberOfLines={1}>
                      {nome(m.user_id)}
                    </Texto>
                  </Pressable>
                  {on && f.modo === 'eq' && valor ? (
                    <Texto tom="suave">{brl(centavos(valor / f.quem.length))}</Texto>
                  ) : on && f.modo !== 'eq' ? (
                    <View className="flex-row items-center gap-1">
                      <EntradaDeTexto
                        accessibilityLabel={`Parte de ${nome(m.user_id)}`}
                        value={f.valores[m.user_id] ?? ''}
                        onChangeText={v => aoMudar(ajustarDivisao({ ...f, valores: { ...f.valores, [m.user_id]: v }, mexeu: [...new Set([...f.mexeu, m.user_id])] }, valor))}
                        keyboardType="decimal-pad"
                        mascara={f.modo === 'pct' ? undefined : 'decimal'}
                        placeholder="depois"
                        placeholderTextColor={cores.exemplo}
                        className="min-h-[44px] w-24 rounded-full border border-input bg-card px-3 text-right font-regular text-campo text-foreground outline-none focus:border-ring"
                      />
                      <Texto tom="suave">{f.modo === 'pct' ? '%' : 'R$'}</Texto>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Grupo>
          {f.modo === 'pct' || f.modo === 'val' ? (
            <View className="mt-3 items-start px-4">
              <Botao
                titulo="Dividir pela renda de cada um"
                tipo="contorno"
                pequeno
                onPress={() => {
                  const r = pctPelaRenda(f.quem, u => {
                    const x = dados.rendas.find(y => y.user_id === u);
                    return x && (!x.currency || x.currency === 'BRL') ? Number(x.amount) : null;
                  });
                  if (!r) return aviso('Para dividir pela renda, pelo menos duas pessoas precisam ter a renda anotada em Finanças.');
                  aoMudar({ ...f, modo: 'pct', valores: r, mexeu: [...f.quem] });
                }}
              />
            </View>
          ) : null}
          <Texto estilo="detalhe" tom={erro ? 'atrasado' : 'suave'} className="mt-2 px-4">
            {erro ??
              (f.modo === 'eq'
                ? 'Cada um paga a mesma parte. Na conta, cada um marca a sua; o Homya mostra quem pagou a mais.'
                : `${T ? `Somam ${fmt(soma)} de ${fmt(T)}${Math.abs(soma - T) > 0.009 ? ` · ${soma < T ? 'faltam' : 'passam'} ${fmt(Math.abs(T - soma))}` : ''}. ` : ''}Mude uma parte e as outras se ajustam. Em branco, a pessoa diz a parte dela depois.`)}
          </Texto>
        </>
      ) : (
        <Texto estilo="detalhe" tom="suave" className="mt-2 px-4">
          Divida entre os moradores: em partes iguais, um valor ou uma porcentagem para cada um.
        </Texto>
      )}
    </View>
  );
}

/* ---------- pagar a conta dividida (splitPayHtml) ---------- */
export function PagarDividida({ c, k, total, aoFechar, aoAbrirConta }: { c: Conta; k: string; total: number; aoFechar: () => void; aoAbrirConta: (c: Conta) => void }) {
  const d = useDadosDinheiro();
  const { eu } = useDados();
  const { pagarParte, despagarParte, minhaParte, pagarMes } = useDinheiro();
  const aviso = useAviso();
  const lin = useAberta();
  const sr = partesDaConta(c, k, total, d);
  const sp = c.split as Divisao;
  const p = pagamentoDe(c, k, d.pagamentos);
  const minha = sr?.linhas.find(r => r.u === eu);
  const deve = dividasDaConta(sr);
  const nome = (u: string, cap = true) => (u === eu ? (cap ? 'Você' : 'você') : (d.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const [outro, setOutro] = useState(false);
  const [por, setPor] = useState(eu ?? '');
  const [quanto, setQuanto] = useState('');
  const [parte, setParte] = useState('');
  const [valorConta, setValorConta] = useState('');
  const [erros, setErros] = useState<Partial<Record<'quanto' | 'parte' | 'conta', string>>>({});
  const moeda = c.currency && MOEDAS[c.currency] ? c.currency : null;
  const semValor = !!c.variable && !p;
  const pct = total ? Math.min(1, (sr?.soma ?? 0) / total) : 0;
  const meus = deve.filter(x => x.de === eu);

  const marcar = (u: string, v: number) => {
    const r = pagarParte(c, k, u, v);
    aviso(r.frase, { desfazer: r.desfazer });
  };
  const ler = (s: string, campo: 'quanto' | 'parte' | 'conta') => {
    const v = lerValor(s);
    if (v == null || Number.isNaN(v) || v <= 0) {
      setErros(x => ({ ...x, [campo]: 'Escreva o valor, como 150,00.' }));
      return null;
    }
    if (v >= CONTA_MAX) {
      setErros(x => ({ ...x, [campo]: 'O valor passa do limite. Confira os centavos.' }));
      return null;
    }
    return v;
  };

  return (
    <View>
      <Texto tom="suave" className="mb-3 px-2">
        {`${nomeMes(k)} · vence dia ${c.due_day} · dividida ${sp?.mode === 'eq' ? 'igual' : sp?.mode === 'pct' ? 'por %' : 'por valor'}`}
      </Texto>
      {semValor ? (
        <>
          <Campo
            rotulo="Valor da conta (R$)"
            value={valorConta}
            onChangeText={v => (setValorConta(v), setErros(x => ({ ...x, conta: undefined })))}
            mascara="decimal"
            placeholder="0,00"
            erro={erros.conta}
            aviso={erros.conta ? undefined : avisoPouco(valorConta)}
          />
          <Botao
            titulo="Anotar o valor"
            tipo="contorno"
            className="-mt-1 mb-4"
            onPress={() => {
              const v = ler(valorConta, 'conta');
              if (v == null) return;
              aviso(`${c.title}: valor anotado`, { desfazer: pagarMes(c, k, v, false) });
              setValorConta('');
            }}
          />
        </>
      ) : null}
      <Grupo brilho>
        <View className="gap-3 px-4 py-4">
          <View className="flex-row items-baseline justify-between">
            <Texto className="font-semi">{sr && sr.falta > 0.004 ? `Falta ${brl(sr.falta)}` : 'Conta paga'}</Texto>
            <Texto estilo="detalhe" tom="suave">{`de ${semValor ? 'cerca de ' : ''}${brl(total)}`}</Texto>
          </View>
          <Barra pct={pct} rotulo={`${Math.round(pct * 100)}% pago`} cor={pct >= 1 ? 'success' : 'grafico-1'} />
        </View>
      </Grupo>
      <Grupo className="mt-4">
        {(sr?.linhas ?? []).map(r => {
          const pagou = r.pagou > 0.004 && !(r.falta != null && r.falta > 0.004);
          const pode = r.deve != null || r.extra || r.pagou > 0;
          return (
            <LinhaItem
              key={r.u}
              figura={<Avatar nome={d.membros.find(m => m.user_id === r.u)?.display_name ?? '?'} tamanho={28} foto={d.membros.find(m => m.user_id === r.u)?.photo} emoji={d.membros.find(m => m.user_id === r.u)?.avatar} />}
              titulo={nome(r.u)}
              detalhe={[
                r.extra
                  ? `pagou ${brl(r.pagou)} sem ter parte`
                  : r.deve == null
                    ? r.u === eu
                      ? 'diga a sua parte abaixo'
                      : 'ainda não disse a parte'
                    : `parte ${brl(r.deve)}${r.pagou > 0.004 && r.falta != null && r.falta > 0.004 ? ` · pagou ${brl(r.pagou)}` : ''}`,
              ]}
              estado="normal"
              direita={
                r.deve == null && !r.extra
                  ? undefined
                  : r.falta != null && r.falta > 0.004
                    ? r.pagou > 0.004
                      ? `falta ${brl(r.falta)}`
                      : 'a pagar'
                    : r.falta != null && r.falta < -0.004
                      ? `+ ${brl(-r.falta)}`
                      : 'pago'
              }
              feito={pagou}
              rotuloConcluir={pode ? (r.u === eu ? `Marcar a sua parte, ${brl(Math.max(0, r.falta ?? 0))}, como paga` : `Marcar a parte de ${nome(r.u)}, ${brl(Math.max(0, r.falta ?? 0))}, como paga`) : undefined}
              aoConcluir={pode && r.falta != null && r.falta > 0.004 ? () => marcar(r.u, r.falta!) : undefined}
              aoDesmarcar={pagou ? () => aviso('Pagamento da parte desfeito', { desfazer: despagarParte(c, k, r.u) }) : undefined}
            />
          );
        })}
      </Grupo>
      {sr && sr.sobra > 0.009 ? (
        <Texto estilo="detalhe" tom="atencao" className="mt-2 px-4">{`As partes somam ${brl(total - sr.sobra)}: faltam ${brl(sr.sobra)} sem dono. Ajuste em Mudar a conta › Dividir.`}</Texto>
      ) : sr && sr.sobra < -0.009 ? (
        <Texto estilo="detalhe" tom="atencao" className="mt-2 px-4">{`As partes passam ${brl(-sr.sobra)} do valor da conta.`}</Texto>
      ) : null}
      {deve.length ? (
        <Grupo rotulo="Acertos" className="mt-4">
          {deve.map(x => (
            <View key={`${x.de}${x.para}`} className="min-h-toque justify-center px-4 py-2">
              <Texto>{`${nome(x.de)} deve ${brl(x.v)} ${x.para === eu ? 'a você' : `a ${nome(x.para)}`}`}</Texto>
            </View>
          ))}
        </Grupo>
      ) : null}

      {minha && minha.deve == null && sp?.mode !== 'eq' ? (
        <View className="mt-4">
          <Campo
            rotulo={sp?.mode === 'pct' ? 'A sua parte (%)' : 'A sua parte (R$)'}
            value={parte}
            onChangeText={v => (setParte(v), setErros(x => ({ ...x, parte: undefined })))}
            keyboardType="decimal-pad"
            mascara={sp?.mode === 'pct' ? undefined : 'decimal'}
            placeholder={sp?.mode === 'pct' ? '40' : '0,00'}
            erro={erros.parte}
          />
          <Botao
            titulo="Salvar a sua parte"
            tipo="contorno"
            className="-mt-1"
            onPress={() => {
              const v = sp?.mode === 'pct' ? Number(parte.replace(',', '.')) : lerValor(parte);
              if (v == null || Number.isNaN(v) || v < 0 || (sp?.mode === 'pct' && v > 100))
                return setErros(x => ({ ...x, parte: sp?.mode === 'pct' ? 'Escreva uma porcentagem de 0 a 100.' : 'Escreva a sua parte, como 120,00.' }));
              aviso('Sua parte salva', { desfazer: minhaParte(c, v) });
              setParte('');
            }}
          />
        </View>
      ) : null}

      {outro ? (
        <View className="mt-4">
          <Grupo>
            <Escolha
              titulo="Quem pagou"
              icone={User}
              opcoes={d.membros.map(m => [m.user_id, nome(m.user_id)] as [string, string])}
              valor={por}
              aoEscolher={v => (setPor(v), lin.fechar())}
              aberta={lin.aberta === 'por'}
              aoAbrir={() => lin.abrir('por')}
            />
          </Grupo>
          <Campo
            className="mt-4"
            rotulo={`Quanto (${moeda ? MOEDAS[moeda] : 'R$'})`}
            value={quanto}
            onChangeText={v => (setQuanto(v), setErros(x => ({ ...x, quanto: undefined })))}
            mascara="decimal"
            placeholder="0,00"
            erro={erros.quanto}
            aviso={!erros.quanto && (lerValor(quanto) ?? 99) < 5 && lerValor(quanto) !== null ? 'Abaixo de R$ 5: confira a vírgula (180 é R$ 180,00; 1,80 é R$ 1,80).' : undefined}
          />
          <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-3 px-2">
            Pagou a conta toda ou mais que a parte? Anote aqui: o Homya mostra quem deve a quem.
          </Texto>
          <Botao
            titulo="Registrar pagamento"
            onPress={() => {
              const v = ler(quanto, 'quanto');
              if (v == null) return;
              marcar(por, v);
              setOutro(false);
              setQuanto('');
            }}
          />
        </View>
      ) : (
        <Botao titulo="Alguém pagou outro valor" tipo="texto" className="mt-3" onPress={() => setOutro(true)} />
      )}

      {c.pay_code ? (
        <View className="mt-3">
          <CodigoParaPagar codigo={c.pay_code} />
        </View>
      ) : null}

      {!outro && minha && minha.falta != null && minha.falta > 0.004 ? (
        <Botao
          className="mt-3"
          titulo={meus.length === 1 ? `Acertei com ${nome(meus[0].para, false)}` : meus.length ? 'Acertei a minha parte' : 'Paguei a minha parte'}
          onPress={() => (marcar(eu ?? '', minha.falta!), aoFechar())}
        />
      ) : null}
      <Botao titulo="Mudar a conta" tipo="texto" className="mt-2" onPress={() => (aoFechar(), aoAbrirConta(c))} />
    </View>
  );
}

/* ---------- dividir um gasto (bar, pizza, restaurante; gastoDiv* do PWA, como o Splitwise e o Tricount) ----------
   Igual: o valor do gasto entre quem estava (o centavo que sobra fica com quem pagou). Por consumo: quanto cada um consumiu,
   com os 10% do garçom, e a soma vira o valor do gasto. Amigos de fora da casa entram pelo nome, e cada um recebe a parte
   com a sua chave Pix. A parte de quem mora na casa entra nos Acertos. */
export function PaginaDividirGasto({
  f,
  aoMudar,
  valor,
  titulo,
  soEu,
  erro,
}: {
  f: FormDivGasto;
  aoMudar: (f: FormDivGasto) => void;
  valor: number | null;
  titulo: string;
  soEu: boolean;
  erro?: string | null;
}) {
  const { dados, eu } = useDados();
  const { cores } = useTema();
  const aviso = useAviso();
  const [nomeNovo, setNomeNovo] = useState('');
  const responsaveis = dados.membros.filter(m => m.role !== 'dependent').map(m => m.user_id);
  const casa = soEu ? [eu ?? ''] : [eu ?? '', ...responsaveis.filter(u => u !== eu)];
  const dc = calcDivGasto(f, valor, eu ?? '', responsaveis, soEu);
  const parte = (k: string) => dc?.parts.find(p => p.k === k)?.v ?? 0;
  const pix = dados.membros.find(m => m.user_id === eu)?.pix;
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const por = (f2: FormDivGasto) => aoMudar(f2);
  const pôr = () => {
    const n = nomeNovo.replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!n || f.fora.length >= FORA_MAX) return;
    por({ ...f, fora: [...f.fora, { id: idCurto(), n }] });
    setNomeNovo('');
  };
  const enviar = async (o: { id: string; n: string }) => {
    const v = parte(o.id);
    if (!(v > 0)) return aviso(f.modo === 'val' ? `Escreva quanto ${o.n} consumiu.` : 'Escreva o valor da conta no gasto.');
    const texto = `${o.n}, a sua parte${titulo ? ` de ${titulo}` : ''}: ${brl(v)}.${pix ? ` Pix: ${pix}` : ''}`;
    await Share.share({ message: texto }).catch(async () => {
      await Clipboard.setStringAsync(texto).catch(() => {});
      aviso('Copiado. Cole no WhatsApp.');
    });
  };
  const direita = (k: string, n: string) =>
    f.modo === 'val' ? (
      <View className="flex-row items-center gap-1">
        <Texto tom="suave">R$</Texto>
        <EntradaDeTexto
          accessibilityLabel={`Quanto ${n} consumiu`}
          value={f.valores[k] ?? ''}
          onChangeText={v => por({ ...f, valores: { ...f.valores, [k]: v } })}
          mascara="decimal"
          placeholder="0,00"
          placeholderTextColor={cores.exemplo}
          className="min-h-[44px] w-24 rounded-full border border-input bg-card px-3 text-right font-regular text-campo text-foreground outline-none focus:border-ring"
        />
      </View>
    ) : (
      <Texto tom="suave">{brl(parte(k))}</Texto>
    );
  const soma = !dc
    ? ''
    : f.modo === 'eq'
      ? dc.total > 0
        ? `${brl(dc.parts[dc.parts.length - 1]?.v ?? 0)} para cada um, entre ${dc.parts.length}.`
        : 'Escreva o valor da conta no gasto para ver a parte de cada um.'
      : dc.base > 0
        ? `Soma ${brl(dc.base)}${f.garcom ? `, com os 10%: ${brl(dc.total)}` : ''}. A soma vira o valor do gasto.`
        : 'Escreva quanto cada um consumiu.';
  return (
    <View className="mb-4">
      <Segmentado<FormDivGasto['modo']>
        rotulo="Como dividir"
        opcoes={[
          ['', 'Não'],
          ['eq', 'Igual'],
          ['val', 'Por consumo'],
        ]}
        valor={f.modo}
        aoMudar={modo => por({ ...f, modo })}
      />
      {f.modo ? (
        <>
          <Grupo rotulo="Quem estava" className="mt-4">
            {casa.map(u => {
              const on = f.quem.includes(u),
                m = dados.membros.find(x => x.user_id === u);
              return (
                <View key={u} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${on ? 'Tirar' : 'Pôr'} ${u === eu ? 'você' : nome(u)} na divisão`}
                    onPress={() => por({ ...f, quem: on ? f.quem.filter(x => x !== u) : [...f.quem, u] })}
                    className="min-h-toque flex-1 flex-row items-center gap-3">
                    <View className={`h-6 w-6 items-center justify-center rounded-full border-2 ${on ? 'border-primary bg-primary' : 'border-input'}`}>
                      {on ? <Icone icone={Check} tamanho={14} cor="primary-foreground" /> : null}
                    </View>
                    {m ? <Avatar nome={m.display_name} tamanho={28} foto={m.photo} emoji={m.avatar} /> : null}
                    <Texto className="flex-1" numberOfLines={1}>
                      {nome(u)}
                    </Texto>
                  </Pressable>
                  {on ? direita(u, nome(u)) : null}
                </View>
              );
            })}
            {f.fora.map(o => (
              <View key={o.id} className="min-h-toque flex-row items-center gap-2 px-2 py-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Tirar ${o.n} da divisão`}
                  onPress={() => {
                    const valores = { ...f.valores };
                    delete valores[o.id];
                    por({ ...f, fora: f.fora.filter(x => x.id !== o.id), valores });
                  }}
                  className="h-11 w-11 items-center justify-center">
                  <Icone icone={X} tamanho={18} cor="muted-foreground" />
                </Pressable>
                <Texto className="flex-1" numberOfLines={1}>
                  {o.n}
                </Texto>
                {direita(o.id, o.n)}
                <Pressable accessibilityRole="button" accessibilityLabel={`Enviar a parte de ${o.n}`} onPress={() => void enviar(o)} className="h-11 w-11 items-center justify-center">
                  <Icone icone={Send} tamanho={18} cor="primary" />
                </Pressable>
              </View>
            ))}
            {f.fora.length < FORA_MAX ? (
              <View className="min-h-toque flex-row items-center gap-2 px-4 py-2">
                <EntradaDeTexto
                  accessibilityLabel="Pôr um amigo de fora na divisão"
                  value={nomeNovo}
                  onChangeText={setNomeNovo}
                  onSubmitEditing={pôr}
                  onBlur={pôr}
                  maxLength={30}
                  returnKeyType="done"
                  placeholder="Nome de quem estava"
                  placeholderTextColor={cores.exemplo}
                  className="min-h-[44px] flex-1 font-regular text-campo text-foreground outline-none"
                />
                <Pressable accessibilityRole="button" accessibilityLabel="Pôr na divisão" onPress={pôr} className="h-11 w-11 items-center justify-center">
                  <Icone icone={Plus} tamanho={20} cor="primary" />
                </Pressable>
              </View>
            ) : null}
          </Grupo>
          {f.modo === 'val' ? (
            <Grupo className="mt-4">
              <LinhaChave titulo="10% do garçom" icone={Receipt} ligado={f.garcom} aoMudar={garcom => por({ ...f, garcom })} />
            </Grupo>
          ) : null}
          <Texto estilo="detalhe" tom={erro ? 'atrasado' : 'suave'} className="mt-2 px-4" accessibilityLiveRegion="polite">
            {erro ?? soma}
          </Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-1 px-4">
            {`${soEu || dados.membros.length < 2 ? '' : 'A parte de quem mora na casa entra nos Acertos, em Finanças › Análises › Por pessoa. '}Enviar, ao lado do amigo, manda a parte dele${pix ? ' com a sua chave Pix' : ''}.`}
          </Texto>
        </>
      ) : (
        <Texto estilo="detalhe" tom="suave" className="mt-2 px-4">
          Divida a conta do bar, da pizza ou do restaurante entre quem estava: em partes iguais ou pelo que cada um consumiu.
        </Texto>
      )}
    </View>
  );
}
