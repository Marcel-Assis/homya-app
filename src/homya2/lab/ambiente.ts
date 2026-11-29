/** Sessão sintética em memória. Nenhuma integração com o armazenamento ou banco legado. */
export type AtividadeLab = { id: string; titulo: string; concluida: boolean };
export function criarAmbienteLab() {
  let ativo = true;
  let atividades: AtividadeLab[] = [
    { id: 'demo-agua', titulo: 'Registrar água (exemplo)', concluida: false },
    { id: 'demo-estudo', titulo: 'Estudar (exemplo)', concluida: false },
  ];
  return {
    listar: (): AtividadeLab[] => ativo ? atividades.map(a => ({ ...a })) : [],
    concluir: (id: string, concluida: boolean): boolean => {
      if (!ativo || !atividades.some(a => a.id === id)) return false;
      atividades = atividades.map(a => a.id === id ? { ...a, concluida } : a);
      return true;
    },
    descartar: (): void => { ativo = false; atividades = []; },
  };
}
