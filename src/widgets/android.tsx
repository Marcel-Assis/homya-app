/* Os widgets no Android (Glance pelo Expo UI, as peças do Jetpack Compose), na Homya Seda (Gus 05/12/2026; refeitos 08/12/2026
   depois do print do Gus num Huawei, prints em project-files/homya-widgets-seda/v2). Como no iPhone, cada função com 'widget' roda
   separada do app: só as peças e a foto (fotos.ts), sem hooks nem nada de fora da função.
   O que o widget do Android NÃO sabe fazer, e por isso o desenho não usa (o Glance ignora em silêncio e quebra o layout):
   - espaço entre as peças (spacedBy) e "uma na esquerda, outra na direita" (spaceBetween): o espaço é um Spacer, e o que vai à direita
     é uma Row por cima (dentro de uma Box) alinhada ao fim;
   - peso de letra entre 100 e 600: tudo isso sai normal, então o título é 'bold';
   - degradê e cantos arredondados antes do Android 12: o fundo é uma imagem pronta da luz da Seda, já com os cantos
     (assets/widgets/android, gerador em scripts/widgets-android), esticada no tamanho do widget;
   - a cor da barra de progresso em alguns aparelhos: a barra é feita de Box pintadas (os segmentos, como no Hoje do app).
   O Android não diz o tamanho ao widget, então cada um tem um desenho só, que cabe no tamanho de partida (o do app.json) e corta
   o fim quando a pessoa o deixa menor. O widget inteiro é um botão: o toque vai com o endereço (target) e o app abre no lugar
   (patches/expo-widgets: actionStartActivity, que o Android 14 não bloqueia).
   Desde 21/12/2026 (Gus, DEC-M-214) as tarefas do Hoje têm o círculo de marcar à direita: é um botão dentro do botão, com o alvo
   "marcar:<id>" e o onClick, que roda aqui sem o app (o broadcast do expo-widgets), risca a linha e guarda a marca na foto; o app grava
   pela fila quando abrir (marcadas.ts). O + do alto e o widget Adicionar abrem a janela Adicionar no tipo. */
