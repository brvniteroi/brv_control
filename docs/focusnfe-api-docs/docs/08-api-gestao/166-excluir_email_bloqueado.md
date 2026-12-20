<!-- Fonte: https://doc.focusnfe.com.br/reference/excluir_email_bloqueado -->

---
updatedAt: 2026-04-08T19:36:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Solicitar exclusão

Solicita a exclusão de um email da lista de bloqueios. Nem todos os bloqueios podem ser removidos (por exemplo, reclamações de spam).


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Emails bloqueados",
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
      "name": "Emails Bloqueados",
      "description": "Operações relacionadas à consulta e exclusão de emails bloqueados"
    }
  ],
  "paths": {
    "/blocked_emails/{email}": {
      "delete": {
        "tags": [
          "Emails Bloqueados"
        ],
        "summary": "Solicitar exclusão",
        "description": "Solicita a exclusão de um email da lista de bloqueios. Nem todos os bloqueios podem ser removidos (por exemplo, reclamações de spam).\n",
        "operationId": "excluir_email_bloqueado",
        "parameters": [
          {
            "name": "email",
            "in": "path",
            "required": true,
            "description": "Endereço de email a excluir do bloqueio.",
            "schema": {
              "type": "string",
              "format": "email",
              "example": "test@example.com"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Bloqueio removido com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/BlockedEmail"
                },
                "example": {
                  "email": "test@example.com",
                  "block_type": "bounce",
                  "bounce_type": "transient",
                  "diagnostic_code": "smtp; 554 4.4.7 Message expired: unable to deliver in 1440 minutes.<421 4.4.0 Unable to lookup DNS for example.com>",
                  "blocked_at": "2020-04-16T12:24:29-03:00"
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/EmailNaoEncontrado"
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "requisicao_invalida",
                  "mensagem": "Email bloqueado por motivo de reclamação não pode ser excluído. Entre em contato com o suporte."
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
      "AccessDenied": {
        "description": "Não autorizado",
        "content": {
          "text/html": {
            "schema": {
              "type": "string"
            },
            "example": "HTTP Basic: Access denied"
          }
        }
      },
      "EmailNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "Email não encontrado na lista de bloqueios"
            }
          }
        }
      }
    },
    "schemas": {
      "BlockedEmail": {
        "title": "Email bloqueado",
        "type": "object",
        "properties": {
          "email": {
            "type": "string",
            "format": "email",
            "description": "Email bloqueado"
          },
          "block_type": {
            "type": "string",
            "description": "Tipo de bloqueio",
            "enum": [
              "bounce",
              "complaint"
            ]
          },
          "bounce_type": {
            "type": "string",
            "description": "Tipo do bounce, se block_type for \"bounce\"",
            "enum": [
              "transient",
              "permanent"
            ]
          },
          "diagnostic_code": {
            "type": "string",
            "description": "Mensagem do servidor de email do destinatário"
          },
          "blocked_at": {
            "type": "string",
            "format": "date-time",
            "description": "Data do bloqueio"
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva do erro"
          }
        }
      }
    }
  }
}
```