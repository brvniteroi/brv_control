<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_dce -->

---
updatedAt: 2026-05-18T12:22:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Consulta o status de uma DCe emitida.

Retorna informações sobre o processamento da DCe, incluindo status de autorização, caminhos para download do XML e DACE.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "DCe",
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
      "name": "DCe",
      "description": "Operações relacionadas à Declaração de Conteúdo Eletrônica (DCe), modelo 99, utilizada para acompanhar o transporte de mercadorias por não contribuintes do ICMS."
    }
  ],
  "paths": {
    "/dce/{referencia}": {
      "get": {
        "tags": [
          "DCe"
        ],
        "summary": "Consultar",
        "description": "Consulta o status de uma DCe emitida.\n\nRetorna informações sobre o processamento da DCe, incluindo status de autorização, caminhos para download do XML e DACE.\n",
        "operationId": "consultar_dce",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da DCe",
            "schema": {
              "type": "string"
            }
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
                      "$ref": "#/components/schemas/DceResponseAutorizada"
                    },
                    {
                      "$ref": "#/components/schemas/DceCanceladaResponse"
                    },
                    {
                      "$ref": "#/components/schemas/DceErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Autorizada": {
                    "$ref": "#/components/examples/DceResponseAutorizada"
                  },
                  "Cancelada": {
                    "$ref": "#/components/examples/DceCanceladaResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/DceErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/DceNaoEncontrada"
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
      "DceNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "DCe não encontrada."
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
      "DceResponseAutorizada": {
        "title": "Autorizada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da DCe."
          },
          "status": {
            "type": "string",
            "description": "Status da DCe"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da DCe (44 dígitos)"
          },
          "numero": {
            "type": "string",
            "description": "Número da DCe"
          },
          "serie": {
            "type": "string",
            "description": "Série da DCe"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da DCe (99)"
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do XML da DCe autorizada"
          },
          "caminho_dace": {
            "type": "string",
            "description": "URL para download da DACE (Declaração Auxiliar de Conteúdo Eletrônica)"
          },
          "caminho_dace_resumido": {
            "type": "string",
            "description": "URL para download da DACE (Declaração Auxiliar de Conteúdo Eletrônica) resumida"
          }
        }
      },
      "DceCanceladaResponse": {
        "title": "Cancelada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da DCe."
          },
          "status": {
            "type": "string",
            "description": "Status da DCe",
            "enum": [
              "cancelado"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da DCe"
          },
          "numero": {
            "type": "string",
            "description": "Número da DCe"
          },
          "serie": {
            "type": "string",
            "description": "Série da DCe"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da DCe (99)"
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do XML da DCe"
          },
          "caminho_dace": {
            "type": "string",
            "description": "URL para download do DACE"
          },
          "caminho_xml_cancelamento": {
            "type": "string",
            "description": "URL para download do XML de cancelamento"
          }
        }
      },
      "DceErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da DCe."
          },
          "status": {
            "type": "string",
            "description": "Status da DCe",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros de validação ou rejeição",
            "items": {
              "$ref": "#/components/schemas/ErrorResponse"
            }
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
      "DceResponseAutorizada": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da DCe",
          "chave": "DCe41260312345678000123990010000000011921015277",
          "numero": "1",
          "serie": "1",
          "modelo": "99",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dce.xml",
          "caminho_dace": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dace.pdf",
          "caminho_dace_resumida": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dace-resumida.pdf"
        }
      },
      "DceCanceladaResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "cancelado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a DCe",
          "chave": "DCe41260312345678000123990010000000011921015277",
          "numero": "1",
          "serie": "1",
          "modelo": "99",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dce.xml",
          "caminho_dace": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dace.pdf",
          "caminho_xml_cancelamento": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-can.xml"
        }
      },
      "DceErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "erro_autorizacao",
          "status_sefaz": "598",
          "mensagem_sefaz": "Rejeição: Total da DCe difere do somatório dos valores dos itens",
          "erros": [
            {
              "codigo": "",
              "mensagem": "Total da DCe difere do somatório dos valores dos itens"
            }
          ]
        }
      }
    }
  }
}
```