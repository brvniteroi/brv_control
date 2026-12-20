<!-- Fonte: https://doc.focusnfe.com.br/reference/inutilizar_numeracao_nfce -->

---
updatedAt: 2026-10-22T19:49:01.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Inutilizar numeração

Inutiliza uma faixa de numeração de NFC-e perante a SEFAZ. Em situação normal a API controla a numeração automaticamente. Este método é **síncrono**.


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
    "/nfce/inutilizacao": {
      "post": {
        "tags": [
          "NFCe"
        ],
        "summary": "Inutilizar numeração",
        "description": "Inutiliza uma faixa de numeração de NFC-e perante a SEFAZ. Em situação normal a API controla a numeração automaticamente. Este método é **síncrono**.\n",
        "operationId": "inutilizar_numeracao_nfce",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/InutilizacaoNFCeRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Inutilização realizada",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/InutilizacaoNFCeResponse"
                },
                "examples": {
                  "Inutilização realizada com sucesso": {
                    "value": {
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
                  },
                  "Número da faixa ja foi utilizado": {
                    "value": {
                      "status_sefaz": "241",
                      "mensagem_sefaz": "Rejeição: Um número da faixa já foi utilizado",
                      "cnpj": "12345678000123",
                      "modelo": "65",
                      "serie": "1",
                      "numero_inicial": "57",
                      "numero_final": "57",
                      "status": "erro_autorizacao"
                    }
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
                  "CNPJ/CPF não informados": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetros \"cnpj\" ou \"cpf\" não informados"
                    }
                  },
                  "Série não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"serie\" não informado"
                    }
                  },
                  "numero_inicial não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"numero_inicial\" não informado"
                    }
                  },
                  "numero_final não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"numero_final\" não informado"
                    }
                  },
                  "Justificativa não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"justificativa\" não informado"
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "$ref": "#/components/responses/PermissaoNegada"
          },
          "415": {
            "$ref": "#/components/responses/InvalidMediaType"
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "permissao_negada",
                  "mensagem": "CNPJ do emitente não autorizado."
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
      },
      "InvalidMediaType": {
        "description": "O tipo de mídia especificado no cabeçalho Content-Type da requisição não é suportado pelo servidor.",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "formato_invalido",
              "mensagem": "Recebida requisição vazia quando eram esperados dados"
            }
          }
        }
      },
      "PermissaoNegada": {
        "description": "Ação não permitida",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "permissao_negada",
              "mensagem": "CNPJ do emitente não autorizado."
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
      "InutilizacaoNFCeRequest": {
        "title": "Requisição de inutilização NFC-e",
        "type": "object",
        "required": [
          "cnpj",
          "serie",
          "numero_inicial",
          "numero_final",
          "justificativa"
        ],
        "properties": {
          "cnpj": {
            "type": "string",
            "description": "CNPJ da empresa emitente",
            "example": "12345678000123"
          },
          "serie": {
            "type": "string",
            "example": "1"
          },
          "numero_inicial": {
            "type": "string",
            "example": "7730"
          },
          "numero_final": {
            "type": "string",
            "example": "7732"
          },
          "justificativa": {
            "type": "string",
            "minLength": 15,
            "example": "Teste de inutilização de nota"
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