<!-- Fonte: https://doc.focusnfe.com.br/reference/informar_desacordo_cte_recebida -->

---
updatedAt: 2026-09-29T19:12:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Informar desacordo

Você pode realizar a operação de desacordo em um conhecimento de transporte recebido.

**IMPORTANTE**: Conforme definido pela SEFAZ na NT 2022.001 do CT-e, se o tomador/destinatário for pessoa física (CPF cadastrado em nossa API paro CT-e recebidas) não poderá registrar o evento de desacordo desse tipo de documento via webservice. Essa ação deve ser realizada exclusivamente através da plataforma gov.br.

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
    "/ctes_recebidas/{chave}/desacordo": {
      "post": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Informar desacordo",
        "description": "Você pode realizar a operação de desacordo em um conhecimento de transporte recebido.\n\n**IMPORTANTE**: Conforme definido pela SEFAZ na NT 2022.001 do CT-e, se o tomador/destinatário for pessoa física (CPF cadastrado em nossa API paro CT-e recebidas) não poderá registrar o evento de desacordo desse tipo de documento via webservice. Essa ação deve ser realizada exclusivamente através da plataforma gov.br.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "informar_desacordo_cte_recebida",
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
                "$ref": "#/components/schemas/DesacordoRequest"
              },
              "examples": {
                "Desacordo": {
                  "$ref": "#/components/examples/Desacordo"
                }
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
                  "$ref": "#/components/schemas/DesacordoResponse"
                },
                "examples": {
                  "Evento registrado": {
                    "$ref": "#/components/examples/DesacordoRespostaEventoRegistrado"
                  },
                  "Duplicidade evento": {
                    "$ref": "#/components/examples/DesacordoRespostaDuplicidadeEvento"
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
                "example": {
                  "codigo": "requisicao_invalida",
                  "mensagem": "Parâmetro \"observacoes\" não informado"
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "description": "Ação não permitida",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "requisicao_invalida",
                  "mensagem": "Desacordo já registrado para este Documento Fiscal."
                }
              }
            }
          },
          "404": {
            "$ref": "#/components/responses/CTeRecebidaNaoEncontrada"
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
                  "mensagem": "Recebida requisição vazia quando eram esperados dados"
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
      "DesacordoRequest": {
        "title": "Solicitação de Desacordo",
        "type": "object",
        "required": [
          "observacoes"
        ],
        "properties": {
          "observacoes": {
            "type": "string",
            "minLength": 15,
            "maxLength": 255,
            "description": "Detalhes que motivaram o desacordo (mínimo de 15 caracteres e máximo de 255)",
            "example": "Observações referente ao desacordo informado"
          }
        }
      },
      "DesacordoResponse": {
        "title": "Resposta do Desacordo",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do desacordo",
            "example": "evento_registrado"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status da SEFAZ",
            "example": "135"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ",
            "example": "Evento registrado e vinculado a CT-e"
          },
          "protocolo": {
            "type": "string",
            "description": "Protocolo do recebimento na SEFAZ",
            "example": "891170005150285"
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
    },
    "examples": {
      "Desacordo": {
        "value": {
          "observacoes": "Observações referente ao desacordo informado"
        }
      },
      "DesacordoRespostaEventoRegistrado": {
        "value": {
          "status": "evento_registrado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a CT-e",
          "protocolo": "891170005150285"
        }
      },
      "DesacordoRespostaDuplicidadeEvento": {
        "value": {
          "status": "erro",
          "status_sefaz": "573",
          "mensagem_sefaz": "Rejeicao: Duplicidade de evento"
        }
      }
    }
  }
}
```