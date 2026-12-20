<!-- Fonte: https://doc.focusnfe.com.br/reference/ceps -->

---
updatedAt: 2026-04-08T19:36:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# CEPs

Esta API permite consultar informações detalhadas de **CEP** (Código de Endereçamento Postal) com base nos dados dos Correios.

O CEP tem **oito dígitos numéricos**, organizados em duas partes:

1. **Cinco dígitos iniciais** — representam região, sub-região, setor, sub-setor e divisor de sub-setor.
2. **Três dígitos finais** — separados por hífen da primeira parte, correspondem aos identificadores de distribuição.

O formato pode ser representado como **RSRSSSD-PREFIXO**, onde:

* **R** — região
* **RS** — sub-região
* **S** — setor
* **SS** — sub-setor
* **D** — divisor
* **PREFIXO** — três dígitos que identificam localidades, logradouros e demais unidades de distribuição

Use os endpoints desta API para obter a descrição detalhada associada a cada CEP.