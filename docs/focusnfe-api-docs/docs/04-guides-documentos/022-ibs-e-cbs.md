<!-- Fonte: https://doc.focusnfe.com.br/docs/ibs-e-cbs -->

---
updatedAt: 2026-10-28T18:05:16.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# IBS e CBS

# Campos da API Focus NF-e para destaque de IBS e CBS

Este guia indica, para cada combinação de **Situação Tributária (CST)** e **Código de Classificação Tributária (cClassTrib)** do IBS/CBS, quais campos da API Focus NF-e devem ser informados, com a tag XML correspondente da NT 2025.002-RTC v1.52.

## Legenda

| Marcador              | Significado                                 |
| --------------------- | ------------------------------------------- |
| **Grupo obrigatório** | O envio deste grupo de campos é obrigatório |
| **Grupo opcional**    | O envio deste grupo de campos é opcional    |
| `Calc`                | Calculado pela API                          |
| `Opcional`            | Campo facultativo                           |
| `<tag>`               | Tag XML (NT)                                |
| NFe/NFCe              | Documentos permitidos                       |

***

## CST 000 — Tributação integral

### Classificações (2) — grupos: Base, Tributação IBS/CBS

| Código   | Documento | Descrição                                                                                                   |
| -------- | --------- | ----------------------------------------------------------------------------------------------------------- |
| `000001` | NFe/NFCe  | Situações tributadas integralmente pelo IBS e CBS.                                                          |
| `000005` | NFe       | Operação com EAC destinado à mistura com gasolina A, mas com saída do biocombustível com destinação diversa |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 000            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

### Classificações (2) — grupos: Base, Tributação IBS/CBS, Crédito Presumido da Operação

| Código   | Documento | Descrição                                            |
| -------- | --------- | ---------------------------------------------------- |
| `000003` | NFe       | Regime automotivo - projetos incentivados (art. 311) |
| `000004` | NFe       | Regime automotivo - projetos incentivados (art. 312) |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 000            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

**Crédito Presumido da Operação (grupo gCredPresOper)** — Grupo opcional

| Campo (API Focus NF-e)                        | Tag XML              | Detalhes |
| --------------------------------------------- | -------------------- | -------- |
| `credito_presumido_oper_base_calculo`         | `<vBCCredPres>`      | Opcional |
| `credito_presumido_oper_codigo_classificacao` | `<cCredPres>`        | Opcional |
| `ibs_percentual_credito_presumido`            | `<pCredPres>`        |          |
| `ibs_valor_credito_presumido`                 | `<vCredPres>`        |          |
| `ibs_valor_condicao_suspensiva`               | `<vCredPresCondSus>` | Opcional |
| `cbs_credito_percentual`                      | `<pCredPres>`        |          |
| `cbs_valor_credito_presumido`                 | `<vCredPres>`        |          |
| `cbs_valor_condicao_suspensiva`               | `<vCredPresCondSus>` | Opcional |

***

## CST 200 — Alíquota reduzida

### Classificações (28) — grupos: Base, Tributação IBS/CBS, Redução de Alíquota

