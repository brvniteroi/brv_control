<!-- Fonte: https://doc.focusnfe.com.br/reference/registrar_econf_nfce -->

---
updatedAt: 2026-10-22T19:49:01.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Registrar Conciliação Financeira (ECONF)

Registra um evento de Conciliação Financeira (ECONF) para uma NFC-e autorizada. Uso facultativo para demonstrar conformidade entre informações financeiras e documentos fiscais. Este método é **síncrono**.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFCe",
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
      "name": "NFCe",
      "description": "Operações relacionadas a Notas Fiscais de Consumidor Eletrônicas (NFC-e)"
    }
  ],
  "paths": {
    "/nfce/{referencia}/econf": {
      "post": {
        "tags": [
          "NFCe"
        ],
        "summary": "Registrar Conciliação Financeira (ECONF)",
        "description": "Registra um evento de Conciliação Financeira (ECONF) para uma NFC-e autorizada. Uso facultativo para demonstrar conformidade entre informações financeiras e documentos fiscais. Este método é **síncrono**.\n",
        "operationId": "registrar_econf_nfce",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFC-e",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/EconfRequest"
              },
              "example": {
                "detalhes_pagamento": [
                  {
                    "indicador_pagamento": "0",
                    "forma_pagamento": "01",
                    "descricao_pagamento": "Exemplo de evento de conciliaçào financeira",
                    "valor_pagamento": "1",
                    "data_pagamento": "2025-02-10",
                    "cnpj_transacional": "12345678000123",
                    "uf_transacional": "PR",
                    "cnpj_instituicao_financeira": "12345678000123",
                    "bandeira_operadora": "01",
                    "numero_autorizacao": "1234",
                    "cnpj_beneficiario": "12345678000123",
                    "uf_beneficiario": "PR"
                  }
                ]
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "ECONF registrado com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/EconfResponse"
                },
                "examples": {
                  "ECONF registrado": {
                    "$ref": "#/components/examples/EconfRegistrado"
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
                  "codigo": "nfe_nao_autorizada",
                  "mensagem": "Nota fiscal não autorizada"
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "$ref": "#/components/responses/PermissaoNegada"
          },
          "404": {
            "$ref": "#/components/responses/NotFound"
          },
          "415": {
            "$ref": "#/components/responses/InvalidMediaType"
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "erro_validacao_schema",
                  "mensagem": "18:0: ERROR: Element '{http://www.portalfiscal.inf.br/nfe}xPag': This element is not expected. Expected is one of ( {http://www.portalfiscal.inf.br/nfe}indPag, {http://www.portalfiscal.inf.br/nfe}tPag )."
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
      "InvalidMediaType": {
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
      },
      "NotFound": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nfce_nao_encontrada",
              "mensagem": "NFC-e não encontrada."
            }
          }
        }
      },
      "PermissaoNegada": {
        "description": "Ação não permitida",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "permissao_negada",
              "mensagem": "CNPJ do emitente não autorizado."
            }
          }
        }
      }
    },
    "examples": {
      "EconfRegistrado": {
        "value": {
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
          "status": "autorizado",
          "caminho_xml_conciliacao_financeira": "/arquivos/12345678000123/202502/XMLs/35250203916076000150550020000030031984736315-cf-01.xml",
          "numero_conciliacao_financeira": 1,
          "numero_protocolo": "335250000000445"
        }
      }
    },
    "schemas": {
      "ErrorResponse": {
        "title": "Resposta de erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva"
          },
          "erros": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "mensagem": {
                  "type": "string"
                },
                "campo": {
                  "type": "string"
                }
              }
            }
          }
        }
      },
      "EconfRequest": {
        "title": "Requisição ECONF",
        "type": "object",
        "required": [
          "detalhes_pagamento"
        ],
        "properties": {
          "detalhes_pagamento": {
            "type": "array",
            "minItems": 1,
            "maxItems": 100,
            "items": {
              "$ref": "#/components/schemas/DetalhePagamentoEconf"
            }
          }
        }
      },
      "DetalhePagamentoEconf": {
        "type": "object",
        "required": [
          "forma_pagamento",
          "valor_pagamento",
          "data_pagamento"
        ],
        "properties": {
          "indicador_pagamento": {
            "type": "string",
            "enum": [
              "0",
              "1"
            ],
            "description": "0: À vista; 1: A prazo"
          },
          "forma_pagamento": {
            "type": "string",
            "example": "01"
          },
          "descricao_pagamento": {
            "type": "string"
          },
          "valor_pagamento": {
            "type": "number"
          },
          "data_pagamento": {
            "type": "string",
            "format": "date"
          },
          "cnpj_transacional": {
            "type": "string"
          },
          "uf_transacional": {
            "type": "string"
          },
          "cnpj_instituicao_financeira": {
            "type": "string"
          },
          "bandeira_operadora": {
            "type": "string"
          },
          "numero_autorizacao": {
            "type": "string"
          },
          "cnpj_beneficiario": {
            "type": "string"
          },
          "uf_beneficiario": {
            "type": "string"
          }
        }
      },
      "EconfResponse": {
        "title": "Resposta ECONF",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string"
          },
          "mensagem_sefaz": {
            "type": "string"
          },
          "caminho_xml_conciliacao_financeira": {
            "type": "string"
          },
          "numero_conciliacao_financeira": {
            "type": "integer"
          },
          "numero_protocolo": {
            "type": "string"
          }
        }
      }
    }
  }
}
```