import { Box, Button, Column, Image, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, padding, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { FotoAdicionar, FotoCompras, FotoDinheiro, FotoHabito, FotoHoje } from './fotos';

/* ---------- 1. Hoje: a agenda do dia ---------- */
const HojeW = (p: FotoHoje, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores || !p.segs) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const cat = (k: string) =>
    k === 'casa' ? c.casa : k === 'compras' ? c.compras : k === 'servicos' ? c.servicos : k === 'transporte' ? c.transporte : k === 'saude' ? c.saude : k === 'lazer' ? c.lazer : k === 'outros' ? c.outros : c.limpeza;
  /* o target leva o endereço; o resto do botão é só o canto do widget */
  const alvo = { target: p.url } as object;
  const linhas = p.linhas.slice(0, 3);
  /* as tarefas marcadas aqui e ainda não gravadas pelo app: riscadas (o Glance não risca: "feito agora" no lugar do detalhe) e
     contadas como feitas na barra e no "x de y" */
  const marcas = p.marcadas || [];
  const marcada = (id: string) => !!id && marcas.some(m => m.id === id);
  const extra = p.linhas.filter(l => marcada(l.id)).length;
  const feitas = Math.min(p.total, p.feitas + extra);
  const rotulo = extra ? (feitas >= p.total ? 'Tudo feito' : `${feitas} de ${p.total} ${p.total === 1 ? 'feita' : 'feitas'}`) : p.rotulo;
  let novos = extra;
  const segs = p.segs.map(on => (on ? true : novos-- > 0));
  const marcar = (id: string) => {
    const d = new Date();
    const dia = d && d.getFullYear ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : p.data;
    return { marcadas: marcada(id) ? marcas : [...marcas, { id, dia }] };
  };
  const novo = p.urlNovo ? ({ target: p.urlNovo.tarefa } as object) : null;
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_largo` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Box modifiers={[fillMaxWidth(), height(28)]}>
          <Row verticalAlignment="center" modifiers={[height(28)]}>
            <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>Hoje</Text>
            <Spacer modifiers={[width(6)]} />
            <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{p.dia}</Text>
          </Row>
          <Row horizontalAlignment="end" verticalAlignment="center" modifiers={[fillMaxWidth(), height(28)]}>
            <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{rotulo}</Text>
            {novo ? (
              <Row verticalAlignment="center">
                <Spacer modifiers={[width(10)]} />
                <Button {...novo} modifiers={[width(28), height(28), cornerRadius(14), background(c.linha)]}>
                  <Text color={c.texto} maxLines={1} style={{ fontSize: 18, fontWeight: 'bold', textAlign: 'center' }}>+</Text>
                </Button>
              </Row>
            ) : null}
          </Row>
        </Box>
        {segs.length ? (
          <Column>
            <Spacer modifiers={[height(8)]} />
            <Row>
              {segs.map((on, i) => (
                <Row key={`s${i}`}>
                  {i ? <Spacer modifiers={[width(4)]} /> : null}
                  <Box modifiers={[width(22), height(4), cornerRadius(2), background(on ? c.marca : c.barra)]} />
                </Row>
              ))}
            </Row>
          </Column>
        ) : null}
        <Spacer modifiers={[height(6)]} />
        {linhas.length ? (
          linhas.map((l, i) => (
            <Box key={`l${i}`} modifiers={[fillMaxWidth(), height(36)]}>
            <Row verticalAlignment="center" modifiers={[fillMaxWidth(), height(36), padding(0, 0, l.id ? 44 : 0, 0)]}>
              <Column horizontalAlignment="center" modifiers={[width(40)]}>
                {l.semana ? <Text color={c.suave} maxLines={2} style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>{l.semana}</Text> : null}
                {l.dia ? <Text color={c.texto} maxLines={1} style={{ fontSize: l.semana ? 14 : 13, fontWeight: 'bold' }}>{l.dia}</Text> : null}
              </Column>
              <Spacer modifiers={[width(8)]} />
              <Box modifiers={[width(3), height(28), cornerRadius(2), background(cat(l.cat))]} />
              <Spacer modifiers={[width(10)]} />
              <Column>
                <Text color={marcada(l.id) ? c.suave : c.texto} maxLines={1} style={{ fontSize: 14 }}>{l.t}</Text>
                {marcada(l.id) ? (
                  <Text color={c.ok} maxLines={1} style={{ fontSize: 12 }}>feito agora</Text>
                ) : l.d ? (
                  <Text color={l.venceu ? c.erro : c.suave} maxLines={1} style={{ fontSize: 12 }}>{l.d}</Text>
                ) : null}
              </Column>
            </Row>
            {/* o círculo de marcar à direita, só nas tarefas: 44 dp de toque, o círculo de 24 no meio */}
            {l.id ? (
              <Row horizontalAlignment="end" verticalAlignment="center" modifiers={[fillMaxWidth(), height(36)]}>
                <Button {...({ target: `marcar:${l.id}` } as object)} onClick={() => marcar(l.id)} modifiers={[width(44), height(36)]}>
                  {/* o anel: um círculo na cor suave com outro do fundo por dentro (o Glance não desenha borda); 3:1 sobre o fundo */}
                  <Box contentAlignment="center" modifiers={[width(24), height(24), cornerRadius(12), background(marcada(l.id) ? c.ok : c.suave)]}>
                    {marcada(l.id) ? (
                      <Text color={c.fundo} maxLines={1} style={{ fontSize: 14, fontWeight: 'bold', textAlign: 'center' }}>✓</Text>
                    ) : (
                      <Box modifiers={[width(20), height(20), cornerRadius(10), background(c.fundo)]} />
                    )}
                  </Box>
                </Button>
              </Row>
            ) : null}
            </Box>
          ))
        ) : (
          <Column>
            <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>{p.titulo}</Text>
            <Spacer modifiers={[height(2)]} />
            <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>{p.linha}</Text>
          </Column>
        )}
      </Column>
    </Button>
  );
};

/* ---------- 2. Hábitos de hoje: até 3, cada um com a faixa na cor da casa e quanto falta ---------- */
const HabitoW = (p: FotoHabito, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_quadrado` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>HÁBITOS DE HOJE</Text>
        <Spacer modifiers={[height(8)]} />
        {p.outros.length ? (
          p.outros.map((o, i) => (
            <Row key={`h${i}`} verticalAlignment="center" modifiers={[fillMaxWidth(), height(38)]}>
              <Box modifiers={[width(3), height(28), cornerRadius(2), background(o.feito ? c.ok : c.marca)]} />
              <Spacer modifiers={[width(10)]} />
              <Column>
                <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{o.nome}</Text>
                <Text color={o.feito ? c.ok : c.suave} maxLines={1} style={{ fontSize: 12 }}>{o.feito ? 'feito hoje' : o.texto}</Text>
              </Column>
            </Row>
          ))
        ) : (
          <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>Crie um hábito em Pessoal</Text>
        )}
      </Column>
    </Button>
  );
};