| Código   | Documento | Descrição                                                                                                                                            |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `200002` | NFe/NFCe  | Fornecimento ou importação para produtor rural não contribuinte ou TAC                                                                               |
| `200003` | NFe/NFCe  | Vendas de produtos destinados à alimentação humana (Anexo I)                                                                                         |
| `200004` | NFe/NFCe  | Fornecimento de dispositivos médicos (Anexo XII)                                                                                                     |
| `200005` | NFe       | Fornecimento de dispositivos médicos para órgãos da administração pública e entidades de saúde imunes (Anexo IV)                                     |
| `200006` | NFe/NFCe  | Situação de emergência de saúde pública reconhecida pelo Poder público                                                                               |
| `200007` | NFe/NFCe  | Fornecimento dos dispositivos de acessibilidade próprios para pessoas com deficiência (Anexo XIII)                                                   |
| `200008` | NFe       | Fornecimento dos dispositivos de acessibilidade próprios para pessoas com deficiência adquiridos por órgãos da administração pública (Anexo V)       |
| `200009` | NFe/NFCe  | Fornecimento dos medicamentos registrados na Anvisa                                                                                                  |
| `200010` | NFe/NFCe  | Fornecimento dos medicamentos registrados na Anvisa, adquiridos por órgãos da administração pública                                                  |
| `200011` | NFe       | Fornecimento das composições para nutrição enteral e parenteral quando adquiridas por órgãos da administração pública (Anexo VI)                     |
| `200012` | NFe/NFCe  | Situação de emergência de saúde pública reconhecida pelo Poder público                                                                               |
| `200013` | NFe/NFCe  | Fornecimento de tampões higiênicos, absorventes higiênicos internos ou externos                                                                      |
| `200014` | NFe/NFCe  | Fornecimento dos produtos hortícolas, frutas e ovos (Anexo XV)                                                                                       |
| `200015` | NFe/NFCe  | Venda de automóveis de passageiros de fabricação nacional adquiridos por motoristas profissionais ou pessoas com deficiência                         |
| `200020` | NFe/NFCe  | Operação praticada por sociedades cooperativas optantes por regime específico do IBS e CBS                                                           |
| `200023` | NFe       | Operação realizada por indústria incentivada que destine bem material intermediário para outra indústria incentivada na ZFM                          |
| `200030` | NFe/NFCe  | Venda dos dispositivos médicos (Anexo IV)                                                                                                            |
| `200031` | NFe/NFCe  | Fornecimento dos dispositivos de acessibilidade próprios para pessoas com deficiência (Anexo V)                                                      |
| `200032` | NFe/NFCe  | Fornecimento dos medicamentos registrados na Anvisa ou produzidos por farmácias de manipulação, ressalvados os medicamentos sujeitos à alíquota zero |
| `200033` | NFe/NFCe  | Fornecimento das composições para nutrição enteral e parenteral (Anexo VI)                                                                           |
| `200034` | NFe/NFCe  | Fornecimento dos alimentos destinados ao consumo humano (Anexo VII)                                                                                  |
| `200035` | NFe/NFCe  | Fornecimento dos produtos de higiene pessoal e limpeza (Anexo VIII)                                                                                  |
| `200036` | NFe/NFCe  | Fornecimento de produtos agropecuários, aquícolas, pesqueiros, florestais e extrativistas vegetais in natura                                         |
| `200038` | NFe/NFCe  | Fornecimento dos insumos agropecuários e aquícolas (Anexo IX)                                                                                        |
| `200039` | NFe       | Fornecimento dos bens e serviços relacionados com produções nacionais artísticas, culturais, de eventos, jornalísticas e audiovisuais (Anexo X)      |
| `200043` | NFe       | Fornecimento à administração pública dos serviços e dos bens relativos à soberania (Anexo XI)                                                        |
| `200047` | NFe/NFCe  | Bares e Restaurantes                                                                                                                                 |
| `200053` | NFe/NFCe  | Fornecimento de medicamentos registrados na Anvisa, quando classificados como soros ou vacinas                                                       |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 200            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

**Redução de Alíquota (grupo gRed)** — Grupo obrigatório

| Campo (API Focus NF-e)                | Tag XML       | Detalhes |
| ------------------------------------- | ------------- | -------- |
| `ibs_uf_percentual_reducao_aliquota`  | `<pRedAliq>`  |          |
| `ibs_uf_aliquota_efetiva`             | `<pAliqEfet>` |          |
| `ibs_mun_percentual_reducao_aliquota` | `<pRedAliq>`  |          |
| `ibs_mun_aliquota_efetiva`            | `<pAliqEfet>` |          |
| `cbs_percentual_reducao_aliquota`     | `<pRedAliq>`  |          |
| `cbs_aliquota_efetiva`                | `<pAliqEfet>` |          |

### Classificações (2) — grupos: Base, Tributação IBS/CBS, Redução de Alíquota, Tributação Regular

| Código   | Documento | Descrição                                                                                                              |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------------------- |
| `200022` | NFe       | Operação originada fora da ZFM que destine bem material industrializado a contribuinte estabelecido na ZFM             |
| `200024` | NFe       | Operação originada fora das Áreas de Livre Comércio destinadas a contribuinte estabelecido nas Áreas de Livre Comércio |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 200            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

