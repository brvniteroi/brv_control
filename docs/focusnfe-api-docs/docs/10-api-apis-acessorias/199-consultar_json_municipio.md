<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_json_municipio -->

---
updatedAt: 2026-06-10T12:44:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar o JSON de exemplo do município pelo código IBGE

Busca o JSON de exemplo de um município pelo código IBGE de sete dígitos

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
    "/municipios/{codigo_municipio}/json": {
      "get": {
        "tags": [
          "Municípios"
        ],
        "summary": "Consultar o JSON de exemplo do município pelo código IBGE",
        "description": "Busca o JSON de exemplo de um município pelo código IBGE de sete dígitos",
        "operationId": "consultar_json_municipio",
        "parameters": [
          {
            "$ref": "#/components/parameters/CodigoMunicipio"
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/JsonExemploNfsen"
                    },
                    {
                      "$ref": "#/components/schemas/JsonExemploNfse"
                    }
                  ]
                },
                "examples": {
                  "Json Exemplo NFS-e Nacional": {
                    "$ref": "#/components/examples/JsonExemploNfsen"
                  },
                  "Json Exemplo NFS-e": {
                    "$ref": "#/components/examples/JsonExemploNfse"
                  }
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
                "example": {
                  "codigo": "nao_encontrado",
                  "mensagem": "Município não encontrado"
                }
              }
            }
          }
        }
      }
    }
  },
  "components": {
    "examples": {
      "JsonExemploNfse": {
        "summary": "Exemplo de NFS-e",
        "value": {
          "data_emissao": "2022-11-16T07:34:56-0300",
          "natureza_operacao": 1,
          "optante_simples_nacional": true,
          "regime_especial_tributacao": 6,
          "prestador": {
            "cnpj": "00000000000000",
            "inscricao_municipal": "00000",
            "codigo_municipio": 1200252
          },
          "tomador": {
            "cnpj": "11.111.111/0000-00",
            "razao_social": "Fictício Tomador",
            "endereco": {
              "logradouro": "Rua Fictícia",
              "numero": "11",
              "complemento": "ap101",
              "bairro": "Centro",
              "codigo_municipio": 1200252,
              "uf": "AC",
              "cep": "81000-100"
            },
            "telefone": "11 1111-1111",
            "email": "test@example.com"
          },
          "servico": {
            "discriminacao": "Nota emitida em caráter de TESTE de integração com Webservice",
            "valor_servicos": 1,
            "aliquota": 2.01,
            "item_lista_servico": "0901",
            "iss_retido": false
          }
        }
      },
      "JsonExemploNfsen": {
        "summary": "Exemplo de NFS-e Nacional",
        "value": {
          "data_emissao": "2026-02-26T07:34:56-0300",
          "data_competencia": "2026-02-26",
          "codigo_municipio_emissora": 5102504,
          "cnpj_prestador": "11.111.111/0000-00",
          "inscricao_municipal_prestador": "12345",
          "codigo_opcao_simples_nacional": 3,
          "regime_tributario_simples_nacional": 1,
          "regime_especial_tributacao": 0,
          "cnpj_tomador": "11.111.111/0000-00",
          "razao_social_tomador": "Fictício Tomador",
          "codigo_municipio_tomador": "5102504",
          "cep_tomador": "81000-100",
          "logradouro_tomador": "Rua Fictícia",
          "numero_tomador": "11",
          "complemento_tomador": "Ap101",
          "bairro_tomador": "Centro",
          "telefone_tomador": "11 1111-1111",
          "email_tomador": "tomador@teste.com.br",
          "codigo_municipio_prestacao": 5102504,
          "codigo_tributacao_nacional_iss": "040301",
          "descricao_servico": "Teste de emissão de NFSe",
          "valor_servico": 1,
          "percentual_aliquota_relativa_municipio": 2,
          "tributacao_iss": 1,
          "tipo_retencao_iss": 1,
          "indicador_total_tributacao": "0",
          "codigo_nbs": "1.2602.20.00"
        }
      }
    },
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
      "JsonExemploNfsen": {
        "title": "Json de exemplo NFS-e Nacional",
        "type": "object",
        "description": "Json de exemplo para solicitação de emissão de uma NFS-e no padrão Nacional",
        "properties": {
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão da NFSe (ISO 8601 com fuso horário)",
            "example": "2026-02-26T07:34:56-0300"
          },
          "data_competencia": {
            "type": "string",
            "format": "date",
            "description": "Data de competência do serviço (YYYY-MM-DD)",
            "example": "2026-02-26"
          },
          "codigo_municipio_emissora": {
            "type": "integer",
            "description": "Código IBGE do município emissor (prestador)",
            "example": 5102504
          },
          "cnpj_prestador": {
            "type": "string",
            "description": "CNPJ do prestador de serviços",
            "example": "11.111.111/0000-00"
          },
          "inscricao_municipal_prestador": {
            "type": "string",
            "description": "Inscrição municipal do prestador de serviços",
            "example": "12345"
          },
          "codigo_opcao_simples_nacional": {
            "type": "integer",
            "description": "Código da opção do Simples Nacional do prestador",
            "example": 3
          },
          "regime_tributario_simples_nacional": {
            "type": "integer",
            "description": "Regime tributário do Simples Nacional",
            "example": 1
          },
          "regime_especial_tributacao": {
            "type": "integer",
            "description": "Regime especial de tributação",
            "example": 0
          },
          "cnpj_tomador": {
            "type": "string",
            "description": "CNPJ do tomador de serviços",
            "example": "11.111.111/0000-00"
          },
          "razao_social_tomador": {
            "type": "string",
            "description": "Razão social ou nome do tomador de serviços",
            "example": "Fictício Tomador"
          },
          "codigo_municipio_tomador": {
            "type": "string",
            "description": "Código IBGE do município do tomador",
            "example": "5102504"
          },
          "cep_tomador": {
            "type": "string",
            "description": "CEP do endereço do tomador",
            "example": "81000-100"
          },
          "logradouro_tomador": {
            "type": "string",
            "description": "Logradouro do endereço do tomador",
            "example": "Rua Fictícia"
          },
          "numero_tomador": {
            "type": "string",
            "description": "Número do endereço do tomador",
            "example": "11"
          },
          "complemento_tomador": {
            "type": "string",
            "description": "Complemento do endereço do tomador",
            "example": "Ap101"
          },
          "bairro_tomador": {
            "type": "string",
            "description": "Bairro do endereço do tomador",
            "example": "Centro"
          },
          "telefone_tomador": {
            "type": "string",
            "description": "Telefone do tomador",
            "example": "11 1111-1111"
          },
          "email_tomador": {
            "type": "string",
            "format": "email",
            "description": "Endereço de e-mail do tomador",
            "example": "tomador@teste.com.br"
          },
          "codigo_municipio_prestacao": {
            "type": "integer",
            "description": "Código IBGE do município onde o serviço foi prestado",
            "example": 5102504
          },
          "codigo_tributacao_nacional_iss": {
            "type": "string",
            "description": "Código de tributação nacional do ISS",
            "example": "040301"
          },
          "descricao_servico": {
            "type": "string",
            "description": "Descrição do serviço prestado",
            "example": "Teste de emissão de NFSe"
          },
          "valor_servico": {
            "type": "number",
            "format": "float",
            "description": "Valor total do serviço prestado",
            "example": 1
          },
          "percentual_aliquota_relativa_municipio": {
            "type": "number",
            "format": "float",
            "description": "Percentual da alíquota do ISS relativa ao município (%)",
            "example": 2
          },
          "tributacao_iss": {
            "type": "integer",
            "description": "Indicador do tipo de tributação do ISS",
            "example": 1
          },
          "tipo_retencao_iss": {
            "type": "integer",
            "description": "Tipo de retenção do ISS",
            "example": 1
          },
          "indicador_total_tributacao": {
            "type": "string",
            "description": "Indicador de total de tributação",
            "example": "0"
          },
          "codigo_nbs": {
            "type": "string",
            "description": "Código NBS do serviço prestado",
            "example": "1.2602.20.00"
          }
        }
      },
      "JsonExemploNfse": {
        "title": "Json de exemplo NFS-e",
        "type": "object",
        "description": "Json de exemplo para solicitação de emissão de uma NFS-e",
        "properties": {
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão da NFSe (ISO 8601 com fuso horário)",
            "example": "2022-11-16T07:34:56-0300"
          },
          "natureza_operacao": {
            "type": "integer",
            "description": "Natureza da operação",
            "example": 1
          },
          "optante_simples_nacional": {
            "type": "boolean",
            "description": "Indica se o prestador é optante pelo Simples Nacional",
            "example": true
          },
          "regime_especial_tributacao": {
            "type": "integer",
            "description": "Regime especial de tributação",
            "example": 6
          },
          "prestador": {
            "type": "object",
            "description": "Dados do prestador de serviços",
            "properties": {
              "cnpj": {
                "type": "string",
                "description": "CNPJ do prestador",
                "example": "00000000000000"
              },
              "inscricao_municipal": {
                "type": "string",
                "description": "Inscrição municipal do prestador",
                "example": "00000"
              },
              "codigo_municipio": {
                "type": "integer",
                "description": "Código IBGE do município do prestador",
                "example": 1200252
              }
            }
          },
          "tomador": {
            "type": "object",
            "description": "Dados do tomador de serviços",
            "properties": {
              "cnpj": {
                "type": "string",
                "description": "CNPJ do tomador",
                "example": "11.111.111/0000-00"
              },
              "razao_social": {
                "type": "string",
                "description": "Razão social do tomador",
                "example": "Fictício Tomador"
              },
              "endereco": {
                "type": "object",
                "description": "Endereço do tomador",
                "properties": {
                  "logradouro": {
                    "type": "string",
                    "description": "Logradouro do endereço",
                    "example": "Rua Fictícia"
                  },
                  "numero": {
                    "type": "string",
                    "description": "Número do endereço",
                    "example": "11"
                  },
                  "complemento": {
                    "type": "string",
                    "description": "Complemento do endereço",
                    "example": "ap101"
                  },
                  "bairro": {
                    "type": "string",
                    "description": "Bairro do endereço",
                    "example": "Centro"
                  },
                  "codigo_municipio": {
                    "type": "integer",
                    "description": "Código IBGE do município",
                    "example": 1200252
                  },
                  "uf": {
                    "type": "string",
                    "description": "Sigla da UF",
                    "example": "AC"
                  },
                  "cep": {
                    "type": "string",
                    "description": "CEP do endereço",
                    "example": "81000-100"
                  }
                }
              },
              "telefone": {
                "type": "string",
                "description": "Telefone do tomador",
                "example": "11 1111-1111"
              },
              "email": {
                "type": "string",
                "format": "email",
                "description": "E-mail do tomador",
                "example": "test@example.com"
              }
            }
          },
          "servico": {
            "type": "object",
            "description": "Dados do serviço prestado",
            "properties": {
              "discriminacao": {
                "type": "string",
                "description": "Descrição/discriminação do serviço",
                "example": "Nota emitida em caráter de TESTE de integração com Webservice"
              },
              "valor_servicos": {
                "type": "number",
                "format": "float",
                "description": "Valor total dos serviços",
                "example": 1
              },
              "aliquota": {
                "type": "number",
                "format": "float",
                "description": "Alíquota do ISS (%)",
                "example": 2.01
              },
              "item_lista_servico": {
                "type": "string",
                "description": "Código do item da lista de serviço",
                "example": "0901"
              },
              "iss_retido": {
                "type": "boolean",
                "description": "Indica se o ISS é retido na fonte",
                "example": false
              }
            }
          }
        }
      }
    }
  }
}
```