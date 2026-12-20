<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_inutilizacoes -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar Inutilizações

Consulta XMLs de numerações inutilizadas.

Permite consultar as faixas de numeração de notas fiscais eletrônicas (NF-e) 
declaradas como não utilizadas.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe",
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
      "name": "NFe",
      "description": "Operações relacionadas a Notas Fiscais Eletrônicas (NFe)"
    }
  ],
  "paths": {
    "/nfe/inutilizacoes": {
      "get": {
        "tags": [
          "NFe"
        ],
        "summary": "Consultar Inutilizações",
        "description": "Consulta XMLs de numerações inutilizadas.\n\nPermite consultar as faixas de numeração de notas fiscais eletrônicas (NF-e) \ndeclaradas como não utilizadas.\n",
        "operationId": "consultar_inutilizacoes",
        "parameters": [
          {
            "name": "cnpj",
            "in": "query",
            "description": "CNPJ da empresa (obrigatório se não informado CPF)",
            "schema": {
              "type": "string",
              "example": "12345678000123"
            }
          },
          {
            "name": "cpf",
            "in": "query",
            "description": "CPF da empresa (obrigatório se não informado CNPJ)",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "data_recebimento_inicial",
            "in": "query",
            "description": "Data inicial de recebimento da inutilização pela SEFAZ",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "data_recebimento_final",
            "in": "query",
            "description": "Data final de recebimento da inutilização pela SEFAZ",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "numero_inicial",
            "in": "query",
            "description": "Número inicial inutilizado",
            "schema": {
              "type": "integer"
            }
          },
          {
            "name": "numero_final",
            "in": "query",
            "description": "Número final inutilizado",
            "schema": {
              "type": "integer"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Lista de inutilizações",
            "content": {
              "application/json": {
                "schema": {
                  "type": "array",
                  "items": {
                    "$ref": "#/components/schemas/InutilizacaoResponse"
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
                "examples": {
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetros \"cnpj\" ou \"cpf\" não informados."
                    }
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
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro."
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros.",
            "items": {
              "type": "object",
              "properties": {
                "mensagem": {
                  "type": "string",
                  "description": "Mensagem do erro."
                },
                "campo": {
                  "type": "string",
                  "description": "Nome do campo que causou o erro."
                }
              }
            }
          }
        }
      },
      "InutilizacaoResponse": {
        "title": "Resposta Inutilização",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status da inutilização",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ],
            "example": "autorizado"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status na SEFAZ",
            "example": "102"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ",
            "example": "Inutilizacao de numero homologado"
          },
          "serie": {
            "type": "string",
            "description": "Série da numeração",
            "example": "1"
          },
          "numero_inicial": {
            "type": "string",
            "description": "Número inicial inutilizado",
            "example": "999"
          },
          "numero_final": {
            "type": "string",
            "description": "Número final inutilizado",
            "example": "1000"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do documento (55 para NFe)",
            "example": "55"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ da empresa",
            "example": "12345678000123"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML para download"
          },
          "protocolo_sefaz": {
            "type": "string",
            "description": "Número de protocolo da inutilização",
            "example": "135210002233889"
          }
        }
      }
    }
  }
}
```