**Redução de Alíquota (grupo gRed)** — Grupo obrigatório

| Campo (API Focus NF-e)                | Tag XML       | Detalhes |
| ------------------------------------- | ------------- | -------- |
| `ibs_uf_percentual_reducao_aliquota`  | `<pRedAliq>`  |          |
| `ibs_uf_aliquota_efetiva`             | `<pAliqEfet>` |          |
| `ibs_mun_percentual_reducao_aliquota` | `<pRedAliq>`  |          |
| `ibs_mun_aliquota_efetiva`            | `<pAliqEfet>` |          |
| `cbs_percentual_reducao_aliquota`     | `<pRedAliq>`  |          |
| `cbs_aliquota_efetiva`                | `<pAliqEfet>` |          |

**Tributação Regular (grupo gTribRegular)** — Grupo obrigatório

| Campo (API Focus NF-e)                     | Tag XML                | Detalhes |
| ------------------------------------------ | ---------------------- | -------- |
| `ibs_cbs_situacao_tributaria_regular`      | `<CSTReg>`             |          |
| `ibs_cbs_classificacao_tributaria_regular` | `<cClassTribReg>`      |          |
| `ibs_aliquota_efetiva_regular_uf`          | `<pAliqEfetRegIBSUF>`  |          |
| `ibs_valor_tributo_regular_uf`             | `<vTribRegIBSUF>`      |          |
| `ibs_aliquota_efetiva_regular_municipio`   | `<pAliqEfetRegIBSMun>` |          |
| `ibs_valor_tributo_regular_municipio`      | `<vTribRegIBSMun>`     |          |
| `cbs_aliquota_efetiva_regular`             | `<pAliqEfetRegCBS>`    |          |
| `cbs_valor_tributo_regular`                | `<vTribRegCBS>`        |          |

### Classificação Tributária — grupos: Base, Tributação IBS/CBS, Redução de Alíquota, Estorno de Crédito

| Código   | Documento | Descrição                                                                                                                        |
| -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `200054` | NFe/NFCe  | Fornecimento de bem material pela cooperativa de produção agropecuária a associado não sujeito ao regime regular do IBS e da CBS |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 200            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

**Redução de Alíquota (grupo gRed)** — Grupo obrigatório

| Campo (API Focus NF-e)                | Tag XML       | Detalhes |
| ------------------------------------- | ------------- | -------- |
| `ibs_uf_percentual_reducao_aliquota`  | `<pRedAliq>`  |          |
| `ibs_uf_aliquota_efetiva`             | `<pAliqEfet>` |          |
| `ibs_mun_percentual_reducao_aliquota` | `<pRedAliq>`  |          |
| `ibs_mun_aliquota_efetiva`            | `<pAliqEfet>` |          |
| `cbs_percentual_reducao_aliquota`     | `<pRedAliq>`  |          |
| `cbs_aliquota_efetiva`                | `<pAliqEfet>` |          |

**Estorno de Crédito (grupo gEstornoCred)** — Grupo obrigatório

| Campo (API Focus NF-e)      | Tag XML         | Detalhes |
| --------------------------- | --------------- | -------- |
| `ibs_valor_estorno_credito` | `<vIBSEstCred>` |          |
| `cbs_valor_estorno_credito` | `<vCBSEstCred>` |          |

***

## CST 410 — Imunidade e não incidência

### Classificações (24) — grupos: Base

