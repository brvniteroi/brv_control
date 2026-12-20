<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_cte -->

---
updatedAt: 2026-10-22T19:38:09.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir Evento

Com os eventos é possível vincular a um CT-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pelo CT-e.

O tipo do evento é informado pelo parâmetro `tipo_evento`. Atualmente o único evento disponível é o **Insucesso na Entrega** (`insucesso_entrega`), que indica o insucesso na entrega da carga pelo transportador e é exclusivo da versão 4.00 do CT-e.

Este endpoint possui retorno **síncrono**.

Veja abaixo os campos que podem ser enviados na requisição.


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
      "post": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Emitir Evento",
        "description": "Com os eventos é possível vincular a um CT-e qualquer ato, realizado por agente envolvido ou relacionado com a operação acobertada pelo CT-e.\n\nO tipo do evento é informado pelo parâmetro `tipo_evento`. Atualmente o único evento disponível é o **Insucesso na Entrega** (`insucesso_entrega`), que indica o insucesso na entrega da carga pelo transportador e é exclusivo da versão 4.00 do CT-e.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "emitir_evento_cte",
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
                "$ref": "#/components/schemas/EventoCteRequest"
              },
              "example": {
                "tipo_evento": "insucesso_entrega",
                "data_tentativa_entrega": "2026-10-19T10:00:00-03:00",
                "numero_tentativa": 1,
                "motivo_insucesso": 4,
                "justificativa_insucesso": "Recebedor ausente no endereço informado.",
                "latitude": "-23.5505",
                "longitude": "-46.6333",
                "hash_tentativa_entrega": "SGVsbG8gV29ybGQgSGVsbG8=",
                "data_hash_tentativa_entrega": "2026-10-19T10:00:00-03:00",
                "notas_fiscais": [
                  {
                    "chave_nfe": "35230912345678000199550010000000011000000017"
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
                  "$ref": "#/components/schemas/EventoCteResponse"
                },
                "example": {
                  "evento": "evento_insucesso_entrega_cte",
                  "status_sefaz": "135",
                  "mensagem_sefaz": "Evento registrado e vinculado ao CT-e",
                  "status": "autorizado",
                  "caminho_xml_evento_insucesso_entrega_cte": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202510/XMLs/35230912345678000199570010000000011000000017_110190-procEventoCTe.xml",
                  "numero_evento_insucesso_entrega_cte": 1,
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
                  "Já cancelada": {
                    "value": {
                      "codigo": "already_processed",
                      "mensagem": "A CT-e já foi cancelada."
                    }
                  },
                  "Evento não encontrado": {
                    "value": {
                      "codigo": "event_not_found",
                      "mensagem": "Evento insucesso_entrega não encontrado para CT-e."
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
      "EventoCteRequest": {
        "title": "Campos de envio de evento",
        "type": "object",
        "required": [
          "tipo_evento"
        ],
        "properties": {
          "tipo_evento": {
            "type": "string",
            "description": "Tipo do evento. Informar um dos códigos abaixo:\n\n  - insucesso_entrega: Indica o insucesso na entrega da carga pelo transportador (exclusivo da versão 4.00 do CT-e)\n",
            "enum": [
              "insucesso_entrega"
            ],
            "example": "insucesso_entrega"
          },
          "data_tentativa_entrega": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da tentativa de entrega, no formato AAAA-MM-DDThh:mm:ssTZD. Obrigatório para o evento `insucesso_entrega`.",
            "example": "2026-10-19T10:00:00-03:00"
          },
          "numero_tentativa": {
            "type": "integer",
            "description": "Número da tentativa de entrega que não teve sucesso.",
            "example": 1
          },
          "motivo_insucesso": {
            "type": "integer",
            "description": "Motivo do insucesso na entrega:\n\n  - 1: Recebedor não encontrado\n  - 2: Recusa do recebedor\n  - 3: Endereço inexistente\n  - 4: Outros (exige informar a justificativa)\n",
            "enum": [
              1,
              2,
              3,
              4
            ],
            "example": 4
          },
          "justificativa_insucesso": {
            "type": "string",
            "minLength": 15,
            "maxLength": 256,
            "description": "Justificativa do motivo de insucesso. Informar apenas quando `motivo_insucesso` for igual a 4.",
            "example": "Recebedor ausente no endereço informado."
          },
          "latitude": {
            "type": "string",
            "description": "Latitude do ponto de entrega.",
            "example": "-23.5505"
          },
          "longitude": {
            "type": "string",
            "description": "Longitude do ponto de entrega.",
            "example": "-46.6333"
          },
          "hash_tentativa_entrega": {
            "type": "string",
            "description": "Hash (SHA1) em Base64 resultante da concatenação da chave de acesso do CT-e com o Base64 da imagem capturada na tentativa de entrega.",
            "example": "SGVsbG8gV29ybGQgSGVsbG8="
          },
          "data_hash_tentativa_entrega": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de geração do hash da tentativa de entrega, no formato AAAA-MM-DDThh:mm:ssTZD.",
            "example": "2026-10-19T10:00:00-03:00"
          },
          "notas_fiscais": {
            "type": "array",
            "description": "Lista das NF-e que não tiveram sucesso na entrega ao destinatário. Informar apenas para CT-e com tipo de serviço Normal.",
            "items": {
              "type": "object",
              "properties": {
                "chave_nfe": {
                  "type": "string",
                  "description": "Chave de acesso da NF-e com insucesso na tentativa de entrega.",
                  "example": "35230912345678000199550010000000011000000017"
                }
              }
            }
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