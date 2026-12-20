<!-- Fonte: https://doc.focusnfe.com.br/docs/icms-imposto-sobre-circulacao-de-mercadorias-e-servicos -->

---
updatedAt: 2026-10-28T18:04:59.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# ICMS

O ICMS é o tributo central na emissão de NF-e (Modelo 55). A declaração do grupo de ICMS é obrigatória em todos os itens do *payload*, mesmo em operações sem destaque de imposto (isenções, imunidades, não incidência ou diferimento).

A situação tributária informada define a regra de recolhimento perante a SEFAZ para cenários de vendas internas, interestaduais, substituição tributária (ICMS-ST), importações e devoluções.

**Regra de Validação:** A definição do código do ICMS deve ser estritamente compatível com o Regime Tributário (CRT) do emitente. O envio de combinações inválidas resultará em rejeição do documento pela SEFAZ

<br />

A estrutura dos campos no JSON varia de acordo com o regime tributário da empresa emitente (CRT):

* **Regime Normal** (Código de Situação Tributária - 2 dígitos).

| Código | Descrição                                                                             |
| ------ | ------------------------------------------------------------------------------------- |
| **00** | Tributada integralmente                                                               |
| **02** | Tributação monofásica própria sobre combustíveis                                      |
| **10** | Tributada e com cobrança do ICMS por substituição tributária (ICMS-ST)                |
| **15** | Tributação monofásica própria e com responsabilidade pela retenção sobre combustíveis |
| **20** | Tributada com redução de base de cálculo                                              |
| **30** | Isenta ou não tributada e com cobrança do ICMS-ST                                     |
| **40** | Isenta                                                                                |
| **41** | Não tributada                                                                         |
| **50** | Suspensão                                                                             |
| **51** | Diferimento (regras de preenchimento variam por UF)                                   |
| **53** | Tributação monofásica sobre combustíveis com recolhimento diferido                    |
| **60** | ICMS cobrado anteriormente por substituição tributária                                |
| **61** | Tributação monofásica sobre combustíveis cobrada anteriormente                        |
| **70** | Tributada com redução de base de cálculo e cobrança do ICMS-ST                        |
| **90** | Outras (Regime Normal)                                                                |

<br />

* **Simples Nacional** (Código de Situação da Operação no Simples Nacional - 3 dígitos)

| Código  | Descrição                                                                               |
| ------- | --------------------------------------------------------------------------------------- |
| **101** | Tributada pelo Simples Nacional com permissão de crédito                                |
| **102** | Tributada pelo Simples Nacional sem permissão de crédito                                |
| **103** | Isenção do ICMS no Simples Nacional para faixa de receita bruta                         |
| **201** | Tributada pelo Simples Nacional com permissão de crédito e cobrança do ICMS-ST          |
| **202** | Tributada pelo Simples Nacional sem permissão de crédito e cobrança do ICMS-ST          |
| **203** | Isenção do ICMS no Simples Nacional para faixa de receita bruta e cobrança do ICMS-ST   |
| **300** | Imune                                                                                   |
| **400** | Não tributada pelo Simples Nacional                                                     |
| **500** | ICMS cobrado anteriormente por substituição tributária (substituído) ou por antecipação |
| **900** | Outras (Simples Nacional)                                                               |

<br />

**A obrigatoriedade dos campos do grupo de ICMS varia de acordo com o código de situação tributária informado.**

| Situação Tributária          | Campo API                       | TAG XML |
| ---------------------------- | ------------------------------- | ------- |
| 00 – Tributada integralmente | <br />icms\_origem              | orig    |
|                              | icms\_modalidade\_base\_calculo | modBC   |
|                              | icms\_situacao\_tributaria      | CST     |
|                              | icms\_base\_calculo             | vBC     |
|                              | icms\_aliquota                  | pICMS   |
|                              | icms\_valor                     | vICMS   |

