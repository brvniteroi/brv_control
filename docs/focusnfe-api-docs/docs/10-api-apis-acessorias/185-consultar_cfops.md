<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cfops -->

---
updatedAt: 2026-10-22T19:48:13.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Esta operação permite consultar códigos CFOP utilizando diversos critérios de pesquisa. Você pode pesquisar por:

* **codigo**: Pesquise pela parte inicial do código CFOP
* **descricao**: Pesquisa por parte da descrição do código CFOP

A API devolve apenas 50 registros por vez. Para buscar os demais registros, utilize o parâmetro **offset**. O cabeçalho HTTP *X-Total-Count* representa o número total de ocorrências da pesquisa.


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
    "/cfops": {
      "get": {
        "tags": [
          "CFOP"
        ],
        "summary": "Consultar",
        "description": "Esta operação permite consultar códigos CFOP utilizando diversos critérios de pesquisa. Você pode pesquisar por:\n\n* **codigo**: Pesquise pela parte inicial do código CFOP\n* **descricao**: Pesquisa por parte da descrição do código CFOP\n\nA API devolve apenas 50 registros por vez. Para buscar os demais registros, utilize o parâmetro **offset**. O cabeçalho HTTP *X-Total-Count* representa o número total de ocorrências da pesquisa.\n",
        "operationId": "consultar_cfops",
        "parameters": [
          {
            "name": "codigo",
            "in": "query",
            "description": "Pesquise pela parte inicial do código CFOP",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{1,4}$"
            },
            "example": "2"
          },
          {
            "name": "descricao",
            "in": "query",
            "description": "Pesquisa por parte da descrição do código CFOP",
            "schema": {
              "type": "string"
            },
            "example": "venda"
          },
          {
            "name": "offset",
            "in": "query",
            "description": "Número de registros a serem ignorados para paginação (máximo 50 registros por página)",
            "schema": {
              "type": "integer",
              "minimum": 0,
              "default": 0
            },
            "example": 50
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "headers": {
              "X-Total-Count": {
                "description": "Número total de ocorrências da pesquisa",
                "schema": {
                  "type": "integer",
                  "example": 123
                }
              }
            },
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
                    "codigo": "2151",
                    "descricao": "2151 - Transferência p/ industrialização ou produção rural"
                  },
                  {
                    "codigo": "2152",
                    "descricao": "2152 - Transferência p/ comercialização"
                  },
                  {
                    "codigo": "2153",
                    "descricao": "2153 - Transferência de energia elétrica p/ distribuição"
                  }
                ]
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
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
      }
    }
  }
}
```