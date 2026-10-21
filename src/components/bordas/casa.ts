/* As bordas da casa (css/telas.css do PWA, .hav.fr-*): o mesmo anel das bordas de pessoa, com as cores de cada uma. Arte da borda,
   igual nos dois temas (a exceção da regra das cores, como no PWA). As que giram lá giram aqui (ring); a Lenda, a Campeã e o
   Prisma ganham o halo e a coroa no avatar grande. */
import type { Arte } from './arte';

const liso = (...c: string[]): Arte => ({ t: 'liso', c });
const gira = (s: number, ...c: string[]): Arte => ({ t: 'ring', c, s });
export const ARTE_CASA: Record<string, Arte> = {
  hm1: liso('#d7eedd', '#8cc49a', '#c4e3cc', '#5f9a6d'),
  hm2: liso('#ffe0c2', '#f29b4b', '#ffc996', '#c46a1f'),
  hm3: liso('#d6f5b0', '#7cc043', '#b9e88a', '#4a8a1e'),
  hm4: liso('#c9ecff', '#29b6f6', '#9adcfb', '#0a7fb5'),
  hm5: liso('#ffd1e6', '#e85d9c', '#ffb0d0', '#a8306a'),
  hm6: liso('#efd6f3', '#ab47bc', '#dba9e4', '#74258a'),
  hm7: gira(12, '#86efbf', '#22b07d', '#0b7a55', '#4fd69c', '#86efbf'),
  hm8: gira(13, '#ffe082', '#ff8a65', '#f06292', '#ffe082'),
  hm9: gira(11, '#c9fbf3', '#2dd4bf', '#0ea5e9', '#0b6fa8', '#67e8f9', '#c9fbf3'),
  hm10: { t: 'ring', c: ['#dff4ff', '#4fb3e8', '#ffffff', '#9a7cff', '#f4f0ff', '#3fd6bd', '#dff4ff'], s: 8, e: '✦' },
  ttpantry: liso('#dcedc8', '#7cb342', '#c5e1a5', '#4b7a1f'),
  ttpantry10: gira(12, '#aed581', '#ffb74d', '#e57373', '#aed581'),
  ttbills: liso('#d0f0ec', '#26a69a', '#a7e1da', '#11695f'),
  ttbills15: gira(12, '#80cbc4', '#ffd54f', '#26a69a', '#80cbc4'),
  ttsolo: liso('#e6ddf5', '#7e57c2', '#c9b6ea', '#4b2c8a'),
  ttcrew: liso('#ffe0d4', '#ff7043', '#ffca28', '#c9461b'),
  ttvet: liso('#efe6e2', '#8d6e63', '#d7ccc8', '#5d4037'),
  ttyear: gira(9, '#ffb3c7', '#ffe29a', '#b9f2c9', '#a9d8ff', '#d3b8ff', '#ffb3c7'),
  lg0: liso('#F2B48A', '#C8783F', '#F2B48A', '#8E4A1F'),
  lg1: liso('#F1F4F8', '#B4BECA', '#F1F4F8', '#76828F'),
  lg2: liso('#FFE69A', '#F2B73A', '#FFE69A', '#C98612'),
  lg3: liso('#9BF0C6', '#2FBF71', '#9BF0C6', '#137A4A'),
  lg4: liso('#A9D4FF', '#4A86F0', '#A9D4FF', '#2443B8'),
  lg5: liso('#FFA3B8', '#E8335F', '#FFA3B8', '#A3123A'),
  lg6: gira(12, '#DCC1FF', '#9B5DE5', '#5E2BB0', '#9B5DE5', '#DCC1FF'),
  lg7: gira(10, '#D2F8FF', '#62D6EE', '#2A93B8', '#62D6EE', '#D2F8FF'),
  lg8: gira(9, '#9E92AC', '#4B3F58', '#1E1724', '#4B3F58', '#9E92AC'),
  lg9: { t: 'ring', c: ['#ffc857', '#ff7a59', '#d6336c', '#8b5cf6', '#ff7a59', '#ffc857'], s: 7, e: '🔥' },
  bronze: gira(9, '#73401d', '#e39a64', '#fff0e0', '#e39a64', '#9c5a2e', '#f0bb8e', '#73401d'),
  silver: gira(9, '#78838f', '#eef2f6', '#ffffff', '#eef2f6', '#97a3b0', '#ffffff', '#78838f'),
  gold: { t: 'glow', c: ['#b0720b', '#ffdf86', '#fffdf0', '#ffdf86', '#d9971a', '#fff0b3', '#b0720b'], h: '#f0b42988' },
  aurora: { t: 'aurora', c: ['#8b5cf6', '#40c4ff', '#2dd4bf', '#ffc857', '#ff7a59', '#ff4f8b', '#8b5cf6'], s: 10 },
  legend: { t: 'ring', c: ['#fff6cc', '#d9971a', '#fffdf0', '#b0720b', '#ffe08a', '#fffdf0', '#d9971a', '#fff6cc'], s: 6, e: '👑' },
};
