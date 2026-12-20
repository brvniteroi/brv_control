<!-- Fonte: https://doc.focusnfe.com.br/docs/como-cadastrar-uma-empresa -->

---
updatedAt: 2026-09-14T18:49:49.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Como cadastrar uma empresa

O *onboarding&#x20;*&#x6E;a Focus NF-e é projetado para ser 100% self-service, permitindo que você inicie o desenvolvimento e os testes imediatamente. Abaixo, detalhamos o fluxo para criar sua conta, cadastrar o primeiro CNPJ emitente e obter as credenciais (*tokens*) necessárias para integração.

**1)** **Criação da Conta:** Realize o cadastro inicial em nosso site. Você receberá um *e-mail* de confirmação para definir sua senha e obter acesso ao Painel da API.

**2) Cadastro do Emitente:** Para gerar os *tokens* de emissão, você precisa cadastrar pelo menos uma empresa na plataforma.

* No painel, acesse o menu Empresas e clique em Adicionar Empresa.
* Preencha os dados essenciais (CNPJ, Razão Social, Contato e Endereço).
* Faça o *upload* do Certificado Digital A1 e informe a sua senha.
* Configure os Documentos Fiscais que serão operados (informando ambiente, série e próximo número).<br /><br />Atenção — Exigência de Dados Reais Mesmo para testes no ambiente de homologação da SEFAZ/Prefeituras, é obrigatório realizar o cadastro utilizando um CNPJ real e um Certificado Digital A1 válido.<br />

**3) Gerenciamento de *Tokens*:** Com a empresa salva, as chaves de autenticação (*Bearer Tokens*) estarão disponíveis. Acesse **Painel API > *Tokens****&#x20;*&#x70;ara visualizar:

* ***Token Master:*** Credencial administrativa da sua conta. Utilizado para o cadastro automatizado de novas empresas via API e para consumo de APIs acessórias (ex: consulta de CNPJ).<br />
* ***Token&#x20;*&#x64;e Homologação:** Credencial do emitente para operações no ambiente de testes (emissões sem valor jurídico). Obrigatório para a fase de integração.<br />
* ***Token&#x20;*&#x64;e Produção:** Credencial do emitente restrita para a emissão de notas oficiais com validade jurídica.<br />
  Com o ***Token&#x20;*&#x64;e Homologação** em mãos, sua aplicação está pronta para iniciar as requisições de teste na nossa API.