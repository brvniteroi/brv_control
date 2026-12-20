<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_evento_insucesso_entrega -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar Insucesso na Entrega

Cancela o evento de insucesso na entrega registrado para uma NFe.

Este método é **síncrono**.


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
    "/nfe/{referencia}/insucesso_entrega": {
      "delete": {
        "tags": [
          "NFe"
        ],
        "summary": "Cancelar Insucesso na Entrega",
        "description": "Cancela o evento de insucesso na entrega registrado para uma NFe.\n\nEste método é **síncrono**.\n",
        "operationId": "cancelar_evento_insucesso_entrega",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFe",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Cancelamento do insucesso na entrega registrado",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/CancelamentoInsucessoEntregaResponse"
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
                  "Não autorizada": {
                    "$ref": "#/components/examples/NaoAutorizado"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NotFound"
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
                  "codigo": "pending_operation",
                  "mensagem": "Nota não possui evento de insucesso de entrega."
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
              "mensagem": "Recebida requisição vazia quando eram esperados dados."
            }
          }
        }
      },
      "NotFound": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "Nota fiscal não encontrada."
            }
          }
        }
      }
    },
    "examples": {
      "NaoAutorizado": {
        "value": {
          "codigo": "nfe_nao_autorizada",
          "mensagem": "Nota fiscal não autorizada."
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
      "CancelamentoInsucessoEntregaResponse": {
        "title": "Resposta Cancelamento Insucesso na Entrega",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do evento",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ],
            "example": "autorizado"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status na SEFAZ",
            "example": "135"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ",
            "example": "Evento registrado e vinculado a NF-e"
          },
          "caminho_xml_cancelamento_insucesso_entrega": {
            "type": "string",
            "description": "Caminho para download do XML",
            "example": "/arquivos/123456789/202406/XMLs/4124061234567800012355003000000743180111111-ie-can.xml"
          },
          "numero_cancelamento_insucesso_entrega": {
            "type": "integer",
            "description": "Número sequencial do evento",
            "example": 1
          }
        }
      }
    }
  }
}
```