<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_nfe -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir Evento

Com os eventos é possível vincular a uma NF-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pela NF-e.

Este endpoint possui retorno **síncrono**.

Veja abaixo os campos que podem ser enviados na requisição.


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
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Emitir Evento",
        "description": "Com os eventos é possível vincular a uma NF-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pela NF-e.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "emitir_evento_nfe",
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
                "$ref": "#/components/schemas/EventoRequest"
              },
              "example": {
                "tipo_evento": "prorrogacao_suspensao_icms",
                "itens_prorrogacao_suspensao_icms": [
                  {
                    "numero_item": "1",
                    "quantidade_item": 1
                  },
                  {
                    "numero_item": "2",
                    "quantidade_item": 3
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
                  "evento": "evento_prorrogacao_suspensao_icms",
                  "status_sefaz": "135",
                  "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
                  "status": "autorizado",
                  "caminho_xml_evento_prorrogacao_suspensao_icms": "/arquivos_development/12345678000123_25/202406/XMLs/41240612345678000123550030000007431804923238-pro-icms-01.xml",
                  "numero_evento_prorrogacao_suspensao_icms": 1,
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
                  "Já cancelada": {
                    "value": {
                      "codigo": "already_processed",
                      "mensagem": "A nota fiscal foi cancelada."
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
      "EventoRequest": {
        "title": "Campos de envio de evento",
        "type": "object",
        "required": [
          "tipo_evento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "description": "Tipo do evento. Informar um dos códigos abaixo:\n\n  - prorrogacao_suspensao_icms: Pedido de prorrogação da suspensão do ICMS na remessa para industrialização\n  - liberacao_credito_presumido: Informação de efetivo pagamento integral para liberar crédito presumido do adquirente\n  - importacao_sem_isencao_alc_zfm: Importação em ALC/ZFM não convertida em isenção\n  - ocorrencia_transporte_fornecedor: Perecimento, perda, roubo ou furto durante o transporte contratado pelo fornecedor\n  - nao_fornecimento_pagamento_antecipado: Fornecimento não realizado com pagamento antecipado\n  - atualizacao_previsao_entrega: Atualização da Data de Previsão de Entrega\n  - destinacao_consumo_pessoal: Destinação de item para consumo pessoal\n",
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
          },
          "itens_prorrogacao_suspensao_icms": {
            "type": "array",
            "description": "Lista das informações dos itens para os quais deseja solicitar a prorrogação da suspensão do ICMS (Lista utilizada apenas no evento prorrogacao_suspensao_icms). Caso este campo não seja informado, a prorrogação será solicitada para todos os itens da nota.",
            "items": {
              "$ref": "#/components/schemas/ItemProrrogacaoSuspensaoIcms"
            }
          },
          "itens_importacao_sem_isencao_alc_zfm": {
            "type": "array",
            "description": "Lista das informações dos itens da NF-e de importação (Lista utilizada apenas no evento importacao_sem_isencao_alc_zfm).",
            "items": {
              "$ref": "#/components/schemas/ItemImportacaoSemIsencaoAlcZfm"
            }
          },
          "itens_ocorrencia_transporte_fornecedor": {
            "type": "array",
            "description": "Lista das informações por item da Nota de Fornecimento (Lista utilizada apenas no evento ocorrencia_transporte_fornecedor).",
            "items": {
              "$ref": "#/components/schemas/ItemOcorrenciaTransporteFornecedor"
            }
          },
          "itens_nao_fornecimento_pagamento_antecipado": {
            "type": "array",
            "description": "Lista das informações por item da Nota de Pagamento antecipado (Lista utilizada apenas no evento nao_fornecimento_pagamento_antecipado).",
            "items": {
              "$ref": "#/components/schemas/ItemNaoFornecimentoPagamentoAntecipado"
            }
          },
          "data_previsao_entrega": {
            "type": "string",
            "format": "date",
            "description": "Data da previsão de entrega ou disponibilização do bem.",
            "example": "2024-01-01"
          },
          "itens_destinacao_consumo_pessoal": {
            "type": "array",
            "description": "Lista das informações por item da NF-e de Aquisição (Lista utilizada apenas no evento destinacao_consumo_pessoal).",
            "items": {
              "$ref": "#/components/schemas/ItemDestinacaoConsumoPessoal"
            }
          }
        }
      },
      "ItemProrrogacaoSuspensaoIcms": {
        "title": "Item Prorrogação Suspensão ICMS",
        "type": "object",
        "required": [
          "numero_item",
          "quantidade_item"
        ],
        "properties": {
          "numero_item": {
            "type": "number",
            "format": "integer",
            "description": "Número do item na nota (nItem).",
            "example": 1
          },
          "quantidade_item": {
            "type": "number",
            "format": "float",
            "description": "Inscrição municipal do prestador.",
            "example": 2.5
          }
        }
      },
      "ItemImportacaoSemIsencaoAlcZfm": {
        "title": "Item Importação Sem Isenção ALC/ZFM",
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
            "description": "Valor do IBS correspondente à quantidade que não atendeu aos requisitos para a conversão em isenção.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor do CBS correspondente à quantidade que não atendeu aos requisitos para a conversão em isenção.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Quantidade que não atendeu os requisitos para a conversão em isenção.",
            "example": 2
          },
          "unidade": {
            "type": "string",
            "description": "Unidade relativa ao item.",
            "example": "UN"
          }
        }
      },
      "ItemOcorrenciaTransporteFornecedor": {
        "title": "Item Ocorrência Transporte Fornecedor",
        "type": "object",
        "required": [
          "numero_item",
          "valor_ibs",
          "valor_cbs",
          "quantidade",
          "unidade",
          "valor_credito_ibs",
          "valor_credito_cbs"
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
            "description": "Valor do IBS na Nota de Fornecimento correspondente à quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor da CBS na Nota de Fornecimento correspondente à quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 2
          },
          "unidade": {
            "type": "string",
            "description": "Unidade relativa ao item.",
            "example": "UN"
          },
          "valor_credito_ibs": {
            "type": "number",
            "format": "float",
            "description": "Valor do crédito IBS referente às aquisições a ser estornado correspondente à quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 0.5
          },
          "valor_credito_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor do crédito CBS referente às aquisições a ser estornado correspondente à quantidade que foi objeto de roubo, perda, furto ou perecimento.",
            "example": 0.75
          }
        }
      },
      "ItemNaoFornecimentoPagamentoAntecipado": {
        "title": "Item Não Fornecimento Pagamento Antecipado",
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
            "description": "Valor do IBS na nota de débito de pagamento antecipado correspondente à quantidade que não foi fornecida.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor do CBS na nota de débito de pagamento antecipado correspondente à quantidade que não foi fornecida.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Quantidade que não foi fornecida e teve o imposto antecipado.",
            "example": 2
          },
          "unidade": {
            "type": "string",
            "description": "Unidade relativa ao item.",
            "example": "UN"
          }
        }
      },
      "ItemDestinacaoConsumoPessoal": {
        "title": "Item Destinação Consumo Pessoal",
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
            "description": "Valor do IBS correspondente à quantidade que não atendeu aos requisitos para a conversão em isenção.",
            "example": 1.5
          },
          "valor_cbs": {
            "type": "number",
            "format": "float",
            "description": "Valor do CBS correspondente à quantidade que não atendeu aos requisitos para a conversão em isenção.",
            "example": 3.75
          },
          "quantidade": {
            "type": "number",
            "format": "float",
            "description": "Quantidade que não atendeu os requisitos para a conversão em isenção.",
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
            "example": 3.52511e+43
          },
          "numero_item_dfe_referenciado": {
            "type": "number",
            "format": "integer",
            "description": "Corresponde ao \"nItem\" do DFeReferenciado.",
            "example": 1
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