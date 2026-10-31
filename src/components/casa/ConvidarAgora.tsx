/* Casa criada! Logo depois de criar a casa, uma vez: mandar o link de convite (a pessoa abre, cria o cadastro e já entra na casa),
   copiar o link ou passar o código. "Fazer depois" fecha; o convite continua em Casa › Quem mora.
   Pedida pela pessoa (abrirConvite: o "Me mostre" do Próximo passo, a busca, a Ajuda), a mesma janela vira "Convidar para a casa". */
import { View } from 'react-native';
import { Link, Send } from 'lucide-react-native';

import { Botao, Janela, Texto } from '@/components/ui';
import { useConvidarAgora, useConvite } from '@/dados/convite';

export function JanelaConvidarAgora() {
  const { aberta, criada, fechar } = useConvidarAgora();
  const { codigo, mandar, copiar } = useConvite();
  return (
    <Janela aberta={aberta && !!codigo} titulo={criada ? 'Casa criada!' : 'Convidar para a casa'} aoFechar={fechar}>
      <View className="mb-6 gap-2 px-2">
        <Texto estilo="titulo">{criada ? 'Agora convide quem mora com você' : 'Convide quem mora com você'}</Texto>
        <Texto tom="suave">Mande o link pelo WhatsApp: a pessoa abre, cria o cadastro e já entra na casa, sem digitar nada.</Texto>
      </View>
      <Botao titulo="Mandar link de convite" icone={Send} className="mb-3" onPress={() => (mandar(), fechar())} />
      <Botao titulo="Copiar link" icone={Link} tipo="contorno" className="mb-5" onPress={() => (copiar(), fechar())} />
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2 text-center">
        {`Ou passe o código ${codigo ?? ''} para a pessoa usar em “Entrar com código”.`}
      </Texto>
      <Botao titulo={criada ? 'Fazer depois' : 'Agora não'} tipo="texto" className="self-center" onPress={fechar} />
    </Janela>
  );
}