| Código   | Documento | Descrição                                                                                                                   |
| -------- | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| `410001` | NFe/NFCe  | Fornecimento de bonificações quando constem no documento fiscal e que não dependam de evento posterior                      |
| `410002` | NFe       | Transferências entre estabelecimentos pertencentes ao mesmo contribuinte                                                    |
| `410003` | NFe/NFCe  | Doações sem contraprestação em benefício do doador                                                                          |
| `410004` | NFe       | Exportações de bens e serviços                                                                                              |
| `410005` | NFe/NFCe  | Fornecimentos realizados pela União, pelos Estados, pelo Distrito Federal e pelos Municípios                                |
| `410006` | NFe/NFCe  | Fornecimentos realizados por entidades religiosas e templos de qualquer culto                                               |
| `410007` | NFe/NFCe  | Fornecimentos realizados por partidos políticos, entidades sindicais e instituições de educação e de assistência social     |
| `410008` | NFe/NFCe  | Fornecimentos de livros, jornais, periódicos e do papel destinado a sua impressão                                           |
| `410009` | NFe/NFCe  | Fornecimentos de fonogramas e videofonogramas musicais produzidos no Brasil                                                 |
| `410012` | NFe/NFCe  | Fornecimento de condomínio edilício não optante pelo regime regular                                                         |
| `410013` | NFe       | Exportações de combustíveis                                                                                                 |
| `410014` | NFe/NFCe  | Fornecimento de produtor rural não contribuinte                                                                             |
| `410017` | NFe       | Aquisição de bem móvel com crédito presumido sob condição de revenda realizada                                              |
| `410019` | NFe/NFCe  | Exclusão da gorjeta na base de cálculo no fornecimento de alimentação                                                       |
| `410020` | NFe/NFCe  | Exclusão do valor de intermediação na base de cálculo no fornecimento de alimentação                                        |
| `410022` | NFe       | Consolidação da propriedade do bem pelo credor                                                                              |
| `410023` | NFe       | Alienação de bens móveis ou imóveis que tenham sido objeto de garantia em que o prestador da garantia não seja contribuinte |
| `410024` | NFe       | Consolidação da propriedade do bem pelo grupo de consórcio                                                                  |
| `410025` | NFe       | Alienação de bem que tenha sido objeto de garantia em que o prestador da garantia não seja contribuinte                     |
| `410027` | NFe       | Exportação de serviço ou de bem imaterial                                                                                   |
| `410029` | NFe/NFCe  | Operações acobertadas somente pelo ICMS                                                                                     |
| `410031` | NFe       | Fornecimento em período anterior ao início de vigência de incidências de CBS e IBS                                          |
| `410035` | NFe/NFCe  | Fornecimento realizado por nanoempreendedor                                                                                 |
| `410999` | NFe/NFCe  | Operações não onerosas sem previsão de tributação, não especificadas anteriormente                                          |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 410            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

### Classificação Tributária — grupos: Base, Crédito Presumido da Operação

| Código   | Documento | Descrição                                     |
| -------- | --------- | --------------------------------------------- |
| `410016` | NFe       | Fornecimento ou aquisição de resíduos sólidos |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 410            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Crédito Presumido da Operação (grupo gCredPresOper)** — Grupo opcional

| Campo (API Focus NF-e)                        | Tag XML              | Detalhes |
| --------------------------------------------- | -------------------- | -------- |
| `credito_presumido_oper_base_calculo`         | `<vBCCredPres>`      | Opcional |
| `credito_presumido_oper_codigo_classificacao` | `<cCredPres>`        | Opcional |
| `ibs_percentual_credito_presumido`            | `<pCredPres>`        |          |
| `ibs_valor_credito_presumido`                 | `<vCredPres>`        |          |
| `ibs_valor_condicao_suspensiva`               | `<vCredPresCondSus>` | Opcional |
| `cbs_credito_percentual`                      | `<pCredPres>`        |          |
| `cbs_valor_credito_presumido`                 | `<vCredPres>`        |          |
| `cbs_valor_condicao_suspensiva`               | `<vCredPresCondSus>` | Opcional |

### Classificações (2) — grupos: Base, Estorno de Crédito

| Código   | Documento | Descrição                                                                     |
| -------- | --------- | ----------------------------------------------------------------------------- |
| `410026` | NFe/NFCe  | Doação com anulação de crédito                                                |
| `410030` | NFe       | Estorno de crédito por perecimento, deteriorização, roubo, furto ou extravio. |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 410            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Estorno de Crédito (grupo gEstornoCred)** — Grupo obrigatório

| Campo (API Focus NF-e)      | Tag XML         | Detalhes |
| --------------------------- | --------------- | -------- |
| `ibs_valor_estorno_credito` | `<vIBSEstCred>` |          |
| `cbs_valor_estorno_credito` | `<vCBSEstCred>` |          |

***

## CST 510 — Diferimento

### Classificação Tributária — grupos: Base, Tributação IBS/CBS, Diferimento

