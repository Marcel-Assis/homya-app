/* Casa criada! Logo depois de criar a casa, uma vez: mandar o link de convite (a pessoa abre, cria o cadastro e já entra na casa),
   copiar o link ou passar o código. "Fazer depois" fecha; o convite continua em Casa › Quem mora. */
import { View } from 'react-native';
import { Link, Send } from 'lucide-react-native';

import { Botao, Janela, Texto } from '@/components/ui';
import { useConvidarAgora, useConvite } from '@/dados/convite';

export function JanelaConvidarAgora() {
  const { aberta, fechar } = useConvidarAgora();
  const { codigo, mandar, copiar } = useConvite();
  return (
    <Janela aberta={aberta && !!codigo} titulo="Casa criada!" aoFechar={fechar}>
      <View className="mb-6 gap-2 px-2">
        <Texto estilo="titulo">Agora convide quem mora com você</Texto>
        <Texto tom="suave">Mande o link pelo WhatsApp: a pessoa abre, cria o cadastro e já entra na casa, sem digitar nada.</Texto>
      </View>
      <Botao titulo="Mandar link de convite" icone={Send} className="mb-3" onPress={() => (mandar(), fechar())} />
      <Botao titulo="Copiar link" icone={Link} tipo="contorno" className="mb-5" onPress={() => (copiar(), fechar())} />
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2 text-center">
        {`Ou passe o código ${codigo ?? ''} para a pessoa usar em “Entrar com código”.`}
      </Texto>
      <Botao titulo="Fazer depois" tipo="texto" className="self-center" onPress={fechar} />
    </Janela>
  );
}
