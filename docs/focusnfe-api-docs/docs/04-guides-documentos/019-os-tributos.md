<!-- Fonte: https://doc.focusnfe.com.br/docs/os-tributos -->

---
updatedAt: 2026-10-28T18:11:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Os tributos

O Código de Situação Tributária condiciona a estrutura e a obrigatoriedade dos campos do grupo no *payload*. A definição da situação tributária de cada item determina os parâmetros numéricos e de cálculo exigidos pela SEFAZ.

**Exemplo na diferença de Escopo no *Payload*:**

* **CST 40 (Isenta):** Exige apenas o enquadramento básico e a origem da mercadoria (icms\_origem, icms\_situacao\_tributaria).
* **CST 00 (Tributada Integralmente):** Requer o grupo completo de cálculo (icms\_origem, icms\_situacao\_tributaria, icms\_modalidade\_base\_calculo, icms\_base\_calculo, icms\_aliquota e icms\_valor).

**Totalização Automática**

A tributação é declarada individualmente em cada item. O somatório dos valores para o cabeçalho da nota (grupo **total**) é **processado automaticamente** pela API. Caso seu sistema opte por enviar o grupo de totais explicitamente, a Focus NF-e validará a consistência dos valores contra a soma dos itens para evitar rejeições da SEFAZ.

**Boas Práticas de Modelagem e Onboarding**

* **Mapeamento de Schema:** Consulte a documentação de referência para visualizar a matriz de campos obrigatórios por combinação de CST/CSOSN.
* **Aceleração com XMLs Legados:** Durante o onboarding de novos clientes, utilize *XMLs&#x20;*&#x65;mitidos anteriormente pelo sistema antigo para entender o padrão fiscal do emitente. Nossa equipe de suporte auxilia na conversão de arquivos *XML&#x20;*&#x65;m *payloads&#x20;*&#x4A;SON compatíveis com a API.