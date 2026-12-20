<!-- Fonte: https://doc.focusnfe.com.br/docs/por-onde-comecar -->

---
updatedAt: 2026-10-14T15:05:46.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Por onde começar?

Para iniciar a integração, acesse o Painel da API (com o login criado via site ou liberado pelo nosso time comercial).

* No painel, você encontrará o seu Access Token Master. Esta é a sua credencial principal e permite:
* Autenticar requisições em todas as APIs do nosso ecossistema.
  Emitir documentos fiscais para qualquer empresa (CNPJ) vinculada à sua conta.

<Callout icon="⚠️" theme="warn">
  ### Segurança do Token Master

  O Token Master possui privilégios administrativos sobre toda a sua conta.

  **Uso Restrito:** Utilize-o apenas no servidor (back-end) para o cadastro automatizado de novos emitentes via API.

  **Operações de Rotina:** Para emissão de documentos e consultas do dia a dia, utilize sempre os tokens específicos de cada empresa.

  **Boas Práticas:** Nunca expor o Token Master em aplicações front-end, aplicativos móveis ou repositórios públicos de código.
</Callout>