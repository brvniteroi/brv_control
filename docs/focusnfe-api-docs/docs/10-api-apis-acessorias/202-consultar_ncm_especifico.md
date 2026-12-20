<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_ncm_especifico -->

---
updatedAt: 2026-10-22T19:48:56.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar por código

Consulta um código NCM específico pelo código exato. Esta operação retorna apenas um resultado, caso o código seja encontrado.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NCM",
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
      "name": "NCM",
      "description": "Operações relacionadas a consulta de códigos NCM (Nomenclatura Comum do Mercosul)"
    }
  ],
  "paths": {
    "/ncms/{codigo}": {
      "get": {
        "tags": [
          "NCM"
        ],
        "summary": "Consultar por código",
        "description": "Consulta um código NCM específico pelo código exato. Esta operação retorna apenas um resultado, caso o código seja encontrado.\n",
        "operationId": "consultar_ncm_especifico",
        "parameters": [
          {
            "name": "codigo",
            "in": "path",
            "required": true,
            "description": "Código NCM exato (8 dígitos)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{8}$"
            },
            "example": "90049090"
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/NCMResponse"
                },
                "examples": {
                  "Código encontrado": {
                    "value": {
                      "codigo": "90049090",
                      "descricao_completa": "Óculos para correção, proteção ou outros fins, e artigos semelhantes. Outros Outros",
                      "capitulo": "90",
                      "posicao": "04",
                      "subposicao1": "9",
                      "subposicao2": "0",
                      "item1": "9",
                      "item2": "0"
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
            "$ref": "#/components/responses/NCMNaoEncontrado"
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
      "NCMNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "Código NCM não encontrado"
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
      "NCMResponse": {
        "title": "Código NCM",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código NCM completo (8 dígitos)",
            "pattern": "^[0-9]{8}$",
            "example": "90049090"
          },
          "descricao_completa": {
            "type": "string",
            "description": "Descrição completa do código NCM",
            "example": "Óculos para correção, proteção ou outros fins, e artigos semelhantes. Outros Outros"
          },
          "capitulo": {
            "type": "string",
            "description": "Capítulo do código NCM (2 dígitos)",
            "pattern": "^[0-9]{2}$",
            "example": "90"
          },
          "posicao": {
            "type": "string",
            "description": "Posição do código NCM (2 dígitos)",
            "pattern": "^[0-9]{2}$",
            "example": "04"
          },
          "subposicao1": {
            "type": "string",
            "description": "Subposição 1 do código NCM (1 dígito)",
            "pattern": "^[0-9]{1}$",
            "example": "9"
          },
          "subposicao2": {
            "type": "string",
            "description": "Subposição 2 do código NCM (1 dígito)",
            "pattern": "^[0-9]{1}$",
            "example": "0"
          },
          "item1": {
            "type": "string",
            "description": "Item 1 do código NCM (1 dígito)",
            "pattern": "^[0-9]{1}$",
            "example": "9"
          },
          "item2": {
            "type": "string",
            "description": "Item 2 do código NCM (1 dígito)",
            "pattern": "^[0-9]{1}$",
            "example": "0"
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