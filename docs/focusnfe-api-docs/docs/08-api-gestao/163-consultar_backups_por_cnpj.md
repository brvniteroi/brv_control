<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_backups_por_cnpj -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar por CNPJ

Retorna a lista de arquivos de backup mensais disponíveis para o CNPJ informado.
Cada item contém os caminhos para baixar os arquivos ZIP de DANFEs (NFe) e XMLs (NFe, NFCe, CTe e MDFe).


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Backups",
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
      "name": "Backups",
      "description": "Operações relacionadas aos backups de documentos fiscais (NFe, NFCe, CTe e MDFe)"
    }
  ],
  "paths": {
    "/backups/{cnpj}.json": {
      "get": {
        "tags": [
          "Backups"
        ],
        "summary": "Consultar por CNPJ",
        "description": "Retorna a lista de arquivos de backup mensais disponíveis para o CNPJ informado.\nCada item contém os caminhos para baixar os arquivos ZIP de DANFEs (NFe) e XMLs (NFe, NFCe, CTe e MDFe).\n",
        "operationId": "consultar_backups_por_cnpj",
        "parameters": [
          {
            "name": "cnpj",
            "in": "path",
            "required": true,
            "description": "CNPJ da empresa, sem pontuação. Aceita o CNPJ alfanumérico: 12 posições com letras maiúsculas ou números, seguidas de 2 dígitos verificadores numéricos.",
            "schema": {
              "type": "string",
              "pattern": "^[A-Z0-9]{12}[0-9]{2}$"
            },
            "example": "12345678000123"
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/BackupListResponse"
                },
                "example": [
                  {
                    "mes": "202501",
                    "danfes": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123/202501/danfes.zip",
                    "xmls": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123/202501/xmls.zip"
                  },
                  {
                    "mes": "202412",
                    "danfes": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123/202412/danfes.zip",
                    "xmls": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123/202412/xmls.zip"
                  }
                ]
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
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
      }
    },
    "schemas": {
      "BackupListResponse": {
        "title": "Lista de backups",
        "type": "array",
        "description": "Lista de backups mensais disponíveis",
        "items": {
          "$ref": "#/components/schemas/BackupItem"
        }
      },
      "BackupItem": {
        "title": "Backup",
        "type": "object",
        "properties": {
          "mes": {
            "type": "string",
            "description": "Mês do backup no formato AAAAMM",
            "pattern": "^[0-9]{6}$"
          },
          "danfes": {
            "type": "string",
            "description": "Caminho para baixar o arquivo ZIP com as DANFEs geradas (NFe)"
          },
          "xmls": {
            "type": "string",
            "description": "Caminho para baixar o arquivo ZIP com os XMLs gerados (NFe, NFCe, CTe e MDFe)"
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva do erro"
          }
        }
      }
    }
  }
}
```