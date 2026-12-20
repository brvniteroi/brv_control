<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfse -->

---
updatedAt: 2026-10-22T19:49:26.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Após enviar uma nota, você poderá usar a operação de consulta para verificar se a nota está em processamento ou se já foi processada.

Como retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status da nota.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFSe",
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
      "name": "NFSe",
      "description": "Operações relacionadas a Notas Fiscais de Serviços Eletrônicas (NFSe)"
    }
  ],
  "paths": {
    "/nfse/{referencia}": {
      "get": {
        "tags": [
          "NFSe"
        ],
        "summary": "Consultar",
        "description": "Após enviar uma nota, você poderá usar a operação de consulta para verificar se a nota está em processamento ou se já foi processada.\n\nComo retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status da nota.\n",
        "operationId": "consultar_nfse",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFSe",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/ProcessandoAutorizacaoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/AutorizadaResponse"
                    },
                    {
                      "$ref": "#/components/schemas/CanceladaResponse"
                    },
                    {
                      "$ref": "#/components/schemas/ErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Processando autorização": {
                    "$ref": "#/components/examples/ProcessandoAutorizacaoResponse"
                  },
                  "Autorizada": {
                    "$ref": "#/components/examples/AutorizadaResponse"
                  },
                  "Cancelada": {
                    "$ref": "#/components/examples/CanceladaResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/ErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "404": {
            "$ref": "#/components/responses/NfseNaoEncontrada"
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
      "NfseNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "Nota fiscal não encontrada"
            }
          }
        }
      }
    },
    "schemas": {
      "ProcessandoAutorizacaoResponse": {
        "title": "Processando autorização",
        "type": "object",
        "properties": {
          "cnpj_prestador": {
            "type": "string",
            "description": "CNPJ do prestador"
          },
          "ref": {
            "type": "string",
            "description": "Referência da NFSe"
          },
          "numero_rps": {
            "type": "string",
            "description": "Número do RPS"
          },
          "serie_rps": {
            "type": "string",
            "description": "Série do RPS"
          },
          "tipo_rps": {
            "type": "string",
            "description": "Tipo do RPS"
          },
          "status": {
            "type": "string",
            "description": "Status da NFSe"
          }
        }
      },
      "AutorizadaResponse": {
        "title": "Autorizada",
        "type": "object",
        "properties": {
          "cnpj_prestador": {
            "type": "string",
            "description": "CNPJ do prestador"
          },
          "ref": {
            "type": "string",
            "description": "Referência da NFSe"
          },
          "numero_rps": {
            "type": "string",
            "description": "Número do RPS"
          },
          "serie_rps": {
            "type": "string",
            "description": "Série do RPS"
          },
          "tipo_rps": {
            "type": "string",
            "description": "Tipo do RPS"
          },
          "status": {
            "type": "string",
            "description": "Status da NFSe",
            "enum": [
              "autorizado"
            ]
          },
          "numero": {
            "type": "string",
            "description": "Número da NFSe",
            "example": "1"
          },
          "codigo_verificacao": {
            "type": "string",
            "description": "Código de verificação da NFSe"
          },
          "data_emissao": {
            "type": "string",
            "description": "Data da emissão da NFSe"
          },
          "url": {
            "type": "string",
            "description": "URL do espelho da NFSe"
          },
          "caminho_xml_nota_fiscal": {
            "type": "string",
            "description": "Caminho do XML da NFSe"
          },
          "url_danfse": {
            "type": "string",
            "description": "Caminho do XML da NFSe"
          }
        }
      },
      "CanceladaResponse": {
        "title": "Cancelada",
        "type": "object",
        "properties": {
          "cnpj_prestador": {
            "type": "string",
            "description": "CNPJ do prestador"
          },
          "ref": {
            "type": "string",
            "description": "Referência da NFSe"
          },
          "numero_rps": {
            "type": "string",
            "description": "Número do RPS"
          },
          "serie_rps": {
            "type": "string",
            "description": "Série do RPS"
          },
          "tipo_rps": {
            "type": "string",
            "description": "Tipo do RPS"
          },
          "status": {
            "type": "string",
            "description": "Status da NFSe",
            "enum": [
              "cancelado"
            ]
          },
          "numero": {
            "type": "string",
            "description": "Número da NFSe",
            "example": "1"
          },
          "codigo_verificacao": {
            "type": "string",
            "description": "Código de verificação da NFSe"
          },
          "data_emissao": {
            "type": "string",
            "description": "Data da emissão da NFSe"
          },
          "url": {
            "type": "string",
            "description": "URL do espelho da NFSe"
          },
          "caminho_xml_nota_fiscal": {
            "type": "string",
            "description": "Caminho do XML da NFSe"
          },
          "caminho_xml_cancelamento": {
            "type": "string",
            "description": "Caminho do XML de cancelamento da NFSe"
          },
          "url_danfse": {
            "type": "string",
            "description": "Caminho do XML da NFSe"
          }
        }
      },
      "ErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "cnpj_prestador": {
            "type": "string",
            "description": "CNPJ do prestador"
          },
          "ref": {
            "type": "string",
            "description": "Referência da NFSe"
          },
          "numero_rps": {
            "type": "string",
            "description": "Número do RPS"
          },
          "serie_rps": {
            "type": "string",
            "description": "Série do RPS"
          },
          "tipo_rps": {
            "type": "string",
            "description": "Tipo do RPS"
          },
          "status": {
            "type": "string",
            "description": "Status da NFSe"
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros",
            "items": {
              "$ref": "#/components/schemas/ErrorResponse"
            }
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
          },
          "correcao": {
            "type": "string",
            "description": "Correção do erro"
          }
        }
      }
    },
    "examples": {
      "ProcessandoAutorizacaoResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "numero_rps": "1",
          "serie_rps": "1",
          "tipo_rps": "1",
          "status": "processando_autorizacao"
        }
      },
      "AutorizadaResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "numero_rps": "1",
          "serie_rps": "1",
          "tipo_rps": "1",
          "status": "autorizado",
          "numero": "1",
          "codigo_verificacao": "ABC123",
          "data_emissao": "2025-01-01T10:00:00-03:00",
          "url": "https://api.focusnfe.com.br/notas_fiscais_servico/chave_nfse.html",
          "caminho_xml_nota_fiscal": "/arquivos/12345678901_123/202501/XMLsNFSe/chave_nfse.xml",
          "url_danfse": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678901_123/202501/DANFSEs/chave_nfse.pdf"
        }
      },
      "CanceladaResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "numero_rps": "1",
          "serie_rps": "1",
          "tipo_rps": "1",
          "status": "cancelado",
          "numero": "1",
          "codigo_verificacao": "ABC123",
          "data_emissao": "2025-01-01T10:00:00-03:00",
          "url": "https://api.focusnfe.com.br/notas_fiscais_servico/chave_nfse.html",
          "caminho_xml_nota_fiscal": "/arquivos/12345678901_123/202501/XMLsNFSe/chave_nfse.xml",
          "caminho_xml_cancelamento": "/arquivos/12345678901_123/202501/XMLsNFSe/chave_nfse.xml",
          "url_danfse": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678901_123/202501/DANFSEs/chave_nfse.pdf"
        }
      },
      "ErroAutorizacaoResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "numero_rps": "1",
          "serie_rps": "1",
          "tipo_rps": "1",
          "status": "erro_autorizacao",
          "erros": [
            {
              "codigo": "L99",
              "mensagem": "Regime Especial de Tributação ausente/inválido",
              "correcao": "Corrija o Regime Especial de Tributação"
            }
          ]
        }
      }
    }
  }
}
```