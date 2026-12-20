<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_nfes_recebidas -->

---
updatedAt: 2026-07-30T14:51:22.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Evento

Com os eventos é possível vincular a uma NF-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pela NF-e.

Este endpoint possui retorno **síncrono**.

Veja abaixo os campos que podem ser enviados na requisição.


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
      "post": {
        "tags": [
          "NFe Recebidas"
        ],
        "summary": "Evento",
        "description": "Com os eventos é possível vincular a uma NF-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pela NF-e.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "emitir_evento_nfes_recebidas",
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
                "$ref": "#/components/schemas/EventoRequest"
              },
              "example": {
                "tipo_evento": "solicitacao_credito_atividade_adquirente",
                "itens_solicitacao_credito_atividade_adquirente": [
                  {
                    "numero_item": "1",
                    "valor_ibs": 1,
                    "valor_cbs": 2
                  },
                  {
                    "numero_item": "2",
                    "valor_ibs": 4.55,
                    "valor_cbs": 7.9
                  }
                ]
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
                  "evento": "evento_solicitacao_credito_atividade_adquirente",
                  "status_sefaz": "135",
                  "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
                  "status": "autorizado",
                  "caminho_xml_evento_solicitacao_credito_atividade_adquirente": "/arquivos_development/12345678000123_25/202406/XMLs/41240612345678000123550030000007431804923238-cred-adq-01.xml",
                  "numero_evento_solicitacao_credito_atividade_adquirente": 1,
                  "numero_protocolo": "131250151225223"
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
      "EventoRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "tipo_evento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "description": "Tipo do evento. Informar um dos códigos abaixo:\n\n  - solicitacao_credito_presumido: Solicitação de Apropriação de crédito presumido\n  - destinacao_consumo_pessoal_recebida: Destinação de item para consumo pessoal\n  - ocorrencia_transporte_adquirente: Perecimento, perda, roubo ou furto durante o transporte contratado pelo adquirente\n  - aceite_debito_nota_credito: Aceite de débito na apuração por emissão de nota de crédito\n  - imobilizacao_item: Imobilização de Item\n  - solicitacao_credito_combustivel: Solicitação de Apropriação de Crédito de Combustível\n  - solicitacao_credito_atividade_adquirente: Solicitação de Apropriação de Crédito para bens e serviços que dependem de atividade do adquirente\n",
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
          },
          "itens_solicitacao_credito_presumido": {
            "type": "array",
            "description": "Lista das informações de crédito presumido por item (Lista utilizada apenas no evento solicitacao_credito_presumido).",
            "items": {
              "$ref": "#/components/schemas/ItemSolicitacaoCreditoPresumido"
            }
          },
          "itens_destinacao_consumo_pessoal": {
            "type": "array",
            "description": "Lista das informações por item da NF-e de Aquisição (Lista utilizada apenas no evento destinacao_consumo_pessoal).",
            "items": {
              "$ref": "#/components/schemas/ItemDestinacaoConsumoPessoal"
            }
          },
          "itens_ocorrencia_transporte_adquirente": {
            "type": "array",
            "description": "Lista das informações por item da Nota de Aquisição (Lista utilizada apenas no evento ocorrencia_transporte_adquirente).",
            "items": {
              "$ref": "#/components/schemas/ItemOcorrenciaTransporteAdquirente"
            }
          },
          "indicador_aceite_nota_credito": {
            "type": "string",
            "description": "Indicador de concordância com o valor da nota de crédito que lançaram IBS e CBS na apuração assistida (Campo utilizado apenas no evento aceite_debito_nota_credito).\n\n  - 0: Não aceite\n  - 1: Aceite\n",
            "enum": [
              "0",
              "1"
            ],
            "example": "1"
          },
          "itens_imobilizacao": {
            "type": "array",
            "description": "Lista das informações de itens integrados ao ativo imobilizado (Lista utilizada apenas no evento imobilizacao_item).",
            "items": {
              "$ref": "#/components/schemas/ItemImobilizacao"
            }
          },
          "itens_solicitacao_credito_combustivel": {
            "type": "array",
            "description": "Lista das informações de consumo de combustíveis por item (Lista utilizada apenas no evento solicitacao_credito_combustivel).",
            "items": {
              "$ref": "#/components/schemas/ItemSolicitacaoCreditoCombustivel"
            }
          },
          "itens_solicitacao_credito_atividade_adquirente": {
            "type": "array",
            "description": "Lista das informações de crédito por item (Lista utilizada apenas no evento solicitacao_credito_atividade_adquirente).",
            "items": {
              "$ref": "#/components/schemas/ItemSolicitacaoCreditoAtividadeAdquirente"
            }
          }
        }
      },
      "ItemSolicitacaoCreditoPresumido": {
        "type": "object",
        "required": [
          "numero_item",
          "base_calculo"
        ],
        "properties": {
          "numero_item": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem).",
            "example": 1
          },
          "base_calculo": {
            "type": "number",
            "format": "float",
            "description": "Valor do base de cálculo do item.",
            "example": 1.5
          },
          "codigo_credito_presumido_ibs": {
            "type": "string",
            "description": "Código de Classificação do Crédito presumido para IBS.",
            "example": "ABC"
          },
          "percentual_credito_presumido_ibs": {
            "type": "number",
            "format": "float",
            "description": "Percentual do Crédito Presumido para IBS.",
            "example": 2.0224
          },
          "valor_credito_presumido_ibs": {
            "type": "number",
            "format": "float",
            "description": "Valor do Crédito Presumido para IBS.",
            "example": 20.22
          },
          "codigo_credito_presumido_cbs": {
            "type": "string",
            "description": "Código de Classificação do Crédito presumido para CBS.",
            "example": "CBA"
          },
          "percentual_credito_presumido_cbs": {
            "type": "number",
            "format": "float",
            "description": "Percentual do Crédito Presumido para CBS.",
            "example": 3.0338
          },
          "valor_credito_presumido_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor do Crédito Presumido para CBS.",
            "example": 30.34
          }
        }
      },
      "ItemDestinacaoConsumoPessoal": {
        "type": "object",
        "required": [
          "numero_item",
          "valor_ibs",
          "valor_cbs",
          "quantidade",
          "unidade",
          "chave_acesso",
          "numero_item_dfe_referenciado"
        ],
        "properties": {
          "numero_item": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem).",
            "example": 1
          },
          "valor_ibs": {
            "type": "number",
            "format": "float",
            "description": "Valor do IBS na Nota de Aquisição correspondente à quantidade destinada a uso e consumo pessoal.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor da CBS na Nota de Aquisição correspondente à quantidade destinada a uso e consumo pessoal.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Informar a quantidade para consumo de pessoa física.",
            "example": 2
          },
          "unidade": {
            "type": "string",
            "description": "Unidade relativa ao item.",
            "example": "UN"
          },
          "chave_acesso": {
            "type": "string",
            "description": "Chave da nota (NFe ou NFCe) emitida para o fornecimento nos casos em que a legislação obriga a emissão de documento fiscal.",
            "example": "21240205283031000706550010001115211747484750"
          },
          "numero_item_dfe_referenciado": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem) do DFeReferenciado.",
            "example": 2
          }
        }
      },
      "ItemOcorrenciaTransporteAdquirente": {
        "type": "object",
        "required": [
          "numero_item",
          "valor_ibs",
          "valor_cbs",
          "quantidade",
          "unidade"
        ],
        "properties": {
          "numero_item": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem).",
            "example": 1
          },
          "valor_ibs": {
            "type": "number",
            "format": "float",
            "description": "Valor do IBS na Nota de Aquisição correspondente à quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor da CBS na Nota de Aquisição correspondente à quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Informar a quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 2
          },
          "unidade": {
            "type": "string",
            "description": "Unidade relativa ao item.",
            "example": "UN"
          }
        }
      },
      "ItemImobilizacao": {
        "type": "object",
        "required": [
          "numero_item",
          "valor_ibs",
          "valor_cbs",
          "quantidade",
          "unidade"
        ],
        "properties": {
          "numero_item": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem).",
            "example": 1
          },
          "valor_ibs": {
            "type": "number",
            "format": "float",
            "description": "Valor do IBS relativo à imobilização.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor da CBS relativo à imobilização.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Informar a quantidade do item a ser imobilizado.",
            "example": 2
          },
          "unidade": {
            "type": "string",
            "description": "Unidade relativa ao item.",
            "example": "UN"
          }
        }
      },
      "ItemSolicitacaoCreditoCombustivel": {
        "type": "object",
        "required": [
          "numero_item",
          "valor_ibs",
          "valor_cbs",
          "quantidade",
          "unidade"
        ],
        "properties": {
          "numero_item": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem).",
            "example": 1
          },
          "valor_ibs": {
            "type": "number",
            "format": "float",
            "description": "Valor do IBS relativo ao consumo de combustível na nota de aquisição.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor da CBS relativo ao consumo de combustível na nota de aquisição.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Informar a quantidade de consumo do item.",
            "example": 2
          },
          "unidade": {
            "type": "string",
            "description": "Unidade relativa ao item.",
            "example": "UN"
          }
        }
      },
      "ItemSolicitacaoCreditoAtividadeAdquirente": {
        "type": "object",
        "required": [
          "numero_item",
          "valor_ibs",
          "valor_cbs"
        ],
        "properties": {
          "numero_item": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem).",
            "example": 1
          },
          "valor_ibs": {
            "type": "number",
            "format": "float",
            "description": "Valor da solicitação de crédito a ser apropriado de IBS.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor da solicitação de crédito a ser apropriado de CBS.",
            "example": 3.75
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