| Código   | Documento | Descrição                                                                                                                             |
| -------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `510001` | NFe       | Operações, sujeitas a diferimento, com energia elétrica, relativas à importação, geração, comercialização, distribuição e transmissão |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 510            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

**Diferimento (grupo gDif)** — Grupo obrigatório

| Campo (API Focus NF-e)            | Tag XML      | Detalhes |
| --------------------------------- | ------------ | -------- |
| `ibs_uf_percentual_diferimento`   | `<pDif>`     |          |
| `ibs_uf_valor_diferido`           | `<vDif>`     |          |
| `ibs_mun_percentual_diferimento`  | `<pDif>`     |          |
| `ibs_mun_valor_diferido`          | `<vDif>`     |          |
| `cbs_percentual_diferimento`      | `<pDif>`     |          |
| `cbs_valor_diferido`              | `<vDif>`     |          |
| `ibs_uf_valor_tributo_devolvido`  | `<vDevTrib>` | Opcional |
| `ibs_mun_valor_tributo_devolvido` | `<vDevTrib>` | Opcional |
| `cbs_valor_tributo_devolvido`     | `<vDevTrib>` | Opcional |

***

## CST 515 — Diferimento com redução de alíquota

### Classificação Tributária — grupos: Base, Tributação IBS/CBS, Redução de Alíquota, Diferimento

| Código   | Documento | Descrição                                                                           |
| -------- | --------- | ----------------------------------------------------------------------------------- |
| `515001` | NFe       | Operações, sujeitas a diferimento, com insumos agropecuários e aquícolas (Anexo IX) |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 515            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

**Redução de Alíquota (grupo gRed)** — Grupo obrigatório

| Campo (API Focus NF-e)                | Tag XML       | Detalhes |
| ------------------------------------- | ------------- | -------- |
| `ibs_uf_percentual_reducao_aliquota`  | `<pRedAliq>`  |          |
| `ibs_uf_aliquota_efetiva`             | `<pAliqEfet>` |          |
| `ibs_mun_percentual_reducao_aliquota` | `<pRedAliq>`  |          |
| `ibs_mun_aliquota_efetiva`            | `<pAliqEfet>` |          |
| `cbs_percentual_reducao_aliquota`     | `<pRedAliq>`  |          |
| `cbs_aliquota_efetiva`                | `<pAliqEfet>` |          |

**Diferimento (grupo gDif)** — Grupo obrigatório

| Campo (API Focus NF-e)            | Tag XML      | Detalhes |
| --------------------------------- | ------------ | -------- |
| `ibs_uf_percentual_diferimento`   | `<pDif>`     |          |
| `ibs_uf_valor_diferido`           | `<vDif>`     |          |
| `ibs_mun_percentual_diferimento`  | `<pDif>`     |          |
| `ibs_mun_valor_diferido`          | `<vDif>`     |          |
| `cbs_percentual_diferimento`      | `<pDif>`     |          |
| `cbs_valor_diferido`              | `<vDif>`     |          |
| `ibs_uf_valor_tributo_devolvido`  | `<vDevTrib>` | Opcional |
| `ibs_mun_valor_tributo_devolvido` | `<vDevTrib>` | Opcional |
| `cbs_valor_tributo_devolvido`     | `<vDevTrib>` | Opcional |

***

## CST 550 — Suspensão

### Classificações (26) — grupos: Base, Tributação IBS/CBS, Tributação Regular

