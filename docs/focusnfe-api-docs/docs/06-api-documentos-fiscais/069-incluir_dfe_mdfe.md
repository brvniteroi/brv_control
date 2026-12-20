<!-- Fonte: https://doc.focusnfe.com.br/reference/incluir_dfe_mdfe -->

---
updatedAt: 2026-10-22T19:48:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Incluir um DFe

É possível incluir um DF-e (documento fiscal eletrônico) adicional em um MDF-e autorizado (com indicativo de carregamento posterior).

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
    "/mdfe/{referencia}/inclusao_dfe": {
      "post": {
        "tags": [
          "MDFe"
        ],
        "summary": "Incluir um DFe",
        "description": "É possível incluir um DF-e (documento fiscal eletrônico) adicional em um MDF-e autorizado (com indicativo de carregamento posterior).\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "incluir_dfe_mdfe",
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
                  "protocolo",
                  "codigo_municipio_carregamento",
                  "documentos"
                ],
                "properties": {
                  "protocolo": {
                    "type": "string",
                    "description": "Número do Protocolo de Autorização do MDF-e."
                  },
                  "codigo_municipio_carregamento": {
                    "type": "string",
                    "description": "Código do Município de Carregamento."
                  },
                  "nome_municipio_carregamento": {
                    "type": "string",
                    "description": "Nome do Município de Carregamento."
                  },
                  "documentos": {
                    "type": "array",
                    "description": "Array com informações de cada documento que será inserido no MDF-e.",
                    "items": {
                      "type": "object",
                      "required": [
                        "codigo_municipio_descarregamento",
                        "chave_nfe"
                      ],
                      "properties": {
                        "codigo_municipio_descarregamento": {
                          "type": "string",
                          "description": "Código do Município de Descarregamento."
                        },
                        "nome_municipio_descarregamento": {
                          "type": "string",
                          "description": "Nome do Município de Descarregamento."
                        },
                        "chave_nfe": {
                          "type": "string",
                          "description": "Chave da NF-e."
                        }
                      }
                    }
                  }
                }
              },
              "example": {
                "protocolo": "110011000001101",
                "codigo_municipio_carregamento": "5107875",
                "documentos": [
                  {
                    "codigo_municipio_descarregamento": "5107875",
                    "chave_nfe": "51210810425282002508550010000186761100123456"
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