| Situação Tributária                                   | Campo API                 | TAG XML   |
| ----------------------------------------------------- | ------------------------- | --------- |
| 02 – Tributação monofásica própria sobre combustíveis | icms\_origem              | orig      |
|                                                       | icms\_base\_calculo\_mono | qBCMono   |
|                                                       | icms\_aliquota            | adRemICMS |
|                                                       | icms\_valor\_mono         | vICMSMono |

| Situação Tributária                                                | Campo API                           | TAG XML  |
| ------------------------------------------------------------------ | ----------------------------------- | -------- |
| 10 – Tributada e com cobrança do ICMS por substituição tributária. | icms\_origem                        | orig     |
|                                                                    | icms\_situacao\_tributaria          | CST      |
|                                                                    | icms\_modalidade\_base\_calculo     | modBC    |
|                                                                    | icms\_base\_calculo                 | vBC      |
|                                                                    | icms\_aliquota                      | pICMS    |
|                                                                    | icms\_valor                         | vICMS    |
|                                                                    | icms\_modalidade\_base\_calculo\_st | modBCST  |
|                                                                    | icms\_reducao\_base\_calculo\_st    | pRedBCST |
|                                                                    | icms\_base\_calculo\_st             | vBCST    |
|                                                                    | icms\_aliquota\_st                  | pICMSST  |
|                                                                    | icms\_valor\_st                     | vICMSST  |

| Situação Tributária                                                                        | Campo API                           | TAG XML        |
| ------------------------------------------------------------------------------------------ | ----------------------------------- | -------------- |
| 15 – Tributação monofásica própria e com responsabilidade pela retenção sobre combustíveis | icms\_origem                        | orig           |
|                                                                                            | icms\_base\_calculo\_mono           | qBCMono        |
|                                                                                            | icms\_aliquota                      | adRemICMS      |
|                                                                                            | icms\_valor\_mono                   | vICMSMono      |
|                                                                                            | icms\_base\_calculo\_mono\_retencao | qBCMonoReten   |
|                                                                                            | icms\_aliquota\_retencao            | adRemICMSReten |
|                                                                                            | icms\_valor\_mono\_retencao         | vICMSMonoReten |
|                                                                                            | icms\_percentual\_reducao           | pRedAdRem      |
|                                                                                            | icms\_motivo\_reducao               | motRedAdRem    |

| Situação Tributária                           | Campo API                         | TAG XML    |
| --------------------------------------------- | --------------------------------- | ---------- |
| 20 – Tributada com redução de base de cálculo | icms\_origem                      | orig       |
|                                               | icms\_situacao\_tributaria        | CST        |
|                                               | icms\_modalidade\_base\_calculo   | modBC      |
|                                               | icms\_reducao\_base\_calculo      | pRedBC     |
|                                               | icms\_base\_calculo               | vBC        |
|                                               | icms\_aliquota                    | pICMS      |
|                                               | icms\_valor                       | vICMS      |
|                                               | Campos Opcionais\*                |            |
|                                               | icms\_valor\_desonerado           | vICMSDeson |
|                                               | icms\_motivo\_desoneracao         | motDesICMS |

| Situação Tributária                                                              | Campo API                            | TAG XML    |
| -------------------------------------------------------------------------------- | ------------------------------------ | ---------- |
| 30 – Isenta ou não tributada e com cobrança do ICMS por substituição tributária. | icms\_origem                         | orig       |
|                                                                                  | icms\_situacao\_tributaria           | CST        |
|                                                                                  | icms\_modalidade\_base\_calculo\_st  | modBCST    |
|                                                                                  | icms\_margem\_valor\_adicionado\_st  | pMVAST     |
|                                                                                  | icms\_reducao\_base\_calculo\_st     | pRedBCST   |
|                                                                                  | icms\_base\_calculo\_st              | vBCST      |
|                                                                                  | icms\_aliquota\_st                   | pICMSST    |
|                                                                                  | icms\_valor\_st                      | vICMSST    |
|                                                                                  | Campos Opcionais\*                   |            |
|                                                                                  | icms\_valor\_desonerado              | vICMSDeson |
|                                                                                  | icms\_motivo\_desoneracao            | motDesICMS |

