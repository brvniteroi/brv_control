<!-- Fonte: https://doc.focusnfe.com.br/reference/listar_municipios -->

---
updatedAt: 2026-06-10T12:42:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Listar ou filtrar municípios

Retorna municípios conforme filtros.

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
    "/municipios": {
      "get": {
        "tags": [
          "Municípios"
        ],
        "summary": "Listar ou filtrar municípios",
        "description": "Retorna municípios conforme filtros.",
        "operationId": "listar_municipios",
        "parameters": [
          {
            "name": "sigla_uf",
            "in": "query",
            "description": "Sigla da UF (ex. PR)",
            "schema": {
              "type": "string",
              "minLength": 2,
              "maxLength": 2
            },
            "example": "PR"
          },
          {
            "name": "nome_municipio",
            "in": "query",
            "description": "Nome exato do município (retorna em geral um registro)",
            "schema": {
              "type": "string"
            },
            "example": "Curitiba"
          },
          {
            "name": "nome",
            "in": "query",
            "description": "Parte do nome do município (busca parcial)",
            "schema": {
              "type": "string"
            },
            "example": "Curitiba"
          },
          {
            "name": "status_nfse",
            "in": "query",
            "description": "Status da emissão de NFSe no município",
            "schema": {
              "$ref": "#/components/schemas/StatusNfseMunicipio"
            }
          },
          {
            "$ref": "#/components/parameters/OffsetPaginacao"
          },
          {
            "name": "limit",
            "in": "query",
            "description": "Quantidade máxima de municípios por página (padrão **50**). Use com **offset** para paginar.\n",
            "schema": {
              "type": "integer",
              "default": 50
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "headers": {
              "X-Total-Count": {
                "description": "Número total de ocorrências da pesquisa (todas as páginas)",
                "schema": {
                  "type": "integer",
                  "minimum": 0
                }
              }
            },
            "content": {
              "application/json": {
                "schema": {
                  "type": "array",
                  "items": {
                    "$ref": "#/components/schemas/Municipio"
                  }
                },
                "examples": {
                  "Exemplo": {
                    "value": [
                      {
                        "codigo_municipio": "4204806",
                        "nome_municipio": "Curitibanos",
                        "sigla_uf": "SC",
                        "nome_uf": "Santa Catarina",
                        "nfse_habilitada": false,
                        "status_nfse": "nao_implementado"
                      },
                      {
                        "codigo_municipio": "4106902",
                        "nome_municipio": "Curitiba",
                        "sigla_uf": "PR",
                        "nome_uf": "Paraná",
                        "nfse_habilitada": true,
                        "requer_certificado_nfse": true,
                        "possui_ambiente_homologacao_nfse": true,
                        "possui_cancelamento_nfse": true,
                        "provedor_nfse": "Tecnos",
                        "endereco_obrigatorio_nfse": null,
                        "cpf_cnpj_obrigatorio_nfse": null,
                        "codigo_cnae_obrigatorio_nfse": true,
                        "item_lista_servico_obrigatorio_nfse": false,
                        "codigo_tributario_municipio_obrigatorio_nfse": false,
                        "status_nfse": "ativo",
                        "data_previsao_reimplementacao_nfse": null,
                        "ultima_emissao_nfse": "2025-10-01T00:00:00Z"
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
    "parameters": {
      "OffsetPaginacao": {
        "name": "offset",
        "in": "query",
        "description": "Deslocamento para paginação. A API retorna até 100 registros por requisição (0 = primeiros 100, 100 = registros 101–200, etc.).\n",
        "schema": {
          "type": "integer",
          "minimum": 0,
          "default": 0
        }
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
      "StatusNfseMunicipio": {
        "type": "string",
        "description": "Status operacional da NFSe no município",
        "enum": [
          "ativo",
          "fora_do_ar",
          "pausado",
          "em_implementacao",
          "em_reimplementacao",
          "inativo",
          "nao_implementado"
        ]
      },
      "Municipio": {
        "title": "Município",
        "type": "object",
        "description": "Município conforme base IBGE e metadados de NFSe na Focus NFe",
        "properties": {
          "codigo_municipio": {
            "type": "string",
            "description": "Código do município (IBGE)"
          },
          "nome_municipio": {
            "type": "string",
            "description": "Nome oficial do município (IBGE)"
          },
          "sigla_uf": {
            "type": "string",
            "description": "Sigla da UF"
          },
          "nome_uf": {
            "type": "string",
            "description": "Nome completo do estado"
          },
          "nfse_habilitada": {
            "type": "boolean",
            "description": "Indica se a NFSe está implementada para o município"
          },
          "requer_certificado_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Se exige certificado digital para emissão de NFSe"
          },
          "possui_ambiente_homologacao_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Se existe ambiente de homologação de NFSe"
          },
          "possui_cancelamento_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Se o cancelamento de NFSe é possível via API"
          },
          "provedor_nfse": {
            "type": "string",
            "nullable": true,
            "description": "Nome do provedor de NFSe"
          },
          "endereco_obrigatorio_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Obrigatoriedade de endereço na emissão (true/false/null = indefinido)"
          },
          "cpf_cnpj_obrigatorio_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Obrigatoriedade de CPF/CNPJ (true/false/null = indefinido)"
          },
          "codigo_cnae_obrigatorio_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Obrigatoriedade de código CNAE (true/false/null = indefinido)"
          },
          "item_lista_servico_obrigatorio_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Obrigatoriedade de item da lista de serviço"
          },
          "codigo_tributario_municipio_obrigatorio_nfse": {
            "type": "boolean",
            "nullable": true,
            "description": "Obrigatoriedade de código tributário municipal"
          },
          "status_nfse": {
            "$ref": "#/components/schemas/StatusNfseMunicipio"
          },
          "data_previsao_reimplementacao_nfse": {
            "type": "string",
            "format": "date",
            "nullable": true,
            "description": "Data prevista de reimplementação (YYYY-MM-DD); null se não houver"
          },
          "ultima_emissao_nfse": {
            "type": "string",
            "format": "date-time",
            "nullable": true,
            "description": "Data/hora da última emissão de NFSe via API (ISO 8601)"
          }
        }
      }
    }
  }
}
```