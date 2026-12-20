<!-- Fonte: https://doc.focusnfe.com.br/reference/ciot -->

---
updatedAt: 2026-12-15T19:20:13.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# CIOT

Por meio desta API é possível declarar, consultar e cancelar operações de transporte na ANTT (Agência Nacional de Transportes Terrestres) para obter o CIOT (Código Identificador da Operação de Transporte), conforme o Pagamento Eletrônico de Frete (PEF).

O CIOT não é um documento fiscal: a declaração é registrada diretamente na ANTT, que devolve o código identificador com o código verificador. Esse código completo (campo `protocolo` das respostas) é o que deve ser informado nos documentos de transporte, como o MDF-e.

Para usar a API, a empresa precisa estar habilitada para CIOT e ter um certificado digital cadastrado na Focus NFe, pois a ANTT autentica a comunicação pelo certificado.