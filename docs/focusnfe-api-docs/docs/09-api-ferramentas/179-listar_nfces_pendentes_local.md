<!-- Fonte: https://doc.focusnfe.com.br/reference/listar_nfces_pendentes_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Listar NFCes pendentes de efetivação

Lista as NFCes emitidas em contingência que ainda não foram efetivadas.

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
    "/v2/fiscal/nfce/pendentes": {
      "get": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Listar NFCes pendentes de efetivação",
        "description": "Lista as NFCes emitidas em contingência que ainda não foram efetivadas.",
        "operationId": "listar_nfces_pendentes_local",
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/NfcePendentesResponse"
                },
                "example": {
                  "pendentes": [
                    {
                      "ref": "REFERENCIA-EXEMPLO",
                      "status": "pendente",
                      "tipo_contingencia": "offline"
                    }
                  ]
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
      "NfcePendentesResponse": {
        "title": "NFCes pendentes",
        "type": "object",
        "properties": {
          "pendentes": {
            "type": "array",
            "items": {
              "type": "object",
              "additionalProperties": true
            },
            "description": "Lista de NFCes pendentes de efetivação."
          }
        }
      }
    }
  }
}
```