<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_nfgas -->

---
updatedAt: 2026-05-21T11:54:04.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar

Apenas NFGás com status "autorizada" podem ser canceladas. O cancelamento é definitivo e não pode ser desfeito.

Este endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status da NFGás.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFGás (Beta)",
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
      "name": "NFGás (Beta)",
      "description": "Operações relacionadas à Nota Fiscal Eletrônica do Gás (NFGás)."
    }
  ],
  "paths": {
    "/nfgas/{referencia}": {
      "delete": {
        "tags": [
          "NFGás (Beta)"
        ],
        "summary": "Cancelar",
        "description": "Apenas NFGás com status \"autorizada\" podem ser canceladas. O cancelamento é definitivo e não pode ser desfeito.\n\nEste endpoint possui retorno **síncrono**. Como resposta você poderá receber os campos descritos abaixo. Os exemplos de resposta mostram os campos retornados de acordo com o status da NFGás.\n",
        "operationId": "cancelar_nfgas",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFGás",
            "schema": {
              "type": "string",
              "example": 123456
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "justificativa"
                ],
                "properties": {
                  "justificativa": {
                    "type": "string",
                    "description": "Justificativa para o cancelamento (mínimo 15 caracteres).",
                    "minLength": 15,
                    "maxLength": 255
                  }
                }
              },
              "example": {
                "justificativa": "Cancelamento por erro de emissão."
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/CancelamentoResponse"
                },
                "examples": {
                  "cancelada": {
                    "$ref": "#/components/examples/CancelamentoSucessoResponse"
                  },
                  "erro_cancelamento": {
                    "$ref": "#/components/examples/CancelamentoErroResponse"
                  }
                }
              }
            }
          },
          "400": {
            "$ref": "#/components/responses/NfgasNaoAutorizada"
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfgasNaoEncontrada"
          },
          "415": {
            "description": "O tipo de mídia especificado no cabeçalho Content-Type da requisição não é suportado pelo servidor.",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "formato_invalido",
                  "mensagem": "Recebida requisição vazia quando eram esperados dados."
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
      "NfgasNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "não_encontrado",
              "mensagem": "NFGás não encontrada."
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
      },
      "NfgasNaoAutorizada": {
        "description": "Requisição inválida",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "não_autorizada",
              "mensagem": "NFGás não autorizada."
            }
          }
        }
      }
    },
    "schemas": {
      "CancelamentoResponse": {
        "title": "Cancelada",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status da NFGás"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML da NFGás"
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Codigo do erro."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro."
          }
        }
      }
    },
    "examples": {
      "CancelamentoSucessoResponse": {
        "value": {
          "status": "cancelada",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado à NFGás",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/NFGas31250738079401000232570010000000071621015277-nfgas.xml"
        }
      },
      "CancelamentoErroResponse": {
        "value": {
          "status": "erro_cancelamento",
          "status_sefaz": "220",
          "mensagem_sefaz": "Rejeição: NFGás autorizada há mais de 7 dias"
        }
      }
    }
  }
}
```