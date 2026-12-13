/* A Mya, a cara da IA do Homya. Guia: docs/product/padroes/mya.md */
export { Mya, Desenho as DesenhoMya, coresDoBrilho, FORMAS_MYA, useMenosMovimentoMya, type MyaProps } from './Mya';
export { pose, comJeito, comHumor, type HumorMya, MOMENTOS_MYA, NOME_DO_MOMENTO, DURACAO_DO_PRONTO_S, type MomentoMya, type Pose } from './pose';
export {
  PARTES_MYA, GRUPOS_MYA, GRUPOS_SO_DO_PLUS, MYA_PADRAO, PRONTAS_MYA, DICA_DO_MEXER, EXEMPLO_DA_FALA, aparenciaValida, parteLiberada, parteDoPlus,
  partesDoPlusEm, semPartesDoPlus, aplicarPronta, prontaDaAparencia, type AparenciaMya, type GrupoMya, type ParteMya, type ProntaMya, type FalarMya,
} from './partes';
export { useAparenciaMya, trocarAparenciaMya, useMyaAcesa, definirMyaAcesa, jeitoDeFalarDaMya, useHumorMya, definirHumorMya, pularMya, usePulosMya } from './aparencia';
export { olharAoRolar, olharNaPagina, olharDaRolagem, useOlharDaRolagem, OLHAR_NA_PAGINA, OLHAR_NO_BALAO, type Olhar } from './olhar';
