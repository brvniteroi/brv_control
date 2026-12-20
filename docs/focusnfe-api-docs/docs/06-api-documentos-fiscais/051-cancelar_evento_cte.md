<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_evento_cte -->

---
updatedAt: 2026-10-22T19:38:15.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar evento

Alguns eventos têm a possibilidade de serem cancelados. O tipo do evento
a ser cancelado é informado pelo parâmetro `tipo_evento`.


Este endpoint possui retorno **síncrono**.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe/CTeOs",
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
      "name": "CTe/CTeOs",
      "description": "Operações relacionadas ao Conhecimento de Transporte Eletrônico (CT-e, CT-e OS e CT-e Simplificado)."
    }
  ],
  "paths": {
    "/cte/{referencia}/evento": {
      "delete": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Cancelar evento",
        "description": "Alguns eventos têm a possibilidade de serem cancelados. O tipo do evento\na ser cancelado é informado pelo parâmetro `tipo_evento`.\n\n\nEste endpoint possui retorno **síncrono**.\n",
        "operationId": "cancelar_evento_cte",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência do CT-e",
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
                "$ref": "#/components/schemas/CancelamentoEventoCteRequest"
              },
              "example": {
                "tipo_evento": "insucesso_entrega"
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
                  "$ref": "#/components/schemas/EventoCteResponse"
                },
                "example": {
                  "evento": "cancelamento_evento_insucesso_entrega_cte",
                  "status_sefaz": "135",
                  "mensagem_sefaz": "Evento registrado e vinculado ao CT-e",
                  "status": "autorizado",
                  "caminho_xml_cancelamento_evento_insucesso_entrega_cte": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202510/XMLs/35230912345678000199570010000000011000000017_110191-procEventoCTe.xml",
                  "numero_cancelamento_evento_insucesso_entrega_cte": 1,
                  "numero_protocolo": "543250151225223"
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
                    "value": {
                      "codigo": "nao_autorizado",
                      "mensagem": "CT-e não autorizado."
                    }
                  },
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"tipo_evento\" não informado."
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CteNaoEncontrado"
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Evento não registrado": {
                    "value": {
                      "codigo": "bad_request",
                      "mensagem": "O CT-e não possui um evento de insucesso_entrega registrado."
                    }
                  },
                  "Cancelamento inexistente": {
                    "value": {
                      "codigo": "event_not_found",
                      "mensagem": "O evento insucesso_entrega não possui cancelamento."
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
    "responses": {
      "CteNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "CT-e não encontrado."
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
                "numero_correcao": {
                  "type": "integer",
                  "description": "Número da correção com erro."
                },
                "erros": {
                  "type": "array",
                  "description": "Lista de mensagens de erro associadas à correção.",
                  "items": {
                    "type": "string"
                  }
                }
              }
            }
          }
        }
      },
      "CancelamentoEventoCteRequest": {
        "title": "Campos de envio de cancelamento de evento",
        "type": "object",
        "required": [
          "tipo_evento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "description": "Tipo do evento a ser cancelado. Informar um dos códigos abaixo:\n\n  - insucesso_entrega: Cancelamento do último evento de insucesso na entrega registrado para o CT-e\n",
            "enum": [
              "insucesso_entrega"
            ],
            "example": "insucesso_entrega"
          }
        }
      },
      "EventoCteResponse": {
        "title": "Resposta Evento",
        "type": "object",
        "properties": {
          "evento": {
            "type": "string",
            "description": "Nome do evento enviado"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status do evento na SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ detalhando o status"
          },
          "status": {
            "type": "string",
            "description": "Autorizado, se o evento for registrado com sucesso, ou erro_autorizacao, se houve algum erro no registro do evento",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ]
          },
          "caminho_xml_evento_[NOME_DO_EVENTO]": {
            "type": "string",
            "description": "Caso o evento tenha sido registrado, será informado aqui o caminho para download do XML"
          },
          "numero_evento_[NOME_DO_EVENTO]": {
            "type": "string",
            "description": "Número sequencial do evento"
          },
          "numero_protocolo": {
            "type": "string",
            "description": "Número do protocolo do evento"
          }
        }
      }
    }
  }
}
```