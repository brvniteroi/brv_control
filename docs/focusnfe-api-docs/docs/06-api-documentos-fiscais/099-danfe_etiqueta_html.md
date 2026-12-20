<!-- Fonte: https://doc.focusnfe.com.br/reference/danfe_etiqueta_html -->

---
updatedAt: 2026-09-29T19:02:48.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# DANFe Etiqueta HTML

Renderiza a DANFe Etiqueta HTML para o documento.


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
    "/nfe/{referencia}/danfe_etiqueta.html": {
      "get": {
        "tags": [
          "NFe"
        ],
        "summary": "DANFe Etiqueta HTML",
        "description": "Renderiza a DANFe Etiqueta HTML para o documento.\n",
        "operationId": "danfe_etiqueta_html",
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
          }
        ],
        "responses": {
          "200": {
            "description": "DANFe Etiqueta HTML",
            "content": {
              "application/html": {
                "schema": {
                  "type": "string",
                  "format": "binary",
                  "description": "Arquivo HTML do DANFe etiqueta da NFe"
                },
                "example": "<!DOCTYPE html>\n<html lang=\"pt-BR\">\n  <head>\n    <title>DANFE Simplificado - Etiqueta</title>\n  </head>\n\n  <body>\n    <div>DANFE SIMPLIFICADO - ETIQUETA</div>\n    <div>\n      <div>\n        <div>\n        </div>\n        <div>\n          <div>\n            <span>CHAVE DE ACESSO</span><br>\n            <span>0000 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000</span>\n          </div>\n          <div>\n            <span>PROTOCOLO DE AUTORIZAÇÃO</span><br>\n            <span>000000000000000 - 01/01/2026 00:00:00</span>\n          </div>\n        </div>\n      </div>\n    </div>\n\n    <table>\n      <tr>\n        <td>\n          <span>TIPO NF:</span>\n          <span>1 - SAÍDA</span>\n        </td>\n        <td>\n          <span>NÚMERO NF:</span>\n          <span>1</span>\n        </td>\n        <td>\n          <span>SÉRIE:</span>\n          <span>1</span>\n        </td>\n      </tr>\n      <tr>\n        <td>\n          <span>DATA EMISSÃO:</span>\n          <span>01/01/2026</span>\n        </td>\n          <td>\n            <span>VALOR TOTAL NF:</span>\n            <span>R$ R$ 1,00</span>\n          </td>\n      </tr>\n    </table>\n\n    <div>EMITENTE</div>\n    <div>\n      <div>\n        <span>NOME/RAZÃO SOCIAL:</span> <span>Teste Ltda</span>\n      </div>\n      <div>\n        <span>CNPJ/CPF:</span> <span>00.000.000/0000-00</span>\n        <span>IE:</span> <span>00000</span>\n        <span>FONE:</span> <span>(00) 00000-0000</span>\n      </div>\n      <div>\n        <span>ENDEREÇO:</span> <span>RUA FICTICIA, Nº 123, CENTRO</span>\n      </div>\n      <div>\n        <span>00.000-000</span>\n      </div>\n    </div>\n\n    <div>DESTINATÁRIO/REMETENTE</div>\n    <div>\n      <div>\n        <span>NOME/RAZÃO SOCIAL:</span> <span>NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL</span>\n      </div>\n      <div>\n        <span>CNPJ/CPF:</span> <span>000.0000.0000-00</span>\n      </div>\n      <div>\n        <span>ENDEREÇO:</span> <span>RUA FICTICIA, Nº 123, CENTRO</span>\n      </div>\n      <div>\n        <span>00.000-000</span>\n      </div>\n    </div>\n\n    <div>DADOS DOS PRODUTOS / SERVIÇOS</div>\n    <table>\n      <colgroup>\n        <col>\n        <col>\n        <col>\n        <col>\n        <col>\n        <col>\n      </colgroup>\n      <tr>\n        <th>CÓDIGO<br>PRODUTO</th>\n        <th>DESCRIÇÃO DO PRODUTO / SERVIÇO</th>\n        <th>UN</th>\n        <th>QUANT</th>\n        <th>VALOR<br>UNIT</th>\n        <th>VALOR<br>TOTAL</th>\n      </tr>\n        <tr>\n          <td>123</td>\n          <td>TESTE</td>\n          <td>un</td>\n          <td>1,00</td>\n          <td>1,00</td>\n          <td>1,00</td>\n        </tr>\n    </table>\n  </body>\n</html>\n"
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
      }
    }
  }
}
```