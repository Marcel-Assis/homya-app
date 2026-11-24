# Notificações e automações

## Avisos ao aparelho
- Envio: Edge Function `push` (Expo push e web push), chamada pelo banco, com limite diário e silêncio 22h–7h.
- No app: `src/dados/avisos.ts#useAvisos` (a chave de Ajustes › Notificações e o pedido para ligar), `src/components/eu/Ajustes.tsx#OQueAvisar` (o que avisar, `get_prefs`), o sino (`src/components/Sino.tsx`) e as bolinhas das abas (`src/dados/bolinhas.ts`).
- Catálogo: módulo `notificacoes` ([modulos/notificacoes.md](modulos/notificacoes.md)), personalizações `P-AVISOS-*`.

## Automações do servidor (pg_cron)
16 agendamentos em produção, todos listados em [banco.md](banco.md#agendamentos-pg_cron-horário-utc): avisos com hora (todo minuto), lembretes (5 min),
resumo da manhã, fim de tarde, noite, tarefas que se repetem, mercado fixo, ranking e harmonia semanais, liga mensal, moedas, itens que voltam à lista, limpeza de uso, backup.
O SQL dessas funções não está versionado ([infraestrutura.md](infraestrutura.md#proposta-backend-versionado-no-homya-app-e-ambientes-descartáveis-não-executada)).

## Automações no app (entre módulos)
As que nascem de uma ação da pessoa (o hábito que põe tarefa, a compra que vira gasto, o carro que vira conta) são integrações: [integracoes.yaml](catalogos/integracoes.yaml).
