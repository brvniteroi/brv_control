<!-- Fonte: https://doc.focusnfe.com.br/docs/nfse-requisitos-de-credenciamento -->

---
updatedAt: 2026-10-28T18:13:44.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Credenciamento

# Requisitos de Credenciamento

Diferente da NF-e, a NFS-e **não tem um requisito único nacional**: cada prefeitura decide como o contribuinte se habilita a emitir. Por isso, antes de qualquer integração, o passo obrigatório é **consultar o artigo da cidade do prestador** na lista de municípios integrados — é lá que estão as exigências específicas daquele município.

<Callout icon="📘" theme="info">
  ### **O artigo da cidade é a fonte da verdade**&#xD;

  Autenticação, processos administrativos e campos específicos **variam por município**. Sempre confira o artigo da cidade do prestador em [Municípios integrados](https://focusnfe.com.br/guides/nfse/municipios-integrados/) antes de credenciar e integrar. As regras abaixo são o panorama geral; o artigo da cidade prevalece.
</Callout>

## Pré-requisito comum a todos os cenários

* **Inscrição Municipal ativa:** o contribuinte precisa ter inscrição municipal no município de prestação, **em qualquer um dos três cenários**. Sem ela não há emissão de NFS-e.

Os demais requisitos dependem de qual dos três cenários o município adota (Próprio, Formato Nacional ou Ambiente Nacional — detalhados no Guide dos cenários da reforma).

## Autenticação por cenário

### Cenários A e B — formato Próprio e Formato Nacional (ambiente próprio)

Quando a emissão passa pelo **ambiente da própria prefeitura**, a forma de autenticação é **definida pela cidade**. As possibilidades mais comuns:

* **Certificado Digital e-CNPJ A1** — é o padrão na maioria dos municípios. (Trabalhamos sempre com **A1**.)
* **Token** fornecido pela prefeitura.
* **Usuário e senha** do portal municipal.
* **Meios combinados** — por exemplo, certificado **+** usuário/senha.

<Callout icon="📘" theme="info">
  ### **Na dúvida, assuma certificado — mas confirme no artigo**&#xD;

  O certificado A1 é a forma de autenticação mais frequente nos cenários A e B, mas **não é universal**: há municípios com token ou usuário/senha. A única forma de saber é o artigo da cidade.
</Callout>

### Cenário C — Ambiente Nacional

* **Sempre Certificado Digital e-CNPJ A1.** No ambiente nacional não há variação de autenticação por cidade: a emissão exige certificado A1.

## Processos administrativos da prefeitura

Além da autenticação, a cidade **pode exigir etapas administrativas** antes de liberar a emissão. As mais comuns:

* **Liberação de uso do webservice** junto à prefeitura.
* **Habilitação/uso de RPS** (Recibo Provisório de Serviços), quando o município trabalha com esse fluxo.
* Outros trâmites específicos definidos pelo município.

Esses processos **não dependem da Focus** — são solicitados pelo contribuinte à prefeitura. O artigo da cidade indica quais se aplicam.

## Campos específicos por município

Os municípios de **layout próprio** (Cenário A) podem exigir **campos específicos** no envio. A Focus procura **normalizar os campos** para um padrão único de integração, mas quando a cidade tem exigências próprias, o cliente precisa **conferir o artigo da cidade** para saber quais campos adicionais aquele município espera.

## Quem usa o Ambiente Nacional

* **MEI:** sempre emite pelo **Ambiente Nacional** (Cenário C) — logo, o requisito de autenticação é o certificado A1.
* **Simples Nacional:** em breve, as empresas do Simples Nacional também passarão a aderir integralmente ao Ambiente Nacional. *(Mudança anunciada, ainda em transição — confirme o estágio atual antes de orientar o cliente.)*

***

*Fonte: regras de credenciamento da NFS-e conforme o processo da Focus NFe, ancoradas na lista de municípios integrados (*`focusnfe.com.br/guides/nfse/municipios-integrados`*). Autenticação, processos administrativos e campos específicos variam por município — o artigo da cidade prevalece.*