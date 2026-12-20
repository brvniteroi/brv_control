<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cte_cte_os -->

---
updatedAt: 2026-07-08T16:55:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Após enviar um CT-e, CT-e OS ou CT-e Simplificado, você poderá usar a operação de consulta para verificar se ele está em processamento ou se já foi processado.

Como retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do CT-e.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe/CTeOs",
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
      "name": "CTe/CTeOs",
      "description": "Operações relacionadas ao Conhecimento de Transporte Eletrônico (CT-e, CT-e OS e CT-e Simplificado)."
    }
  ],
  "paths": {
    "/cte/{referencia}": {
      "get": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Consultar",
        "description": "Após enviar um CT-e, CT-e OS ou CT-e Simplificado, você poderá usar a operação de consulta para verificar se ele está em processamento ou se já foi processado.\n\nComo retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do CT-e.\n",
        "operationId": "consultar_cte_cte_os",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência do CTe",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "completa",
            "in": "query",
            "required": false,
            "description": "Se informado o valor 1, retorna os dados completos da nota, caso esses estejam disponíveis. Caso contrário, retorna apenas os dados resumidos.",
            "schema": {
              "type": "string",
              "enum": [
                1,
                0
              ],
              "example": "1"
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
                      "$ref": "#/components/schemas/AutorizadaResumidoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/AutorizadaCompletoResponse"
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
                  "Autorizado": {
                    "$ref": "#/components/examples/AutorizadaResumidoResponse"
                  },
                  "Autorizado completo": {
                    "$ref": "#/components/examples/AutorizadaCompletoResponse"
                  },
                  "Cancelado": {
                    "$ref": "#/components/examples/CanceladaResponse"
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
            "$ref": "#/components/responses/CteNaoEncontrado"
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
      "CteNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "CT-e não encontrado."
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
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única do CT-e."
          },
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS"
          }
        }
      },
      "AutorizadaResumidoResponse": {
        "title": "Autorizado Resumido",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única do CT-e."
          },
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "chave": {
            "type": "string",
            "description": "Chave do CTe/CTeOS"
          },
          "numero": {
            "type": "string",
            "description": "Número do CTe/CTeOS"
          },
          "serie": {
            "type": "string",
            "description": "Série do CTe/CTeOS"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do CTe/CTeOS"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML do CTe/CTeOS"
          },
          "caminho_dacte": {
            "type": "string",
            "description": "Caminho do DACTe do CTe/CTeOS"
          }
        }
      },
      "CteConsultaProtocoloCompleto": {
        "title": "Protocolo CT-e (consulta completa)",
        "type": "object",
        "properties": {
          "versao": {
            "type": "string"
          },
          "id_tag": {
            "type": "string"
          },
          "ambiente": {
            "type": "string"
          },
          "versao_aplicativo": {
            "type": "string"
          },
          "chave": {
            "type": "string"
          },
          "data_recebimento": {
            "type": "string",
            "format": "date-time"
          },
          "protocolo": {
            "type": "string"
          },
          "digest_value": {
            "type": "string"
          },
          "status": {
            "type": "string"
          },
          "motivo": {
            "type": "string"
          }
        }
      },
      "CteConsultaComponenteValor": {
        "type": "object",
        "properties": {
          "nome": {
            "type": "string"
          },
          "valor": {
            "type": "string"
          }
        }
      },
      "CteConsultaQuantidade": {
        "type": "object",
        "properties": {
          "codigo_unidade_medida": {
            "type": "string"
          },
          "tipo_medida": {
            "type": "string"
          },
          "quantidade": {
            "type": "string"
          }
        }
      },
      "CteConsultaNfeVinculada": {
        "type": "object",
        "properties": {
          "chave_nfe": {
            "type": "string"
          },
          "unidades_carga": {
            "type": "array",
            "items": {}
          },
          "unidades_transporte": {
            "type": "array",
            "items": {}
          }
        }
      },
      "CteConsultaPessoaAutorizada": {
        "type": "object",
        "properties": {
          "cnpj": {
            "type": "string"
          }
        }
      },
      "CteConsultaRequisicaoCompleta": {
        "title": "Requisição CT-e (consulta completa)",
        "type": "object",
        "properties": {
          "versao": {
            "type": "string"
          },
          "chave_cte": {
            "type": "string"
          },
          "uf": {
            "type": "string"
          },
          "codigo_unico": {
            "type": "string"
          },
          "cfop": {
            "type": "string"
          },
          "natureza_operacao": {
            "type": "string"
          },
          "modelo": {
            "type": "string"
          },
          "serie": {
            "type": "string"
          },
          "numero": {
            "type": "string"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time"
          },
          "formato_impressao": {
            "type": "string"
          },
          "forma_emissao": {
            "type": "string"
          },
          "digito_verificador": {
            "type": "string"
          },
          "ambiente": {
            "type": "string"
          },
          "tipo_documento": {
            "type": "string"
          },
          "processo_emissao": {
            "type": "string"
          },
          "versao_aplicativo": {
            "type": "string"
          },
          "codigo_municipio_envio": {
            "type": "string"
          },
          "municipio_envio": {
            "type": "string"
          },
          "uf_envio": {
            "type": "string"
          },
          "modal": {
            "type": "string"
          },
          "tipo_servico": {
            "type": "string"
          },
          "codigo_municipio_inicio": {
            "type": "string"
          },
          "municipio_inicio": {
            "type": "string"
          },
          "uf_inicio": {
            "type": "string"
          },
          "codigo_municipio_fim": {
            "type": "string"
          },
          "municipio_fim": {
            "type": "string"
          },
          "uf_fim": {
            "type": "string"
          },
          "retirar_mercadoria": {
            "type": "string"
          },
          "indicador_inscricao_estadual_tomador": {
            "type": "string"
          },
          "servico_tomador3": {
            "type": "string"
          },
          "passagens": {
            "type": "array",
            "items": {}
          },
          "observacao": {
            "type": "string"
          },
          "observacoes_contribuinte": {
            "type": "array",
            "items": {}
          },
          "observacoes_fisco": {
            "type": "array",
            "items": {}
          },
          "cnpj_emitente": {
            "type": "string"
          },
          "inscricao_estadual_emitente": {
            "type": "string"
          },
          "nome_emitente": {
            "type": "string"
          },
          "nome_fantasia_emitente": {
            "type": "string"
          },
          "logradouro_emitente": {
            "type": "string"
          },
          "numero_emitente": {
            "type": "string"
          },
          "bairro_emitente": {
            "type": "string"
          },
          "codigo_municipio_emitente": {
            "type": "string"
          },
          "municipio_emitente": {
            "type": "string"
          },
          "cep_emitente": {
            "type": "string"
          },
          "uf_emitente": {
            "type": "string"
          },
          "telefone_emitente": {
            "type": "string"
          },
          "regime_tributario_emitente": {
            "type": "string"
          },
          "cnpj_remetente": {
            "type": "string"
          },
          "inscricao_estadual_remetente": {
            "type": "string"
          },
          "nome_remetente": {
            "type": "string"
          },
          "logradouro_remetente": {
            "type": "string"
          },
          "numero_remetente": {
            "type": "string"
          },
          "complemento_remetente": {
            "type": "string"
          },
          "bairro_remetente": {
            "type": "string"
          },
          "codigo_municipio_remetente": {
            "type": "string"
          },
          "municipio_remetente": {
            "type": "string"
          },
          "cep_remetente": {
            "type": "string"
          },
          "uf_remetente": {
            "type": "string"
          },
          "codigo_pais_remetente": {
            "type": "string"
          },
          "pais_remetente": {
            "type": "string"
          },
          "cnpj_expedidor": {
            "type": "string"
          },
          "inscricao_estadual_expedidor": {
            "type": "string"
          },
          "nome_expedidor": {
            "type": "string"
          },
          "logradouro_expedidor": {
            "type": "string"
          },
          "numero_expedidor": {
            "type": "string"
          },
          "bairro_expedidor": {
            "type": "string"
          },
          "codigo_municipio_expedidor": {
            "type": "string"
          },
          "municipio_expedidor": {
            "type": "string"
          },
          "cep_expedidor": {
            "type": "string"
          },
          "uf_expedidor": {
            "type": "string"
          },
          "codigo_pais_expedidor": {
            "type": "string"
          },
          "pais_expedidor": {
            "type": "string"
          },
          "cpf_destinatario": {
            "type": "string"
          },
          "inscricao_estadual_destinatario": {
            "type": "string"
          },
          "nome_destinatario": {
            "type": "string"
          },
          "logradouro_destinatario": {
            "type": "string"
          },
          "numero_destinatario": {
            "type": "string"
          },
          "bairro_destinatario": {
            "type": "string"
          },
          "codigo_municipio_destinatario": {
            "type": "string"
          },
          "municipio_destinatario": {
            "type": "string"
          },
          "cep_destinatario": {
            "type": "string"
          },
          "uf_destinatario": {
            "type": "string"
          },
          "codigo_pais_destinatario": {
            "type": "string"
          },
          "pais_destinatario": {
            "type": "string"
          },
          "valor_total": {
            "type": "string"
          },
          "valor_receber": {
            "type": "string"
          },
          "componentes_valor": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/CteConsultaComponenteValor"
            }
          },
          "valor_total_tributos": {
            "type": "string"
          },
          "ibs_cbs_situacao_tributaria": {
            "type": "string"
          },
          "ibs_cbs_classificacao_tributaria": {
            "type": "string"
          },
          "ibs_cbs_base_calculo": {
            "type": "string"
          },
          "ibs_uf_aliquota": {
            "type": "string"
          },
          "ibs_uf_valor": {
            "type": "string"
          },
          "ibs_mun_aliquota": {
            "type": "string"
          },
          "ibs_mun_valor": {
            "type": "string"
          },
          "ibs_valor_total": {
            "type": "number"
          },
          "cbs_aliquota": {
            "type": "string"
          },
          "cbs_valor": {
            "type": "string"
          },
          "valor_total_dfe": {
            "type": "string"
          },
          "valor_total_carga": {
            "type": "string"
          },
          "produto_predominante": {
            "type": "string"
          },
          "quantidades": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/CteConsultaQuantidade"
            }
          },
          "nfs": {
            "type": "array",
            "items": {}
          },
          "nfes": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/CteConsultaNfeVinculada"
            }
          },
          "outros_documentos": {
            "type": "array",
            "items": {}
          },
          "dces": {
            "type": "array",
            "items": {}
          },
          "emissores_documento_transporte_anterior": {
            "type": "array",
            "items": {}
          },
          "versao_modal": {
            "type": "string"
          },
          "veiculos_transportados": {
            "type": "array",
            "items": {}
          },
          "duplicatas": {
            "type": "array",
            "items": {}
          },
          "ctes_multimodais_vinculados": {
            "type": "array",
            "items": {}
          },
          "pessoas_autorizadas": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/CteConsultaPessoaAutorizada"
            }
          },
          "cnpj_responsavel_tecnico": {
            "type": "string"
          },
          "contato_responsavel_tecnico": {
            "type": "string"
          },
          "email_responsavel_tecnico": {
            "type": "string",
            "format": "email"
          },
          "telefone_responsavel_tecnico": {
            "type": "string"
          },
          "qrcode": {
            "type": "string",
            "format": "uri"
          },
          "icms_situacao_tributaria": {
            "type": "string"
          }
        }
      },
      "AutorizadaCompletoResponse": {
        "title": "Autorizado Completo",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única do CT-e."
          },
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS",
            "enum": [
              "autorizado"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "chave": {
            "type": "string",
            "description": "Chave do CTe/CTeOS"
          },
          "numero": {
            "type": "string",
            "description": "Número do CTe/CTeOS"
          },
          "serie": {
            "type": "string",
            "description": "Série do CTe/CTeOS"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do CTe/CTeOS"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML do CTe/CTeOS"
          },
          "caminho_dacte": {
            "type": "string",
            "description": "Caminho do DACTe do CTe/CTeOS"
          },
          "requisicao": {
            "description": "Payload completo da requisição de emissão (quando completa=1 na consulta).",
            "allOf": [
              {
                "$ref": "#/components/schemas/CteConsultaRequisicaoCompleta"
              }
            ]
          },
          "protocolo": {
            "description": "Dados do protocolo de autorização na SEFAZ (quando completa=1).",
            "allOf": [
              {
                "$ref": "#/components/schemas/CteConsultaProtocoloCompleto"
              }
            ]
          }
        }
      },
      "CanceladaResponse": {
        "title": "Cancelada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única do CT-e."
          },
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS",
            "enum": [
              "cancelado"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "chave": {
            "type": "string",
            "description": "Chave do CT-e"
          },
          "numero": {
            "type": "string",
            "description": "Número do CT-e"
          },
          "serie": {
            "type": "string",
            "description": "Série do CT-e"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do CT-e"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML do CT-e"
          },
          "caminho_dacte": {
            "type": "string",
            "description": "Caminho do DACTe do CT-e"
          },
          "caminho_xml_cancelamento": {
            "type": "string",
            "description": "Caminho do XML de cancelamento do CT-e"
          }
        }
      },
      "ErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única do CT-e."
          },
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros de validação ou rejeição",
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
                "numero_correcao": {
                  "type": "integer",
                  "description": "Número da correção com erro."
                },
                "erros": {
                  "type": "array",
                  "description": "Lista de mensagens de erro associadas à correção.",
                  "items": {
                    "type": "string"
                  }
                }
              }
            }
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
      "AutorizadaResumidoResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "status": "processando_autorizacao",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso do CT-e",
          "chave": "CTe31250712345678000123570010000000071621015277",
          "numero": "1",
          "serie": "1",
          "modelo": "57",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277-cte.xml",
          "caminho_dacte": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277.pdf"
        }
      },
      "AutorizadaCompletoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "11710642",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso do CT-e",
          "chave": "CTe31260312345678000123570030066900111190677945",
          "numero": "6690011",
          "serie": "3",
          "modelo": "57",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_48070/202603/XMLs/CTe31260312345678000123570030066900111190677945-cte.xml",
          "caminho_dacte": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_48070/202603/DACTEs/31260312345678000123570030066900111190677945.pdf",
          "requisicao": {
            "versao": "4.00",
            "chave_cte": "CTe31260312345678000123570030066900111190677945",
            "uf": "31",
            "codigo_unico": "19067794",
            "cfop": "6353",
            "natureza_operacao": "PRESTACAO DE SERVICO DE TRANSPORTE A ESTABELECIMENTO COMERCI",
            "modelo": "57",
            "serie": "3",
            "numero": "6690011",
            "data_emissao": "2026-03-30T12:18:40-03:00",
            "formato_impressao": "1",
            "forma_emissao": "1",
            "digito_verificador": "5",
            "ambiente": "1",
            "tipo_documento": "0",
            "processo_emissao": "0",
            "versao_aplicativo": "0.1.0",
            "codigo_municipio_envio": "3125101",
            "municipio_envio": "Extrema",
            "uf_envio": "MG",
            "modal": "01",
            "tipo_servico": "0",
            "codigo_municipio_inicio": "3125101",
            "municipio_inicio": "Extrema",
            "uf_inicio": "MG",
            "codigo_municipio_fim": "3552205",
            "municipio_fim": "Sorocaba",
            "uf_fim": "SP",
            "retirar_mercadoria": "1",
            "indicador_inscricao_estadual_tomador": "1",
            "servico_tomador3": "0",
            "passagens": [],
            "observacao": "APOLICE: 5500020687  SEGURADORA: SOMPO SEGUROS PEDIDO INTERNO: 8420414/0. FUNDAMENTO LEGAL: ITEM 199 DO ANEXO I DO RICMS/2002",
            "observacoes_contribuinte": [],
            "observacoes_fisco": [],
            "cnpj_emitente": "12345678000123",
            "inscricao_estadual_emitente": "44510540078",
            "nome_emitente": "LOGAN EXPRESS DISTRIBUICAO E TRANSPORTES LTDA",
            "nome_fantasia_emitente": "LOGAN EXPRESS DISTRIBUICAO E TRANSPORTES LTDA",
            "logradouro_emitente": "RUA MAJOR DELFINO DE PAULA",
            "numero_emitente": "2500",
            "bairro_emitente": "SAO FRANCISCO",
            "codigo_municipio_emitente": "3106200",
            "municipio_emitente": "Belo Horizonte",
            "cep_emitente": "31255170",
            "uf_emitente": "MG",
            "telefone_emitente": "1111111111",
            "regime_tributario_emitente": "3",
            "cnpj_remetente": "12345678000123",
            "inscricao_estadual_remetente": "16740130728",
            "nome_remetente": "FISIA COMERCIO DE PRODUTOS ESPORTIVOS S.A.",
            "logradouro_remetente": "EST MUNICIPAL LUIZ LOPES NETO 728",
            "numero_remetente": ".",
            "complemento_remetente": "MODULOS 3 4 E 5 GALPAO100",
            "bairro_remetente": "DOS TENENTES",
            "codigo_municipio_remetente": "3125101",
            "municipio_remetente": "Extrema",
            "cep_remetente": "37640000",
            "uf_remetente": "MG",
            "codigo_pais_remetente": "1058",
            "pais_remetente": "BRASIL",
            "cnpj_expedidor": "12345678000123",
            "inscricao_estadual_expedidor": "44510540078",
            "nome_expedidor": "LOGAN EXPRESS - FILIAL DE MG",
            "logradouro_expedidor": "RUA MAJOR DELFINO DE PAULA",
            "numero_expedidor": "2500",
            "bairro_expedidor": "SAO FRANCISCO",
            "codigo_municipio_expedidor": "3106200",
            "municipio_expedidor": "BELO HORIZONTE",
            "cep_expedidor": "31255170",
            "uf_expedidor": "MG",
            "codigo_pais_expedidor": "1058",
            "pais_expedidor": "BRASIL",
            "cpf_destinatario": "22136225820",
            "inscricao_estadual_destinatario": "ISENTO",
            "nome_destinatario": "CAROLINA DE ABREU BATISTA CLARO",
            "logradouro_destinatario": "R MANOEL JOSE DA FONSECA 471",
            "numero_destinatario": ".",
            "bairro_destinatario": "CENTRO",
            "codigo_municipio_destinatario": "3552205",
            "municipio_destinatario": "Sorocaba",
            "cep_destinatario": "18035070",
            "uf_destinatario": "SP",
            "codigo_pais_destinatario": "1058",
            "pais_destinatario": "BRASIL",
            "valor_total": "9.71",
            "valor_receber": "9.71",
            "componentes_valor": [
              {
                "nome": "Frete Peso",
                "valor": "7.25"
              },
              {
                "nome": "Ad Valorem",
                "valor": "1.23"
              },
              {
                "nome": "Gris",
                "valor": "1.23"
              },
              {
                "nome": "ICMS",
                "valor": "0"
              }
            ],
            "valor_total_tributos": "0",
            "ibs_cbs_situacao_tributaria": "000",
            "ibs_cbs_classificacao_tributaria": "000001",
            "ibs_cbs_base_calculo": "9.71",
            "ibs_uf_aliquota": "0.1000",
            "ibs_uf_valor": "0.01",
            "ibs_mun_aliquota": "0",
            "ibs_mun_valor": "0",
            "ibs_valor_total": 0.01,
            "cbs_aliquota": "0.9000",
            "cbs_valor": "0.09",
            "valor_total_dfe": "9.71",
            "valor_total_carga": "1234.99",
            "produto_predominante": "DIVERSOS",
            "quantidades": [
              {
                "codigo_unidade_medida": "01",
                "tipo_medida": "KG",
                "quantidade": "0.6400"
              },
              {
                "codigo_unidade_medida": "01",
                "tipo_medida": "KG",
                "quantidade": "0"
              },
              {
                "codigo_unidade_medida": "03",
                "tipo_medida": "UNIDADE",
                "quantidade": "1.0000"
              },
              {
                "codigo_unidade_medida": "00",
                "tipo_medida": "M3",
                "quantidade": "0"
              }
            ],
            "nfs": [],
            "nfes": [
              {
                "chave_nfe": "31260312345678000123550100146354651402843968",
                "unidades_carga": [],
                "unidades_transporte": []
              }
            ],
            "outros_documentos": [],
            "dces": [],
            "emissores_documento_transporte_anterior": [],
            "versao_modal": "4.00",
            "veiculos_transportados": [],
            "duplicatas": [],
            "ctes_multimodais_vinculados": [],
            "pessoas_autorizadas": [
              {
                "cnpj": "46011836000192"
              },
              {
                "cnpj": "07369619000117"
              }
            ],
            "cnpj_responsavel_tecnico": "07504505000132",
            "contato_responsavel_tecnico": "Ricardo Acras",
            "email_responsavel_tecnico": "contato@focusnfe.com.br",
            "telefone_responsavel_tecnico": "1111111111",
            "qrcode": "https://portalcte.fazenda.mg.gov.br/portalcte/sistema/qrcode.xhtml?chCTe=31260312345678000123570030066900111190677945&tpAmb=1",
            "icms_situacao_tributaria": "40"
          },
          "protocolo": {
            "versao": "4.00",
            "id_tag": "ID131264176400964",
            "ambiente": "1",
            "versao_aplicativo": "W-7.1.35",
            "chave": "31260312345678000123570030066900111190677945",
            "data_recebimento": "2026-03-30T12:19:35-03:00",
            "protocolo": "131264176400964",
            "digest_value": "rwJPzgIQo9H39Mza3J8LfzpYMuM=",
            "status": "100",
            "motivo": "Autorizado o uso do CT-e"
          }
        }
      },
      "CanceladaResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "cancelado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a CT-e",
          "chave": "CTe31250712345678000123570010000000071621015277",
          "numero": "1",
          "serie": "1",
          "modelo": "57",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277-cte.xml",
          "caminho_dacte": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277.pdf",
          "caminho_xml_cancelamento": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277-eventoCTe.xml"
        }
      },
      "ErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "erro_autorizacao",
          "status_sefaz": "704",
          "mensagem_sefaz": "Rejeição: Data de emissão atrasada",
          "erros": [
            {
              "codigo": "",
              "mensagem": "Data de emissão atrasada"
            }
          ]
        }
      }
    }
  }
}
```