<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_evento_econf -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar Conciliação Financeira (ECONF)

Consulta um evento de Conciliação Financeira (ECONF) pelo número do protocolo.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe",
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
      "name": "NFe",
      "description": "Operações relacionadas a Notas Fiscais Eletrônicas (NFe)"
    }
  ],
  "paths": {
    "/nfe/{referencia}/econf/{numero_protocolo}": {
      "get": {
        "tags": [
          "NFe"
        ],
        "summary": "Consultar Conciliação Financeira (ECONF)",
        "description": "Consulta um evento de Conciliação Financeira (ECONF) pelo número do protocolo.\n",
        "operationId": "consultar_evento_econf",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFe",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          },
          {
            "name": "numero_protocolo",
            "in": "path",
            "required": true,
            "description": "Número do protocolo retornado no registro do ECONF",
            "schema": {
              "type": "string",
              "example": "335250000000445"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Dados do ECONF",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/EconfResponse"
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NotFound"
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
              "codigo": "nao_encontrado",
              "mensagem": "Nota fiscal não encontrada."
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
                "mensagem": {
                  "type": "string",
                  "description": "Mensagem do erro."
                },
                "campo": {
                  "type": "string",
                  "description": "Nome do campo que causou o erro."
                }
              }
            }
          }
        }
      },
      "EconfResponse": {
        "title": "Resposta Conciliação Financeira (ECONF)",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do evento",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ],
            "example": "autorizado"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status na SEFAZ",
            "example": "135"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ",
            "example": "Evento registrado e vinculado a NF-e"
          },
          "caminho_xml_conciliacao_financeira": {
            "type": "string",
            "description": "Caminho para download do XML",
            "example": "/arquivos/12345678000123/201906/XMLs/41190612345678000123550010000000221923094166-cf-01.xml"
          },
          "numero_conciliacao_financeira": {
            "type": "integer",
            "description": "Número sequencial do evento",
            "example": 1
          },
          "numero_protocolo": {
            "type": "string",
            "description": "Número do protocolo",
            "example": "335250000000445"
          }
        }
      }
    }
  }
}
```