| Situação Tributária                                                  | Campo API                  | TAG XML    |
| -------------------------------------------------------------------- | -------------------------- | ---------- |
| 40 – Isenta;&#xD;<br />41 – Não tributada;&#xD;<br />50 – Suspensão. | icms\_origem               | orig       |
|                                                                      | icms\_situacao\_tributaria | CST        |
|                                                                      | Campos Opcionais\*         |            |
|                                                                      | icms\_valor\_desonerado    | vICMSDeson |
|                                                                      | icms\_motivo\_desoneracao  | motDesICMS |

| Situação Tributária                                                                                          | Campo API                        | TAG XML  |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------- | -------- |
| 51 – Diferimento (a exigência do preenchimento das informações do ICMS diferido fica a critério de cada UF). | icms\_origem                     | orig     |
|                                                                                                              | icms\_situacao\_tributaria       | CST      |
|                                                                                                              | icms\_modalidade\_base\_calculo  | modBC    |
|                                                                                                              | icms\_reducao\_base\_calculo     | pRedBC   |
|                                                                                                              | icms\_base\_calculo              | vBC      |
|                                                                                                              | icms\_aliquota                   | pICMS    |
|                                                                                                              | icms\_valor\_operacao            | vICMSOp  |
|                                                                                                              | icms\_percentual\_diferimento    | pDif     |
|                                                                                                              | icms\_valor\_diferido            | vICMSDif |
|                                                                                                              | icms\_valor                      | vICMS    |

| Situação Tributária                                                               | Campo API                      | TAG XML      |
| --------------------------------------------------------------------------------- | ------------------------------ | ------------ |
| 53 – Tributação monofásica sobre combustíveis com&#xD;<br />recolhimento diferido | icms\_origem                   | orig         |
|                                                                                   | icms\_base\_calculo\_mono      | qBCMono      |
|                                                                                   | icms\_aliquota                 | adRemICMS    |
|                                                                                   | icms\_valor\_mono\_operacao    | vICMSMonoOp  |
|                                                                                   | icms\_percentual\_diferimento  | pDif         |
|                                                                                   | icms\_valor\_mono\_diferido    | vICMSMonoDif |
|                                                                                   | icms\_valor\_mono              | vICMSMono    |

| Situação Tributária                                     | Campo API                        | TAG XML         |
| ------------------------------------------------------- | -------------------------------- | --------------- |
| 60 – Cobrado anteriormente por substituição tributária. | icms\_origem                     | orig            |
|                                                         | icms\_situacao\_tributaria       | CST             |
|                                                         | Campos Opcionais\*               |                 |
|                                                         | icms\_base\_calculo\_retido\_st  | vBCSTRet        |
|                                                         | icms\_valor\_retido\_st          | vICMSSTRet      |
|                                                         | icms\_valor\_substituto          | vICMSSubstituto |
|                                                         | icms\_aliquota\_final            | pST             |

| Situação Tributária                                                 | Campo API                         | TAG XML      |
| ------------------------------------------------------------------- | --------------------------------- | ------------ |
| 61 – Tributação monofásica sobre combustíveis cobrada anteriormente | icms\_origem                      | orig         |
|                                                                     | icms\_base\_calculo\_mono\_retido | qBCMonoRet   |
|                                                                     | icms\_aliquota\_retido            | adRemICMSRet |
|                                                                     | icms\_valor\_mono\_retido         | vICMSMonoRet |