| Código   | Documento | Descrição                                                                                                        |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------------- |
| `550001` | NFe       | Exportações de bens materiais                                                                                    |
| `550003` | NFe       | Regimes de Depósito (art. 85)                                                                                    |
| `550004` | NFe       | Regimes de Depósito (art. 87)                                                                                    |
| `550005` | NFe       | Regimes de Depósito (art. 87, Parágrafo único)                                                                   |
| `550006` | NFe       | Regimes de Permanência Temporária com suspensão total                                                            |
| `550007` | NFe       | Regimes de Aperfeiçoamento (Recof)                                                                               |
| `550008` | NFe       | Importação de bens para o Regime de Repetro-Temporário                                                           |
| `550009` | NFe       | GNL-Temporário                                                                                                   |
| `550010` | NFe       | Repetro-Permanente                                                                                               |
| `550011` | NFe       | Repetro-Industrialização                                                                                         |
| `550012` | NFe       | Repetro-Nacional                                                                                                 |
| `550013` | NFe       | Repetro-Entreposto                                                                                               |
| `550014` | NFe       | Zona de Processamento de Exportação                                                                              |
| `550015` | NFe       | Regime Tributário para Incentivo à Modernização e à Ampliação da Estrutura Portuária                             |
| `550016` | NFe       | Regime Especial de Incentivos para o Desenvolvimento da Infraestrutura                                           |
| `550017` | NFe       | Regime Tributário para Incentivo à Atividade Naval - Renaval (Art. 107, I)                                       |
| `550018` | NFe       | Desoneração da aquisição de bens de capital                                                                      |
| `550019` | NFe       | Importação de bem material por indústria incentivada para utilização na ZFM                                      |
| `550020` | NFe       | Áreas de livre comércio                                                                                          |
| `550021` | NFe       | Industrialização destinada a exportações                                                                         |
| `550022` | NFe       | Regime Especial de Incentivos para a Produção de Hidrogênio de Baixa Emissão de Carbono (Rehidro)                |
| `550023` | NFe       | Operações com hidrocarbonetos líquidos derivados de petróleo não combustíveis ou de gás natural, inclusive nafta |
| `550026` | NFe       | Regimes de admissão temporária com suspensão total do pagamento dos tributos (ZFM)                               |
| `550027` | NFe       | Regimes de Aperfeiçoamento (Drawback)                                                                            |
| `550028` | NFe       | Regimes de Aperfeiçoamento (Admissão temporária)                                                                 |
| `550029` | NFe       | Zona de Processamento de Exportação                                                                              |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 550            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

**Tributação Regular (grupo gTribRegular)** — Grupo obrigatório

| Campo (API Focus NF-e)                     | Tag XML                | Detalhes |
| ------------------------------------------ | ---------------------- | -------- |
| `ibs_cbs_situacao_tributaria_regular`      | `<CSTReg>`             |          |
| `ibs_cbs_classificacao_tributaria_regular` | `<cClassTribReg>`      |          |
| `ibs_aliquota_efetiva_regular_uf`          | `<pAliqEfetRegIBSUF>`  |          |
| `ibs_valor_tributo_regular_uf`             | `<vTribRegIBSUF>`      |          |
| `ibs_aliquota_efetiva_regular_municipio`   | `<pAliqEfetRegIBSMun>` |          |
| `ibs_valor_tributo_regular_municipio`      | `<vTribRegIBSMun>`     |          |
| `cbs_aliquota_efetiva_regular`             | `<pAliqEfetRegCBS>`    |          |
| `cbs_valor_tributo_regular`                | `<vTribRegCBS>`        |          |

***

## CST 620 — Tributação monofásica

### Classificação Tributária — grupos: Base, Monofásica - Padrão

| Código   | Documento | Descrição                                |
| -------- | --------- | ---------------------------------------- |
| `620001` | NFe       | Tributação monofásica sobre combustíveis |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 620            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Monofásica - Padrão (grupo gMonoPadrao)** — Grupo obrigatório

| Campo (API Focus NF-e)                   | Tag XML      | Detalhes |
| ---------------------------------------- | ------------ | -------- |
| `mono_base_calculo_quantidade_tributada` | `<qBCMono>`  |          |
| `mono_ibs_aliquota_ad_rem`               | `<adRemIBS>` |          |
| `mono_ibs_valor`                         | `<vIBSMono>` |          |
| `mono_cbs_aliquota_ad_rem`               | `<adRemCBS>` |          |
| `mono_cbs_valor`                         | `<vCBSMono>` |          |

### Classificação Tributária — grupos: Base, Monofásica - Padrão, Monofásica - Sujeita à Retenção

| Código   | Documento | Descrição                                                                   |
| -------- | --------- | --------------------------------------------------------------------------- |
| `620002` | NFe       | Tributação monofásica com responsabilidade pela retenção sobre combustíveis |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 620            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Monofásica - Padrão (grupo gMonoPadrao)** — Grupo obrigatório

