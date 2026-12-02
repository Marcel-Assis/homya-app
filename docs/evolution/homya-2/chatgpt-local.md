# Homya pessoal — teste local com a própria assinatura ChatGPT

**Estado:** protótipo em branch de desenvolvimento, não publicado, login real ainda não validado. O app comercial hospedado não tem autorização SIWC confirmada. Não distribuir o SDK de licença não comercial como componente do produto. Fontes oficiais: [quickstart](https://developers.openai.com/siwc/quickstart), [exemplo local](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt), [DevKit](https://github.com/openai/sign-in-with-chatgpt-devkit), [termos](https://openai.com/policies/sign-in-with-chatgpt-terms/), [formulário comercial](https://openai.com/form/sign-in-with-chatgpt-interest/).

## 1. Primeira prova, sem banco de produção

No Windows, use PowerShell, Git e Node.js 24 LTS (ou Node >= 22.18 compatível com o DevKit). Execute em uma pasta sua, fora de pastas públicas ou sincronizadas. Não execute em VPS compartilhada nem no GitHub Actions com sua assinatura. O SDK oficial é um projeto separado.

```powershell
git clone --branch homya-2/revisao-gemini-mvp https://github.com/Marcel-Assis/homya-app.git
git clone https://github.com/openai/sign-in-with-chatgpt-devkit.git
cd sign-in-with-chatgpt-devkit
npm ci --workspace @siwc/local --include-workspace-root
npm run build --workspace @siwc/local
cd ../homya-app
node --experimental-strip-types scripts/assistente/chatgpt-local.mjs --teste
```

Se já possui o Homya clonado, use a branch indicada, atualize a cópia sem perder alterações locais e deixe o DevKit em uma pasta irmã. O comando --teste pede autorização, abre a autenticação oficial quando necessário, permite escolher um modelo realmente disponível na sua conta e envia somente uma solicitação fictícia após confirmação. O resultado precisa ser uma intenção válida de criação de tarefa. Nenhuma gravação no Supabase é feita. A franquia do ChatGPT pode ser consumida; não compra créditos nem muda plano. Se o teste falhar, informe apenas a mensagem de erro, nunca código de pareamento, senha, token ou chave.

## 2. Prova integrada ao aplicativo

Somente após o teste sintético, revisão de CI e autorização da conta de teste. O aplicativo local usa a configuração Supabase já existente e exige a flag do assistente; não contornar a flag nem habilitar produção sem os gates do projeto. A migração v191 e versão do cliente devem estar compatíveis antes de testar gravações reais.

Em um terminal na raiz do Homya:

```powershell
node --experimental-strip-types scripts/assistente/chatgpt-local.mjs
```

Em outro, após configurar o ambiente de desenvolvimento autorizado conforme instruções do repositório:

```powershell
npm ci
npm run web -- --localhost --port 8081
```

Abra http://localhost:8081, entre na conta Homya autorizada e abra Hoje > Assistente. O bloco Meu plano ChatGPT · teste local só aparece em desenvolvimento web nessa origem (127.0.0.1:8081 também permitido). Cole o código temporário gerado no terminal, escreva o pedido e toque em Usar meu plano ChatGPT. Revise a proposta e escolha o que aplicar. Pare o processo para invalidar o pareamento. Se quiser revogar a conexão:

```powershell
node --experimental-strip-types scripts/assistente/chatgpt-local.mjs --desconectar
```

Confira também https://chatgpt.com/settings/usage e as conexões de login nas configurações do ChatGPT.

## 3. Limites e segurança

- O SDK oficial fica fora do Homya. OAuth e renovação de tokens no runtime local; DPAPI CurrentUser protege as credenciais no Windows em LOCALAPPDATA/Homya/chatgpt-local. Não copiá-las para Supabase, Git ou outros dispositivos.
- A descoberta GET /capacidades ocorre antes de cada pedido e exige pareamento; o cliente compara o manifesto integral. Se versões divergirem, atualize ambos pelo mesmo commit e reinicie a ponte. Não há consumo de assinatura nessa etapa.
- A ponte escuta só 127.0.0.1:8765, exige origem/Host exatos e código aleatório por sessão. O código não é token OAuth. Não compartilhá-lo, não expor porta ou usar túnel.
- O modelo recebe pedido e contexto mínimo permitido, nunca tokens Supabase, IDs reais, chave de pareamento ou acesso ao banco. A resposta passa pelo contrato fechado e pelo planejador/revisão já existentes. Não autoriza ações só pela saída do modelo.
- Sem fallback automático para Gemini, sem cobrança pelo Homya nessa rota, sem promessa de uso ilimitado. O painel Google não mede a franquia ChatGPT. Acompanhar limites pelo ChatGPT.
- Não há integração de finanças ainda: a prova usa só ferramentas que o executor já suporta. O modo local não habilita pesquisa externa confirmada.
- Testes automáticos simulados verificam a fronteira HTTP e o contrato. O DPAPI, o SDK, a autorização e a inferência real dependem de execução no seu Windows; validar antes de utilizar dados reais. Aprovação visual e publicação permanecem pendentes.
