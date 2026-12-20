<!-- Fonte: https://doc.focusnfe.com.br/reference/cancelar_nfce_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Cancelar NFCe

Cancela uma NFCe pela referência. O conteúdo do cancelamento deve informar a justificativa com 15 a 200 caracteres.

Utilizamos a mesma referência de emissão para o cancelamento, contudo, sua extensão é alterada para **.canc** e, em seu conteúdo, deve ser enviado a justificativa do cancelamento da nota contendo de 15 à 200 caracteres.

Após processado o cancelamento um arquivo com nome formado por 'referencia + _canc_ + timestamp' será gravado no diretório "retornos" contendo um JSON simples com o resultado da operação indicando se houve sucesso ou erro.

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
      "delete": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Cancelar NFCe",
        "description": "Cancela uma NFCe pela referência. O conteúdo do cancelamento deve informar a justificativa com 15 a 200 caracteres.\n\nUtilizamos a mesma referência de emissão para o cancelamento, contudo, sua extensão é alterada para **.canc** e, em seu conteúdo, deve ser enviado a justificativa do cancelamento da nota contendo de 15 à 200 caracteres.\n\nApós processado o cancelamento um arquivo com nome formado por 'referencia + _canc_ + timestamp' será gravado no diretório \"retornos\" contendo um JSON simples com o resultado da operação indicando se houve sucesso ou erro.",
        "operationId": "cancelar_nfce_local",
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
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/NfceCancelamentoRequest"
              },
              "example": {
                "justificativa": "Motivo por solicitar o cancelamento da sua NFCe."
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Documento cancelado com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/FiscalOperationResponse"
                },
                "example": {
                  "ref": "REFERENCIA-EXEMPLO",
                  "status": "cancelado",
                  "mensagem": "NFCe cancelada com sucesso.",
                  "cpf_cnpj_emitente": "00000000000000",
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
      },
      "NfceCancelamentoRequest": {
        "title": "Cancelamento de NFCe",
        "type": "object",
        "required": [
          "justificativa"
        ],
        "properties": {
          "justificativa": {
            "type": "string",
            "minLength": 15,
            "maxLength": 200,
            "description": "Justificativa do cancelamento."
          }
        }
      }
    }
  }
}
```