<!-- Fonte: https://doc.focusnfe.com.br/reference/reenviar_hook_mdfe -->

---
updatedAt: 2026-10-22T19:48:47.000Z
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
    "title": "MDFe",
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
      "name": "MDFe",
      "description": "Operações relacionadas ao Manifesto Eletrônico de Documentos Fiscais."
    }
  ],
  "paths": {
    "/mdfe/{referencia}/hook": {
      "post": {
        "tags": [
          "MDFe"
        ],
        "summary": "Solicitar reenvio de notificação",
        "description": "Para efeitos de teste ou para recuperar notificações perdidas é possível solicitar à API o reenvio desta notificação para todos os gatilhos cadastrados.\n",
        "operationId": "reenviar_hook_mdfe",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFCom",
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
    "schemas": {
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
              "mdfe"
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
          "url": "http://minha.url/nfe",
          "authorization": null,
          "authorization_header": null,
          "event": "mdfe",
          "cnpj": "12345678000123"
        }
      }
    }
  }
}
```