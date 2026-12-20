<!-- Fonte: https://doc.focusnfe.com.br/docs/arquitetura-de-processamento-e-ambientes -->

---
updatedAt: 2026-10-28T18:11:26.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Processamento e ambientes

* **Modelo Assíncrono (Padrão):** O envio do *payload&#x20;*&#x67;era um protocolo de recebimento e entra em fila. A alteração de status é notificada ao seu sistema via *Webhook&#x20;*(evitando a necessidade de *polling*).
* **Modelo Síncrono:** Disponível em SEFAZs estaduais que oferecem suporte a essa modalidade. Pode ser habilitado via solicitação técnica ao suporte.
* **Ambiente de Homologação:** Espelho de testes sem validade jurídica, utilizado para validar regras de *schema&#x20;*&#x65; integrações antes do *go-live*.
* **Ambiente de Produção:** Transmissão oficial de documentos com valor fiscal e jurídico.