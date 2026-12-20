<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_item_lista_servico_municipio -->

---
updatedAt: 2026-06-10T12:42:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar item da lista de serviço por código

Retorna um item da lista de serviço pelo código no município.

# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Municípios",
    "description": "API de consulta à base de municípios do IBGE utilizada pela Focus NFe. Permite localizar municípios por nome ou UF, obter o código IBGE, verificar integração e regras de NFSe (provedor, obrigatoriedade de CNAE, item da lista de serviço, código tributário municipal, etc.) e consultar itens da lista de serviço e códigos tributários vinculados a um município.\n\nNovos campos podem ser adicionados à API sem aviso prévio; clientes devem tolerar propriedades desconhecidas.\n",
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
      "name": "Municípios",
      "description": "Consulta de municípios IBGE, regras de NFSe e tabelas auxiliares por município"
    }
  ],
  "paths": {
    "/municipios/{codigo_municipio}/itens_lista_servico/{codigo}": {
      "get": {
        "tags": [
          "Municípios"
        ],
        "summary": "Consultar item da lista de serviço por código",
        "description": "Retorna um item da lista de serviço pelo código no município.",
        "operationId": "consultar_item_lista_servico_municipio",
        "parameters": [
          {
            "$ref": "#/components/parameters/CodigoMunicipio"
          },
          {
            "name": "codigo",
            "in": "path",
            "required": true,
            "description": "Código do item na lista de serviço (ex. 1.06)",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ItemListaServico"
                },
                "example": {
                  "codigo": "1.06",
                  "descricao": "Assessoria e consultoria em informática.",
                  "tax_rate": null
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "description": "Recurso não encontrado",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Municipio não encontrado": {
                    "value": {
                      "codigo": "nao_encontrado",
                      "mensagem": "Município não encontrado"
                    }
                  },
                  "Item lista de serviço não encontrado": {
                    "value": {
                      "codigo": "nao_encontrado",
                      "mensagem": "Item lista serviço não encontrado"
                    }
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
    "parameters": {
      "CodigoMunicipio": {
        "name": "codigo_municipio",
        "in": "path",
        "required": true,
        "description": "Código IBGE do município (7 dígitos)",
        "schema": {
          "type": "string",
          "pattern": "^[0-9]{7}$"
        },
        "example": "4307807"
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
      },
      "ItemListaServico": {
        "title": "Item da lista de serviço",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do item na lista de serviço"
          },
          "descricao": {
            "type": "string",
            "description": "Descrição do item"
          },
          "tax_rate": {
            "type": "string",
            "nullable": true,
            "description": "Alíquota ou informação fiscal associada, quando aplicável"
          }
        }
      }
    }
  }
}
```