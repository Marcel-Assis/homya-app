# ADR 0004: monólito modular por funcionalidade

- **Estado:** proposta, sem execução nesta etapa.
- **Contexto:** 422 arquivos, um componente forte de 32 módulos no grafo de imports, 5 arquivos que juntam responsabilidades diferentes ([diagnóstico](../arquitetura/diagnostico.md)).
- **Alternativas:** conservadora, evolutiva e abrangente ([plano](../arquitetura/plano-modularizacao.md)); microsserviços e pacotes npm internos foram descartados (sem servidor próprio; custo de build no Expo).
- **Decisão proposta:** evolutiva, M0–M7, encaixada nos pacotes R0–R14.
- **Consequências:** PRs só de movimentação; IDs das funcionalidades preservados; regra de fronteira primeiro como aviso.
- **Revisar quando:** depois do M2 (medir se a leitura por tarefa caiu) ou se a estabilização (R0–R8) atrasar.