| Situação Tributária                                                                              | Campo API                            | TAG XML    |
| ------------------------------------------------------------------------------------------------ | ------------------------------------ | ---------- |
| 70: Tributada com redução de base de cálculo e com cobrança do ICMS por substituição tributária. | icms\_origem                         | orig       |
|                                                                                                  | icms\_situacao\_tributaria           | CST        |
|                                                                                                  | icms\_modalidade\_base\_calculo      | modBC      |
|                                                                                                  | icms\_reducao\_base\_calculo         | pRedBC     |
|                                                                                                  | icms\_base\_calculo                  | vBC        |
|                                                                                                  | icms\_aliquota                       | pICMS      |
|                                                                                                  | icms\_valor                          | vICMS      |
|                                                                                                  | icms\_modalidade\_base\_calculo\_st  | modBCST    |
|                                                                                                  | icms\_margem\_valor\_adicionado\_st  | pMVAST     |
|                                                                                                  | icms\_reducao\_base\_calculo\_st     | pRedBCST   |
|                                                                                                  | icms\_base\_calculo\_st              | vBCST      |
|                                                                                                  | icms\_aliquota\_st                   | pICMSST    |
|                                                                                                  | icms\_valor\_st                      | vICMSST    |
|                                                                                                  | Campos Opcionais\*                   |            |
|                                                                                                  | icms\_valor\_desonerado              | vICMSDeson |
|                                                                                                  | icms\_motivo\_desoneracao            | motDesICMS |

| Situação Tributária          | Campo API                            | TAG XML    |
| ---------------------------- | ------------------------------------ | ---------- |
| 90 – Outras (regime Normal). | icms\_origem                         | orig       |
|                              | icms\_situacao\_tributaria           | CST        |
|                              | Campos Opcionais 1\*                 |            |
|                              | icms\_modalidade\_base\_calculo      | modBC      |
|                              | icms\_base\_calculo                  | vBC        |
|                              | icms\_reducao\_base\_calculo         | pRedBC     |
|                              | icms\_aliquota                       | pICMS      |
|                              | icms\_valor                          | vICMS      |
|                              | Campos Opcionais 2\*                 |            |
|                              | icms\_modalidade\_base\_calculo\_st  | modBCST    |
|                              | icms\_margem\_valor\_adicionado\_st  | pMVAST     |
|                              | icms\_reducao\_base\_calculo\_st     | pRedBCST   |
|                              | icms\_base\_calculo\_st              | vBCST      |
|                              | icms\_aliquota\_st                   | pICMSST    |
|                              | icms\_valor\_st                      | vICMSST    |
|                              | Campos Opcionais\*                   |            |
|                              | icms\_valor\_desonerado              | vICMSDeson |
|                              | icms\_motivo\_desoneracao            | motDesICMS |

| Situação Tributária                                             | Campo API                        | TAG XML     |
| --------------------------------------------------------------- | -------------------------------- | ----------- |
| 101 – Tributada pelo Simples Nacional com permissão de crédito. | icms\_origem                     | orig        |
|                                                                 | icms\_situacao\_tributaria       | CSOSN       |
|                                                                 | icms\_aliquota\_credito\_simples | pCredSN     |
|                                                                 | icms\_valor\_credito\_simples    | vCredICMSSN |

| Situação Tributária                                                                                                                                                                                                          | Campo API                  | TAG XML |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------- |
| 102 – Tributada pelo Simples Nacional sem permissão de crédito;&#xD;<br />103 – Isenção do ICMS no Simples Nacional para faixa de receita bruta;&#xD;<br />300 – Imune;&#xD;<br />400 – Não tributada pelo Simples Nacional; | icms\_origem               | orig    |
|                                                                                                                                                                                                                              | icms\_situacao\_tributaria | CSOSN   |

| Situação Tributária                                                                                                | Campo API                            | TAG XML     |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | ----------- |
| 201 – Tributada pelo Simples Nacional com permissão de crédito e com cobrança do ICMS por substituição tributária. | icms\_origem                         | orig        |
|                                                                                                                    | icms\_situacao\_tributaria           | CSOSN       |
|                                                                                                                    | icms\_modalidade\_base\_calculo\_st  | modBCST     |
|                                                                                                                    | icms\_margem\_valor\_adicionado\_st  | pMVAST      |
|                                                                                                                    | icms\_reducao\_base\_calculo\_st     | pRedBCST    |
|                                                                                                                    | icms\_base\_calculo\_st              | vBCST       |
|                                                                                                                    | icms\_aliquota\_st                   | pICMSST     |
|                                                                                                                    | icms\_valor\_st                      | vICMSST     |
|                                                                                                                    | icms\_aliquota\_credito\_simples     | pCredSN     |
|                                                                                                                    | icms\_valor\_credito\_simples        | vCredICMSSN |

