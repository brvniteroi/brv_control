<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfe_recebida_individual_pdf -->

---
updatedAt: 2026-07-30T14:51:22.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Baixar o DANFe

O PDF do DANFe **não é retornado no corpo** desta rota. A API responde com **HTTP 302 Found** e envia a URL do arquivo no cabeçalho **Location** (em geral URL **pré-assinada**).

Com um cliente que **segue redirecionamentos**, o download do PDF ocorre de forma transparente. Se o cliente **não** seguir, faça um novo **GET** usando apenas a URL de **Location** e **omitindo** o cabeçalho **Authorization** da Focus NFe — a URL já autoriza o acesso ao arquivo.

**Documentação interativa (ReadMe):** o “Try it” pode falhar, porque o servidor de destino do redirecionamento em geral **não aceita** o cabeçalho de autenticação da API. Para validar a integração, use **curl** ou outro cliente HTTP no seu ambiente.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe Recebidas",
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
      "name": "NFe Recebidas",
      "description": "Operações relacionadas às NFe recebidas e manifestação do destinatário (MDe)."
    }
  ],
  "paths": {
    "/nfes_recebidas/{chave}.pdf": {
      "get": {
        "tags": [
          "NFe Recebidas"
        ],
        "summary": "Baixar o DANFe",
        "description": "O PDF do DANFe **não é retornado no corpo** desta rota. A API responde com **HTTP 302 Found** e envia a URL do arquivo no cabeçalho **Location** (em geral URL **pré-assinada**).\n\nCom um cliente que **segue redirecionamentos**, o download do PDF ocorre de forma transparente. Se o cliente **não** seguir, faça um novo **GET** usando apenas a URL de **Location** e **omitindo** o cabeçalho **Authorization** da Focus NFe — a URL já autoriza o acesso ao arquivo.\n\n**Documentação interativa (ReadMe):** o “Try it” pode falhar, porque o servidor de destino do redirecionamento em geral **não aceita** o cabeçalho de autenticação da API. Para validar a integração, use **curl** ou outro cliente HTTP no seu ambiente.\n",
        "operationId": "consultar_nfe_recebida_individual_pdf",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Chave de acesso da NFe"
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/pdf": {
                "schema": {
                  "type": "string",
                  "format": "binary",
                  "description": "Arquivo PDF do DANFe da NFe"
                },
                "example": "%PDF-1.4\n...\n%%EOF\n"
              }
            }
          },
          "302": {
            "description": "Redirecionamento encontrado",
            "headers": {
              "Location": {
                "description": "URL absoluta do PDF do DANFe. Utilize-a para download direto quando a biblioteca não acompanhar redirecionamentos automaticamente.",
                "schema": {
                  "type": "string",
                  "format": "uri"
                }
              }
            },
            "content": {
              "text/html": {
                "schema": {
                  "type": "string",
                  "example": "<html><body>You are being <a href=\"https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/36030278000159_199947/202603/DANFEsRecebidos/32260314316995000109550010000034851109131237.pdf\">redirected</a>.</body></html>"
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfeRecebidaNaoEncontrada"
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
      "NfeRecebidaNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrada",
              "mensagem": "Documento fiscal não encontrado"
            }
          }
        }
      },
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
            "description": "Mensagem do erro"
          }
        }
      }
    }
  }
}
```