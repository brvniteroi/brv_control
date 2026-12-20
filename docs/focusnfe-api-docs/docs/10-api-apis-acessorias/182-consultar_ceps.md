<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_ceps -->

---
updatedAt: 2026-08-19T18:16:09.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Esta operação permite consultar CEPs utilizando os seguintes critérios de pesquisa:

* **codigo_ibge**: Pesquisa pelo CEP referente a uma localidade, conforme o código IBGE do município
* **uf**: Pesquisa utilizando os dois caracteres referentes à Unidade da Federação. Ex: 'PR'.
* **logradouro**: Pesquisa pelo logradouro completo ou por parte dele. Mínimo de 3 caracteres.
* **localidade**: Pesquisa pelo nome completo da localidade ou por parte dele.

É necessário informar ao menos dois parâmetros para consulta. No caso especial de municípios que possuem um único CEP (não dividido em logradouros), é possível realizar a consulta informando apenas o parâmetro **codigo_ibge**.

A API devolve apenas 50 registros por vez. Para buscar os demais registros, utilize o parâmetro **offset**. O cabeçalho HTTP *X-Total-Count* representa o número total de ocorrências da pesquisa.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CEPs",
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
      "name": "CEPs",
      "description": "Operações relacionadas à consulta de CEPs (Código de Endereçamento Postal)"
    }
  ],
  "paths": {
    "/ceps": {
      "get": {
        "tags": [
          "CEPs"
        ],
        "summary": "Consultar",
        "description": "Esta operação permite consultar CEPs utilizando os seguintes critérios de pesquisa:\n\n* **codigo_ibge**: Pesquisa pelo CEP referente a uma localidade, conforme o código IBGE do município\n* **uf**: Pesquisa utilizando os dois caracteres referentes à Unidade da Federação. Ex: 'PR'.\n* **logradouro**: Pesquisa pelo logradouro completo ou por parte dele. Mínimo de 3 caracteres.\n* **localidade**: Pesquisa pelo nome completo da localidade ou por parte dele.\n\nÉ necessário informar ao menos dois parâmetros para consulta. No caso especial de municípios que possuem um único CEP (não dividido em logradouros), é possível realizar a consulta informando apenas o parâmetro **codigo_ibge**.\n\nA API devolve apenas 50 registros por vez. Para buscar os demais registros, utilize o parâmetro **offset**. O cabeçalho HTTP *X-Total-Count* representa o número total de ocorrências da pesquisa.\n",
        "operationId": "consultar_ceps",
        "parameters": [
          {
            "name": "codigo_ibge",
            "in": "query",
            "description": "Código IBGE (7 dígitos) do município",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{7}$"
            },
            "example": "1200401"
          },
          {
            "name": "uf",
            "in": "query",
            "description": "Sigla da Unidade da Federação (UF)",
            "schema": {
              "type": "string",
              "minLength": 2,
              "maxLength": 2
            },
            "example": "AC"
          },
          {
            "name": "logradouro",
            "in": "query",
            "description": "Logradouro completo ou parte dele (mínimo 3 caracteres)",
            "schema": {
              "type": "string",
              "minLength": 3
            },
            "example": "colinas"
          },
          {
            "name": "localidade",
            "in": "query",
            "description": "Nome da localidade (município, distrito ou povoado) completo ou parte",
            "schema": {
              "type": "string"
            },
            "example": "Rio Branco"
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
                    "$ref": "#/components/schemas/CEPResponse"
                  }
                },
                "examples": {
                  "Consulta por UF e logradouro": {
                    "value": [
                      {
                        "cep": "81590549",
                        "tipo": "logradouro",
                        "nome": "",
                        "uf": "PR",
                        "nome_localidade": "Curitiba",
                        "codigo_ibge": "4106902",
                        "tipo_logradouro": "Rua",
                        "nome_logradouro": "Luciana Biscaia Ribeiro",
                        "bairro": "Uberaba",
                        "descricao": "Rua Luciana Biscaia Ribeiro, Uberaba, Curitiba, PR"
                      },
                      {
                        "cep": "87303260",
                        "tipo": "logradouro",
                        "nome": "",
                        "uf": "PR",
                        "nome_localidade": "Campo Mourão",
                        "codigo_ibge": "4104303",
                        "tipo_logradouro": "Rua",
                        "nome_logradouro": "José Ribeiro Filho",
                        "bairro": "Jardim Ana Elisa",
                        "descricao": "Rua José Ribeiro Filho, Jardim Ana Elisa, Campo Mourão, PR"
                      }
                    ]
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
                "example": {
                  "codigo": "requisicao_invalida",
                  "mensagem": "Parâmetros insuficientes para a busca"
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
      "CEPResponse": {
        "title": "CEP",
        "type": "object",
        "properties": {
          "cep": {
            "type": "string",
            "description": "Código CEP (8 dígitos, apenas números)",
            "example": "69909032"
          },
          "tipo": {
            "type": "string",
            "description": "Tipo do CEP",
            "enum": [
              "localidade",
              "logradouro",
              "unidade_operacional",
              "grande_usuario"
            ],
            "example": "logradouro"
          },
          "nome": {
            "type": "string",
            "description": "Nome do estabelecimento (para CEPs do tipo unidade_operacional ou grande_usuario)",
            "example": ""
          },
          "uf": {
            "type": "string",
            "minLength": 2,
            "maxLength": 2,
            "description": "Sigla da Unidade da Federação",
            "example": "AC"
          },
          "nome_localidade": {
            "type": "string",
            "description": "Nome da localidade (município, distrito ou povoado)",
            "example": "Rio Branco"
          },
          "codigo_ibge": {
            "type": "string",
            "description": "Código IBGE do município (7 dígitos)",
            "example": "1200401"
          },
          "tipo_logradouro": {
            "type": "string",
            "description": "Tipo do logradouro (por exemplo, Rua, Avenida)",
            "example": "Rua"
          },
          "nome_logradouro": {
            "type": "string",
            "description": "Nome do logradouro",
            "example": "Colinas"
          },
          "bairro": {
            "type": "string",
            "description": "Nome do bairro onde inicia o CEP retornado",
            "example": "Rosa Linda"
          },
          "descricao": {
            "type": "string",
            "description": "Descrição amigável do endereço",
            "example": "Rua Colinas, Rio Branco, AC"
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