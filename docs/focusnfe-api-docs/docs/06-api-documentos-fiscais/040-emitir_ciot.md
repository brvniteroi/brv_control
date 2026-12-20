<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_ciot -->

---
updatedAt: 2026-12-16T15:45:46.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir

Declara uma operação de transporte à ANTT para obter o CIOT.

O envio é **síncrono**: a declaração é autorizada ou rejeitada na mesma requisição, com HTTP 201 e o mesmo formato da operação de consulta. Se a ANTT não responder, a declaração é reenviada automaticamente e a API responde HTTP 202 com status `processando_autorizacao`. Nesse caso, acompanhe o resultado pela consulta.

Uma referência autorizada não aceita nova declaração. Uma referência com `erro_autorizacao` pode ser reenviada com os dados corrigidos.

A comunicação com a ANTT é autenticada pelo certificado digital da empresa, que precisa estar cadastrado e habilitado para CIOT.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CIOT",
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
      "name": "CIOT",
      "description": "Operações relacionadas ao CIOT (Código Identificador da Operação de Transporte), declarado à ANTT no Pagamento Eletrônico de Frete (PEF)."
    }
  ],
  "paths": {
    "/ciot": {
      "post": {
        "tags": [
          "CIOT"
        ],
        "summary": "Emitir",
        "description": "Declara uma operação de transporte à ANTT para obter o CIOT.\n\nO envio é **síncrono**: a declaração é autorizada ou rejeitada na mesma requisição, com HTTP 201 e o mesmo formato da operação de consulta. Se a ANTT não responder, a declaração é reenviada automaticamente e a API responde HTTP 202 com status `processando_autorizacao`. Nesse caso, acompanhe o resultado pela consulta.\n\nUma referência autorizada não aceita nova declaração. Uma referência com `erro_autorizacao` pode ser reenviada com os dados corrigidos.\n\nA comunicação com a ANTT é autenticada pelo certificado digital da empresa, que precisa estar cadastrado e habilitado para CIOT.\n",
        "operationId": "emitir_ciot",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência única do CIOT",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CiotRequest"
              },
              "examples": {
                "Carga lotação": {
                  "$ref": "#/components/examples/CiotRequest"
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Declaração processada pela ANTT",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/CiotAutorizadoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/CiotErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Autorizado": {
                    "$ref": "#/components/examples/CiotAutorizadoResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/CiotErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "202": {
            "description": "Declaração aceita, mas sem resposta da ANTT. Será reenviada automaticamente; acompanhe pela consulta.",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/CiotProcessandoResponse"
                },
                "examples": {
                  "Processando autorização": {
                    "$ref": "#/components/examples/CiotProcessandoResponse"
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
                  "CNPJ do emitente não informado": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "É obrigatório informar o campo \"cnpj_emitente\""
                    }
                  },
                  "Empresa não habilitada": {
                    "value": {
                      "codigo": "empresa_nao_habilitada",
                      "mensagem": "Empresa ainda não habilitada para CIOT neste ambiente, por favor contate o suporte técnico."
                    }
                  },
                  "Empresa sem certificado": {
                    "value": {
                      "codigo": "empresa_nao_habilitada",
                      "mensagem": "Empresa sem certificado digital cadastrado, necessário para comunicação com a ANTT."
                    }
                  },
                  "Certificado vencido": {
                    "value": {
                      "codigo": "certificado_vencido",
                      "mensagem": "Certificado vencido em 01/12/2026 00:00. Por favor adquira um novo certificado e tente novamente."
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "$ref": "#/components/responses/PermissaoNegada"
          },
          "409": {
            "description": "Conflito com o estado atual da referência",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "CIOT já autorizado": {
                    "value": {
                      "codigo": "ciot_ja_autorizado",
                      "mensagem": "CIOT com esta referência já está autorizado"
                    }
                  },
                  "Operação em processamento": {
                    "$ref": "#/components/examples/CiotEmProcessamento"
                  }
                }
              }
            }
          },
          "415": {
            "$ref": "#/components/responses/FormatoInvalido"
          },
          "422": {
            "description": "Dados da requisição inválidos",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "ID da operação inválido": {
                    "value": {
                      "codigo": "erro_validacao_schema",
                      "mensagem": "O campo id_operacao_transporte é obrigatório e deve ter 12 caracteres."
                    }
                  },
                  "Tipo de campo inválido": {
                    "value": {
                      "codigo": "erro_validacao_schema",
                      "mensagem": "$.veiculos deve ser uma lista"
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
      },
      "PermissaoNegada": {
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
      },
      "FormatoInvalido": {
        "description": "O corpo da requisição está vazio ou não é um JSON válido.",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "formato_invalido",
              "mensagem": "Recebida requisição vazia quando eram esperados dados"
            }
          }
        }
      }
    },
    "schemas": {
      "CiotRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "cnpj_emitente",
          "id_operacao_transporte",
          "tipo_operacao",
          "rntrc_contratado",
          "valor_frete",
          "data_declaracao",
          "data_inicio_viagem",
          "data_fim_viagem",
          "veiculos",
          "pagamentos"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ da empresa cadastrada na Focus NFe cujo certificado digital será usado na comunicação com a ANTT. Não é enviado à ANTT.",
            "example": "12345678000123"
          },
          "id_operacao_transporte": {
            "type": "string",
            "description": "Código identificador da operação de transporte, com 12 caracteres. Não pode se repetir no mesmo ano da declaração.",
            "minLength": 12,
            "maxLength": 12,
            "example": "123456789012"
          },
          "tipo_operacao": {
            "type": "integer",
            "description": "Tipo da operação de transporte.<br>\n1: Carga lotação<br>\n2: Carga fracionada<br>\n3: TAC-Agregado",
            "enum": [
              1,
              2,
              3
            ],
            "example": 1
          },
          "cnpj_contratado": {
            "type": "string",
            "description": "CNPJ do transportador contratado. Obrigatório se `cpf_contratado` não for informado.",
            "example": "12345678000123"
          },
          "cpf_contratado": {
            "type": "string",
            "description": "CPF do transportador contratado. Obrigatório se `cnpj_contratado` não for informado.",
            "example": "12345678901"
          },
          "rntrc_contratado": {
            "type": "string",
            "description": "RNTRC do transportador contratado (9 dígitos).",
            "example": "123456789"
          },
          "cnpj_contratante": {
            "type": "string",
            "description": "CNPJ do contratante (responsável pelo pagamento do frete). Obrigatório se `cpf_contratante` não for informado.",
            "example": "98765432000188"
          },
          "cpf_contratante": {
            "type": "string",
            "description": "CPF do contratante (responsável pelo pagamento do frete). Obrigatório se `cnpj_contratante` não for informado.",
            "example": "12345678901"
          },
          "rntrc_contratante": {
            "type": "string",
            "description": "RNTRC do contratante (9 dígitos). Quando informado, deve pertencer ao contratante.",
            "example": "987654321"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário da carga. Informe o CNPJ ou o CPF, exceto para `tipo_operacao` 3 (TAC-Agregado), em que não deve ser informado.",
            "example": "98765432000188"
          },
          "cpf_destinatario": {
            "type": "string",
            "description": "CPF do destinatário da carga. Informe o CNPJ ou o CPF, exceto para `tipo_operacao` 3 (TAC-Agregado), em que não deve ser informado.",
            "example": "12345678901"
          },
          "valor_frete": {
            "type": "number",
            "description": "Valor do frete. Deve ser maior que zero.",
            "example": 3500
          },
          "data_declaracao": {
            "type": "string",
            "description": "Data e hora da declaração (horário de Brasília), no formato AAAA-MM-DDThh:mm:ss. Fora de contingência, deve estar entre 15 minutos antes e 5 minutos depois do horário atual. Em contingência, pode ser de até 30 dias antes.",
            "example": "2026-12-07T06:00:00"
          },
          "indicador_contingencia": {
            "type": "boolean",
            "description": "Indica se a declaração é feita em contingência. Se `true`, `justificativa_contingencia` é obrigatória.",
            "default": false,
            "example": false
          },
          "justificativa_contingencia": {
            "type": "string",
            "description": "Justificativa da contingência (até 255 caracteres). Obrigatória se `indicador_contingencia` for `true`; não deve ser informada caso contrário.",
            "maxLength": 255
          },
          "data_inicio_viagem": {
            "type": "string",
            "format": "date",
            "description": "Data de início da viagem (AAAA-MM-DD). Não pode ser anterior à data da declaração nem posterior a 30 dias da data atual.",
            "example": "2026-12-07"
          },
          "data_fim_viagem": {
            "type": "string",
            "format": "date",
            "description": "Data prevista para o fim da viagem (AAAA-MM-DD). Não pode ser anterior à data de início. O intervalo máximo é de 90 dias (30 dias para TAC-Agregado).",
            "example": "2026-12-07"
          },
          "veiculos": {
            "type": "array",
            "description": "Veículos utilizados na operação de transporte.",
            "minItems": 1,
            "items": {
              "$ref": "#/components/schemas/CiotVeiculo"
            }
          },
          "origem_destino": {
            "type": "array",
            "description": "Pares de origem e destino da viagem. Obrigatório se `tipo_operacao` for 1 ou 2.",
            "items": {
              "$ref": "#/components/schemas/CiotOrigemDestino"
            }
          },
          "dados_carga": {
            "$ref": "#/components/schemas/CiotDadosCarga"
          },
          "pagamentos": {
            "type": "array",
            "description": "Informações do pagamento do frete.",
            "minItems": 1,
            "items": {
              "$ref": "#/components/schemas/CiotPagamento"
            }
          },
          "indicadores_operacionais": {
            "$ref": "#/components/schemas/CiotIndicadoresOperacionais"
          }
        }
      },
      "CiotVeiculo": {
        "title": "Veículo",
        "type": "object",
        "required": [
          "placa",
          "numero_eixos"
        ],
        "properties": {
          "placa": {
            "type": "string",
            "description": "Placa do veículo (7 caracteres, sem hífen).",
            "example": "ABC1D23"
          },
          "rntrc": {
            "type": "string",
            "description": "RNTRC do transportador ao qual o veículo está vinculado (9 dígitos).",
            "example": "123456789"
          },
          "numero_eixos": {
            "type": "string",
            "description": "Número de eixos do veículo. Veículo automotor: de 2 a 4. Implemento: de 1 a 4.",
            "example": "3"
          }
        }
      },
      "CiotOrigemDestino": {
        "title": "Origem e destino",
        "type": "object",
        "description": "Em cada local, quando mais de uma forma de localização for informada, a ANTT usa a mais específica (latitude/longitude, depois CEP, depois município).",
        "properties": {
          "origem": {
            "$ref": "#/components/schemas/CiotLocal"
          },
          "destino": {
            "$ref": "#/components/schemas/CiotLocal"
          },
          "distancia_percorrida": {
            "type": "integer",
            "description": "Distância percorrida em km. Deve ser maior que zero. Obrigatório se `tipo_operacao` for 1 ou 2.",
            "example": 470
          }
        }
      },
      "CiotLocal": {
        "title": "Local",
        "type": "object",
        "description": "Local de origem ou de destino. Obrigatório se `tipo_operacao` for 1 ou 2.",
        "properties": {
          "codigo_municipio": {
            "type": "integer",
            "description": "Código IBGE do município (7 dígitos).",
            "example": 4314902
          },
          "cep": {
            "type": "string",
            "description": "CEP (8 dígitos, somente números).",
            "example": "90010000"
          },
          "latitude": {
            "type": "number",
            "description": "Latitude. Deve ser informada junto com a longitude.",
            "example": -30.027704
          },
          "longitude": {
            "type": "number",
            "description": "Longitude. Deve ser informada junto com a latitude.",
            "example": -51.228735
          }
        }
      },
      "CiotDadosCarga": {
        "title": "Dados da carga",
        "type": "object",
        "description": "Informações da carga. Obrigatório se `tipo_operacao` for 1 ou 2.",
        "properties": {
          "codigo_natureza_carga": {
            "type": "integer",
            "description": "Código da natureza da carga, conforme tabela da ANTT.",
            "example": 1
          },
          "peso_carga": {
            "type": "number",
            "description": "Peso da carga em kg. Deve ser maior que zero.",
            "example": 12000
          },
          "codigo_tipo_carga": {
            "type": "integer",
            "description": "Tipo da carga.<br>\n1: Granel sólido<br>\n2: Granel líquido<br>\n3: Frigorificada ou aquecida<br>\n4: Conteinerizada<br>\n5: Carga geral<br>\n6: Neogranel<br>\n7: Perigosa (granel sólido)<br>\n8: Perigosa (granel líquido)<br>\n9: Perigosa (frigorificada ou aquecida)<br>\n10: Perigosa (conteinerizada)<br>\n11: Perigosa (carga geral)<br>\n12: Carga granel pressurizada",
            "enum": [
              1,
              2,
              3,
              4,
              5,
              6,
              7,
              8,
              9,
              10,
              11,
              12
            ],
            "example": 5
          },
          "contratantes_carga_fracionada": {
            "type": "array",
            "description": "CPF ou CNPJ dos contratantes da carga fracionada. Obrigatório se `tipo_operacao` for 2.",
            "items": {
              "type": "string"
            },
            "example": [
              "98765432000188"
            ]
          }
        }
      },
      "CiotPagamento": {
        "title": "Pagamento",
        "type": "object",
        "required": [
          "tipo_pagamento",
          "cpf_cnpj_creditado",
          "indicador_pagamento"
        ],
        "properties": {
          "tipo_pagamento": {
            "type": "integer",
            "description": "Meio de pagamento do frete.<br>\n1: Instituição de pagamento (cartão pré-pago emitido por IP ou IF)<br>\n2: Conta corrente<br>\n3: Conta poupança<br>\n4: Conta pagamento<br>\n5: Outros<br>\n6: Pix",
            "enum": [
              1,
              2,
              3,
              4,
              5,
              6
            ],
            "example": 6
          },
          "codigo_instituicao_financeira": {
            "type": "string",
            "description": "Código da instituição financeira (3 dígitos). Obrigatório se `tipo_pagamento` for 1, 2, 3 ou 4; não deve ser informado nos demais casos.",
            "example": "001"
          },
          "numero_agencia": {
            "type": "string",
            "description": "Número da agência (até 10 caracteres). Obrigatório se `tipo_pagamento` for 2, 3 ou 4; não deve ser informado se for 5 ou 6.",
            "example": "1234"
          },
          "numero_conta": {
            "type": "string",
            "description": "Identificador do meio de pagamento (até 20 caracteres): conta bancária, número do cartão ou equivalente. Obrigatório se `tipo_pagamento` for 1, 2, 3 ou 4; não deve ser informado nos demais casos.",
            "example": "123456"
          },
          "chave_pix": {
            "type": "string",
            "description": "Chave Pix do recebedor (até 77 caracteres). Obrigatória se `tipo_pagamento` for 6; não deve ser informada nos demais casos.",
            "example": "12345678901"
          },
          "cpf_cnpj_creditado": {
            "type": "string",
            "description": "CPF ou CNPJ do recebedor do pagamento.",
            "example": "12345678000123"
          },
          "codigo_pagamento": {
            "type": "string",
            "description": "Código que identifica o pagamento, como código de boleto ou identificador de depósito (até 50 caracteres)."
          },
          "identificador_pix": {
            "type": "string",
            "description": "Identificador da transação Pix (até 32 caracteres). Não deve ser informado se `tipo_pagamento` for diferente de 6.",
            "example": "PIX0000000000000000000000000001"
          },
          "indicador_pagamento": {
            "type": "integer",
            "description": "Forma de pagamento.<br>\n0: À vista<br>\n1: A prazo",
            "enum": [
              0,
              1
            ],
            "example": 0
          },
          "numero_parcela": {
            "type": "integer",
            "description": "Número da parcela. Obrigatório se `indicador_pagamento` for 1; não deve ser informado se for 0.",
            "example": 1
          },
          "data_vencimento": {
            "type": "string",
            "format": "date",
            "description": "Data de vencimento da parcela (AAAA-MM-DD). Obrigatória se `indicador_pagamento` for 1; não deve ser informada se for 0.",
            "example": "2026-12-20"
          },
          "valor_parcela": {
            "type": "number",
            "description": "Valor da parcela. Obrigatório se `indicador_pagamento` for 1; não deve ser informado se for 0.",
            "example": 1750
          }
        }
      },
      "CiotIndicadoresOperacionais": {
        "title": "Indicadores operacionais",
        "type": "object",
        "description": "Indicadores operacionais da viagem. Obrigatório se `tipo_operacao` for 1, assim como cada um de seus campos.",
        "properties": {
          "indicador_alto_desempenho": {
            "type": "boolean",
            "description": "Indica se é uma operação de alto desempenho.",
            "example": false
          },
          "indicador_retorno_vazio": {
            "type": "boolean",
            "description": "Indica se a operação prevê retorno vazio.",
            "example": false
          },
          "composicao_veicular": {
            "type": "boolean",
            "description": "Indica se é uma composição veicular.",
            "example": false
          }
        }
      },
      "CiotProcessandoResponse": {
        "title": "Processando autorização",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência do CIOT"
          },
          "status": {
            "type": "string",
            "description": "Situação do CIOT",
            "enum": [
              "processando_autorizacao"
            ]
          }
        }
      },
      "CiotAutorizadoResponse": {
        "title": "Autorizado",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência do CIOT"
          },
          "status": {
            "type": "string",
            "description": "Situação do CIOT",
            "enum": [
              "autorizado"
            ]
          },
          "status_antt": {
            "type": "string",
            "description": "Código de retorno da ANTT"
          },
          "mensagem_antt": {
            "type": "string",
            "description": "Mensagem de retorno da ANTT, como devolvida por ela"
          },
          "protocolo": {
            "type": "string",
            "description": "CIOT completo (16 dígitos): `id_operacao_transporte` seguido do `codigo_verificador`. É o valor a ser informado nos documentos de transporte, como o MDF-e."
          },
          "data_declaracao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da declaração"
          },
          "codigo_verificador": {
            "type": "string",
            "description": "Código verificador do CIOT gerado pela ANTT (4 dígitos)"
          },
          "aviso_transportador": {
            "type": "string",
            "description": "Aviso da ANTT para o transportador contratado. Quando presente, a ANTT exige que seja apresentado ao transportador e impresso no documento correspondente."
          }
        }
      },
      "CiotErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência do CIOT"
          },
          "status": {
            "type": "string",
            "description": "Situação do CIOT",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_antt": {
            "type": "string",
            "description": "Código de retorno da ANTT. Pode conter mais de um código, separados por vírgula."
          },
          "mensagem_erros_antt": {
            "type": "array",
            "description": "Mensagens de rejeição da ANTT. A ANTT não relaciona cada mensagem a um código, e a quantidade de mensagens pode diferir da de códigos.",
            "items": {
              "type": "string"
            }
          },
          "protocolo": {
            "type": "string",
            "description": "Protocolo da rejeição na ANTT"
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
      "CiotRequest": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "id_operacao_transporte": "123456789012",
          "tipo_operacao": 1,
          "cnpj_contratado": "12345678000123",
          "rntrc_contratado": "123456789",
          "cnpj_contratante": "98765432000188",
          "cnpj_destinatario": "98765432000188",
          "valor_frete": 3500,
          "data_declaracao": "2026-12-07T06:00:00",
          "data_inicio_viagem": "2026-12-07",
          "data_fim_viagem": "2026-12-07",
          "veiculos": [
            {
              "placa": "ABC1D23",
              "numero_eixos": "3"
            }
          ],
          "origem_destino": [
            {
              "origem": {
                "codigo_municipio": 4314902
              },
              "destino": {
                "codigo_municipio": 4205407
              },
              "distancia_percorrida": 470
            }
          ],
          "dados_carga": {
            "codigo_natureza_carga": 1,
            "peso_carga": 12000,
            "codigo_tipo_carga": 5
          },
          "pagamentos": [
            {
              "tipo_pagamento": 6,
              "chave_pix": "12345678901",
              "cpf_cnpj_creditado": "12345678000123",
              "identificador_pix": "PIX0000000000000000000000000001",
              "indicador_pagamento": 0
            }
          ],
          "indicadores_operacionais": {
            "indicador_alto_desempenho": false,
            "indicador_retorno_vazio": false,
            "composicao_veicular": false
          }
        }
      },
      "CiotProcessandoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "12345",
          "status": "processando_autorizacao"
        }
      },
      "CiotAutorizadoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "12345",
          "status": "autorizado",
          "status_antt": "110",
          "mensagem_antt": "Dados inseridos com sucesso!",
          "protocolo": "1234567890123456",
          "data_declaracao": "2026-12-07T06:00:00-03:00",
          "codigo_verificador": "3456"
        }
      },
      "CiotErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "12345",
          "status": "erro_autorizacao",
          "status_antt": "205,215",
          "mensagem_erros_antt": [
            "Rejeição: O campo IdOperacaoTransporte é inválido.",
            "Rejeição: O campo JustificativaContingencia é obrigatório quando IndContingencia = true."
          ],
          "protocolo": "E00000000000001"
        }
      },
      "CiotEmProcessamento": {
        "value": {
          "codigo": "ciot_em_processamento",
          "mensagem": "Já existe uma operação de CIOT em processamento para a referência 12345. Consulte a situação mais tarde."
        }
      }
    }
  }
}
```