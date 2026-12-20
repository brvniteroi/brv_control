<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_ciot -->

---
updatedAt: 2026-12-16T15:45:46.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Consulta a situação de um CIOT declarado.

Retorna a situação salva da última declaração da referência e, se houver, do cancelamento. A consulta não envia nova requisição à ANTT.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CIOT",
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
      "name": "CIOT",
      "description": "Operações relacionadas ao CIOT (Código Identificador da Operação de Transporte), declarado à ANTT no Pagamento Eletrônico de Frete (PEF)."
    }
  ],
  "paths": {
    "/ciot/{referencia}": {
      "get": {
        "tags": [
          "CIOT"
        ],
        "summary": "Consultar",
        "description": "Consulta a situação de um CIOT declarado.\n\nRetorna a situação salva da última declaração da referência e, se houver, do cancelamento. A consulta não envia nova requisição à ANTT.\n",
        "operationId": "consultar_ciot",
        "parameters": [
          {
            "$ref": "#/components/parameters/Referencia"
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/CiotAutorizadoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/CiotCanceladoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/CiotErroAutorizacaoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/CiotProcessandoResponse"
                    }
                  ]
                },
                "examples": {
                  "Autorizado": {
                    "$ref": "#/components/examples/CiotAutorizadoResponse"
                  },
                  "Cancelado": {
                    "$ref": "#/components/examples/CiotCanceladoResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/CiotErroAutorizacaoResponse"
                  },
                  "Processando autorização": {
                    "$ref": "#/components/examples/CiotProcessandoResponse"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CiotNaoEncontrado"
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
    "parameters": {
      "Referencia": {
        "name": "referencia",
        "in": "path",
        "required": true,
        "description": "Referência do CIOT",
        "schema": {
          "type": "string",
          "example": "12345"
        }
      }
    },
    "responses": {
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
      },
      "CiotNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "CIOT não encontrado"
            }
          }
        }
      }
    },
    "schemas": {
      "CiotProcessandoResponse": {
        "title": "Processando autorização",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência do CIOT"
          },
          "status": {
            "type": "string",
            "description": "Situação do CIOT",
            "enum": [
              "processando_autorizacao"
            ]
          }
        }
      },
      "CiotAutorizadoResponse": {
        "title": "Autorizado",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência do CIOT"
          },
          "status": {
            "type": "string",
            "description": "Situação do CIOT",
            "enum": [
              "autorizado"
            ]
          },
          "status_antt": {
            "type": "string",
            "description": "Código de retorno da ANTT"
          },
          "mensagem_antt": {
            "type": "string",
            "description": "Mensagem de retorno da ANTT, como devolvida por ela"
          },
          "protocolo": {
            "type": "string",
            "description": "CIOT completo (16 dígitos): `id_operacao_transporte` seguido do `codigo_verificador`. É o valor a ser informado nos documentos de transporte, como o MDF-e."
          },
          "data_declaracao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da declaração"
          },
          "codigo_verificador": {
            "type": "string",
            "description": "Código verificador do CIOT gerado pela ANTT (4 dígitos)"
          },
          "aviso_transportador": {
            "type": "string",
            "description": "Aviso da ANTT para o transportador contratado. Quando presente, a ANTT exige que seja apresentado ao transportador e impresso no documento correspondente."
          }
        }
      },
      "CiotCanceladoResponse": {
        "title": "Cancelado",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência do CIOT"
          },
          "status": {
            "type": "string",
            "description": "Situação do CIOT",
            "enum": [
              "cancelado"
            ]
          },
          "status_antt": {
            "type": "string",
            "description": "Código de retorno da ANTT no cancelamento"
          },
          "mensagem_antt": {
            "type": "string",
            "description": "Mensagem de retorno da ANTT no cancelamento"
          },
          "protocolo": {
            "type": "string",
            "description": "CIOT completo (16 dígitos)"
          },
          "data_declaracao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da declaração"
          },
          "codigo_verificador": {
            "type": "string",
            "description": "Código verificador do CIOT gerado pela ANTT (4 dígitos)"
          },
          "aviso_transportador": {
            "type": "string",
            "description": "Aviso da ANTT para o transportador contratado"
          },
          "protocolo_cancelamento": {
            "type": "string",
            "description": "Protocolo do cancelamento na ANTT"
          },
          "data_cancelamento": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora do cancelamento"
          }
        }
      },
      "CiotErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência do CIOT"
          },
          "status": {
            "type": "string",
            "description": "Situação do CIOT",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_antt": {
            "type": "string",
            "description": "Código de retorno da ANTT. Pode conter mais de um código, separados por vírgula."
          },
          "mensagem_erros_antt": {
            "type": "array",
            "description": "Mensagens de rejeição da ANTT. A ANTT não relaciona cada mensagem a um código, e a quantidade de mensagens pode diferir da de códigos.",
            "items": {
              "type": "string"
            }
          },
          "protocolo": {
            "type": "string",
            "description": "Protocolo da rejeição na ANTT"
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
          }
        }
      }
    },
    "examples": {
      "CiotProcessandoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "12345",
          "status": "processando_autorizacao"
        }
      },
      "CiotAutorizadoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "12345",
          "status": "autorizado",
          "status_antt": "110",
          "mensagem_antt": "Dados inseridos com sucesso!",
          "protocolo": "1234567890123456",
          "data_declaracao": "2026-12-07T06:00:00-03:00",
          "codigo_verificador": "3456"
        }
      },
      "CiotCanceladoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "12345",
          "status": "cancelado",
          "status_antt": "110",
          "mensagem_antt": "Dados inseridos com sucesso!",
          "protocolo": "1234567890123456",
          "data_declaracao": "2026-12-07T06:00:00-03:00",
          "codigo_verificador": "3456",
          "protocolo_cancelamento": "C00000000000001",
          "data_cancelamento": "2026-12-07T16:18:56-03:00"
        }
      },
      "CiotErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "12345",
          "status": "erro_autorizacao",
          "status_antt": "205,215",
          "mensagem_erros_antt": [
            "Rejeição: O campo IdOperacaoTransporte é inválido.",
            "Rejeição: O campo JustificativaContingencia é obrigatório quando IndContingencia = true."
          ],
          "protocolo": "E00000000000001"
        }
      }
    }
  }
}
```