| Situação Tributária                                                                                                                                                                                                                                     | Campo API                            | TAG XML  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------- |
| 202 – Tributada pelo Simples Nacional sem permissão de crédito e com cobrança do ICMS por substituição tributária;&#xD;<br />203 – Isenção do ICMS nos Simples Nacional para faixa de receita bruta e com cobrança do ICMS por substituição tributária; | icms\_origem                         | orig     |
|                                                                                                                                                                                                                                                         | icms\_situacao\_tributaria           | CSOSN    |
|                                                                                                                                                                                                                                                         | icms\_modalidade\_base\_calculo\_st  | modBCST  |
|                                                                                                                                                                                                                                                         | icms\_margem\_valor\_adicionado\_st  | pMVAST   |
|                                                                                                                                                                                                                                                         | icms\_reducao\_base\_calculo\_st     | pRedBCST |
|                                                                                                                                                                                                                                                         | icms\_base\_calculo\_st              | vBCST    |
|                                                                                                                                                                                                                                                         | icms\_aliquota\_st                   | pICMSST  |
|                                                                                                                                                                                                                                                         | icms\_valor\_st                      | vICMSST  |

| Situação Tributária                                                                            | Campo API                        | TAG XML         |
| ---------------------------------------------------------------------------------------------- | -------------------------------- | --------------- |
| 500 – ICMS cobrado anteriormente por substituição tributária (substituído) ou por antecipação. | icms\_origem                     | orig            |
|                                                                                                | icms\_situacao\_tributaria       | CSOSN           |
|                                                                                                | Campos Opcionais\*               |                 |
|                                                                                                | icms\_base\_calculo\_retido\_st  | vBCSTRet        |
|                                                                                                | icms\_valor\_retido\_st          | vICMSSTRet      |
|                                                                                                | icms\_aliquota\_final            | pST             |
|                                                                                                | icms\_valor\_substituto          | vICMSSubstituto |

| Situação Tributária                     | Campo API                            | TAG XML     |
| --------------------------------------- | ------------------------------------ | ----------- |
| 900 – Outras (regime Simples Nacional). | icms\_origem                         | orig        |
|                                         | icms\_situacao\_tributaria           | CSOSN       |
|                                         | Campos Opcionais 1\*                 |             |
|                                         | icms\_modalidade\_base\_calculo      | modBC       |
|                                         | icms\_base\_calculo                  | vBC         |
|                                         | icms\_reducao\_base\_calculo         | pRedBC      |
|                                         | icms\_aliquota                       | pICMS       |
|                                         | icms\_valor                          | vICMS       |
|                                         | Campos Opcionais 2\*                 |             |
|                                         | icms\_modalidade\_base\_calculo\_st  | modBCST     |
|                                         | icms\_margem\_valor\_adicionado\_st  | pMVAST      |
|                                         | icms\_reducao\_base\_calculo\_st     | pRedBCST    |
|                                         | icms\_base\_calculo\_st              | vBCST       |
|                                         | icms\_aliquota\_st                   | pICMSST     |
|                                         | icms\_valor\_st                      | vICMSST     |
|                                         | Campos Opcionais\*                   |             |
|                                         | icms\_aliquota\_credito\_simples     | pCredSN     |
|                                         | icms\_valor\_credito\_simples        | vCredICMSSN |

<br />

<Callout icon="⚠️" theme="warn">
  ### Regra de Validação de Grupos Opcionais

  Caso opte por enviar um grupo de campos opcionais no payload, todos os campos pertencentes àquele grupo específico devem ser informados. O preenchimento parcial de um grupo opcional resultará em erro de validação de schema pela API.
</Callout>

<Callout icon="📘" theme="warn">
  ### **ATENÇÃO!**

  &#x20;Quando usado o código "90" ou "900" deve ser escolhido um dos dois grupos de campos opcionais (1 ou 2) possíveis.
</Callout>