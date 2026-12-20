<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_evento_nfes_recebidas -->

---
updatedAt: 2026-07-30T14:51:22.000Z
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
    "title": "NFe Recebidas",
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
      "name": "NFe Recebidas",
      "description": "Operações relacionadas às NFe recebidas e manifestação do destinatário (MDe)."
    }
  ],
  "paths": {
    "/nfes_recebidas/{chave}/evento": {
      "delete": {
        "tags": [
          "NFe Recebidas"
        ],
        "summary": "Cancelar evento",
        "description": "Alguns eventos tem a possibilidade de serem cancelados\n",
        "operationId": "cancelar_evento_nfes_recebidas",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "description": "Chave de acesso da NFe",
            "schema": {
              "type": "string",
              "example": "35122225222278000855550010000002821510931504"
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
                "tipo_evento": "solicitacao_credito_presumido"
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
                  "evento": "cancelamento_evento_solicitacao_credito_presumido",
                  "status_sefaz": "135",
                  "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
                  "status": "autorizado",
                  "caminho_xml_cancelamento_evento_solicitacao_credito_presumido": "/arquivos_development/12345678000123_25/202406/XMLs/41240607504505000425550030000007431804923238-can-cred-pres-02.xml\"",
                  "numero_cancelamento_evento_solicitacao_credito_presumido": 2,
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
                      "codigo": "nfe_nao_autorizada",
                      "mensagem": "Nota fiscal não autorizada"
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
                      "mensagem": "A Nota Fiscal não possui um evento de solicitacao_credito_presumido registrado"
                    }
                  },
                  "Cancelamento inexistente": {
                    "value": {
                      "codigo": "event_not_found",
                      "mensagem": "O evento credito_presumido não possui cancelamento."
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
            "description": "Mensagem do erro"
          }
        }
      },
      "CancelamentoEventoRequest": {
        "title": "Campos envio de cancelamento de evento",
        "type": "object",
        "required": [
          "tipo_evento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "description": "Tipo do evento a ser cancelado. Informar um dos códigos abaixo:\n\n- solicitacao_credito_presumido: Pedido de cancelamento do último evento de solicitação de Apropriação de crédito presumido\n- destinacao_consumo_pessoal_recebida: Pedido de cancelamento do último evento de destinação de item para consumo pessoal\n- ocorrencia_transporte_adquirente: Pedido de cancelamento do último evento de perecimento, perda, roubo ou furto durante o transporte contratado pelo adquirente\n- aceite_debito_nota_credito: Pedido de cancelamento do último evento de aceite de débito na apuração por emissão de nota de crédito\n- imobilizacao_item: Pedido de cancelamento do último evento de imobilização de Item\n- solicitacao_credito_combustivel: Pedido de cancelamento do último evento de solicitação de Apropriação de Crédito de Combustível\n- solicitacao_credito_atividade_adquirente: Pedido de cancelamento do último evento de solicitação de Apropriação de Crédito para bens e serviços que dependem de atividade do adquirente\n",
            "enum": [
              "solicitacao_credito_presumido",
              "destinacao_consumo_pessoal_recebida",
              "ocorrencia_transporte_adquirente",
              "aceite_debito_nota_credito",
              "imobilizacao_item",
              "solicitacao_credito_combustivel",
              "solicitacao_credito_atividade_adquirente"
            ],
            "example": "solicitacao_credito_presumido"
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
      }
    }
  }
}
```