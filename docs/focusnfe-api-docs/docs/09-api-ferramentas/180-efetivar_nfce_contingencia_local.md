<!-- Fonte: https://doc.focusnfe.com.br/reference/efetivar_nfce_contingencia_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Efetivar NFCe em contingência

Tenta efetivar manualmente uma NFCe emitida em contingência offline.

# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Comunicador Offline",
    "version": "3.4.0-beta",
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
      "url": "http://localhost:{porta}",
      "description": "API Local do Comunicador Offline",
      "variables": {
        "porta": {
          "default": "55555",
          "description": "Porta configurada no Comunicador Offline. Se nenhuma porta válida for atribuída, o aplicativo escolhe uma porta disponível automaticamente."
        }
      }
    }
  ],
  "tags": [
    {
      "name": "API Local NFCe",
      "description": "Operações locais para emissão, consulta e contingência de NFCe"
    }
  ],
  "paths": {
    "/v2/fiscal/nfce/{referencia}/efetivar": {
      "put": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Efetivar NFCe em contingência",
        "description": "Tenta efetivar manualmente uma NFCe emitida em contingência offline.",
        "operationId": "efetivar_nfce_contingencia_local",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFCe emitida em contingência.",
            "schema": {
              "type": "string",
              "example": "REFERENCIA-EXEMPLO"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/FiscalOperationResponse"
                },
                "example": {
                  "ref": "REFERENCIA-EXEMPLO",
                  "status": "autorizado",
                  "mensagem": "NFCe efetivada com sucesso.",
                  "chave_nfe": "12345678901234567890123456789012345678901234",
                  "numero": "123"
                }
              }
            }
          }
        }
      }
    }
  },
  "components": {
    "schemas": {
      "FiscalOperationResponse": {
        "title": "Resultado da operação fiscal",
        "type": "object",
        "properties": {
          "ref": {
            "type": "string",
            "description": "Referência do documento fiscal."
          },
          "status": {
            "type": "string",
            "description": "Status da operação."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva do resultado da operação."
          },
          "cpf_cnpj_emitente": {
            "type": "string",
            "description": "CPF ou CNPJ do emitente vinculado ao documento."
          },
          "chave_nfe": {
            "type": "string",
            "description": "Chave do documento fiscal autorizado."
          },
          "chave_nfe_cancelamento": {
            "type": "string",
            "description": "Chave do evento de cancelamento, quando houver."
          },
          "numero": {
            "type": "string",
            "description": "Número do documento fiscal."
          }
        }
      }
    }
  }
}
```