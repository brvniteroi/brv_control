<!-- Fonte: https://doc.focusnfe.com.br/reference/gerar_pdf_nfce_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Gerar espelho PDF da NFCe

Gera o espelho da NFCe em PDF.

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
    "/v2/fiscal/nfce/{chave_nfe}.pdf": {
      "get": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Gerar espelho PDF da NFCe",
        "description": "Gera o espelho da NFCe em PDF.",
        "operationId": "gerar_pdf_nfce_local",
        "parameters": [
          {
            "name": "chave_nfe",
            "in": "path",
            "required": true,
            "description": "Chave da NFCe.",
            "schema": {
              "type": "string",
              "example": "12345678901234567890123456789012345678901234"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "PDF gerado com sucesso",
            "content": {
              "application/pdf": {
                "schema": {
                  "type": "string",
                  "format": "binary"
                },
                "example": "%PDF-1.7\n%âãÏÓ\n...\n%EOF\n"
              }
            }
          }
        }
      }
    }
  }
}
```