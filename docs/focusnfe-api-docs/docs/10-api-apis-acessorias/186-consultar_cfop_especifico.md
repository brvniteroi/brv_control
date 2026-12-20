<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cfop_especifico -->

---
updatedAt: 2026-10-22T19:48:13.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar por código

Consulta um código CFOP específico pelo código exato. Esta operação retorna apenas um resultado, caso o código seja encontrado.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CFOP",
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
      "name": "CFOP",
      "description": "Operações relacionadas a consulta de códigos CFOP (Código Fiscal de Operações e Prestações)"
    }
  ],
  "paths": {
    "/cfops/{codigo}": {
      "get": {
        "tags": [
          "CFOP"
        ],
        "summary": "Consultar por código",
        "description": "Consulta um código CFOP específico pelo código exato. Esta operação retorna apenas um resultado, caso o código seja encontrado.\n",
        "operationId": "consultar_cfop_especifico",
        "parameters": [
          {
            "name": "codigo",
            "in": "path",
            "required": true,
            "description": "Código CFOP exato (4 dígitos)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{4}$"
            },
            "example": "5101"
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "type": "array",
                  "items": {
                    "$ref": "#/components/schemas/CFOPResponse"
                  }
                },
                "example": [
                  {
                    "codigo": "5101",
                    "descricao": "5101 - Venda de produção do estabelecimento"
                  }
                ]
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CFOPNaoEncontrado"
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
      "CFOPNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "Código CFOP não encontrado"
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
      "CFOPResponse": {
        "title": "Código CFOP",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código CFOP completo (4 dígitos)",
            "pattern": "^[0-9]{4}$",
            "example": "5101"
          },
          "descricao": {
            "type": "string",
            "description": "Descrição do código CFOP",
            "example": "5101 - Venda de produção do estabelecimento"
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
          },
          "correcao": {
            "type": "string",
            "description": "Correção do erro"
          }
        }
      }
    }
  }
}
```