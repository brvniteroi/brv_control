<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_cte_cte_os -->

---
updatedAt: 2026-07-08T16:55:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar

Apenas CT-es, CT-e OS e CT-e Simplificado com status "autorizado" podem ser cancelados. O cancelamento é definitivo e não pode ser desfeito.

Este endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status do CT-e/CT-e OS/CT-e Simplificado.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe/CTeOs",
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
      "name": "CTe/CTeOs",
      "description": "Operações relacionadas ao Conhecimento de Transporte Eletrônico (CT-e, CT-e OS e CT-e Simplificado)."
    }
  ],
  "paths": {
    "/cte/{referencia}": {
      "delete": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Cancelar",
        "description": "Apenas CT-es, CT-e OS e CT-e Simplificado com status \"autorizado\" podem ser cancelados. O cancelamento é definitivo e não pode ser desfeito.\n\nEste endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status do CT-e/CT-e OS/CT-e Simplificado.\n",
        "operationId": "cancelar_cte_cte_os",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência do CT-e",
            "schema": {
              "type": "string",
              "example": 123456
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
                "justificativa": "Cancelamento por erro de emissão."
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
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/CancelamentoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/ErroCancelamentoResponse"
                    }
                  ]
                },
                "examples": {
                  "Cancelado": {
                    "$ref": "#/components/examples/CancelamentoResponse"
                  },
                  "Erro cancelamento": {
                    "$ref": "#/components/examples/ErroCancelamentoResponse"
                  }
                }
              }
            }
          },
          "400": {
            "$ref": "#/components/responses/CteNaoAutorizado"
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CteNaoEncontrado"
          },
          "415": {
            "description": "O tipo de mídia especificado no cabeçalho Content-Type da requisição não é suportado pelo servidor.",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "formato_invalido",
                  "mensagem": "Recebida requisição vazia quando eram esperados dados."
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
      "CteNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "CT-e não encontrado."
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
      },
      "CteNaoAutorizado": {
        "description": "Requisição inválida",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_autorizado",
              "mensagem": "CT-e não autorizado."
            }
          }
        }
      }
    },
    "schemas": {
      "CancelamentoResponse": {
        "title": "Cancelado",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML do CTe/CTeOS"
          }
        }
      },
      "ErroCancelamentoResponse": {
        "title": "Erro Cancelamento",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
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
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros.",
            "items": {
              "type": "object",
              "properties": {
                "numero_correcao": {
                  "type": "integer",
                  "description": "Número da correção com erro."
                },
                "erros": {
                  "type": "array",
                  "description": "Lista de mensagens de erro associadas à correção.",
                  "items": {
                    "type": "string"
                  }
                }
              }
            }
          }
        }
      }
    },
    "examples": {
      "CancelamentoResponse": {
        "value": {
          "status": "cancelado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a CT-e",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277-cte.xml"
        }
      },
      "ErroCancelamentoResponse": {
        "value": {
          "status": "erro_cancelamento",
          "status_sefaz": "220",
          "mensagem_sefaz": "Rejeicao: CT-e autorizada ha mais de 7 dias"
        }
      }
    }
  }
}
```