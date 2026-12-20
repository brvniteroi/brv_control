<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_mdfe -->

---
updatedAt: 2026-10-22T19:48:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Após enviar um MDF-e, você poderá usar a operação de consulta para verificar se ele está em processamento ou se já foi processado.

Como retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do MDF-e.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "MDFe",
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
      "name": "MDFe",
      "description": "Operações relacionadas ao Manifesto Eletrônico de Documentos Fiscais."
    }
  ],
  "paths": {
    "/mdfe/{referencia}": {
      "get": {
        "tags": [
          "MDFe"
        ],
        "summary": "Consultar",
        "description": "Após enviar um MDF-e, você poderá usar a operação de consulta para verificar se ele está em processamento ou se já foi processado.\n\nComo retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do MDF-e.\n",
        "operationId": "consultar_mdfe",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da MDFe",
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
                      "$ref": "#/components/schemas/AutorizadoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/EncerradoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/CanceladoResponse"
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
                  "Autorizado": {
                    "$ref": "#/components/examples/AutorizadoResponse"
                  },
                  "Encerrado": {
                    "$ref": "#/components/examples/EncerradoResponse"
                  },
                  "Cancelado": {
                    "$ref": "#/components/examples/CanceladoResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/ErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NaoEncontradoResponse"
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
      "NaoEncontradoResponse": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "MDF-e não encontrado."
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
      "ProcessandoAutorizacaoResponse": {
        "title": "Processando autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente."
          },
          "ref": {
            "type": "string",
            "description": "Referência única da MDFe-e."
          },
          "status": {
            "type": "string",
            "description": "Status da MDFe-e."
          }
        }
      },
      "AutorizadoResponse": {
        "title": "Autorizado",
        "type": "object",
        "properties": {
          "ref": {
            "type": "string",
            "description": "Referência da MDFe."
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente da MDFe."
          },
          "status": {
            "type": "string",
            "description": "Status do processamento da MDFe na API."
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo servidor da SEFAZ."
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva retornada pelo servidor da SEFAZ."
          },
          "chave": {
            "type": "string",
            "description": "A chave de acesso de 44 dígitos da MDFe autorizado."
          },
          "numero": {
            "type": "string",
            "description": "O número da MDFe autorizado."
          },
          "serie": {
            "type": "string",
            "description": "A série da MDFe autorizado."
          },
          "modelo": {
            "type": "string",
            "description": "O modelo do documento fiscal."
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do arquivo XML da MDFe autorizado."
          },
          "caminho_damdfe": {
            "type": "string",
            "description": "URL para download do arquivo PDF do DAMDFE (Documento Auxiliar da MDFe)."
          }
        }
      },
      "EncerradoResponse": {
        "title": "Encerrado",
        "type": "object",
        "properties": {
          "ref": {
            "type": "string",
            "description": "Referência da MDFe."
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente da MDFe."
          },
          "status": {
            "type": "string",
            "description": "Status do processamento da MDFe na API."
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo servidor da SEFAZ."
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva retornada pelo servidor da SEFAZ."
          },
          "chave": {
            "type": "string",
            "description": "A chave de acesso de 44 dígitos da MDFe autorizado."
          },
          "numero": {
            "type": "string",
            "description": "O número da MDFe autorizado."
          },
          "serie": {
            "type": "string",
            "description": "A série da MDFe autorizado."
          },
          "modelo": {
            "type": "string",
            "description": "O modelo do documento fiscal."
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do arquivo XML da MDFe autorizado."
          },
          "caminho_damdfe": {
            "type": "string",
            "description": "URL para download do arquivo PDF do DAMDFE (Documento Auxiliar da MDFe)."
          },
          "caminho_xml_encerramento": {
            "type": "string",
            "description": "URL para download do arquivo XML de encerramento da MDFe, quando aplicável."
          }
        }
      },
      "CanceladoResponse": {
        "title": "Cancelado",
        "type": "object",
        "properties": {
          "ref": {
            "type": "string",
            "description": "Referência da MDFe."
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente da MDFe."
          },
          "status": {
            "type": "string",
            "description": "Status do processamento da MDFe na API."
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo servidor da SEFAZ."
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva retornada pelo servidor da SEFAZ."
          },
          "chave": {
            "type": "string",
            "description": "A chave de acesso de 44 dígitos da MDFe autorizado."
          },
          "numero": {
            "type": "string",
            "description": "O número da MDFe autorizado."
          },
          "serie": {
            "type": "string",
            "description": "A série da MDFe autorizado."
          },
          "modelo": {
            "type": "string",
            "description": "O modelo do documento fiscal."
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do arquivo XML da MDFe autorizado."
          },
          "caminho_damdfe": {
            "type": "string",
            "description": "URL para download do arquivo PDF do DAMDFE (Documento Auxiliar da MDFe)."
          },
          "caminho_xml_cancelamento": {
            "type": "string",
            "description": "URL para download do arquivo XML de cancelamento da MDFe, quando aplicável."
          }
        }
      },
      "ErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "ref": {
            "type": "string",
            "description": "Referência da MDFe."
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente da MDFe."
          },
          "status": {
            "type": "string",
            "description": "Status do processamento da MDFe na API."
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo servidor da SEFAZ."
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva retornada pelo servidor da SEFAZ."
          },
          "chave": {
            "type": "string",
            "description": "A chave de acesso de 44 dígitos da MDFe autorizado."
          },
          "numero": {
            "type": "string",
            "description": "O número da MDFe autorizado."
          },
          "serie": {
            "type": "string",
            "description": "A série da MDFe autorizado."
          },
          "modelo": {
            "type": "string",
            "description": "O modelo do documento fiscal."
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string"
          },
          "mensagem": {
            "type": "string"
          }
        }
      }
    },
    "examples": {
      "ProcessandoAutorizacaoResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "status": "processando_autorizacao"
        }
      },
      "AutorizadoResponse": {
        "value": {
          "ref": "123456",
          "cnpj_emitente": "12345678000123",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso do MDF-e",
          "chave": "MDFe33250412345678000123580010000000951670566970",
          "numero": 1,
          "serie": 1,
          "modelo": 58,
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/XMLs/MDFe33250412345678000123580010000000951670566970-mdfe.xml",
          "caminho_damdfe": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/DAMDFEs/33250412345678000123580010000000951670566970-mdfe.pdf"
        }
      },
      "EncerradoResponse": {
        "value": {
          "ref": "123456",
          "cnpj_emitente": "12345678000123",
          "status": "encerrado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado ao MDF-e",
          "chave": "MDFe33250412345678000123580010000000951670566970",
          "numero": 1,
          "serie": 1,
          "modelo": 58,
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/XMLs/MDFe33250412345678000123580010000000951670566970-mdfe.xml",
          "caminho_damdfe": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/DAMDFEs/33250412345678000123580010000000951670566970-mdfe.pdf",
          "caminho_xml_encerramento": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/XMLs/123250000009123_v03.00-eventoMDFe.xml"
        }
      },
      "CanceladoResponse": {
        "value": {
          "ref": "123456",
          "cnpj_emitente": "12345678000123",
          "status": "cancelado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado ao MDF-e",
          "chave": "MDFe33250412345678000123580010000000951670566970",
          "numero": 1,
          "serie": 1,
          "modelo": 58,
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/XMLs/MDFe33250412345678000123580010000000951670566970-mdfe.xml",
          "caminho_damdfe": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/DAMDFEs/33250412345678000123580010000000951670566970-mdfe.pdf",
          "caminho_xml_cancelamento": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos_development/12345678000123_152/202504/XMLs/123250000009123_v03.00-eventoMDFe.xml"
        }
      },
      "ErroAutorizacaoResponse": {
        "value": {
          "ref": "123456",
          "cnpj_emitente": "12345678000123",
          "status": "erro_autorizacao",
          "status_sefaz": "611",
          "mensagem_sefaz": "Rejeição: Existe MDF-e não encerrado para esta placa, tipo de emitente e UF descarregamento",
          "chave": "MDFe33250412345678000123580010000000951670566970",
          "numero": 1,
          "serie": 1,
          "modelo": 58
        }
      }
    }
  }
}
```