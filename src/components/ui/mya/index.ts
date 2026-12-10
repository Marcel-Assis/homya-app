/* A Mya, a cara da IA do Homya. Guia: docs/product/padroes/mya.md */
export { Mya, Desenho as DesenhoMya, coresDoBrilho, useMenosMovimentoMya, type MyaProps } from './Mya';
export { pose, MOMENTOS_MYA, NOME_DO_MOMENTO, DURACAO_DO_PRONTO_S, type MomentoMya, type Pose } from './pose';
export { PARTES_MYA, GRUPOS_MYA, MYA_PADRAO, aparenciaValida, parteLiberada, type AparenciaMya, type GrupoMya, type ParteMya } from './partes';
export { useAparenciaMya, trocarAparenciaMya, useMyaAcesa, definirMyaAcesa } from './aparencia';
