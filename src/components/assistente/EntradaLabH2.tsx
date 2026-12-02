import { useState } from 'react';
import { Platform,ScrollView,View } from 'react-native';
import { Texto } from '@/components/ui';
import { LabPrimeiraFatia } from './LabPrimeiraFatia';
import { resolverEntradaLabH2 } from '@/dados/homya2/entradaLabH2';

/** Candidata à composição privada: ainda NÃO registrada no roteador.
 * O futuro hospedeiro não pode montar SessaoProvider/H1 neste domínio.
 * A configuração é lida uma vez por montagem, nunca da URL. */
export function EntradaLabH2(){
  const [entrada]=useState(()=>resolverEntradaLabH2({
    plataforma:Platform.OS,
    origemPagina:Platform.OS==='web'&&typeof window!=='undefined'?window.location.origin:'',
    ativacao:process.env.EXPO_PUBLIC_HOMYA_H2_HABILITADO,
    chavePublicavel:process.env.EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL,
    agora:new Date(),
  }));
  if(!entrada)return <View className="flex-1 p-4"><Texto tom="suave">Homya Lab indisponível.</Texto></View>;
  return <ScrollView className="flex-1" contentContainerClassName="p-4">
    <LabPrimeiraFatia {...entrada}/>
  </ScrollView>;
}
