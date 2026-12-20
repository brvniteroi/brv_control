<!-- Fonte: https://doc.focusnfe.com.br/reference/enviar_nfce_email -->

---
updatedAt: 2026-10-22T19:49:01.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Enviar NFC-e por email

Envia uma cópia da NFC-e por email para os destinatários informados. Limitado a 10 emails por requisição. Os emails são enviados em segundo plano.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFCe",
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
      "name": "NFCe",
      "description": "Operações relacionadas a Notas Fiscais de Consumidor Eletrônicas (NFC-e)"
    }
  ],
  "paths": {
    "/nfce/{referencia}/email": {
      "post": {
        "tags": [
          "NFCe"
        ],
        "summary": "Enviar NFC-e por email",
        "description": "Envia uma cópia da NFC-e por email para os destinatários informados. Limitado a 10 emails por requisição. Os emails são enviados em segundo plano.\n",
        "operationId": "enviar_nfce_email",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFC-e",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/EmailRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Emails agendados para envio",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "mensagem": {
                      "type": "string",
                      "example": "Os emails serão enviados em breve."
                    }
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
                  "Emails não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"emails\" não informado"
                    }
                  },
                  "NFC-e não autorizada": {
                    "value": {
                      "codigo": "nfe_nao_autorizada",
                      "mensagem": "Nota fiscal não autorizada"
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "$ref": "#/components/responses/PermissaoNegada"
          },
          "404": {
            "$ref": "#/components/responses/NotFound"
          },
          "415": {
            "$ref": "#/components/responses/InvalidMediaType"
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
      "InvalidMediaType": {
        "description": "O tipo de mídia especificado no cabeçalho Content-Type da requisição não é suportado pelo servidor.",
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
      "NotFound": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nfce_nao_encontrada",
              "mensagem": "NFC-e não encontrada."
            }
          }
        }
      },
      "PermissaoNegada": {
        "description": "Ação não permitida",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "permissao_negada",
              "mensagem": "CNPJ do emitente não autorizado."
            }
          }
        }
      }
    },
    "schemas": {
      "ErrorResponse": {
        "title": "Resposta de erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva"
          },
          "erros": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "mensagem": {
                  "type": "string"
                },
                "campo": {
                  "type": "string"
                }
              }
            }
          }
        }
      },
      "EmailRequest": {
        "title": "Requisição de envio de email",
        "type": "object",
        "required": [
          "emails"
        ],
        "properties": {
          "emails": {
            "type": "array",
            "description": "Lista de emails (máximo 10)",
            "maxItems": 10,
            "items": {
              "type": "string",
              "format": "email"
            },
            "example": [
              "alguem@example.org"
            ]
          }
        }
      }
    }
  }
}
```