<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_evento_nfe -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar evento

Alguns eventos tem a possibilidade de serem cancelados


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
    "/nfe/{referencia}/evento": {
      "delete": {
        "tags": [
          "NFe"
        ],
        "summary": "Cancelar evento",
        "description": "Alguns eventos tem a possibilidade de serem cancelados\n",
        "operationId": "cancelar_evento_nfe",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NF-e",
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
                "$ref": "#/components/schemas/CancelamentoEventoRequest"
              },
              "example": {
                "tipo_evento": "prorrogacao_suspensao_icms"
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
                  "$ref": "#/components/schemas/EventoResponse"
                },
                "example": {
                  "evento": "cancelamento_evento_prorrogacao_suspensao_icms",
                  "status_sefaz": "135",
                  "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
                  "status": "autorizado",
                  "caminho_xml_cancelamento_evento_prorrogacao_suspensao_icms": "/arquivos_development/12345678000123_25/202406/XMLs/41240607504505000425550030000007431804923238-can-pro-icms-02.xml",
                  "numero_cancelamento_evento_prorrogacao_suspensao_icms": 3,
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
                    "$ref": "#/components/examples/NaoAutorizado"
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
                      "mensagem": "A Nota Fiscal não possui um evento de prorrogacao_suspensao_icms registrado."
                    }
                  },
                  "Cancelamento inexistente": {
                    "value": {
                      "codigo": "event_not_found",
                      "mensagem": "O evento prorrogacao_suspensao não possui cancelamento."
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
    "examples": {
      "NaoAutorizado": {
        "value": {
          "codigo": "nfe_nao_autorizada",
          "mensagem": "Nota fiscal não autorizada."
        }
      }
    },
    "schemas": {
      "CancelamentoEventoRequest": {
        "title": "Campos envio de cancelamento de evento",
        "type": "object",
        "required": [
          "tipo_evento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "description": "Tipo do evento a ser cancelado. Informar um dos códigos abaixo:\n\n- prorrogacao_suspensao_icms: Pedido de cancelamento do último evento de prorrogação da suspensão do ICMS na remessa para industrialização\n- liberacao_credito_presumido: Pedido de cancelamento do último evento de informação de efetivo pagamento integral para liberar crédito presumido do adquirente\n- importacao_sem_isencao_alc_zfm: Pedido de cancelamento do último evento de importação em ALC/ZFM não convertida em isenção\n- ocorrencia_transporte_fornecedor: Pedido de cancelamento do último evento de perecimento, perda, roubo ou furto durante o transporte contratado pelo fornecedor\n- nao_fornecimento_pagamento_antecipado: Pedido de cancelamento do último evento de fornecimento não realizado com pagamento antecipado\n- atualizacao_previsao_entrega: Pedido de cancelamento do último evento de atualização da Data de Previsão de Entrega\n- destinacao_consumo_pessoal: Pedido de cancelamento do último evento de destinação de item para consumo pessoal\n",
            "enum": [
              "prorrogacao_suspensao_icms",
              "liberacao_credito_presumido",
              "importacao_sem_isencao_alc_zfm",
              "ocorrencia_transporte_fornecedor",
              "nao_fornecimento_pagamento_antecipado",
              "atualizacao_previsao_entrega",
              "destinacao_consumo_pessoal"
            ],
            "example": "prorrogacao_suspensao_icms"
          }
        }
      },
      "EventoResponse": {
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
            "description": "Caso a evento tenha sido registrado, será informado aqui o caminho para download do XML"
          },
          "numero_evento_[NOME_EVENTO]": {
            "type": "string",
            "description": "Número sequencial do evento"
          },
          "numero_protocolo": {
            "type": "string",
            "description": "Número do protocolo do evento"
          }
        }
      },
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
      }
    }
  }
}
```