<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_ciot -->

---
updatedAt: 2026-12-16T15:45:46.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar

Cancela um CIOT autorizado. O cancelamento é definitivo e não pode ser desfeito.

Pelas regras da ANTT, o cancelamento só é aceito até 24 horas após a data de início da viagem.

O retorno é **síncrono**. Uma rejeição da ANTT responde HTTP 200 com status `erro_cancelamento` e mantém o CIOT autorizado. Se a ANTT não responder, a API responde HTTP 422 com código `-1`; nesse caso, envie o cancelamento novamente.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CIOT",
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
      "name": "CIOT",
      "description": "Operações relacionadas ao CIOT (Código Identificador da Operação de Transporte), declarado à ANTT no Pagamento Eletrônico de Frete (PEF)."
    }
  ],
  "paths": {
    "/ciot/{referencia}": {
      "delete": {
        "tags": [
          "CIOT"
        ],
        "summary": "Cancelar",
        "description": "Cancela um CIOT autorizado. O cancelamento é definitivo e não pode ser desfeito.\n\nPelas regras da ANTT, o cancelamento só é aceito até 24 horas após a data de início da viagem.\n\nO retorno é **síncrono**. Uma rejeição da ANTT responde HTTP 200 com status `erro_cancelamento` e mantém o CIOT autorizado. Se a ANTT não responder, a API responde HTTP 422 com código `-1`; nesse caso, envie o cancelamento novamente.\n",
        "operationId": "cancelar_ciot",
        "parameters": [
          {
            "$ref": "#/components/parameters/Referencia"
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
                    "description": "Motivo do cancelamento (de 15 a 500 caracteres).",
                    "minLength": 15,
                    "maxLength": 500
                  }
                }
              },
              "example": {
                "justificativa": "Operação de transporte não realizada."
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Cancelamento processado pela ANTT",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/CiotCancelamentoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/CiotErroCancelamentoResponse"
                    }
                  ]
                },
                "examples": {
                  "Cancelado": {
                    "$ref": "#/components/examples/CiotCancelamentoSucessoResponse"
                  },
                  "Erro cancelamento": {
                    "$ref": "#/components/examples/CiotCancelamentoErroResponse"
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
                  "Justificativa inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"justificativa\" deve ter entre 15 e 500 caracteres"
                    }
                  },
                  "Empresa não habilitada": {
                    "value": {
                      "codigo": "empresa_nao_habilitada",
                      "mensagem": "Empresa ainda não habilitada para CIOT neste ambiente, por favor contate o suporte técnico."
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
            "$ref": "#/components/responses/CiotNaoEncontrado"
          },
          "409": {
            "description": "Já existe uma operação em processamento para a referência",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Operação em processamento": {
                    "$ref": "#/components/examples/CiotEmProcessamento"
                  }
                }
              }
            }
          },
          "415": {
            "$ref": "#/components/responses/FormatoInvalido"
          },
          "422": {
            "description": "Cancelamento não permitido ou sem resposta da ANTT",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "CIOT já cancelado": {
                    "value": {
                      "codigo": "already_processed",
                      "mensagem": "O CIOT já foi cancelado"
                    }
                  },
                  "CIOT não autorizado": {
                    "value": {
                      "codigo": "object_not_found",
                      "mensagem": "O CIOT não foi autorizado"
                    }
                  },
                  "Erro de conexão com a ANTT": {
                    "value": {
                      "codigo": "-1",
                      "mensagem": "Ocorreu um erro na conexão com a ANTT. Por favor tente novamente mais tarde ou contacte o suporte técnico."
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
    "parameters": {
      "Referencia": {
        "name": "referencia",
        "in": "path",
        "required": true,
        "description": "Referência do CIOT",
        "schema": {
          "type": "string",
          "example": "12345"
        }
      }
    },
    "responses": {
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
      },
      "CiotNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "CIOT não encontrado"
            }
          }
        }
      },
      "FormatoInvalido": {
        "description": "O corpo da requisição está vazio ou não é um JSON válido.",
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
      }
    },
    "schemas": {
      "CiotCancelamentoResponse": {
        "title": "Cancelado",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "status": {
            "type": "string",
            "description": "Situação do cancelamento",
            "enum": [
              "cancelado"
            ]
          },
          "status_antt": {
            "type": "string",
            "description": "Código de retorno da ANTT"
          },
          "mensagem_antt": {
            "type": "string",
            "description": "Mensagem de retorno da ANTT, como devolvida por ela"
          },
          "protocolo": {
            "type": "string",
            "description": "Protocolo do cancelamento na ANTT"
          },
          "data_cancelamento": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora do cancelamento"
          }
        }
      },
      "CiotErroCancelamentoResponse": {
        "title": "Erro cancelamento",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "status": {
            "type": "string",
            "description": "Situação do cancelamento",
            "enum": [
              "erro_cancelamento"
            ]
          },
          "status_antt": {
            "type": "string",
            "description": "Código de retorno da ANTT. Pode conter mais de um código, separados por vírgula."
          },
          "mensagem_erros_antt": {
            "type": "array",
            "description": "Mensagens de rejeição da ANTT",
            "items": {
              "type": "string"
            }
          },
          "protocolo": {
            "type": "string",
            "description": "Protocolo da rejeição na ANTT"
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
      "CiotCancelamentoSucessoResponse": {
        "value": {
          "status": "cancelado",
          "status_antt": "110",
          "mensagem_antt": "Dados inseridos com sucesso!",
          "protocolo": "C00000000000001",
          "data_cancelamento": "2026-12-07T16:18:56-03:00"
        }
      },
      "CiotCancelamentoErroResponse": {
        "value": {
          "status": "erro_cancelamento",
          "status_antt": "221",
          "mensagem_erros_antt": [
            "Rejeição: O prazo para cancelamento da operação de transporte foi excedido."
          ],
          "protocolo": "E00000000000002"
        }
      },
      "CiotEmProcessamento": {
        "value": {
          "codigo": "ciot_em_processamento",
          "mensagem": "Já existe uma operação de CIOT em processamento para a referência 12345. Consulte a situação mais tarde."
        }
      }
    }
  }
}
```