/* O Android só deixa o app pedir páginas em https. A Sefaz do RJ só abre a nota em http no celular (o https dela usa o certificado
   ICP-Brasil, que o Android não aceita), então o app libera http só para fazenda.rj.gov.br (e o que o modo de desenvolvimento usa),
   pela configuração de rede do Android. No iPhone, a mesma liberação está no app.json (NSAppTransportSecurity).
   O domínio é o mesmo de HTTP_LIBERADO em src/dados/regras/paginaDaNota.ts. */
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const XML = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="true">fazenda.rj.gov.br</domain>
  </domain-config>
</network-security-config>
`;

module.exports = function httpDaSefaz(config) {
  config = withDangerousMod(config, [
    'android',
    async c => {
      const pasta = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      fs.mkdirSync(pasta, { recursive: true });
      fs.writeFileSync(path.join(pasta, 'rede_do_homya.xml'), XML);
      return c;
    },
  ]);
  return withAndroidManifest(config, c => {
    const app = c.modResults.manifest.application?.[0];
    // no build de desenvolvimento o Metro vem em http: lá a configuração de rede não entra (o debug libera tudo)
    if (app && process.env.EAS_BUILD_PROFILE !== 'development') app.$['android:networkSecurityConfig'] = '@xml/rede_do_homya';
    return c;
  });
};
