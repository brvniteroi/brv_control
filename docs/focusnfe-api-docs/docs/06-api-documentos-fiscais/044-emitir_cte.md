<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_cte -->

---
updatedAt: 2026-07-08T16:55:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir CTe

Quando um CT-e é enviado para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do emitente em nossa base, o CT-e não será aceito e você receberá uma mensagem de erro de forma **síncrona**.

Caso o CT-e seja aceito para processamento, ele será enviado para uma fila e será processado de forma **assíncrona**. Com isto, o CT-e poderá ser autorizado ou retornar um erro, de acordo com a validação da SEFAZ.

Para verificar se o CT-e já foi autorizado, você terá que efetuar uma consulta ou se utilizar de webhooks (gatilhos).

Abaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.

[Documentação completa dos campos do CT-e em produção](https://campos.focusnfe.com.br/cte_cteos/ConhecimentoTransporteXML.html).

Além dos campos básicos todo CT-e deverá possuir um modal, que indica a forma de transporte da carga. Veja a seguir os modais existentes e seus respectivos campos:

* [modal\_rodoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteRodoviarioXML.html)
* [modal\_aereo](https://campos.focusnfe.com.br/cte_cteos/TransporteAereoXML.html)
* [modal\_aquaviario](https://campos.focusnfe.com.br/cte_cteos/TransporteAquaviarioXML.html)
* [modal\_ferroviario](https://campos.focusnfe.com.br/cte_cteos/TransporteFerroviarioXML.html)
* [modal\_dutoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteDutoviarioXML.html)
* [modal\_multimodal](https://campos.focusnfe.com.br/cte_cteos/TransporteMultimodalXML.html)

Se você desejar emitir em homologação, veja a documentação completa dos campos  [aqui](https://campos.focusnfe.com.br/cte_cteos_homologacao/ConhecimentoTransporteXML.html).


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
    "/cte": {
      "post": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Emitir CTe",
        "description": "Quando um CT-e é enviado para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do emitente em nossa base, o CT-e não será aceito e você receberá uma mensagem de erro de forma **síncrona**.\n\nCaso o CT-e seja aceito para processamento, ele será enviado para uma fila e será processado de forma **assíncrona**. Com isto, o CT-e poderá ser autorizado ou retornar um erro, de acordo com a validação da SEFAZ.\n\nPara verificar se o CT-e já foi autorizado, você terá que efetuar uma consulta ou se utilizar de webhooks (gatilhos).\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.\n\n[Documentação completa dos campos do CT-e em produção](https://campos.focusnfe.com.br/cte_cteos/ConhecimentoTransporteXML.html).\n\nAlém dos campos básicos todo CT-e deverá possuir um modal, que indica a forma de transporte da carga. Veja a seguir os modais existentes e seus respectivos campos:\n\n* [modal\\_rodoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteRodoviarioXML.html)\n* [modal\\_aereo](https://campos.focusnfe.com.br/cte_cteos/TransporteAereoXML.html)\n* [modal\\_aquaviario](https://campos.focusnfe.com.br/cte_cteos/TransporteAquaviarioXML.html)\n* [modal\\_ferroviario](https://campos.focusnfe.com.br/cte_cteos/TransporteFerroviarioXML.html)\n* [modal\\_dutoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteDutoviarioXML.html)\n* [modal\\_multimodal](https://campos.focusnfe.com.br/cte_cteos/TransporteMultimodalXML.html)\n\nSe você desejar emitir em homologação, veja a documentação completa dos campos  [aqui](https://campos.focusnfe.com.br/cte_cteos_homologacao/ConhecimentoTransporteXML.html).\n",
        "operationId": "emitir_cte",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência do CTe",
            "schema": {
              "type": "string",
              "example": "123456"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CteRequest"
              },
              "examples": {
                "CTe": {
                  "$ref": "#/components/examples/CteRequest"
                }
              }
            }
          }
        },
        "responses": {
          "202": {
            "description": "Requisição aceita para processamento",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ProcessandoAutorizacaoResponse"
                },
                "examples": {
                  "Processando autorização": {
                    "$ref": "#/components/examples/ProcessandoAutorizacaoResponse"
                  }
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
                  "Modal não informado": {
                    "value": {
                      "codigo": "parametros_modal_nao_informados",
                      "mensagem": "Parâmetros do modal não informados."
                    }
                  },
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"ref\" não informado."
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "409": {
            "description": "A requisição não pôde ser concluída devido a um conflito com o estado atual do recurso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Em processamento": {
                    "value": {
                      "codigo": "cte_em_processamento",
                      "mensagem": "Já existe um CT-e utilizando a referencia 123456 em processamento."
                    }
                  },
                  "Já autorizado": {
                    "value": {
                      "codigo": "cte_ja_autorizado",
                      "mensagem": "Já existe um CT-e autorizado utilizando esta referência. Por favor, tente emitir utilizando outra referência."
                    }
                  }
                }
              }
            }
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Permissão negada": {
                    "value": {
                      "codigo": "permissao_negada",
                      "mensagem": "CNPJ do emitente não autorizado."
                    }
                  }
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
      "CteRequest": {
        "title": "Campos de envio",
        "type": "object",
        "properties": {
          "cfop": {
            "type": "string",
            "description": "CFOP - Código Fiscal de Operações e Prestações."
          },
          "natureza_operacao": {
            "type": "string",
            "description": "Natureza da Operação."
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão do CT-e."
          },
          "tipo_documento": {
            "type": "string",
            "description": "Tipo de Serviço do CT-e."
          },
          "codigo_municipio_envio": {
            "type": "string",
            "description": "Código IBGE do município de início da prestação."
          },
          "municipio_envio": {
            "type": "string",
            "description": "Nome do município de término da prestação.\""
          }
        }
      },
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
      "CteRequest": {
        "value": {
          "cfop": "6353",
          "natureza_operacao": "PRESTACAO DE SERVICO DE TRANSPORTE A ESTABELECIMENTO COMERCIAL",
          "data_emissao": "2026-03-30T12:18:40-03:00",
          "tipo_documento": "0",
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
          "municipio_destino": "Sorocaba",
          "observacao": "Mercadoria para entrega em loja; conferir nota fiscal anexa.",
          "cnpj_emitente": "12345678000123",
          "inscricao_estadual_emitente": "44510540078",
          "nome_emitente": "TRANSPORTES EXEMPLO FICTICIO LTDA",
          "nome_fantasia_emitente": "Transp. Exemplo",
          "logradouro_emitente": "Rua das Flores",
          "numero_emitente": "1500",
          "complemento_emitente": "Galpão 2",
          "bairro_emitente": "Industrial",
          "municipio_emitente": "Belo Horizonte",
          "cep_emitente": "31255170",
          "uf_emitente": "MG",
          "telefone_emitente": "3133334400",
          "cnpj_remetente": "98765432000198",
          "inscricao_estadual_remetente": "16740130728",
          "nome_remetente": "COMERCIO DE PECAS FICTICIO S.A.",
          "telefone_remetente": "3532211100",
          "logradouro_remetente": "Est Municipal Exemplo 728",
          "numero_remetente": "100",
          "complemento_remetente": "Módulo A",
          "bairro_remetente": "Distrito Industrial",
          "codigo_municipio_remetente": "3125101",
          "municipio_remetente": "Extrema",
          "cep_remetente": "37640000",
          "uf_remetente": "MG",
          "codigo_pais_remetente": "1058",
          "pais_remetente": "BRASIL",
          "cnpj_destinatario": "11222333000181",
          "inscricao_estadual_destinatario": "112223330001",
          "nome_destinatario": "DISTRIBUIDORA BETA FICTICIA LTDA",
          "telefone_destinatario": "1533221100",
          "logradouro_destinatario": "Av. Central",
          "numero_destinatario": "471",
          "complemento_destinatario": "Loja 3",
          "bairro_destinatario": "Centro",
          "municipio_destinatario": "Sorocaba",
          "cep_destinatario": "18035070",
          "uf_destinatario": "SP",
          "valor_total": "2935.80",
          "valor_receber": "2935.80",
          "icms_base_calculo_uf_fim": "2935.80",
          "icms_percentual_fcp_uf_fim": "0.00",
          "icms_aliquota_interna_uf_fim": "0.00",
          "icms_aliquota_interestadual_uf_fim": "12.00",
          "icms_valor_total_fcp_uf_fim": "0.00",
          "icms_valor_partilha_uf_fim": "0.00",
          "icms_valor_partilha_uf_inicio": "0.00",
          "valor_total_carga": "20210.00",
          "produto_predominante": "Autopeças diversas",
          "outras_caracteristicas_carga": "Carga fracionada, embalagens lacradas",
          "quantidades": [
            {
              "codigo_unidade_medida": "01",
              "tipo_medida": "peso bruto",
              "quantidade": "300.0000"
            },
            {
              "codigo_unidade_medida": "03",
              "tipo_medida": "caixa",
              "quantidade": "2.0000"
            }
          ],
          "nfes": [
            {
              "chave_nfe": "35122225222278000855550010000002821510931504"
            }
          ],
          "cnpj_responsavel_tecnico": "07504505000132",
          "contato_responsavel_tecnico": "Maria Silva (fictício)",
          "email_responsavel_tecnico": "responsavel.tecnico@exemplo-ficticio.com.br",
          "telefone_responsavel_tecnico": "41991820810",
          "icms_situacao_tributaria": "00",
          "icms_base_calculo": "2935.80",
          "icms_aliquota": "12.00",
          "icms_valor": "352.30",
          "modal_rodoviario": {
            "rntrc": "12345678"
          }
        }
      },
      "ProcessandoAutorizacaoResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "status": "processando_autorizacao"
        }
      }
    }
  }
}
```