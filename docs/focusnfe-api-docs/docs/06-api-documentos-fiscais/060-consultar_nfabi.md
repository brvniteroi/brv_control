<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfabi -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Consulta o status de uma NFe ABI emitida.

Retorna informações sobre o processamento da NFe ABI, incluindo status de autorização e os caminhos para download do XML e do DANFE-ABI.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe ABI",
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
      "name": "NFe ABI",
      "description": "Operações relacionadas à Nota Fiscal Eletrônica de Alienação de Bens Imóveis (NFe ABI), modelo 77, utilizada para documentar operações de alienação de bens imóveis. A NFe ABI possui um ambiente nacional único."
    }
  ],
  "paths": {
    "/nfabi/{referencia}": {
      "get": {
        "tags": [
          "NFe ABI"
        ],
        "summary": "Consultar",
        "description": "Consulta o status de uma NFe ABI emitida.\n\nRetorna informações sobre o processamento da NFe ABI, incluindo status de autorização e os caminhos para download do XML e do DANFE-ABI.\n",
        "operationId": "consultar_nfabi",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFe ABI",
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
                      "$ref": "#/components/schemas/NfabiResponseAutorizada"
                    },
                    {
                      "$ref": "#/components/schemas/NfabiCanceladaResponse"
                    },
                    {
                      "$ref": "#/components/schemas/NfabiErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Autorizada": {
                    "$ref": "#/components/examples/NfabiResponseAutorizada"
                  },
                  "Autorizada em contingência offline": {
                    "$ref": "#/components/examples/NfabiResponseContingencia"
                  },
                  "Cancelada": {
                    "$ref": "#/components/examples/NfabiCanceladaResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/NfabiErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfabiNaoEncontrada"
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
      "NfabiNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "NF-e ABI não encontrada"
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
      "NfabiResponseAutorizada": {
        "title": "Autorizada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFe ABI."
          },
          "status": {
            "type": "string",
            "description": "Status da NFe ABI",
            "enum": [
              "autorizado"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da NFe ABI, precedida do prefixo NFeABI"
          },
          "numero": {
            "type": "string",
            "description": "Número da NFe ABI"
          },
          "serie": {
            "type": "string",
            "description": "Série da NFe ABI"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da NFe ABI (77)"
          },
          "protocolo": {
            "type": "string",
            "description": "Número do protocolo de autorização. Ausente em contingência offline enquanto a NFe ABI não é efetivada."
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do XML da NFe ABI autorizada"
          },
          "caminho_danfeabi": {
            "type": "string",
            "description": "URL para download do DANFE-ABI (Documento Auxiliar da NF-e ABI) em PDF. Ausente quando tipo_impressao=0. Em contingência offline, o DANFE-ABI é gerado com a indicação de pendente de autorização e gerado novamente com o protocolo após a efetivação."
          },
          "contingencia_offline": {
            "type": "boolean",
            "description": "Indica que a NFe ABI foi emitida em contingência offline. Presente apenas nesse caso."
          },
          "contingencia_offline_efetivada": {
            "type": "boolean",
            "description": "Indica se a NFe ABI emitida em contingência offline já foi transmitida e autorizada pelo Ambiente Nacional. Presente apenas em contingência offline."
          }
        }
      },
      "NfabiCanceladaResponse": {
        "title": "Cancelada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFe ABI."
          },
          "status": {
            "type": "string",
            "description": "Status da NFe ABI",
            "enum": [
              "cancelado"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da NFe ABI, precedida do prefixo NFeABI"
          },
          "numero": {
            "type": "string",
            "description": "Número da NFe ABI"
          },
          "serie": {
            "type": "string",
            "description": "Série da NFe ABI"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da NFe ABI (77)"
          },
          "protocolo": {
            "type": "string",
            "description": "Número do protocolo de autorização"
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do XML da NFe ABI"
          },
          "caminho_danfeabi": {
            "type": "string",
            "description": "URL para download do DANFE-ABI (Documento Auxiliar da NF-e ABI) em PDF. Ausente quando tipo_impressao=0."
          },
          "caminho_xml_cancelamento": {
            "type": "string",
            "description": "URL para download do XML do evento de cancelamento"
          }
        }
      },
      "NfabiErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFe ABI."
          },
          "status": {
            "type": "string",
            "description": "Status da NFe ABI",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da NFe ABI, precedida do prefixo NFeABI"
          },
          "numero": {
            "type": "string",
            "description": "Número da NFe ABI"
          },
          "serie": {
            "type": "string",
            "description": "Série da NFe ABI"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da NFe ABI (77)"
          }
        }
      },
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
          }
        }
      }
    },
    "examples": {
      "NfabiResponseAutorizada": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da NFe ABI",
          "chave": "NFeABI26261012345678000123770010000000011012345674",
          "numero": "1",
          "serie": "1",
          "modelo": "77",
          "protocolo": "3262600000000001",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/XMLs/NFeABI26261012345678000123770010000000011012345674-nfabi.xml",
          "caminho_danfeabi": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/DANFEsABI/26261012345678000123770010000000011012345674-danfeabi.pdf"
        }
      },
      "NfabiResponseContingencia": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da NF-e ABI (contingência offline)",
          "chave": "NFeABI26261112345678000123770010000000019012345673",
          "numero": "1",
          "serie": "1",
          "modelo": "77",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202611/XMLs/NFeABI26261112345678000123770010000000019012345673-nfabi.xml",
          "caminho_danfeabi": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202611/DANFEsABI/26261112345678000123770010000000019012345673-danfeabi.pdf",
          "contingencia_offline": true,
          "contingencia_offline_efetivada": false
        }
      },
      "NfabiCanceladaResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "cancelado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a NF-e ABI",
          "chave": "NFeABI26261012345678000123770010000000011012345674",
          "numero": "1",
          "serie": "1",
          "modelo": "77",
          "protocolo": "3262600000000001",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/XMLs/NFeABI26261012345678000123770010000000011012345674-nfabi.xml",
          "caminho_danfeabi": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/DANFEsABI/26261012345678000123770010000000011012345674-danfeabi.pdf",
          "caminho_xml_cancelamento": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/XMLs/26261012345678000123770010000000011012345674-nfabi-evento.xml"
        }
      },
      "NfabiErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "erro_autorizacao",
          "status_sefaz": "204",
          "mensagem_sefaz": "Duplicidade de NF-e ABI",
          "chave": "NFeABI26261012345678000123770010000000011012345674",
          "numero": "1",
          "serie": "1",
          "modelo": "77"
        }
      }
    }
  }
}
```