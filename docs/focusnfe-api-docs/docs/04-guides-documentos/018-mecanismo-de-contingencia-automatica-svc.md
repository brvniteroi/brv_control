<!-- Fonte: https://doc.focusnfe.com.br/docs/mecanismo-de-contingencia-automatica-svc -->

---
updatedAt: 2026-10-28T18:11:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Contingência automática (SVC)

A API da Focus NF-e possui chaveamento transparente para a SEFAZ Virtual de Contingência (SVC) quando há indisponibilidade nos servidores estaduais de origem:

* **Roteamento Transparente:** O sistema detecta a falha do servidor principal da SEFAZ e redireciona o tráfego para o servidor de contingência sem necessidade de intervenção manual ou alteração no seu código.
* **Tratamento de Duplicidade:** Se ocorrer *timeout&#x20;*&#x6E;a SEFAZ principal durante o envio, a API replica a requisição no ambiente SVC. Quando o servidor principal restabelece a comunicação, a Focus NF-e checa o status original e executa o cancelamento do documento duplicado de forma automática.
* **Exceção (Cancelamento Extemporâneo):** Se a SEFAZ retiver o primeiro envio sem permitir o cancelamento automático via API, o contribuinte precisará solicitar o Cancelamento Extemporâneo diretamente no portal administrativo da Fazenda Estadual.