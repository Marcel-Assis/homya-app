/* O toque no widget do Android abre o Homya no lugar certo (no iPhone, o widgetURL já faz isso).
   O expo-widgets do Android só manda o toque de volta para o widget (o target do botão) e não abre o app: este plugin troca o
   receptor que ele gera (<Nome>Provider.kt) por um que, quando o target é um endereço homya://, abre o app nesse endereço.
   Precisa vir ANTES do expo-widgets na lista de plugins: os passos "dangerous" rodam do último para o primeiro, e este reescreve
   o arquivo que o do expo-widgets acabou de escrever. Sem endereço, o toque segue o caminho de sempre do expo-widgets. */
const fs = require('fs');
const path = require('path');
const { AndroidConfig, withDangerousMod } = require('expo/config-plugins');

const receptor = (pacote, nome) => `package ${pacote}

import android.content.Context
import android.content.Intent
import android.net.Uri
import expo.modules.widgets.ExpoWidgetsAppWidgetProvider

class ${nome}Provider : ExpoWidgetsAppWidgetProvider(${JSON.stringify(nome)}) {
  override fun onReceive(context: Context, intent: Intent) {
    val alvo = intent.getStringExtra("expo.modules.widgets.extra.TARGET")
    if (intent.action == "expo.modules.widgets.ACTION_WIDGET_INTERACTION" && alvo != null && alvo.startsWith("homya://")) {
      val abrir = Intent(Intent.ACTION_VIEW, Uri.parse(alvo))
        .setPackage(context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      runCatching { context.startActivity(abrir) }
      return
    }
    super.onReceive(context, intent)
  }
}
`;

module.exports = function widgetsAbremOApp(config, { widgets = [] } = {}) {
  return withDangerousMod(config, [
    'android',
    async cfg => {
      const pacote = AndroidConfig.Package.getPackage(cfg);
      if (!pacote) return cfg;
      const pasta = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/java', ...pacote.split('.'));
      for (const nome of widgets) {
        const arq = path.join(pasta, `${nome}Provider.kt`);
        if (fs.existsSync(arq)) fs.writeFileSync(arq, receptor(pacote, nome));
      }
      return cfg;
    },
  ]);
};
