<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_nfce_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir NFCe

Emite uma NFCe pela API local do Comunicador Offline. O corpo da requisição segue o mesmo padrão usado no arquivo `.nfce`.

O Comunicador Offline Focus NFe utiliza a descrição do arquivo no formato `.nfce` para realizar a emissão da Nota Fiscal de Consumidor. Essa descrição nós chamamos de referência ou REF, você pode ler mais sobre ela em [Referência (ref)](/reference/referencia).

É importante observar que o Comunicador Offline Focus NFe não aceita duplicidade de referências, por isso, seu sistema deve garantir a criação das REF's, de modo que nunca seja criado uma mesma referência para o mesmo emitente. Se isso acontecer, você receberá um retorno informando que a referência já foi utilizada.

Atualmente nosso Comunicador offline Focus NFe não faz os cálculos dos impostos apróximados da Lei da Transparência, mas você pode informá-lo através do campo **valor_total_tributos** nos totais da nota.

# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Comunicador Offline",
    "version": "3.4.0-beta",
    "contact": {
      "name": "Focus NFe Suporte",
      "email": "suporte@focusnfe.com.br"
    },
    "license": {
      "name": "Proprietary",
      "url": "https://focusnfe.com.br"
    }
  },
  "servers": [
    {
      "url": "http://localhost:{porta}",
      "description": "API Local do Comunicador Offline",
      "variables": {
        "porta": {
          "default": "55555",
          "description": "Porta configurada no Comunicador Offline. Se nenhuma porta válida for atribuída, o aplicativo escolhe uma porta disponível automaticamente."
        }
      }
    }
  ],
  "tags": [
    {
      "name": "API Local NFCe",
      "description": "Operações locais para emissão, consulta e contingência de NFCe"
    }
  ],
  "paths": {
    "/v2/fiscal/nfce": {
      "post": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Emitir NFCe",
        "description": "Emite uma NFCe pela API local do Comunicador Offline. O corpo da requisição segue o mesmo padrão usado no arquivo `.nfce`.\n\nO Comunicador Offline Focus NFe utiliza a descrição do arquivo no formato `.nfce` para realizar a emissão da Nota Fiscal de Consumidor. Essa descrição nós chamamos de referência ou REF, você pode ler mais sobre ela em [Referência (ref)](/reference/referencia).\n\nÉ importante observar que o Comunicador Offline Focus NFe não aceita duplicidade de referências, por isso, seu sistema deve garantir a criação das REF's, de modo que nunca seja criado uma mesma referência para o mesmo emitente. Se isso acontecer, você receberá um retorno informando que a referência já foi utilizada.\n\nAtualmente nosso Comunicador offline Focus NFe não faz os cálculos dos impostos apróximados da Lei da Transparência, mas você pode informá-lo através do campo **valor_total_tributos** nos totais da nota.",
        "operationId": "emitir_nfce_local",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência única do documento fiscal.",
            "schema": {
              "type": "string",
              "example": "REFERENCIA-EXEMPLO"
            }
          },
          {
            "name": "tipo_contingencia",
            "in": "query",
            "required": false,
            "description": "Tipo de contingência. Quando informado, a emissão é feita em modo de contingência.",
            "schema": {
              "type": "string",
              "enum": [
                "offline"
              ]
            }
          },
          {
            "name": "forma_emissao",
            "in": "query",
            "required": false,
            "description": "Quando informado como `offline`, força a emissão em contingência offline.",
            "schema": {
              "type": "string",
              "enum": [
                "offline"
              ]
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/NfceRequest"
              },
              "example": {
                "nome_emitente": "EMPRESA EXEMPLO LTDA",
                "cnpj_emitente": "00000000000000",
                "telefone_emitente": "0000000000",
                "municipio_emitente": "MUNICIPIO EXEMPLO",
                "logradouro_emitente": "RUA EXEMPLO",
                "numero_emitente": "100",
                "bairro_emitente": "BAIRRO EXEMPLO",
                "cep_emitente": "00000000",
                "uf_emitente": "XX",
                "valor_total": "1.00",
                "valor_troco": "4.00",
                "data_emissao": "2020-03-26T10:47:00-0300",
                "nome_destinatario": "NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL",
                "indicador_inscricao_estadual_destinatario": "9",
                "modalidade_frete": "9",
                "local_destino": "1",
                "presenca_comprador": "1",
                "formas_pagamento": [
                  {
                    "forma_pagamento": "01",
                    "valor_pagamento": "5.00"
                  }
                ],
                "items": [
                  {
                    "codigo_produto": "0007",
                    "numero_item": "1",
                    "codigo_ncm": "62044200",
                    "cfop": "5102",
                    "icms_origem": "0",
                    "icms_situacao_tributaria": "102",
                    "descricao": "NOTA FISCAL EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL",
                    "quantidade_comercial": "1.00",
                    "unidade_comercial": "UN",
                    "valor_unitario_comercial": "1.00"
                  }
                ]
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Documento emitido com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/FiscalOperationResponse"
                },
                "example": {
                  "ref": "REFERENCIA-EXEMPLO",
                  "status": "autorizado",
                  "mensagem": "NFCe emitida com sucesso.",
                  "cpf_cnpj_emitente": "00000000000000",
                  "chave_nfe": "12345678901234567890123456789012345678901234",
                  "numero": "123"
                }
              }
            }
          }
        }
      }
    }
  },
  "components": {
    "schemas": {
      "FiscalOperationResponse": {
        "title": "Resultado da operação fiscal",
        "type": "object",
        "properties": {
          "ref": {
            "type": "string",
            "description": "Referência do documento fiscal."
          },
          "status": {
            "type": "string",
            "description": "Status da operação."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva do resultado da operação."
          },
          "cpf_cnpj_emitente": {
            "type": "string",
            "description": "CPF ou CNPJ do emitente vinculado ao documento."
          },
          "chave_nfe": {
            "type": "string",
            "description": "Chave do documento fiscal autorizado."
          },
          "chave_nfe_cancelamento": {
            "type": "string",
            "description": "Chave do evento de cancelamento, quando houver."
          },
          "numero": {
            "type": "string",
            "description": "Número do documento fiscal."
          }
        }
      },
      "FormaPagamento": {
        "title": "Forma de pagamento",
        "type": "object",
        "required": [
          "forma_pagamento",
          "valor_pagamento"
        ],
        "properties": {
          "forma_pagamento": {
            "type": "string",
            "description": "Código da forma de pagamento."
          },
          "valor_pagamento": {
            "type": "string",
            "description": "Valor total utilizado para essa forma de pagamento."
          },
          "nome_credenciadora": {
            "type": "string",
            "description": "Nome da credenciadora do cartão. Para NFCe no Ceará, é obrigatório quando a forma de pagamento for `03` ou `04`."
          }
        }
      },
      "NfceRequest": {
        "title": "Emissão de NFCe",
        "type": "object",
        "required": [
          "nome_emitente",
          "cnpj_emitente",
          "telefone_emitente",
          "municipio_emitente",
          "logradouro_emitente",
          "numero_emitente",
          "bairro_emitente",
          "cep_emitente",
          "uf_emitente",
          "valor_total",
          "data_emissao",
          "formas_pagamento",
          "items"
        ],
        "properties": {
          "nome_emitente": {
            "type": "string",
            "description": "Nome da empresa emitente."
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ da empresa emitente."
          },
          "telefone_emitente": {
            "type": "string",
            "description": "Telefone do emitente."
          },
          "municipio_emitente": {
            "type": "string",
            "description": "Município do emitente."
          },
          "logradouro_emitente": {
            "type": "string",
            "description": "Logradouro do emitente."
          },
          "numero_emitente": {
            "type": "string",
            "description": "Número do logradouro do emitente."
          },
          "bairro_emitente": {
            "type": "string",
            "description": "Bairro do emitente."
          },
          "cep_emitente": {
            "type": "string",
            "description": "CEP do emitente."
          },
          "uf_emitente": {
            "type": "string",
            "description": "UF do emitente."
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total da nota."
          },
          "valor_troco": {
            "type": "string",
            "description": "Valor do troco."
          },
          "data_emissao": {
            "type": "string",
            "description": "Data e hora de emissão."
          },
          "cpf_destinatario": {
            "type": "string",
            "description": "CPF do destinatário."
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário."
          },
          "nome_destinatario": {
            "type": "string",
            "description": "Nome do destinatário."
          },
          "indicador_inscricao_estadual_destinatario": {
            "type": "string"
          },
          "modalidade_frete": {
            "type": "string"
          },
          "local_destino": {
            "type": "string"
          },
          "presenca_comprador": {
            "type": "string"
          },
          "formas_pagamento": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/FormaPagamento"
            }
          },
          "items": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/NfceItem"
            }
          }
        }
      },
      "NfceItem": {
        "title": "Item da NFCe",
        "type": "object",
        "required": [
          "codigo_produto",
          "numero_item",
          "codigo_ncm",
          "cfop",
          "icms_origem",
          "icms_situacao_tributaria",
          "descricao",
          "quantidade_comercial",
          "unidade_comercial",
          "valor_unitario_comercial"
        ],
        "properties": {
          "codigo_produto": {
            "type": "string"
          },
          "numero_item": {
            "type": "string"
          },
          "codigo_ncm": {
            "type": "string"
          },
          "cfop": {
            "type": "string"
          },
          "icms_origem": {
            "type": "string"
          },
          "icms_situacao_tributaria": {
            "type": "string"
          },
          "descricao": {
            "type": "string"
          },
          "quantidade_comercial": {
            "type": "string"
          },
          "unidade_comercial": {
            "type": "string"
          },
          "valor_unitario_comercial": {
            "type": "string"
          }
        }
      }
    }
  }
}
```