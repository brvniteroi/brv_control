<!-- Fonte: https://doc.focusnfe.com.br/reference/incluir_condutor_mdfe -->

---
updatedAt: 2026-10-22T19:48:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Incluir um condutor

É possível incluir um condutor adicional em um MDF-e.

Este endpoint possui retorno **síncrono**.

Veja abaixo os campos que podem ser enviados na requisição.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "MDFe",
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
      "name": "MDFe",
      "description": "Operações relacionadas ao Manifesto Eletrônico de Documentos Fiscais."
    }
  ],
  "paths": {
    "/mdfe/{referencia}/inclusao_condutor": {
      "post": {
        "tags": [
          "MDFe"
        ],
        "summary": "Incluir um condutor",
        "description": "É possível incluir um condutor adicional em um MDF-e.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "incluir_condutor_mdfe",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da MDFe",
            "schema": {
              "type": "string"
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
                  "nome",
                  "cpf"
                ],
                "properties": {
                  "nome": {
                    "type": "string",
                    "description": "Nome completo do condutor."
                  },
                  "cpf": {
                    "type": "string",
                    "description": "CPF do condutor."
                  }
                }
              },
              "example": {
                "nome": "João",
                "cpf": "12345678912"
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
                  "$ref": "#/components/schemas/EventoAutorizadoResponse"
                },
                "examples": {
                  "Autorizado": {
                    "$ref": "#/components/examples/EventoAutorizadoResponse"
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
                  "Não autorizado": {
                    "value": {
                      "$ref": "#/components/examples/NaoAutorizadoResponse"
                    }
                  },
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "parâmetro \"nome\" não informado."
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
            "$ref": "#/components/responses/NaoEncontradoResponse"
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
      "NaoEncontradoResponse": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "MDF-e não encontrado."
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
      "EventoAutorizadoResponse": {
        "title": "Evento Autorizado",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do evento.",
            "enum": [
              "incluido",
              "erro_inclusao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "O status da operação na SEFAZ."
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ detalhando o status."
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do arquivo XML do evento da MDFe, se aplicável."
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string"
          },
          "mensagem": {
            "type": "string"
          }
        }
      }
    },
    "examples": {
      "EventoAutorizadoResponse": {
        "value": {
          "status": "incluido",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a MDF-e",
          "caminho_xml": "https://focusnfe.s3-sa-east-1.amazonaws.com/arquivos/12345678000123/201805/XMLs/329180000006929_v03.00-eventoMDF-e.xml"
        }
      },
      "NaoAutorizadoResponse": {
        "value": {
          "codigo": "nao_autorizado",
          "mensagem": "MDF-e não autorizado."
        }
      }
    }
  }
}
```