/* ---------- 3. Mercado: quantos itens, quanto deve dar e os primeiros ---------- */
const ComprasW = (p: FotoCompras, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  const itens = p.itens.slice(0, 2);
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_quadrado` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>MERCADO</Text>
        <Spacer modifiers={[height(4)]} />
        <Text color={c.texto} maxLines={1} style={{ fontSize: 26, fontWeight: 'bold' }}>{`${p.n} ${p.n === 1 ? 'item' : 'itens'}`}</Text>
        {p.estimativa ? <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{p.estimativa}</Text> : null}
        <Spacer modifiers={[height(8)]} />
        {itens.length ? (
          itens.map((t, i) => (
            <Row key={`c${i}`} verticalAlignment="center" modifiers={[height(22)]}>
              <Box modifiers={[width(3), height(16), cornerRadius(2), background(c.compras)]} />
              <Spacer modifiers={[width(8)]} />
              <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{t}</Text>
            </Row>
          ))
        ) : (
          <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>Nada para comprar. Toque para anotar.</Text>
        )}
      </Column>
    </Button>
  );
};

/* ---------- 4. Contas da casa: o que falta pagar, a conta que mais pede atenção e o acerto ---------- */
const DinheiroW = (p: FotoDinheiro, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores || p.contagem === undefined) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  const tom = p.pilula ? (p.pilula.tom === 'erro' ? c.erro : p.pilula.tom === 'alerta' ? c.alerta : c.ok) : c.suave;
  const tomFundo = p.pilula ? (p.pilula.tom === 'erro' ? c.erroFundo : p.pilula.tom === 'alerta' ? c.alertaFundo : c.okFundo) : c.barra;
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_quadrado` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>{p.tudoPago ? 'CONTAS' : 'FALTA PAGAR'}</Text>
        <Spacer modifiers={[height(4)]} />
        <Text color={c.texto} maxLines={1} style={{ fontSize: 24, fontWeight: 'bold' }}>{!p.pilula ? 'Sem contas no mês' : p.tudoPago ? 'Tudo pago' : p.valor}</Text>
        {p.pilula ? (
          <Column>
            <Spacer modifiers={[height(6)]} />
            <Text color={tom} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold', background: tomFundo }} modifiers={[cornerRadius(10), padding(8, 3, 8, 3)]}>{p.pilula.texto}</Text>
          </Column>
        ) : null}
        <Spacer modifiers={[height(8)]} />
        {p.urgente ? <Text color={c.texto} maxLines={1} style={{ fontSize: 13 }}>{p.urgente}</Text> : null}
        {p.pagou ? <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{p.pagou}</Text> : null}
        <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{p.acerto || p.contagem}</Text>
      </Column>
    </Button>
  );
};

/* ---------- 5. Adicionar: só os três botões (Gus 21/12/2026, DEC-M-214); cada um abre a janela Adicionar no tipo ---------- */
const AdicionarW = (p: FotoAdicionar, env: WidgetEnvironment) => {
  'widget';
  if (!p || !p.cores || !p.urls) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  /* a marca de cor de cada tipo (o Glance não desenha os ícones do Lucide: uma faixa curta na cor, como as listas) */
  const botao = (rotulo: string, cor: string, url: string, k: string) => (
    <Column key={k}>
      <Button {...({ target: url } as object)} modifiers={[fillMaxWidth(), height(36), cornerRadius(12), background(c.linha)]}>
        <Row verticalAlignment="center" modifiers={[fillMaxWidth(), height(36), padding(12, 0, 12, 0)]}>
          <Box modifiers={[width(3), height(16), cornerRadius(2), background(cor)]} />
          <Spacer modifiers={[width(10)]} />
          <Text color={c.texto} maxLines={1} style={{ fontSize: 14, fontWeight: 'bold' }}>{rotulo}</Text>
        </Row>
      </Button>
      <Spacer modifiers={[height(7)]} />
    </Column>
  );
  return (
    <Box modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_quadrado` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(13, 14, 13, 6)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>ADICIONAR</Text>
        <Spacer modifiers={[height(8)]} />
        {botao('Tarefa', c.limpeza, p.urls.tarefa, 't')}
        {botao('Gasto', c.casa, p.urls.gasto, 'g')}
        {botao('Compra', c.compras, p.urls.compra, 'c')}
      </Column>
    </Box>
  );
};

export const Hoje = createWidget('Hoje', HojeW);
export const Habito = createWidget('Habito', HabitoW);
export const Compras = createWidget('Compras', ComprasW);
export const Dinheiro = createWidget('Dinheiro', DinheiroW);
export const Adicionar = createWidget('Adicionar', AdicionarW);
