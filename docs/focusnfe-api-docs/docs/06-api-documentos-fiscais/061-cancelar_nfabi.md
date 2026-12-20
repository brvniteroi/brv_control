<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_nfabi -->

---
updatedAt: 2026-12-17T15:34:56.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar

Apenas NFe ABI com status "autorizado" podem ser canceladas. O cancelamento é definitivo e não pode ser desfeito.

Este endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status da NFe ABI.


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
    "/nfabi/{referencia}": {
      "delete": {
        "tags": [
          "NFe ABI"
        ],
        "summary": "Cancelar",
        "description": "Apenas NFe ABI com status \"autorizado\" podem ser canceladas. O cancelamento é definitivo e não pode ser desfeito.\n\nEste endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status da NFe ABI.\n",
        "operationId": "cancelar_nfabi",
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
                "type": "object",
                "required": [
                  "justificativa"
                ],
                "properties": {
                  "justificativa": {
                    "type": "string",
                    "description": "Justificativa para o cancelamento (mínimo 15 caracteres).",
                    "minLength": 15,
                    "maxLength": 255
                  }
                }
              },
              "example": {
                "justificativa": "Cancelamento por erro nos dados da alienação."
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
                  "$ref": "#/components/schemas/NfabiCancelamentoResponse"
                },
                "examples": {
                  "cancelada": {
                    "$ref": "#/components/examples/NfabiCancelamentoSucessoResponse"
                  },
                  "erro_cancelamento": {
                    "$ref": "#/components/examples/NfabiCancelamentoErroResponse"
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
                  "Não autorizada": {
                    "value": {
                      "codigo": "nao_autorizado",
                      "mensagem": "NF-e ABI não autorizada"
                    }
                  },
                  "Justificativa não informada": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"justificativa\" não informado"
                    }
                  },
                  "Justificativa inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"justificativa\" deve ter entre 15 e 255 caracteres"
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
            "description": "A NFe ABI não pode ser cancelada.",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Contingência não efetivada": {
                    "value": {
                      "codigo": "nfabi_nao_efetivada",
                      "mensagem": "NF-e ABI em processo de efetivação de contingência offline, cancelamento não permitido. Aguarde a efetivação."
                    }
                  },
                  "Já cancelada": {
                    "value": {
                      "codigo": "already_processed",
                      "mensagem": "A NF-e ABI já foi cancelada"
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
      "NfabiCancelamentoResponse": {
        "title": "Cancelamento",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Resultado do cancelamento",
            "enum": [
              "cancelado",
              "erro_cancelamento"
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
            "description": "URL para download do XML do evento de cancelamento. Presente apenas quando o cancelamento é registrado."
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
      "NfabiCancelamentoSucessoResponse": {
        "value": {
          "status": "cancelado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a NF-e ABI",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/XMLs/26261012345678000123770010000000011012345674-nfabi-evento.xml"
        }
      },
      "NfabiCancelamentoErroResponse": {
        "value": {
          "status": "erro_cancelamento",
          "status_sefaz": "501",
          "mensagem_sefaz": "Rejeição: Prazo de cancelamento superior ao previsto na Legislação"
        }
      }
    }
  }
}
```