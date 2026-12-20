<!-- Fonte: https://doc.focusnfe.com.br/reference/importar_nfe -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Importar NFe

Importa uma NFe a partir de seu XML.

Na importação é feita apenas a validação da empresa emitente, esta empresa deve estar 
cadastrada previamente para aceitar as importações. Não há necessidade de ter um 
certificado digital instalado para aceitar a importação.

Caso a nota seja validada corretamente, a nota será importada e estará disponível para 
receber outras operações como cancelamento ou carta de correção.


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
    "/nfe/importacao": {
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Importar NFe",
        "description": "Importa uma NFe a partir de seu XML.\n\nNa importação é feita apenas a validação da empresa emitente, esta empresa deve estar \ncadastrada previamente para aceitar as importações. Não há necessidade de ter um \ncertificado digital instalado para aceitar a importação.\n\nCaso a nota seja validada corretamente, a nota será importada e estará disponível para \nreceber outras operações como cancelamento ou carta de correção.\n",
        "operationId": "importar_nfe",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": false,
            "description": "Referência única da NFe. Se não informado, será utilizada a chave da nota.",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/xml": {
              "schema": {
                "type": "string",
                "description": "Conteúdo do XML da NFe"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "NFe importada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/NFeConsultaResponse"
                }
              }
            }
          },
          "400": {
            "description": "Requisição inválida",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Nota já importada": {
                    "value": {
                      "codigo": "nota_ja_existente",
                      "mensagem": "Esta nota já foi importada (ref: ref_1)."
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "415": {
            "$ref": "#/components/responses/InvalidMediaType"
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
      "InvalidMediaType": {
        "description": "O tipo de mídia especificado no cabeçalho Content-Type da requisição não é suportado pelo servidor.",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "formato_invalido",
              "mensagem": "Recebida requisição vazia quando eram esperados dados."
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
      "NFeConsultaResponse": {
        "title": "Resposta Consulta NFe",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência da emissão"
          },
          "status": {
            "type": "string",
            "description": "Status da NFe:\n- processando_autorizacao: A nota ainda está em processamento\n- autorizado: A nota foi autorizada\n- cancelado: O documento foi cancelado\n- erro_autorizacao: Houve um erro de autorização\n- denegado: O documento foi denegado\n",
            "enum": [
              "processando_autorizacao",
              "autorizado",
              "cancelado",
              "erro_autorizacao",
              "denegado"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status na SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ"
          },
          "chave_nfe": {
            "type": "string",
            "description": "Chave da NFe"
          },
          "numero": {
            "type": "string",
            "description": "Número da nota fiscal"
          },
          "serie": {
            "type": "string",
            "description": "Série da nota fiscal"
          },
          "caminho_xml_nota_fiscal": {
            "type": "string",
            "description": "Caminho para download do XML"
          },
          "caminho_danfe": {
            "type": "string",
            "description": "Caminho para download do DANFe"
          },
          "caminho_xml_cancelamento": {
            "type": "string",
            "description": "Caminho para download do XML de cancelamento"
          },
          "caminho_xml_carta_correcao": {
            "type": "string",
            "description": "Caminho para download do XML da carta de correção",
            "example": "/arquivos/12345678000123/201906/XMLs/41190612345678000123550010000000221923094166-cce-1.xml"
          },
          "caminho_pdf_carta_correcao": {
            "type": "string",
            "description": "Caminho para download do PDF da carta de correção",
            "example": "/notas_fiscais/NFe411906012345678000123550010000000221923094166/cartas_correcao/1.pdf"
          },
          "numero_carta_correcao": {
            "type": "integer",
            "description": "Número da carta de correção"
          },
          "requisicao_nota_fiscal": {
            "type": "object",
            "description": "Dados completos da requisição (quando completa=1)"
          },
          "protocolo_nota_fiscal": {
            "type": "object",
            "description": "Dados completos do protocolo (quando completa=1)"
          },
          "requisicao_cancelamento": {
            "type": "object",
            "description": "Dados da requisição de cancelamento (quando completa=1)"
          },
          "protocolo_cancelamento": {
            "type": "object",
            "description": "Dados do protocolo de cancelamento (quando completa=1)"
          },
          "requisicao_carta_correcao": {
            "type": "object",
            "description": "Dados da requisição de CCe (quando completa=1)"
          },
          "protocolo_carta_correcao": {
            "type": "object",
            "description": "Dados do protocolo de CCe (quando completa=1)"
          }
        }
      }
    }
  }
}
```