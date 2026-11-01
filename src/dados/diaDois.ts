/* O aviso do dia 2 (curadoria 01/11): marcado no aparelho ao terminar as boas-vindas, toca no dia seguinte às 10h, mesmo com o
   app fechado. Só no celular e só com os avisos já permitidos (aqui não se pede permissão); um só, nunca repete. */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { avisoDoDia2 } from './regras/boasvindas';

export async function marcarAvisoDoDia2(cinco: boolean) {
  if (Platform.OS === 'web') return;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    const a = avisoDoDia2(cinco);
    await Notifications.scheduleNotificationAsync({
      content: { title: a.titulo, body: a.texto },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.quando },
    });
  } catch {
    // sem o aviso, nada muda: o Hoje continua igual
  }
}
