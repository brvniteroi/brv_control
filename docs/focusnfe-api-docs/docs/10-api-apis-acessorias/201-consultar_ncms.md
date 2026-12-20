<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_ncms -->

---
updatedAt: 2026-10-22T19:48:56.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Esta operação permite consultar códigos NCM utilizando diversos critérios de pesquisa. Você pode pesquisar por:

* **codigo**: Pesquise pela parte inicial do código NCM
* **descricao**: Pesquisa por parte da descrição do código NCM
* **capitulo**, **posicao**, **subposicao1**, **subposicao2**, **item1** e **item2**: Pesquisa exata informando qualquer uma das partes do código NCM

A API devolve apenas 50 registros por vez. Para buscar os demais registros, utilize o parâmetro **offset**. O cabeçalho HTTP *X-Total-Count* representa o número total de ocorrências da pesquisa.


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
    "/ncms": {
      "get": {
        "tags": [
          "NCM"
        ],
        "summary": "Consultar",
        "description": "Esta operação permite consultar códigos NCM utilizando diversos critérios de pesquisa. Você pode pesquisar por:\n\n* **codigo**: Pesquise pela parte inicial do código NCM\n* **descricao**: Pesquisa por parte da descrição do código NCM\n* **capitulo**, **posicao**, **subposicao1**, **subposicao2**, **item1** e **item2**: Pesquisa exata informando qualquer uma das partes do código NCM\n\nA API devolve apenas 50 registros por vez. Para buscar os demais registros, utilize o parâmetro **offset**. O cabeçalho HTTP *X-Total-Count* representa o número total de ocorrências da pesquisa.\n",
        "operationId": "consultar_ncms",
        "parameters": [
          {
            "name": "codigo",
            "in": "query",
            "description": "Pesquise pela parte inicial do código NCM",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{1,8}$"
            },
            "example": "9004"
          },
          {
            "name": "descricao",
            "in": "query",
            "description": "Pesquisa por parte da descrição do código NCM",
            "schema": {
              "type": "string"
            },
            "example": "óculos"
          },
          {
            "name": "capitulo",
            "in": "query",
            "description": "Pesquisa exata pelo capítulo do código NCM (2 dígitos)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{2}$"
            },
            "example": "90"
          },
          {
            "name": "posicao",
            "in": "query",
            "description": "Pesquisa exata pela posição do código NCM (2 dígitos)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{2}$"
            },
            "example": "04"
          },
          {
            "name": "subposicao1",
            "in": "query",
            "description": "Pesquisa exata pela subposição 1 do código NCM (1 dígito)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{1}$"
            },
            "example": "9"
          },
          {
            "name": "subposicao2",
            "in": "query",
            "description": "Pesquisa exata pela subposição 2 do código NCM (1 dígito)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{1}$"
            },
            "example": "0"
          },
          {
            "name": "item1",
            "in": "query",
            "description": "Pesquisa exata pelo item 1 do código NCM (1 dígito)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{1}$"
            },
            "example": "9"
          },
          {
            "name": "item2",
            "in": "query",
            "description": "Pesquisa exata pelo item 2 do código NCM (1 dígito)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{1}$"
            },
            "example": "0"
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
                    "$ref": "#/components/schemas/NCMResponse"
                  }
                },
                "examples": {
                  "Consulta por capítulo": {
                    "summary": "Consulta por capítulo 90",
                    "value": [
                      {
                        "codigo": "90049090",
                        "descricao_completa": "Óculos para correção, proteção ou outros fins, e artigos semelhantes. Outros Outros",
                        "capitulo": "90",
                        "posicao": "04",
                        "subposicao1": "9",
                        "subposicao2": "0",
                        "item1": "9",
                        "item2": "0"
                      },
                      {
                        "codigo": "90051000",
                        "descricao_completa": "Binóculos, lunetas, incluindo as astronômicas, telescópios ópticos, e suas armações, outros instrumentos de astronomia e suas armações, exceto os aparelhos de radioastronomia. Binóculos",
                        "capitulo": "90",
                        "posicao": "05",
                        "subposicao1": "1",
                        "subposicao2": "0",
                        "item1": "0",
                        "item2": "0"
                      }
                    ]
                  },
                  "Consulta por código": {
                    "summary": "Consulta por código iniciado em 9004",
                    "value": [
                      {
                        "codigo": "90049090",
                        "descricao_completa": "Óculos para correção, proteção ou outros fins, e artigos semelhantes. Outros Outros",
                        "capitulo": "90",
                        "posicao": "04",
                        "subposicao1": "9",
                        "subposicao2": "0",
                        "item1": "9",
                        "item2": "0"
                      }
                    ]
                  },
                  "Consulta por descrição": {
                    "summary": "Consulta por descrição contendo \"óculos\"",
                    "value": [
                      {
                        "codigo": "90049090",
                        "descricao_completa": "Óculos para correção, proteção ou outros fins, e artigos semelhantes. Outros Outros",
                        "capitulo": "90",
                        "posicao": "04",
                        "subposicao1": "9",
                        "subposicao2": "0",
                        "item1": "9",
                        "item2": "0"
                      }
                    ]
                  }
                }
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
      }
    }
  }
}
```