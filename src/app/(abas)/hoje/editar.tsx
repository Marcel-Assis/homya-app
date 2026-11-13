/* Editar Hoje virou Personalizar › Hoje (projeto de UX, Gus 12/11): o endereço antigo leva para lá */
import { Redirect } from 'expo-router';

export default function EditarHojePagina() {
  return <Redirect href="/eu/personalizar/hoje" />;
}
