# Cliente candidato de recibos H2

Complementa #312, sem depender da publicação da RPC. Valida envelope fechado, cursor UTC com seis casas decimais sem truncar microssegundos, limite, ordem estrita e UUID único na página, campos mínimos e revisão coerente com o tipo. Uma página vazia confirmada não é falha. Distingue 401/403 com identidade estável de indisponibilidade; descarta resposta após troca de sessão. Reutiliza o transporte de primeira fatia (origem isolada, chave publicável, timeout, sem retry, sem propagar erro bruto). Nenhum acesso à rede é habilitado no Lab por este lote. Testes sintéticos não substituem validação HTTP e tipos da futura migração #312.

Não expor recibos à IA, não limpar o diário, não inferir ausência de escrita, não reconstruir o comando original, não prometer snapshot entre páginas. Próximos passos: verificar CI #312, integrar migração formal autorizada, testar RPC via Auth real descartável e conectar ao workspace em fatia posterior.