| Campo (API Focus NF-e)                   | Tag XML      | Detalhes |
| ---------------------------------------- | ------------ | -------- |
| `mono_base_calculo_quantidade_tributada` | `<qBCMono>`  |          |
| `mono_ibs_aliquota_ad_rem`               | `<adRemIBS>` |          |
| `mono_ibs_valor`                         | `<vIBSMono>` |          |
| `mono_cbs_aliquota_ad_rem`               | `<adRemCBS>` |          |
| `mono_cbs_valor`                         | `<vCBSMono>` |          |

**Monofásica - Sujeita à Retenção (grupo gMonoReten)** — Grupo obrigatório

| Campo (API Focus NF-e)                            | Tag XML           | Detalhes |
| ------------------------------------------------- | ----------------- | -------- |
| `mono_base_calculo_quantidade_tributada_retencao` | `<qBCMonoReten>`  |          |
| `mono_ibs_aliquota_retencao`                      | `<adRemIBSReten>` |          |
| `mono_ibs_valor_retencao`                         | `<vIBSMonoReten>` |          |
| `mono_cbs_aliquota_retencao`                      | `<adRemCBSReten>` |          |
| `mono_cbs_valor_retencao`                         | `<vCBSMonoReten>` |          |

### Classificações (2) — grupos: Base

| Código   | Documento | Descrição                                                                        |
| -------- | --------- | -------------------------------------------------------------------------------- |
| `620003` | NFe       | Tributação monofásica com responsabilidade de retenção de tributos por terceiros |
| `620007` | NFe       | Perecimento, deteriorização, roubo, furto ou extravio no regime monofásico       |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 620            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

### Classificações (2) — grupos: Base, Monofásica - Retida Anteriormente, Dif. Biocombustível

| Código   | Documento | Descrição                                                                                       |
| -------- | --------- | ----------------------------------------------------------------------------------------------- |
| `620004` | NFe       | Tributação monofásica sobre mistura de EAC com gasolina A em percentual superior ao obrigatório |
| `620005` | NFe       | Tributação monofásica sobre mistura de EAC com gasolina A em percentual inferior ao obrigatório |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 620            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Monofásica - Retida Anteriormente (grupo gMonoRet)** — Grupo obrigatório

| Campo (API Focus NF-e)                | Tag XML         | Detalhes |
| ------------------------------------- | --------------- | -------- |
| `mono_ibs_valor_retido_anteriormente` | `<vIBSMonoRet>` |          |
| `mono_cbs_valor_retido_anteriormente` | `<vCBSMonoRet>` |          |

**Dif. Biocombustível - mistura EAC (grupo gpBioDiferenca)** — Grupo obrigatório

| Campo (API Focus NF-e)                    | Tag XML           | Detalhes |
| ----------------------------------------- | ----------------- | -------- |
| `mono_biocombustivel_quantidade`          | `<qBCBioComb>`    |          |
| `mono_ibs_valor_diferenca_biocombustivel` | `<vIBSDiferenca>` |          |
| `mono_cbs_valor_diferenca_biocombustivel` | `<vCBSDiferenca>` |          |

### Classificação Tributária — grupos: Base, Monofásica - Retida Anteriormente

| Código   | Documento | Descrição                                                      |
| -------- | --------- | -------------------------------------------------------------- |
| `620006` | NFe/NFCe  | Tributação monofásica sobre combustíveis cobrada anteriormente |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 620            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Monofásica - Retida Anteriormente (grupo gMonoRet)** — Grupo obrigatório

| Campo (API Focus NF-e)                | Tag XML         | Detalhes |
| ------------------------------------- | --------------- | -------- |
| `mono_ibs_valor_retido_anteriormente` | `<vIBSMonoRet>` |          |
| `mono_cbs_valor_retido_anteriormente` | `<vCBSMonoRet>` |          |

***

## CST 800 — Transferência de crédito

### Classificações (2) — grupos: Base, Transferência de Crédito

| Código   | Documento | Descrição                                                                   |
| -------- | --------- | --------------------------------------------------------------------------- |
| `800001` | NFe       | Fusão, cisão ou incorporação                                                |
| `800002` | NFe       | Transferência de crédito do associado, inclusive as cooperativas singulares |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 800            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Transferência de Crédito (grupo gTransfCred)** — Grupo obrigatório

