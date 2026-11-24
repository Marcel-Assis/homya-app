# ADR 0003: versionar o backend no homya-app com ambiente descartável

- **Estado:** proposta, depende do ok do Gus (mudar o processo do banco é decisão dele).
- **Contexto:** o SQL de produção não está em nenhum repositório; o registro de migrações não tem 8 versões aplicadas (v166, 169, 172, 174, 176, 177, 179, 180); não há banco de teste; o `casa-em-dia` está aposentado. Detalhe em [banco.md](../banco.md) e [infraestrutura.md](../infraestrutura.md).
- **Alternativas:** (a) seguir aplicando pelo painel/MCP e registrar à mão; (b) foto do esquema + migrações no homya-app + Supabase local no CI; (c) Supabase Branching (pago) por PR.
- **Decisão proposta:** (b), em 5 passos (foto só de esquema, linha de base, `supabase start` no CI, tipos gerados conferidos, Edge Functions versionadas, incluindo a `revenuecat` que falta).
- **Consequências:** revisão de SQL no PR; testes de RLS e RPC sem tocar produção; CI 1–2 min mais lento.
- **Revisar quando:** antes do gate R0 da auditoria ou na primeira migração depois do ok.
