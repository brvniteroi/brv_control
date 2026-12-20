<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cep_por_codigo -->

---
updatedAt: 2026-08-19T18:16:09.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar por número

Consulta um CEP específico pelo código exato (8 dígitos, apenas números).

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
    "/ceps/{cep}": {
      "get": {
        "tags": [
          "CEPs"
        ],
        "summary": "Consultar por número",
        "description": "Consulta um CEP específico pelo código exato (8 dígitos, apenas números).",
        "operationId": "consultar_cep_por_codigo",
        "parameters": [
          {
            "name": "cep",
            "in": "path",
            "required": true,
            "description": "Código CEP exato (8 dígitos)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{8}$"
            },
            "example": "69909032"
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/CEPResponse"
                },
                "example": {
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
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CEPNaoEncontrado"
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
      "CEPNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "CEP não encontrado"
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