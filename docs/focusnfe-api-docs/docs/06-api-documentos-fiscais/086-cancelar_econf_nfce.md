<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_econf_nfce -->

---
updatedAt: 2026-10-22T19:49:01.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar ECONF

Cancela um evento de Conciliação Financeira (ECONF). O cancelamento deve ser feito na ordem dos envios (do mais antigo ao mais recente).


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
    "/nfce/{referencia}/econf/{numero_protocolo}": {
      "delete": {
        "tags": [
          "NFCe"
        ],
        "summary": "Cancelar ECONF",
        "description": "Cancela um evento de Conciliação Financeira (ECONF). O cancelamento deve ser feito na ordem dos envios (do mais antigo ao mais recente).\n",
        "operationId": "cancelar_econf_nfce",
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
          },
          {
            "name": "numero_protocolo",
            "in": "path",
            "required": true,
            "description": "Número do protocolo do ECONF",
            "schema": {
              "type": "string",
              "example": "335250000000445"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "ECONF cancelado com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/EconfCancelamentoResponse"
                },
                "example": {
                  "status_sefaz": "135",
                  "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
                  "status": "autorizado",
                  "caminho_xml_cancelamento_conciliacao_financeira": "/arquivos/12345678000123/202502/XMLs/3525020000076000150550020000030041206848679-cf-canc-06.xml",
                  "numero_cancelamento_conciliacao_financeira": 6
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
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "object_not_found",
                  "mensagem": "A nota fiscal não possui um evento de conciliação financeira vinculado a esse protocolo."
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
      "EconfCancelamentoResponse": {
        "title": "Resposta cancelamento ECONF",
        "type": "object",
        "properties": {
          "status": {
            "type": "string"
          },
          "status_sefaz": {
            "type": "string"
          },
          "mensagem_sefaz": {
            "type": "string"
          },
          "caminho_xml_cancelamento_conciliacao_financeira": {
            "type": "string"
          },
          "numero_cancelamento_conciliacao_financeira": {
            "type": "integer"
          }
        }
      }
    }
  }
}
```