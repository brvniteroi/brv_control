<!-- Fonte: https://doc.focusnfe.com.br/reference/encerrar_mdfe -->

---
updatedAt: 2026-10-22T19:48:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Encerrar

Após o término da operação, o MDF-e deverá ser obrigatoriamente encerrado.

O evento de encerramento possui uma função diferente do evento de cancelamento. O encerramento indica que a operação foi concluída, já o cancelamento indica que a operação foi finalizada antes mesmo de iniciar.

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
    "/mdfe/{referencia}/encerrar": {
      "post": {
        "tags": [
          "MDFe"
        ],
        "summary": "Encerrar",
        "description": "Após o término da operação, o MDF-e deverá ser obrigatoriamente encerrado.\n\nO evento de encerramento possui uma função diferente do evento de cancelamento. O encerramento indica que a operação foi concluída, já o cancelamento indica que a operação foi finalizada antes mesmo de iniciar.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "encerrar_mdfe",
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
                  "data",
                  "sigla_uf",
                  "nome_municipio"
                ],
                "properties": {
                  "data": {
                    "type": "string",
                    "description": "Data do encerramento."
                  },
                  "sigla_uf": {
                    "type": "string",
                    "description": "UF do município de encerramento."
                  },
                  "nome_municipio": {
                    "type": "string",
                    "description": "Nome do município de encerramento."
                  }
                }
              },
              "example": {
                "data": "2025-01-01",
                "sigla_uf": "SP",
                "nome_municipio": "São Paulo"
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
                    "$ref": "#/components/examples/EncerramentoAutorizadoResponse"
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
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Já Encerrado": {
                    "value": {
                      "codigo": "mdfe_ja_encerrado",
                      "mensagem": "MDF-e já encerrado."
                    }
                  },
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "parâmetro \"data\" não informado."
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
      "EncerramentoAutorizadoResponse": {
        "value": {
          "status": "encerrado",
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