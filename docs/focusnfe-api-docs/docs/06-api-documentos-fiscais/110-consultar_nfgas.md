<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfgas -->

---
updatedAt: 2026-05-21T11:54:04.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Após enviar uma NFGás, você poderá usar a operação de consulta para verificar se ela está em processamento ou se já foi processada.

Como retorno você receberá os campos descritos abaixo, de acordo com o status da nota.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFGás (Beta)",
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
      "name": "NFGás (Beta)",
      "description": "Operações relacionadas à Nota Fiscal Eletrônica do Gás (NFGás)."
    }
  ],
  "paths": {
    "/nfgas/{referencia}": {
      "get": {
        "tags": [
          "NFGás (Beta)"
        ],
        "summary": "Consultar",
        "description": "Após enviar uma NFGás, você poderá usar a operação de consulta para verificar se ela está em processamento ou se já foi processada.\n\nComo retorno você receberá os campos descritos abaixo, de acordo com o status da nota.\n",
        "operationId": "consultar_nfgas",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFGás",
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
                      "$ref": "#/components/schemas/NfgasResponseProcessando"
                    },
                    {
                      "$ref": "#/components/schemas/NfgasResponseAutorizada"
                    },
                    {
                      "$ref": "#/components/schemas/CanceladaResponse"
                    },
                    {
                      "$ref": "#/components/schemas/ErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Processando autorização": {
                    "$ref": "#/components/examples/NfgasResponseProcessando"
                  },
                  "Autorizada": {
                    "$ref": "#/components/examples/NfgasResponseAutorizada"
                  },
                  "Cancelada": {
                    "$ref": "#/components/examples/CanceladaResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/ErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfgasNaoEncontrada"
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
      "NfgasNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "não_encontrado",
              "mensagem": "NFGás não encontrada."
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
      "NfgasResponseProcessando": {
        "title": "Processando autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFGás."
          },
          "status": {
            "type": "string",
            "description": "Status da NFGás"
          }
        }
      },
      "NfgasResponseAutorizada": {
        "title": "Autorizada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFGás."
          },
          "status": {
            "type": "string",
            "description": "Status da NFGás"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "chave": {
            "type": "string",
            "description": "Chave da NFGás"
          },
          "numero": {
            "type": "string",
            "description": "Número da NFGás"
          },
          "serie": {
            "type": "string",
            "description": "Série da NFGás"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da NFGás"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML da NFGás"
          },
          "caminho_danfgas": {
            "type": "string",
            "description": "Caminho do DANFGas da NFGás"
          }
        }
      },
      "CanceladaResponse": {
        "title": "Cancelada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFGás."
          },
          "status": {
            "type": "string",
            "description": "Status da NFGás",
            "enum": [
              "cancelada"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "chave": {
            "type": "string",
            "description": "Chave da NFGás"
          },
          "numero": {
            "type": "string",
            "description": "Número da NFGás"
          },
          "serie": {
            "type": "string",
            "description": "Série da NFGás"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da NFGás"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML da NFGás"
          },
          "caminho_danfgas": {
            "type": "string",
            "description": "Caminho do DANFGas da NFGás"
          },
          "caminho_xml_cancelamento": {
            "type": "string",
            "description": "Caminho do XML de cancelamento da NFGás"
          }
        }
      },
      "ErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFGás."
          },
          "status": {
            "type": "string",
            "description": "Status da NFGás",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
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
            "description": "Codigo do erro."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro."
          }
        }
      }
    },
    "examples": {
      "NfgasResponseProcessando": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "processando_autorizacao"
        }
      },
      "NfgasResponseAutorizada": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizada",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da NFGás",
          "chave": "NFGas31250738079401000232570010000000071621015277",
          "numero": "1",
          "serie": "1",
          "modelo": "76",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/NFGas31250738079401000232570010000000071621015277-nfgas.xml",
          "caminho_danfgas": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/NFGas31250738079401000232570010000000071621015277.pdf"
        }
      },
      "CanceladaResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "cancelada",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado à NFGás",
          "chave": "NFGas31250738079401000232570010000000071621015277",
          "numero": "1",
          "serie": "1",
          "modelo": "76",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/NFGas31250738079401000232570010000000071621015277-nfgas.xml",
          "caminho_danfgas": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/NFGas31250738079401000232570010000000071621015277.pdf",
          "caminho_xml_cancelamento": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/NFGas31250738079401000232570010000000071621015277-can.xml"
        }
      },
      "ErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "erro_autorizacao",
          "status_sefaz": "598",
          "mensagem_sefaz": "Rejeição: Total da NFGás difere do somatório dos valores que compõe o valor total",
          "erros": [
            {
              "codigo": "",
              "mensagem": "Total da NFGás difere do somatório dos valores que compõe o valor total"
            }
          ]
        }
      }
    }
  }
}
```