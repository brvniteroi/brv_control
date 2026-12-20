<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_ctes_recebidas -->

---
updatedAt: 2026-11-10T17:57:51.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Evento

Com os eventos é possível vincular a um CT-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pelo CT-e.

Atualmente está disponível o evento de **Apropriação de Crédito Presumido** (`apropriacao_credito_presumido`), que deve ser registrado pelo tomador do serviço para CT-e emitidos por TAC ou MEI utilizando NFF ou PAA. Este evento não possui cancelamento.

Este endpoint possui retorno **síncrono**.

Veja abaixo os campos que podem ser enviados na requisição.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe Recebidas",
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
      "name": "CTe Recebidas",
      "description": "Operações relacionadas a Conhecimentos de Transporte Eletrônicos recebidos"
    }
  ],
  "paths": {
    "/ctes_recebidas/{chave}/evento": {
      "post": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Evento",
        "description": "Com os eventos é possível vincular a um CT-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pelo CT-e.\n\nAtualmente está disponível o evento de **Apropriação de Crédito Presumido** (`apropriacao_credito_presumido`), que deve ser registrado pelo tomador do serviço para CT-e emitidos por TAC ou MEI utilizando NFF ou PAA. Este evento não possui cancelamento.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "emitir_evento_ctes_recebidas",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "description": "Chave de acesso do CT-e",
            "schema": {
              "type": "string",
              "example": "35191008165642000152570020004201831004201839"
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
                "tipo_evento": "apropriacao_credito_presumido",
                "valor_base_calculo_credito_presumido": 100,
                "codigo_credito_presumido": "02",
                "ibs_percentual_credito_presumido": 1,
                "ibs_valor_credito_presumido": 1,
                "cbs_percentual_credito_presumido": 2,
                "cbs_valor_credito_presumido": 2,
                "declaracao_pagamento": "Declaro que o pagamento foi efetuado ao transportador"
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
                "examples": {
                  "Autorizado": {
                    "value": {
                      "evento": "evento_apropriacao_credito_presumido_cte",
                      "status_sefaz": "135",
                      "mensagem_sefaz": "Evento registrado e vinculado a CT-e",
                      "status": "autorizado",
                      "caminho_xml_evento_apropriacao_credito_presumido_cte": "/arquivos_development/12345678000123_25/202611/XMLsRecebidos/35191008165642000152570020004201831004201839-apro-cred-pres-01-procEventoCTe.xml",
                      "numero_evento_apropriacao_credito_presumido_cte": 1,
                      "numero_protocolo": "135260000000001"
                    }
                  },
                  "Rejeitado pela SEFAZ": {
                    "value": {
                      "evento": "evento_apropriacao_credito_presumido_cte",
                      "status_sefaz": "629",
                      "mensagem_sefaz": "Rejeição: O tpEvento informado inválido.",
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
                  "Tipo de evento não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"tipo_evento\" não informado"
                    }
                  },
                  "Campo obrigatório não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Campo \"declaracao_pagamento\" não informado"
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
            "$ref": "#/components/responses/CTeRecebidaNaoEncontrada"
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "event_not_found",
                  "mensagem": "Evento destroy não encontrado para CT-e Recebido"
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
      "CTeRecebidaNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrada",
              "mensagem": "Documento fiscal não encontrado"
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
      "EventoRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "tipo_evento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "description": "Tipo do evento. Informar um dos códigos abaixo:\n\n  - apropriacao_credito_presumido: Apropriação de Crédito Presumido\n",
            "enum": [
              "apropriacao_credito_presumido"
            ],
            "example": "apropriacao_credito_presumido"
          },
          "valor_base_calculo_credito_presumido": {
            "type": "number",
            "format": "float",
            "description": "Valor total da base de cálculo da operação do crédito presumido (Campo obrigatório no evento apropriacao_credito_presumido).",
            "example": 100
          },
          "codigo_credito_presumido": {
            "type": "string",
            "pattern": "^\\d{2}$",
            "description": "Código de classificação do crédito presumido, com dois dígitos, conforme tabela cCredPres (Campo obrigatório no evento apropriacao_credito_presumido). Para CT-e com apropriação via evento utilize o código `02`.",
            "example": "02"
          },
          "ibs_percentual_credito_presumido": {
            "type": "number",
            "format": "float",
            "description": "Percentual do crédito presumido do IBS.",
            "example": 1
          },
          "ibs_valor_credito_presumido": {
            "type": "number",
            "format": "float",
            "description": "Valor do crédito presumido do IBS.",
            "example": 1
          },
          "cbs_percentual_credito_presumido": {
            "type": "number",
            "format": "float",
            "description": "Percentual do crédito presumido da CBS.",
            "example": 2
          },
          "cbs_valor_credito_presumido": {
            "type": "number",
            "format": "float",
            "description": "Valor do crédito presumido da CBS.",
            "example": 2
          },
          "declaracao_pagamento": {
            "type": "string",
            "description": "Declaração de pagamento ao transportador (Campo obrigatório no evento apropriacao_credito_presumido).",
            "example": "Declaro que o pagamento foi efetuado ao transportador"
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
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro"
          }
        }
      }
    }
  }
}
```