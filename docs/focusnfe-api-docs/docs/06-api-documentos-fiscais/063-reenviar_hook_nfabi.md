<!-- Fonte: https://doc.focusnfe.com.br/reference/reenviar_hook_nfabi -->

---
updatedAt: 2026-11-10T14:14:14.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Solicitar reenvio de notificação

Para efeitos de teste ou para recuperar notificações perdidas é possível solicitar à API o reenvio desta notificação para todos os gatilhos cadastrados.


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
    "/nfabi/{referencia}/hook": {
      "post": {
        "tags": [
          "NFe ABI"
        ],
        "summary": "Solicitar reenvio de notificação",
        "description": "Para efeitos de teste ou para recuperar notificações perdidas é possível solicitar à API o reenvio desta notificação para todos os gatilhos cadastrados.\n",
        "operationId": "reenviar_hook_nfabi",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFe ABI",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Lista de gatilhos acionados",
            "content": {
              "application/json": {
                "schema": {
                  "type": "array",
                  "items": {
                    "$ref": "#/components/schemas/Hook"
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
      },
      "Hook": {
        "title": "Gatilho",
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "url": {
            "type": "string",
            "format": "uri"
          },
          "authorization": {
            "type": "string",
            "nullable": true
          },
          "authorization_header": {
            "type": "string",
            "nullable": true
          },
          "event": {
            "type": "string",
            "description": "Evento monitorado",
            "enum": [
              "nfabi"
            ]
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ vinculado ao gatilho"
          },
          "cpf": {
            "type": "string",
            "description": "CPF vinculado ao gatilho"
          }
        },
        "example": {
          "id": "Vj5rmkBq",
          "url": "http://minha.url/nfabi",
          "authorization": null,
          "authorization_header": null,
          "event": "nfabi",
          "cnpj": "12345678000123"
        }
      }
    }
  }
}
```