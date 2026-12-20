<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_nfse -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir

Quando uma NFS-e é enviada para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do prestador em nossa base, a nota não será aceita e você receberá uma mensagem de erro de forma **síncrona**.

Caso a nota seja aceita para processamento, ela será enviada para uma fila e será processada de forma **assíncrona**. Com isto, a nota poderá ser autorizada ou retornar um erro, de acordo com a validação da prefeitura.

Para verificar se a nota já foi autorizada, você terá que efetuar uma [consulta](/reference/consultar_nfse) ou se utilizar de webhooks (gatilhos).

   ⚠ **Reforma Tributária**
  * Abaixo, campos novos da API de NFSe são denotados com <sup>(RT)</sup> e destacados em *itálico*. Durante a transição, alguns municípios podem não aceitar ou não interpretar estes campos.
  * Muitos municípios estão migrando para o novo padrão da <a href="/reference/emitir_dps_nacional">API de NFSe Nacional</a>, verifique em nosso <a href="https://focusnfe.com.br/guides/reforma-tributaria/">Guia da Reforma Tributária</a>.

   ⚠ **ATENÇÃO** Alguns municípios podem ter campos adicionais ou regras específicas para preenchimento de campos.
Estas exceções tem se mostrado frequentes em função da **Reforma Tributária**.
Consulte nossa lista de [Municípios Integrados](https://focusnfe.com.br/cidades-integradas-nfse/) para orientações sobre especificidades de seu município.

Abaixo você poderá verificar uma listagem dos principais campos disponíveis.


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
    "/nfse": {
      "post": {
        "tags": [
          "NFSe"
        ],
        "summary": "Emitir",
        "description": "Quando uma NFS-e é enviada para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do prestador em nossa base, a nota não será aceita e você receberá uma mensagem de erro de forma **síncrona**.\n\nCaso a nota seja aceita para processamento, ela será enviada para uma fila e será processada de forma **assíncrona**. Com isto, a nota poderá ser autorizada ou retornar um erro, de acordo com a validação da prefeitura.\n\nPara verificar se a nota já foi autorizada, você terá que efetuar uma [consulta](/reference/consultar_nfse) ou se utilizar de webhooks (gatilhos).\n\n   ⚠ **Reforma Tributária**\n  * Abaixo, campos novos da API de NFSe são denotados com <sup>(RT)</sup> e destacados em *itálico*. Durante a transição, alguns municípios podem não aceitar ou não interpretar estes campos.\n  * Muitos municípios estão migrando para o novo padrão da <a href=\"/reference/emitir_dps_nacional\">API de NFSe Nacional</a>, verifique em nosso <a href=\"https://focusnfe.com.br/guides/reforma-tributaria/\">Guia da Reforma Tributária</a>.\n\n   ⚠ **ATENÇÃO** Alguns municípios podem ter campos adicionais ou regras específicas para preenchimento de campos.\nEstas exceções tem se mostrado frequentes em função da **Reforma Tributária**.\nConsulte nossa lista de [Municípios Integrados](https://focusnfe.com.br/cidades-integradas-nfse/) para orientações sobre especificidades de seu município.\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis.\n",
        "operationId": "emitir_nfse",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência da NFSe",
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
                "$ref": "#/components/schemas/NFSeRequest"
              },
              "examples": {
                "NFSe": {
                  "summary": "NFSe",
                  "value": {
                    "data_emissao": "2024-01-15T10:30:00-03:00",
                    "prestador": {
                      "cnpj": "12345678000123",
                      "inscricao_municipal": "123456"
                    },
                    "tomador": {
                      "cnpj": "12345678000123",
                      "razao_social": "Empresa Tomadora LTDA",
                      "endereco": {
                        "logradouro": "Rua das Flores",
                        "numero": "123",
                        "bairro": "Centro",
                        "codigo_municipio": "3550308",
                        "uf": "SP",
                        "cep": "01234-567"
                      }
                    },
                    "servico": {
                      "valor_servicos": 100,
                      "item_lista_servico": "0107",
                      "codigo_tributacao_municipio": "0107",
                      "discriminacao": "Serviço de consultoria em informática",
                      "codigo_municipio": "3550308"
                    }
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Recurso criado com sucesso",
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
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"prestador.codigo_municipio\" não informado"
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Erro validação": {
                    "value": {
                      "codigo": "erro_validacao",
                      "mensagem": "O emitente da nota fiscal é diferente do usado no primeiro envio"
                    }
                  },
                  "Já autorizada": {
                    "value": {
                      "codigo": "nfe_autorizada",
                      "mensagem": "Nota fiscal já autorizada"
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
      "NFSeRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "data_emissao",
          "natureza_operacao",
          "optante_simples_nacional",
          "prestador",
          "tomador",
          "servico"
        ],
        "properties": {
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data/hora de emissão da NFSe. Alguns municípios não utilizam hora e ela será descartada caso seja fornecida. Formato padrão ISO 8601.\n",
            "example": "2016-12-25T12:00:00-03:00"
          },
          "natureza_operacao": {
            "type": "string",
            "description": "Natureza da operação. Informar um dos códigos abaixo. Valor padrão: 1. Campo ignorado em alguns municípios.<br>\n  1: Tributação no município<br>\n  2: Tributação fora do município<br>\n  3: Isenção<br>\n  4: Imune<br>\n  5: Exigibilidade suspensa por decisão judicial<br>\n  6: Exigibilidade suspensa por procedimento administrativo\n",
            "enum": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "example": "1"
          },
          "regime_especial_tributacao": {
            "type": "string",
            "description": "Código do regime especial de tributação. Campo ignorado em alguns municípios<br>\n  1: Microempresa municipal<br>\n  2: Estimativa<br>\n  3: Sociedade de profissionais<br>\n  4: Cooperativa<br>\n  5: MEI - Simples Nacional<br>\n  6: ME EPP- Simples Nacional\n",
            "enum": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "example": "5"
          },
          "optante_simples_nacional": {
            "type": "boolean",
            "description": "Informar true (verdadeiro) ou false (falso) se a empresa for optante pelo Simples Nacional. Campo ignorado em alguns municípios.\n",
            "example": true
          },
          "incentivador_cultural": {
            "type": "boolean",
            "description": "Informe true (verdadeiro) ou false (falso). Valor padrão: false. Campo ignorado em alguns municípios.\n",
            "example": false
          },
          "prestador": {
            "$ref": "#/components/schemas/Prestador"
          },
          "tomador": {
            "$ref": "#/components/schemas/Tomador"
          },
          "servico": {
            "$ref": "#/components/schemas/Servico"
          },
          "intermediario": {
            "$ref": "#/components/schemas/Intermediario"
          },
          "codigo_obra": {
            "type": "string",
            "maxLength": 15,
            "description": "Código da obra quando construção civil. Tamanho máximo: 15 caracteres.",
            "example": "123456789012345"
          },
          "art": {
            "type": "string",
            "description": "Código ART quando construção civil. Este campo é ignorado em alguns municípios.",
            "example": "ART2023000123"
          },
          "numero_nfse_substituido": {
            "type": "string",
            "description": "Caso o município permita substituição de notas, aqui você poderá informar o número da NFSe a ser substituída.\n",
            "example": "678"
          },
          "numero_rps_substituido": {
            "type": "string",
            "description": "Caso o município permita substituição de notas, aqui você poderá informar o número do RPS a ser substituído.\n",
            "example": "12345"
          },
          "serie_rps_substituido": {
            "type": "string",
            "description": "Obrigatório se informado o campo numero_rps_substituido. Indica a série do RPS a ser substituído.\n",
            "example": "A1"
          },
          "tipo_rps_substituido": {
            "type": "string",
            "description": "Obrigatório se informado o campo numero_rps_substituido. Indica o tipo do RPS a ser substituído. Caso desconheça este valor, utilize \"1\".\n",
            "example": "1"
          }
        }
      },
      "Prestador": {
        "type": "object",
        "required": [
          "cnpj",
          "inscricao_municipal"
        ],
        "properties": {
          "cnpj": {
            "type": "string",
            "description": "CNPJ do prestador de serviços. Aceita o CNPJ alfanumérico (letras maiúsculas e números). Pontuação é ignorada.",
            "pattern": "^[A-Z0-9]{12}[0-9]{2}$",
            "example": "12345678000123"
          },
          "inscricao_municipal": {
            "type": "string",
            "description": "Inscrição municipal do prestador.",
            "example": "123456"
          },
          "codigo_municipio": {
            "type": "string",
            "description": "Código IBGE de 7 dígitos do município do prestador.",
            "minLength": 7,
            "maxLength": 7,
            "example": "1234567"
          }
        }
      },
      "Tomador": {
        "type": "object",
        "required": [
          "cpf",
          "cnpj"
        ],
        "properties": {
          "cpf": {
            "type": "string",
            "description": "CPF do tomador, se aplicável. Caracteres não numéricos são ignorados.\n",
            "example": "12345678909",
            "pattern": "^[0-9]{11}$"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ do tomador, se aplicável. Aceita o CNPJ alfanumérico (letras maiúsculas e números). Pontuação é ignorada.\n",
            "example": "12345678000123",
            "pattern": "^[A-Z0-9]{12}[0-9]{2}$"
          },
          "nif": {
            "type": "string",
            "description": "<sup>(RT)</sup> *NIF (Número de Identificação Fiscal) do tomador estrangeiro, fornecido por órgão de administração tributária no exterior, se aplicável.*\n",
            "example": "123456789"
          },
          "motivo_ausencia_nif": {
            "type": "string",
            "description": "<sup>(RT)</sup> *Motivo para não informação do NIF do tomador estrangeiro, se aplicável.*<br>\n  *0: Não informado na nota de origem*<br>\n  *1: Dispensado do NIF*<br>\n  *2: Não exigência do NIF*\n",
            "enum": [
              "0",
              "1",
              "2"
            ],
            "example": "0"
          },
          "inscricao_municipal": {
            "type": "string",
            "description": "Inscrição municipal do tomador. Caracteres não numéricos são ignorados.\n",
            "example": "123456"
          },
          "razao_social": {
            "type": "string",
            "maxLength": 115,
            "description": "Razão social ou nome do tomador.",
            "example": "Empresa Exemplo LTDA"
          },
          "telefone": {
            "type": "string",
            "maxLength": 11,
            "description": "Telefone do tomador. Tamanho máximo: 11 caracteres (somente números).\n",
            "example": "11999998888",
            "pattern": "^[0-9]{10,11}$"
          },
          "email": {
            "type": "string",
            "maxLength": 80,
            "format": "email",
            "description": "Email do tomador.",
            "example": "tomador@example.com"
          },
          "endereco": {
            "$ref": "#/components/schemas/EnderecoTomador"
          }
        }
      },
      "EnderecoTomador": {
        "title": "Endereço tomador",
        "type": "object",
        "properties": {
          "logradouro": {
            "type": "string",
            "maxLength": 125,
            "description": "Nome do logradouro.",
            "example": "Rua das Flores"
          },
          "tipo_logradouro": {
            "type": "string",
            "maxLength": 3,
            "description": "Tipo do logradouro. Usado apenas para alguns municípios. Valor padrão: os 3 primeiros caracteres do logradouro.\n",
            "example": "Rua"
          },
          "numero": {
            "type": "string",
            "maxLength": 10,
            "description": "Número do endereço.",
            "example": "123A"
          },
          "complemento": {
            "type": "string",
            "maxLength": 60,
            "description": "Complemento do endereço.",
            "example": "Apto 45, Bloco B"
          },
          "bairro": {
            "type": "string",
            "maxLength": 60,
            "description": "Bairro do endereço.",
            "example": "Centro"
          },
          "codigo_municipio": {
            "type": "string",
            "description": "Código IBGE do município.",
            "example": "3550308"
          },
          "uf": {
            "type": "string",
            "maxLength": 2,
            "minLength": 2,
            "description": "UF do endereço.",
            "example": "SP"
          },
          "cep": {
            "type": "string",
            "pattern": "^[0-9]{8}$",
            "description": "CEP do endereço. Caracteres não numéricos são ignorados.\n",
            "example": "01311000"
          }
        }
      },
      "Servico": {
        "type": "object",
        "required": [
          "valor_servicos",
          "iss_retido",
          "item_lista_servico",
          "discriminacao",
          "codigo_municipio"
        ],
        "properties": {
          "valor_servicos": {
            "type": "number",
            "format": "float",
            "description": "Valor dos serviços.",
            "example": 1500
          },
          "valor_deducoes": {
            "type": "number",
            "format": "float",
            "description": "Valor das deduções.",
            "example": 0
          },
          "valor_pis": {
            "type": "number",
            "format": "float",
            "description": "Valor do PIS.",
            "example": 10.5
          },
          "valor_cofins": {
            "type": "number",
            "format": "float",
            "description": "Valor do COFINS.",
            "example": 5.75
          },
          "valor_inss": {
            "type": "number",
            "format": "float",
            "description": "Valor do INSS.",
            "example": 20
          },
          "valor_ir": {
            "type": "number",
            "format": "float",
            "description": "Valor do IRRF.",
            "example": 18
          },
          "valor_csll": {
            "type": "number",
            "format": "float",
            "description": "Valor do CSLL.",
            "example": 12
          },
          "iss_retido": {
            "type": "boolean",
            "description": "Informar se o ISS foi retido.",
            "example": false
          },
          "valor_iss": {
            "type": "number",
            "format": "float",
            "description": "Valor do ISS. Campo ignorado por alguns municípios que realizam seu próprio cálculo.",
            "example": 45
          },
          "valor_iss_retido": {
            "type": "number",
            "format": "float",
            "description": "Valor do ISS Retido. Campo ignorado em alguns municípios.",
            "example": 0
          },
          "outras_retencoes": {
            "type": "number",
            "format": "float",
            "description": "Valor de outras retenções. Campo ignorado em alguns municípios.",
            "example": 0
          },
          "base_calculo": {
            "type": "number",
            "format": "float",
            "description": "Base de cálculo do ISS. Valor padrão igual ao valor_servicos. Campo ignorado em alguns municípios.",
            "example": 1500
          },
          "aliquota": {
            "type": "number",
            "format": "float",
            "description": "Alíquota do ISS. Algumas cidades permitem usar até 4 dígitos decimais.",
            "example": 0.05
          },
          "desconto_incondicionado": {
            "type": "number",
            "format": "float",
            "description": "Valor do desconto incondicionado. Campo ignorado em alguns municípios.",
            "example": 0
          },
          "desconto_condicionado": {
            "type": "number",
            "format": "float",
            "description": "Valor do desconto condicionado. Campo ignorado em alguns municípios.",
            "example": 0
          },
          "item_lista_servico": {
            "type": "string",
            "description": "Código da lista de serviços, conforme Lei Complementar 116/2003.\n<sup>(RT)</sup> *Com a Reforma Tributária, alguns municípios passaram adotar o padrão nacional (vide [Tabela Lista Serviço Nacional](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/anexo_b-nbs2-lista_servico_nacional-snnfse.xlsx)).*\n",
            "example": "17.09"
          },
          "codigo_cnae": {
            "type": "string",
            "description": "Código CNAE de 7 dígitos. Campo ignorado em alguns municípios.",
            "example": "6201501"
          },
          "codigo_tributario_municipio": {
            "type": "string",
            "description": "Código tributário conforme tabela do município.",
            "example": "123456"
          },
          "discriminacao": {
            "type": "string",
            "description": "Discriminação dos serviços. Tamanho pode variar conforme o município.",
            "example": "Serviços de desenvolvimento de sistemas sob demanda"
          },
          "codigo_municipio": {
            "type": "string",
            "description": "Código IBGE do município de prestação do serviço (7 dígitos).",
            "example": "3550308"
          },
          "percentual_total_tributos": {
            "type": "number",
            "format": "float",
            "description": "Percentual aproximado de todos os impostos, de acordo com a Lei da Transparência. Disponível apenas em alguns municípios.",
            "example": 0.34
          },
          "fonte_total_tributos": {
            "type": "string",
            "description": "Fonte da informação de total de tributos (ex: \"IBPT\"). Disponível apenas para alguns municípios.\n",
            "example": "IBPT"
          },
          "codigo_nbs": {
            "type": "string",
            "description": "<sup>(RT)</sup> *Código da lista de Nomenclatura Brasileira de Serviços (vide [Tabela NBS](https://www.gov.br/mdic/pt-br/images/REPOSITORIO/scs/decos/NBS/NBSa_2-0.csv)).*\n",
            "example": "1.0101.11.00"
          },
          "codigo_indicador_operacao": {
            "type": "string",
            "description": "<sup>(RT)</sup> *Código indicador de operação (vide [Tabela IndOp](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc/anexovii-indop_ibscbs_v1-00-00.xlsx)).*\n",
            "example": "020101"
          },
          "ibs_cbs_classificacao_tributaria": {
            "type": "string",
            "description": "<sup>(RT)</sup> *Código de Classificação Tributária do IBS e CBS (vide [Tabela de Correlação NBS-cClassTrib](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc/anexoviii-correlacaoitemnbsindopcclasstrib_ibscbs_v1-00-00.xlsx) e [Tabela de Classificação Tributária](https://dfe-portal.svrs.rs.gov.br/DFE/ClassificacaoTributaria)).*\n",
            "example": "400001"
          },
          "ibs_cbs_situacao_tributaria": {
            "type": "string",
            "description": "<sup>(RT)</sup> *Código de Situação Tributária do IBS e CBS (vide tabelas acima).*\n",
            "example": "400"
          },
          "ibs_cbs_base_calculo": {
            "type": "number",
            "format": "float",
            "description": "<sup>(RT)</sup> *Base de cálculo do IBS e CBS.*\n",
            "example": 1500
          },
          "ibs_uf_aliquota": {
            "type": "number",
            "format": "float",
            "description": "<sup>(RT)</sup> *Alíquota da UF para IBS da localidade de incidência.*\n",
            "example": 0.0167
          },
          "ibs_mun_aliquota": {
            "type": "number",
            "format": "float",
            "description": "<sup>(RT)</sup> *Alíquota do Município para IBS da localidade de incidência.*\n",
            "example": 0.0833
          },
          "cbs_aliquota": {
            "type": "number",
            "format": "float",
            "description": "<sup>(RT)</sup> *Alíquota da União para CBS.*\n",
            "example": 0.9
          },
          "ibs_uf_valor": {
            "type": "number",
            "format": "float",
            "description": "<sup>(RT)</sup> *Valor do IBS da UF calculado.*\n",
            "example": 0
          },
          "ibs_mun_valor": {
            "type": "number",
            "format": "float",
            "description": "<sup>(RT)</sup> *Valor do IBS do Município calculado.*\n",
            "example": 0
          },
          "cbs_valor": {
            "type": "number",
            "format": "float",
            "description": "<sup>(RT)</sup> *Valor do CBS da União calculado.*\n",
            "example": 0
          }
        }
      },
      "Intermediario": {
        "type": "object",
        "description": "Esta seção é ignorada se não suportada pelo município.",
        "properties": {
          "cpf": {
            "type": "string",
            "description": "CPF do intermediário, se aplicável. Caracteres não numéricos são ignorados.\n",
            "example": "12345678909",
            "pattern": "^[0-9]{11}$"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ do intermediário, se aplicável. Aceita o CNPJ alfanumérico (letras maiúsculas e números). Pontuação é ignorada.\n",
            "example": "12345678000123",
            "pattern": "^[A-Z0-9]{12}[0-9]{2}$"
          },
          "nif": {
            "type": "string",
            "description": "<sup>(RT)</sup> *NIF (Número de Identificação Fiscal) do intermediario estrangeiro, fornecido por órgão de administração tributária no exterior, se aplicável.*\n",
            "example": "123456789"
          },
          "motivo_ausencia_nif": {
            "type": "string",
            "description": "<sup>(RT)</sup> *Motivo para não informação do NIF do intermediário estrangeiro, se aplicável.*<br>\n  *0: Não informado na nota de origem*<br>\n  *1: Dispensado do NIF*<br>\n  *2: Não exigência do NIF*\n",
            "enum": [
              "0",
              "1",
              "2"
            ],
            "example": "0"
          },
          "inscricao_municipal": {
            "type": "string",
            "description": "Inscrição municipal do intermediário. Caracteres não numéricos são ignorados.\n",
            "example": "123456"
          },
          "razao_social": {
            "type": "string",
            "maxLength": 115,
            "description": "Razão social ou nome do intermediário.",
            "example": "Empresa Exemplo LTDA"
          }
        }
      },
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
      }
    }
  }
}
```