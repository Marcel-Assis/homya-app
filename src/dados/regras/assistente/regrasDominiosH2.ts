// A mesma lista fechada de ações do executor candidato. Sem autoridade de IA.
export const REGRAS_DOMINIOS_H2={
  "tarefas:detalhes": {
    "criacao": false,
    "campos": {
      "titulo": "text",
      "duracaoMin": "int?",
      "prioridade": "text?",
      "prazo": "date?",
      "avisoMin": "int?"
    }
  },
  "tarefas:adicionar_passo": {
    "criacao": false,
    "campos": {
      "titulo": "text"
    }
  },
  "tarefas:editar_passo": {
    "criacao": false,
    "campos": {
      "filho": "ref",
      "titulo": "text"
    }
  },
  "tarefas:marcar_passo": {
    "criacao": false,
    "campos": {
      "filho": "ref",
      "marcado": "bool"
    }
  },
  "tarefas:arquivar_passo": {
    "criacao": false,
    "campos": {
      "filho": "ref"
    }
  },
  "compromissos:criar": {
    "criacao": true,
    "campos": {
      "titulo": "text",
      "dia": "date",
      "hora": "time",
      "fim": "time",
      "fuso": "text"
    }
  },
  "compromissos:editar": {
    "criacao": false,
    "campos": {
      "titulo": "text",
      "dia": "date",
      "hora": "time",
      "fim": "time",
      "fuso": "text"
    }
  },
  "habitos:criar": {
    "criacao": true,
    "campos": {
      "titulo": "text",
      "tipo": "text",
      "meta": "num",
      "unidade": "text?",
      "periodo": "text?",
      "inicial": "num?",
      "primeira": "date",
      "fuso": "text"
    }
  },
  "habitos:renomear": {
    "criacao": false,
    "campos": {
      "titulo": "text"
    }
  },
  "habitos:pausar": {
    "criacao": false,
    "campos": {}
  },
  "habitos:retomar": {
    "criacao": false,
    "campos": {}
  },
  "habitos:arquivar": {
    "criacao": false,
    "campos": {}
  },
  "habitos:registrar": {
    "criacao": false,
    "campos": {
      "dia": "date",
      "valor": "num?"
    }
  },
  "rotinas:criar": {
    "criacao": true,
    "campos": {
      "titulo": "text"
    }
  },
  "rotinas:renomear": {
    "criacao": false,
    "campos": {
      "titulo": "text"
    }
  },
  "rotinas:arquivar": {
    "criacao": false,
    "campos": {}
  },
  "rotinas:vincular": {
    "criacao": false,
    "campos": {
      "filho": "ref"
    }
  },
  "rotinas:retirar": {
    "criacao": false,
    "campos": {
      "filho": "ref"
    }
  },
  "rotinas:restaurar": {
    "criacao": false,
    "campos": {
      "filho": "ref"
    }
  }
} as const;
