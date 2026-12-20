<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_nfabi -->

---
updatedAt: 2026-12-17T15:35:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir evento

Registra um evento vinculado a uma NFe ABI autorizada. O tipo do evento é informado no campo `tipo_evento`:

| tipo_evento | Evento | Código |
|---|---|---|
| `desfazimento_alienacao` | Desfazimento da Alienação (NT 2026.001) | 112320 |
| `pagamento_parcela` | Pagamento de Parcela | 112310 |
| `apropriacao_credito` | Apropriação de créditos individuais | 211310 |

Este endpoint possui retorno **síncrono**. O status `registrado` indica que o evento foi registrado e vinculado à NFe ABI; `erro_evento` indica que o autorizador rejeitou o evento (veja `status_sefaz` e `mensagem_sefaz`).


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe ABI",
    "version": "2.0.0",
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
      "url": "https://api.focusnfe.com.br/v2",
      "description": "Servidor de Produção"
    },
    {
      "url": "https://homologacao.focusnfe.com.br/v2",
      "description": "Servidor de Homologação"
    }
  ],
  "security": [
    {
      "BasicAuth": []
    }
  ],
  "tags": [
    {
      "name": "NFe ABI",
      "description": "Operações relacionadas à Nota Fiscal Eletrônica de Alienação de Bens Imóveis (NFe ABI), modelo 77, utilizada para documentar operações de alienação de bens imóveis. A NFe ABI possui um ambiente nacional único."
    }
  ],
  "paths": {
    "/nfabi/{referencia}/evento": {
      "post": {
        "tags": [
          "NFe ABI"
        ],
        "summary": "Emitir evento",
        "description": "Registra um evento vinculado a uma NFe ABI autorizada. O tipo do evento é informado no campo `tipo_evento`:\n\n| tipo_evento | Evento | Código |\n|---|---|---|\n| `desfazimento_alienacao` | Desfazimento da Alienação (NT 2026.001) | 112320 |\n| `pagamento_parcela` | Pagamento de Parcela | 112310 |\n| `apropriacao_credito` | Apropriação de créditos individuais | 211310 |\n\nEste endpoint possui retorno **síncrono**. O status `registrado` indica que o evento foi registrado e vinculado à NFe ABI; `erro_evento` indica que o autorizador rejeitou o evento (veja `status_sefaz` e `mensagem_sefaz`).\n",
        "operationId": "emitir_evento_nfabi",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFe ABI",
            "schema": {
              "type": "string",
              "example": "123456"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "oneOf": [
                  {
                    "$ref": "#/components/schemas/NfabiEventoDesfazimentoAlienacaoRequest"
                  },
                  {
                    "$ref": "#/components/schemas/NfabiEventoPagamentoParcelaRequest"
                  },
                  {
                    "$ref": "#/components/schemas/NfabiEventoApropriacaoCreditoRequest"
                  }
                ]
              },
              "examples": {
                "Desfazimento da Alienação": {
                  "value": {
                    "tipo_evento": "desfazimento_alienacao",
                    "tipo_desfazimento": "01",
                    "data_desfazimento": "2026-12-10"
                  }
                },
                "Desfazimento da Alienação (outros)": {
                  "value": {
                    "tipo_evento": "desfazimento_alienacao",
                    "tipo_desfazimento": "99",
                    "data_desfazimento": "2026-12-10",
                    "descricao_desfazimento": "Acordo entre as partes registrado em cartório"
                  }
                },
                "Pagamento de Parcela": {
                  "value": {
                    "tipo_evento": "pagamento_parcela",
                    "codigo_evento_pagamento": "01",
                    "valor_parcela": 10000,
                    "valor_total_parcela": 10000,
                    "data_pagamento": "2026-12-10",
                    "cst": "000",
                    "classificacao_tributaria": "000001",
                    "ibs_cbs_base_calculo": 10000,
                    "ibs_uf_aliquota": 0.1,
                    "ibs_uf_valor": 10,
                    "ibs_mun_aliquota": 0,
                    "ibs_mun_valor": 0,
                    "cbs_aliquota": 0.9,
                    "cbs_valor": 90
                  }
                },
                "Apropriação de créditos individuais": {
                  "value": {
                    "tipo_evento": "apropriacao_credito",
                    "adquirentes": [
                      {
                        "numero": 1,
                        "cpf": "12345678909",
                        "nome": "Fulano de Tal",
                        "percentual_participacao": 50
                      },
                      {
                        "numero": 2,
                        "cpf": "98765432100",
                        "nome": "Beltrana de Tal",
                        "percentual_participacao": 50
                      }
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/NfabiEventoResponse"
                },
                "examples": {
                  "Registrado": {
                    "$ref": "#/components/examples/NfabiEventoRegistradoResponse"
                  },
                  "Erro no evento": {
                    "$ref": "#/components/examples/NfabiEventoErroResponse"
                  }
                }
              }
            }
          },
          "400": {
            "description": "Requisição inválida",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Tipo de evento não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"tipo_evento\" não informado"
                    }
                  },
                  "Não autorizada": {
                    "value": {
                      "codigo": "nao_autorizado",
                      "mensagem": "NF-e ABI não autorizada"
                    }
                  },
                  "Tipo de desfazimento inválido": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"tipo_desfazimento\" inválido. Valores aceitos: 01, 02, 03, 04, 05, 99"
                    }
                  },
                  "Data de desfazimento não informada": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"data_desfazimento\" não informado"
                    }
                  },
                  "Descrição do desfazimento obrigatória": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"descricao_desfazimento\" obrigatório quando \"tipo_desfazimento\" for 99 (Outros)"
                    }
                  },
                  "Adquirentes não informados": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Array \"adquirentes\" não informado"
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfabiNaoEncontrada"
          },
          "409": {
            "$ref": "#/components/responses/NfabiEmProcessamento"
          },
          "415": {
            "$ref": "#/components/responses/RequisicaoVazia"
          },
          "422": {
            "description": "O evento não pode ser processado.",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Tipo de evento inexistente": {
                    "value": {
                      "codigo": "event_not_found",
                      "mensagem": "Evento xyz não encontrado para NF-e ABI"
                    }
                  },
                  "Erro de schema": {
                    "value": {
                      "codigo": "erro_validacao_schema",
                      "mensagem": "Mensagem do validador de schema, indicando o campo inválido."
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  },
  "components": {
    "securitySchemes": {
      "BasicAuth": {
        "type": "http",
        "scheme": "basic",
        "description": "Autenticação com usuário e senha (HTTP Basic). O usuário é o token da API e a senha deve ser deixada em branco."
      }
    },
    "responses": {
      "NfabiNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "NF-e ABI não encontrada"
            }
          }
        }
      },
      "NfabiEmProcessamento": {
        "description": "Já existe uma operação em processamento para a NFe ABI.",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nfabi_em_processamento",
              "mensagem": "Já existe uma NF-e ABI utilizando a referência 123456 em processamento"
            }
          }
        }
      },
      "RequisicaoVazia": {
        "description": "Corpo da requisição vazio ou JSON inválido.",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "formato_invalido",
              "mensagem": "Recebida requisição vazia quando eram esperados dados"
            }
          }
        }
      },
      "AccessDenied": {
        "description": "Não autorizado",
        "content": {
          "text/html": {
            "schema": {
              "type": "string",
              "example": "HTTP Basic: Access denied"
            }
          }
        }
      }
    },
    "schemas": {
      "NfabiEventoDesfazimentoAlienacaoRequest": {
        "title": "Desfazimento da Alienação",
        "description": "Evento de Desfazimento da Alienação (112320, NT 2026.001). Registra o desfazimento de uma operação de alienação de bem imóvel (distrato, resolução, decisão judicial, sentença arbitral, reversão da consolidação da propriedade etc.).",
        "type": "object",
        "required": [
          "tipo_evento",
          "tipo_desfazimento",
          "data_desfazimento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "enum": [
              "desfazimento_alienacao"
            ]
          },
          "tipo_desfazimento": {
            "type": "string",
            "description": "Tipo de desfazimento (ZZC02). Verificar Tabela de códigos da NF-e ABI, publicada no Portal da NF-e ABI (ex.: distrato, decisão judicial, reversão da consolidação da propriedade; 99=Outros).",
            "enum": [
              "01",
              "02",
              "03",
              "04",
              "05",
              "99"
            ]
          },
          "data_desfazimento": {
            "type": "string",
            "format": "date",
            "description": "Data do ato de desfazimento (ZZC03), formato AAAA-MM-DD. Ex.: data do instrumento de distrato ou da decisão judicial."
          },
          "descricao_desfazimento": {
            "type": "string",
            "minLength": 5,
            "maxLength": 150,
            "description": "Descrição do ato de desfazimento (ZZC04). Obrigatório quando tpDesfaz=99 (Outros)."
          }
        }
      },
      "NfabiEventoPagamentoParcelaRequest": {
        "title": "Pagamento de Parcela",
        "description": "Evento de Pagamento de Parcela (112310).",
        "type": "object",
        "required": [
          "tipo_evento",
          "codigo_evento_pagamento",
          "data_pagamento",
          "cst",
          "classificacao_tributaria",
          "ibs_cbs_base_calculo",
          "ibs_uf_aliquota",
          "ibs_uf_valor",
          "ibs_mun_aliquota",
          "ibs_mun_valor",
          "cbs_aliquota",
          "cbs_valor"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "enum": [
              "pagamento_parcela"
            ]
          },
          "codigo_evento_pagamento": {
            "type": "string",
            "description": "Código do evento de pagamento (tag cdEventoPag).",
            "enum": [
              "01",
              "02"
            ]
          },
          "valor_parcela": {
            "type": "number",
            "description": "Tag vParcela. Decimal[13.2]."
          },
          "valor_acrescimos": {
            "type": "number",
            "description": "Tag vAcrescimos. Decimal[13.2]."
          },
          "valor_total_parcela": {
            "type": "number",
            "description": "Tag vTotalParcela. Decimal[13.2]."
          },
          "valor_original_parcela": {
            "type": "number",
            "description": "Tag vOrigParcela. Decimal[13.2]."
          },
          "valor_acrescimo_parcela": {
            "type": "number",
            "description": "Tag vAcrescParcela. Decimal[13.2]."
          },
          "data_pagamento": {
            "type": "string",
            "format": "date",
            "description": "Tag dataPag, formato AAAA-MM-DD."
          },
          "cst": {
            "type": "string",
            "description": "Código de Situação Tributária do IBS/CBS (tag CST)."
          },
          "classificacao_tributaria": {
            "type": "string",
            "description": "Código de Classificação Tributária do IBS/CBS (tag cClassTrib)."
          },
          "ibs_cbs_valor_operacao_individual": {
            "type": "number",
            "description": "Tag gIBSCBS/vOperacIndiv. Decimal[13.2]."
          },
          "ibs_cbs_valor_reducao_ajuste_individual": {
            "type": "number",
            "description": "Tag gIBSCBS/vRedAjusteIndiv. Decimal[13.2]."
          },
          "ibs_cbs_valor_reducao_social_individual": {
            "type": "number",
            "description": "Tag gIBSCBS/vRedSocialIndiv. Decimal[13.2]."
          },
          "ibs_cbs_base_calculo": {
            "type": "number",
            "description": "Tag gIBSCBS/vBC. Decimal[13.2]."
          },
          "ibs_uf_aliquota": {
            "type": "number",
            "description": "Tag gIBSUF/pIBSUF. Decimal[3.2-4]."
          },
          "ibs_uf_percentual_reducao_aliquota": {
            "type": "number",
            "description": "Tag gIBSUF/gRed/pRedAliq. Decimal[3.2-4]."
          },
          "ibs_uf_aliquota_efetiva": {
            "type": "number",
            "description": "Tag gIBSUF/gRed/pAliqEfet. Decimal[3.2-4]."
          },
          "ibs_uf_valor": {
            "type": "number",
            "description": "Tag gIBSUF/vIBSUF. Decimal[13.2]."
          },
          "ibs_mun_aliquota": {
            "type": "number",
            "description": "Tag gIBSMun/pIBSMun. Decimal[3.2-4]."
          },
          "ibs_mun_percentual_reducao_aliquota": {
            "type": "number",
            "description": "Tag gIBSMun/gRed/pRedAliq. Decimal[3.2-4]."
          },
          "ibs_mun_aliquota_efetiva": {
            "type": "number",
            "description": "Tag gIBSMun/gRed/pAliqEfet. Decimal[3.2-4]."
          },
          "ibs_mun_valor": {
            "type": "number",
            "description": "Tag gIBSMun/vIBSMun. Decimal[13.2]."
          },
          "cbs_aliquota": {
            "type": "number",
            "description": "Tag gCBS/pCBS. Decimal[3.2-4]."
          },
          "cbs_percentual_reducao_aliquota": {
            "type": "number",
            "description": "Tag gCBS/gRed/pRedAliq. Decimal[3.2-4]."
          },
          "cbs_aliquota_efetiva": {
            "type": "number",
            "description": "Tag gCBS/gRed/pAliqEfet. Decimal[3.2-4]."
          },
          "cbs_valor": {
            "type": "number",
            "description": "Tag gCBS/vCBS. Decimal[13.2]."
          },
          "ibs_uf_aliquota_governamental": {
            "type": "number",
            "description": "Tag gTribCompraGov/pAliqIBSUF. Decimal[3.2-4]."
          },
          "ibs_uf_valor_governamental": {
            "type": "number",
            "description": "Tag gTribCompraGov/vTribIBSUF. Decimal[13.2]."
          },
          "ibs_mun_aliquota_governamental": {
            "type": "number",
            "description": "Tag gTribCompraGov/pAliqIBSMun. Decimal[3.2-4]."
          },
          "ibs_mun_valor_governamental": {
            "type": "number",
            "description": "Tag gTribCompraGov/vTribIBSMun. Decimal[13.2]."
          },
          "cbs_aliquota_governamental": {
            "type": "number",
            "description": "Tag gTribCompraGov/pAliqCBS. Decimal[3.2-4]."
          },
          "cbs_valor_governamental": {
            "type": "number",
            "description": "Tag gTribCompraGov/vTribCBS. Decimal[13.2]."
          }
        }
      },
      "NfabiEventoApropriacaoCreditoRequest": {
        "title": "Apropriação de créditos individuais",
        "description": "Evento de Apropriação de Créditos Individuais (211310).",
        "type": "object",
        "required": [
          "tipo_evento",
          "adquirentes"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "enum": [
              "apropriacao_credito"
            ]
          },
          "adquirentes": {
            "type": "array",
            "minItems": 2,
            "maxItems": 99,
            "description": "Adquirentes (tag adquirente). Mínimo de 2 e máximo de 99.",
            "items": {
              "type": "object",
              "required": [
                "numero",
                "nome",
                "percentual_participacao"
              ],
              "properties": {
                "numero": {
                  "type": "integer",
                  "minimum": 1,
                  "maximum": 99,
                  "description": "Número sequencial do adquirente (atributo nAdquir)."
                },
                "cnpj": {
                  "type": "string",
                  "description": "CNPJ do adquirente. Informar CNPJ ou CPF."
                },
                "cpf": {
                  "type": "string",
                  "description": "CPF do adquirente. Informar CNPJ ou CPF."
                },
                "nome": {
                  "type": "string",
                  "description": "Nome do adquirente (tag xNome)."
                },
                "percentual_participacao": {
                  "type": "number",
                  "description": "Percentual de participação (tag pParticip). Decimal[3.4]."
                }
              }
            }
          }
        }
      },
      "NfabiEventoResponse": {
        "title": "Evento",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Resultado do evento",
            "enum": [
              "registrado",
              "erro_evento"
            ]
          },
          "tipo_evento": {
            "type": "string",
            "description": "Código do tipo de evento (tpEvento)",
            "enum": [
              "112310",
              "112320",
              "211310"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do XML do evento. Presente apenas quando o evento é registrado."
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro."
          }
        }
      }
    },
    "examples": {
      "NfabiEventoRegistradoResponse": {
        "value": {
          "status": "registrado",
          "tipo_evento": "112320",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a NF-e ABI",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202612/XMLs/26261212345678000123770010000000011012345674-nfabi-evento.xml"
        }
      },
      "NfabiEventoErroResponse": {
        "value": {
          "status": "erro_evento",
          "tipo_evento": "112320",
          "status_sefaz": "573",
          "mensagem_sefaz": "Rejeição: Duplicidade de evento"
        }
      }
    }
  }
}
```