| Campo (API Focus NF-e)  | Tag XML  | Detalhes |
| ----------------------- | -------- | -------- |
| `ibs_valor_transferido` | `<vIBS>` |          |
| `cbs_valor_transferido` | `<vCBS>` |          |

***

## CST 810 — Ajuste de IBS na ZFM

### Classificação Tributária — grupos: Base, Crédito Presumido ZFM

| Código   | Documento | Descrição                                                                        |
| -------- | --------- | -------------------------------------------------------------------------------- |
| `810001` | NFe       | Crédito presumido de IBS sobre o valor apurado nos fornecimentos a partir da ZFM |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 810            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Crédito Presumido ZFM (grupo gCredPresIBSZFM)** — Grupo obrigatório

| Campo (API Focus NF-e)                    | Tag XML              | Detalhes                       |
| ----------------------------------------- | -------------------- | ------------------------------ |
| `credito_presumido_zfm_competencia`       | `<competApur>`       | Formato AAAA-MM                |
| `credito_presumido_ibs_zfm_classificacao` | `<tpCredPresIBSZFM>` | 0 a 4 (art. 450,§1º LC 214/25) |
| `credito_presumido_zfm_valor`             | `<vCredPresIBSZFM>`  |                                |

***

## CST 811 — Ajustes

### Classificações (3) — grupos: Base, Ajuste de Competência

| Código   | Documento | Descrição                                            |
| -------- | --------- | ---------------------------------------------------- |
| `811001` | NFe       | Anulação de Crédito por Saídas Imunes/Isentas        |
| `811002` | NFe       | Débitos de notas fiscais não processadas na apuração |
| `811003` | NFe       | Desenquadramento do Simples Nacional                 |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 811            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Ajuste de Competência (grupo gAjusteCompet)** — Grupo obrigatório

| Campo (API Focus NF-e)         | Tag XML        | Detalhes        |
| ------------------------------ | -------------- | --------------- |
| `data_competencia_apuracao`    | `<competApur>` | Formato AAAA-MM |
| `ibs_valor_ajuste_competencia` | `<vIBS>`       |                 |
| `cbs_valor_ajuste_competencia` | `<vCBS>`       |                 |

***

## CST 830 — Exclusão de base de cálculo

### Classificação Tributária — grupos: Base, Tributação IBS/CBS

| Código   | Documento | Descrição                                                                                          |
| -------- | --------- | -------------------------------------------------------------------------------------------------- |
| `830001` | NFe       | Documento com exclusão da BC da CBS e do IBS de energia elétrica fornecida pela distribuidora à UC |

**Base** — Grupo obrigatório

| Campo (API Focus NF-e)             | Tag XML        | Detalhes              |
| ---------------------------------- | -------------- | --------------------- |
| `ibs_cbs_situacao_tributaria`      | `<CST>`        | Valor: 830            |
| `ibs_cbs_classificacao_tributaria` | `<cClassTrib>` | Valor: código ao lado |
| `ibs_cbs_indicacao_doacao`         | `<indDoacao>`  | Opcional              |

**Tributação IBS/CBS (grupo gIBSCBS)** — Grupo obrigatório

| Campo (API Focus NF-e) | Tag XML     | Detalhes |
| ---------------------- | ----------- | -------- |
| `ibs_cbs_base_calculo` | `<vBC>`     |          |
| `ibs_uf_aliquota`      | `<pIBSUF>`  |          |
| `ibs_uf_valor`         | `<vIBSUF>`  |          |
| `ibs_mun_aliquota`     | `<pIBSMun>` |          |
| `ibs_mun_valor`        | `<vIBSMun>` |          |
| `ibs_valor_total`      | `<vIBS>`    | Calc     |
| `cbs_aliquota`         | `<pCBS>`    |          |
| `cbs_valor`            | `<vCBS>`    |          |

***

*Gerado a partir de IT 2025.002 v1.70, NT 2025.002-RTC v1.52 e documentação da API Focus NF-e. Confira sempre as regras de validação da NT antes de emitir.*