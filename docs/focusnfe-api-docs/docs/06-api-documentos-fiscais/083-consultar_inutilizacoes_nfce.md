<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_inutilizacoes_nfce -->

---
updatedAt: 2026-10-22T19:49:01.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar inutilizações

Consulta XMLs de numerações inutilizadas de NFC-e. Permite filtrar por CNPJ/CPF, data de recebimento e faixa de números.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFCe",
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
      "name": "NFCe",
      "description": "Operações relacionadas a Notas Fiscais de Consumidor Eletrônicas (NFC-e)"
    }
  ],
  "paths": {
    "/nfce/inutilizacoes": {
      "get": {
        "tags": [
          "NFCe"
        ],
        "summary": "Consultar inutilizações",
        "description": "Consulta XMLs de numerações inutilizadas de NFC-e. Permite filtrar por CNPJ/CPF, data de recebimento e faixa de números.\n",
        "operationId": "consultar_inutilizacoes_nfce",
        "parameters": [
          {
            "name": "cnpj",
            "in": "query",
            "description": "CNPJ da empresa (obrigatório se não informar cpf)",
            "schema": {
              "type": "string",
              "example": "12345678000123"
            }
          },
          {
            "name": "cpf",
            "in": "query",
            "description": "CPF da empresa (obrigatório se não informar cnpj)",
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
                    "$ref": "#/components/schemas/InutilizacaoNFCeResponse"
                  }
                },
                "example": [
                  {
                    "status_sefaz": "102",
                    "mensagem_sefaz": "Inutilizacao de numero homologado",
                    "cnpj": "12345678000123",
                    "modelo": "65",
                    "serie": "1",
                    "numero_inicial": "1",
                    "numero_final": "9",
                    "status": "autorizado",
                    "caminho_xml": "/arquivos_development/12345678000123/201906/XMLs/41190612345678000123650010000000121743484310-nfe.xml",
                    "protocolo_sefaz": "135210002233889"
                  }
                ]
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
                  "Parametros inválidos ou não informados": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"cnpj\" ou \"cpf\" inválidos ou não informados"
                    }
                  },
                  "Emitente não autorizado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Emitente não autorizado"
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
        "title": "Resposta de erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva"
          },
          "erros": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "mensagem": {
                  "type": "string"
                },
                "campo": {
                  "type": "string"
                }
              }
            }
          }
        }
      },
      "InutilizacaoNFCeResponse": {
        "title": "Resposta inutilização NFC-e",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string"
          },
          "mensagem_sefaz": {
            "type": "string"
          },
          "serie": {
            "type": "string"
          },
          "numero_inicial": {
            "type": "string"
          },
          "numero_final": {
            "type": "string"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do documento (65 para NFC-e)",
            "example": "65"
          },
          "cnpj": {
            "type": "string"
          },
          "caminho_xml": {
            "type": "string"
          },
          "protocolo_sefaz": {
            "type": "string"
          }
        }
      }
    }
  }
}
```