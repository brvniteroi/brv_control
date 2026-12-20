<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_dce -->

---
updatedAt: 2026-05-18T12:22:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar

Apenas DCe com status "autorizado" podem ser canceladas. O cancelamento é definitivo e não pode ser desfeito.

Este endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status da DCe.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "DCe",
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
      "name": "DCe",
      "description": "Operações relacionadas à Declaração de Conteúdo Eletrônica (DCe), modelo 99, utilizada para acompanhar o transporte de mercadorias por não contribuintes do ICMS."
    }
  ],
  "paths": {
    "/dce/{referencia}": {
      "delete": {
        "tags": [
          "DCe"
        ],
        "summary": "Cancelar",
        "description": "Apenas DCe com status \"autorizado\" podem ser canceladas. O cancelamento é definitivo e não pode ser desfeito.\n\nEste endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status da DCe.\n",
        "operationId": "cancelar_dce",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da DCe",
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
                "justificativa": "Cancelamento por erro nos dados da declaração."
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
                  "$ref": "#/components/schemas/DceCancelamentoResponse"
                },
                "examples": {
                  "cancelada": {
                    "$ref": "#/components/examples/DceCancelamentoSucessoResponse"
                  },
                  "erro_cancelamento": {
                    "$ref": "#/components/examples/DceCancelamentoErroResponse"
                  }
                }
              }
            }
          },
          "400": {
            "$ref": "#/components/responses/DceNaoAutorizada"
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/DceNaoEncontrada"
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
      "DceNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "DCe não encontrada."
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
      "DceNaoAutorizada": {
        "description": "Requisição inválida",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_autorizada",
              "mensagem": "DCe não autorizada."
            }
          }
        }
      }
    },
    "schemas": {
      "DceCancelamentoResponse": {
        "title": "Cancelada",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status da DCe"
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
            "description": "URL para download do XML da DCe"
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
      "DceCancelamentoSucessoResponse": {
        "value": {
          "status": "cancelado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a DCe",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dce.xml"
        }
      },
      "DceCancelamentoErroResponse": {
        "value": {
          "status": "erro_cancelamento",
          "status_sefaz": "220",
          "mensagem_sefaz": "Rejeição: DCe autorizada há mais de 168 horas"
        }
      }
    }
  }
}
```