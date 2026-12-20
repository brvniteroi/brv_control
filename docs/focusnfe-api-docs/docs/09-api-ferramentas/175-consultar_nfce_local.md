<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfce_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar NFCe

Retorna os dados da NFCe associada à referência informada.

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
    "/v2/fiscal/nfce/{referencia}": {
      "get": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Consultar NFCe",
        "description": "Retorna os dados da NFCe associada à referência informada.",
        "operationId": "consultar_nfce_local",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência utilizada na emissão da NFCe.",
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
                  "$ref": "#/components/schemas/DocumentoFiscalResponse"
                },
                "example": {
                  "ref": "REFERENCIA-EXEMPLO",
                  "status": "autorizado",
                  "mensagem": "Documento localizado com sucesso.",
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
      "DocumentoFiscalResponse": {
        "title": "Documento fiscal",
        "type": "object",
        "additionalProperties": true,
        "description": "Estrutura retornada pela consulta do documento fiscal. O conteúdo pode variar conforme o tipo de documento e a versão do Comunicador Offline."
      }
    }
  }
}
```