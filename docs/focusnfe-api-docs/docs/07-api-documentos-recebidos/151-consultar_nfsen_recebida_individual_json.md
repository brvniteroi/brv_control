<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfsen_recebida_individual_json -->

---
updatedAt: 2026-04-08T19:36:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consulta em formato JSON

Este endpoint retorna os dados de uma nota fiscal específica em formato json. Como retorno você receberá os campos descritos nos exemplos, de acordo com o status da nota.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFSe Nacional Recebidas",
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
      "name": "NFSe Nacional Recebidas",
      "description": "Operações relacionadas às NFSe Nacional Recebidas."
    }
  ],
  "paths": {
    "/nfsens_recebidas/{chave}.json": {
      "get": {
        "tags": [
          "NFSe Nacional Recebidas"
        ],
        "summary": "Consulta em formato JSON",
        "description": "Este endpoint retorna os dados de uma nota fiscal específica em formato json. Como retorno você receberá os campos descritos nos exemplos, de acordo com o status da nota.\n",
        "operationId": "consultar_nfsen_recebida_individual_json",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "description": "Chave de acesso da NFS-e Nacional",
              "example": "10690212345678000123000000000023025115480913123"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/NfsenRecebidaCompleta"
                },
                "examples": {
                  "NFe Completa": {
                    "$ref": "#/components/examples/NfsenRecebidaCompleta"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfsenRecebidaNaoEncontrada"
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
      "NfsenRecebidaNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrada",
              "mensagem": "Nota Fiscal não encontrada"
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
      "NfsenRecebidaCompleta": {
        "title": "NFSe Nacional recebida completa",
        "type": "object",
        "properties": {
          "versao_nfse": {
            "type": "string",
            "description": "Versão do layout da NFS-e"
          },
          "id_tag": {
            "type": "string",
            "description": "Identificador interno da tag da NFS-e"
          },
          "descricao_municipio_emissor": {
            "type": "string",
            "description": "Nome do município emissor da NFS-e"
          },
          "descricao_municipio_prestacao": {
            "type": "string",
            "description": "Nome do município onde o serviço foi prestado"
          },
          "numero": {
            "type": "string",
            "description": "Número identificador da NFS-e"
          },
          "codigo_municipio_incidencia": {
            "type": "string",
            "description": "Código IBGE do município de incidência do ISS"
          },
          "descricao_municipio_incidencia": {
            "type": "string",
            "description": "Nome do município de incidência do ISS"
          },
          "descricao_tributacao_nacional": {
            "type": "string",
            "description": "Descrição da tributação nacional aplicada"
          },
          "descricao_tributacao_municipal": {
            "type": "string",
            "description": "Descrição da tributação municipal aplicada"
          },
          "descricao_nbs": {
            "type": "string",
            "description": "Descrição do código NBS do serviço"
          },
          "versao_aplicacao_nfse": {
            "type": "string",
            "description": "Versão da aplicação emissora da NFS-e"
          },
          "ambiente_gerador": {
            "type": "string",
            "description": "Ambiente de geração da NFS-e"
          },
          "tipo_emissao": {
            "type": "string",
            "description": "Tipo de emissão da NFS-e"
          },
          "processo_emissao": {
            "type": "string",
            "description": "Processo utilizado para emissão da NFS-e"
          },
          "status_mensagem": {
            "type": "string",
            "description": "Status da mensagem de processamento da NFS-e"
          },
          "data_processo": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora do processamento da NFS-e"
          },
          "numero_dfse": {
            "type": "string",
            "description": "Número do documento fiscal de serviços eletrônicos"
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente da NFS-e"
          },
          "cpf_emitente": {
            "type": "string",
            "description": "CPF do emitente quando pessoa física"
          },
          "inscricao_municipal_emitente": {
            "type": "string",
            "description": "Inscrição municipal do emitente"
          },
          "razao_social_emitente": {
            "type": "string",
            "description": "Razão social do emitente"
          },
          "nome_fantasia_emitente": {
            "type": "string",
            "description": "Nome fantasia do emitente"
          },
          "logradouro_emitente": {
            "type": "string",
            "description": "Logradouro do endereço do emitente"
          },
          "numero_emitente": {
            "type": "string",
            "description": "Número do endereço do emitente"
          },
          "complemento_emitente": {
            "type": "string",
            "description": "Complemento do endereço do emitente"
          },
          "bairro_emitente": {
            "type": "string",
            "description": "Bairro do emitente"
          },
          "codigo_municipio_emitente": {
            "type": "string",
            "description": "Código IBGE do município do emitente"
          },
          "uf_emitente": {
            "type": "string",
            "description": "Unidade federativa do emitente"
          },
          "cep_emitente": {
            "type": "string",
            "description": "CEP do emitente"
          },
          "telefone_emitente": {
            "type": "string",
            "description": "Telefone de contato do emitente"
          },
          "email_emitente": {
            "type": "string",
            "format": "email",
            "description": "E-mail do emitente"
          },
          "outras_informacoes": {
            "type": "string",
            "description": "Outras informações adicionais da NFS-e"
          },
          "valor_deducao_iss": {
            "type": "number",
            "format": "double",
            "description": "Valor de dedução aplicado ao ISS"
          },
          "tipo_beneficio_municipal": {
            "type": "string",
            "description": "Tipo de benefício fiscal municipal aplicado"
          },
          "valor_deducao_beneficio_municipal": {
            "type": "number",
            "format": "double",
            "description": "Valor da dedução referente ao benefício municipal"
          },
          "iss_base_calculo": {
            "type": "number",
            "format": "double",
            "description": "Base de cálculo do ISS"
          },
          "iss_aliquota": {
            "type": "number",
            "format": "double",
            "description": "Alíquota do ISS aplicada"
          },
          "iss_valor": {
            "type": "number",
            "format": "double",
            "description": "Valor do ISS calculado"
          },
          "valor_total_retencao": {
            "type": "number",
            "format": "double",
            "description": "Valor total das retenções"
          },
          "valor_liquido": {
            "type": "number",
            "format": "double",
            "description": "Valor líquido da NFS-e"
          },
          "ibs_cbs_codigo_municipio_incidencia": {
            "type": "string",
            "description": "Código IBGE da localidade de incidência do IBS/CBS (local da operação)"
          },
          "ibs_cbs_descricao_municipio_incidencia": {
            "type": "string",
            "description": "Nome da localidade de incidência do IBS/CBS"
          },
          "perc_reducao_aliquota_compra_governamental": {
            "type": "number",
            "format": "double",
            "description": "Percentual de redução de alíquota em compra governamental"
          },
          "ibs_cbs_base_calculo": {
            "type": "number",
            "format": "double",
            "description": "Base de cálculo do IBS/CBS antes das reduções para cálculo do tributo bruto"
          },
          "valor_repasse": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário (R$) total relativo ao fornecimento próprio de bens materiais ou relacionados a operações de terceiros, objeto de reembolso, repasse ou ressarcimento pelo recebedor"
          },
          "ibs_uf_aliquota": {
            "type": "number",
            "format": "double",
            "description": "Alíquota da UF para IBS da localidade de incidência parametrizada no sistema"
          },
          "ibs_uf_percentual_reducao_aliquota": {
            "type": "number",
            "format": "double",
            "description": "Percentual de redução de alíquota municipal"
          },
          "ibs_uf_aliquota_efetiva": {
            "type": "number",
            "format": "double",
            "description": "Alíquota Efetiva do IBS de competência das UF que será aplicada a base de cálculo"
          },
          "ibs_mun_aliquota": {
            "type": "number",
            "format": "double",
            "description": "Alíquota do Município para IBS da localidade de incidência parametrizada no sistema"
          },
          "ibs_mun_percentual_reducao_aliquota": {
            "type": "number",
            "format": "double",
            "description": "Percentual de redução de alíquota municipal"
          },
          "ibs_mun_aliquota_efetiva": {
            "type": "number",
            "format": "double",
            "description": "Alíquota Efetiva do IBS de competência das UF que será aplicada a base de cálculo"
          },
          "cbs_aliquota": {
            "type": "number",
            "format": "double",
            "description": "Alíquota da União para CBS parametrizada no sistema"
          },
          "cbs_percentual_reducao_aliquota": {
            "type": "number",
            "format": "double",
            "description": "Percentual de redução de alíquota da CBS"
          },
          "cbs_aliquota_efetiva": {
            "type": "number",
            "format": "double",
            "description": "Alíquota Efetiva da CBS que será aplicada a base de cálculo"
          },
          "ibs_cbs_valor_total": {
            "type": "number",
            "format": "double",
            "description": "Valor Total da NF considerando os impostos por fora IBS e CBS"
          },
          "ibs_valor_total": {
            "type": "number",
            "format": "double",
            "description": "Valor total do IBS"
          },
          "ibs_percentual_credito_presumido": {
            "type": "number",
            "format": "double",
            "description": "Percentual de crédito presumido para o IBS"
          },
          "ibs_valor_credito_presumido": {
            "type": "number",
            "format": "double",
            "description": "Valor do crédito presumido para o IBS"
          },
          "ibs_uf_valor_diferimento": {
            "type": "number",
            "format": "double",
            "description": "Total do Diferimento do IBS estadual"
          },
          "ibs_uf_valor": {
            "type": "number",
            "format": "double",
            "description": "Total valor do IBS estadual"
          },
          "ibs_mun_valor_diferimento": {
            "type": "number",
            "format": "double",
            "description": "Total do Diferimento do IBS municipal"
          },
          "ibs_mun_valor": {
            "type": "number",
            "format": "double",
            "description": "Total valor do IBS municipal"
          },
          "cbs_percentual_credito_presumido": {
            "type": "number",
            "format": "double",
            "description": "Alíquota do crédito presumido para a CBS"
          },
          "cbs_valor_credito_presumido": {
            "type": "number",
            "format": "double",
            "description": "Valor do crédito presumido para a CBS"
          },
          "cbs_valor_diferimento": {
            "type": "number",
            "format": "double",
            "description": "Total do Diferimento da CBS"
          },
          "cbs_valor": {
            "type": "number",
            "format": "double",
            "description": "Total valor da CBS da União"
          },
          "ibs_uf_aliquota_efetiva_regular": {
            "type": "number",
            "format": "double",
            "description": "Alíquota efetiva de tributação regular do IBS estadual"
          },
          "ibs_uf_valor_regular": {
            "type": "number",
            "format": "double",
            "description": "Valor da tributação regular do IBS estadual"
          },
          "ibs_mun_aliquota_efetiva_regular": {
            "type": "number",
            "format": "double",
            "description": "Alíquota efetiva de tributação regular do IBS municipal"
          },
          "ibs_mun_valor_regular": {
            "type": "number",
            "format": "double",
            "description": "Valor da tributação regular do IBS municipal"
          },
          "cbs_aliquota_efetiva_regular": {
            "type": "number",
            "format": "double",
            "description": "Alíquota efetiva de tributação regular da CBS"
          },
          "cbs_valor_regular": {
            "type": "number",
            "format": "double",
            "description": "Valor da tributação regular da CBS"
          },
          "ibs_uf_aliquota_governamental": {
            "type": "number",
            "format": "double",
            "description": "(Compras Governamentais) Alíquota do IBS de competência do Estado"
          },
          "ibs_uf_valor_governamental": {
            "type": "number",
            "format": "double",
            "description": "(Compras Governamentais) Valor do Tributo do IBS da UF calculado"
          },
          "ibs_mun_aliquota_governamental": {
            "type": "number",
            "format": "double",
            "description": "(Compras Governamentais) Alíquota do IBS de competência do Município"
          },
          "ibs_mun_valor_governamental": {
            "type": "number",
            "format": "double",
            "description": "(Compras Governamentais) Valor do Tributo do IBS do Município calculado"
          },
          "cbs_aliquota_governamental": {
            "type": "number",
            "format": "double",
            "description": "(Compras Governamentais) Alíquota da CBS"
          },
          "cbs_valor_governamental": {
            "type": "number",
            "format": "double",
            "description": "(Compras Governamentais) Valor do Tributo da CBS calculado"
          },
          "versao_dps": {
            "type": "string",
            "description": "Versão do layout do DPS (Documento de Prestação de Serviço)"
          },
          "id_dps": {
            "type": "string",
            "description": "Identificador do DPS"
          },
          "ambiente": {
            "type": "string",
            "description": "Ambiente de emissão do DPS"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão da NFS-e"
          },
          "versao_aplicacao_dps": {
            "type": "string",
            "description": "Versão da aplicação emissora do DPS"
          },
          "serie_dps": {
            "type": "string",
            "description": "Série do DPS"
          },
          "numero_dps": {
            "type": "string",
            "description": "Número do DPS"
          },
          "data_competencia": {
            "type": "string",
            "format": "date",
            "description": "Data de competência da prestação do serviço"
          },
          "emitente_dps": {
            "type": "string",
            "description": "Identificação do emitente do DPS"
          },
          "codigo_municipio_emissora": {
            "type": "string",
            "description": "Código IBGE do município emissor"
          },
          "chave_nfse_substituida": {
            "type": "string",
            "description": "Chave da NFS-e substituída"
          },
          "codigo_justificativa_substituicao": {
            "type": "string",
            "description": "Código da justificativa da substituição"
          },
          "motivo_substituicao": {
            "type": "string",
            "description": "Motivo da substituição da NFS-e"
          },
          "cnpj_prestador": {
            "type": "string",
            "description": "CNPJ do prestador do serviço"
          },
          "cpf_prestador": {
            "type": "string",
            "description": "CPF do prestador quando pessoa física"
          },
          "nif_prestador": {
            "type": "string",
            "description": "Número de Identificação Fiscal fornecido por órgão de administração tributária no exterior"
          },
          "motivo_ausencia_nif_prestador": {
            "type": "string",
            "description": "Motivo da ausência de NIF do prestador"
          },
          "caepf_prestador": {
            "type": "string",
            "description": "Número do Cadastro de Atividade Econômica da Pessoa Física (CAEPF) do prestador do serviço"
          },
          "inscricao_municipal_prestador": {
            "type": "string",
            "description": "Inscrição municipal do prestador"
          },
          "razao_social_prestador": {
            "type": "string",
            "description": "Razão social do prestador"
          },
          "codigo_municipio_prestador": {
            "type": "string",
            "description": "Código IBGE do município do prestador"
          },
          "cep_prestador": {
            "type": "string",
            "description": "CEP do prestador"
          },
          "codigo_pais_ext_prestador": {
            "type": "string",
            "description": "Código do país do endereço do prestador do serviço (Tabela de Países ISO)"
          },
          "cep_ext_prestador": {
            "type": "string",
            "description": "Código alfanumérico do Endereçamento Postal no exterior do prestador do serviço"
          },
          "nome_cidade_ext_prestador": {
            "type": "string",
            "description": "Cidade do prestador no exterior"
          },
          "regiao_ext_prestador": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior do prestador do serviço"
          },
          "logradouro_prestador": {
            "type": "string",
            "description": "Tipo e nome do logradouro do endereço do prestador do serviço"
          },
          "numero_prestador": {
            "type": "string",
            "description": "Número do endereço do prestador"
          },
          "complemento_prestador": {
            "type": "string",
            "description": "Complemento do endereço do prestador"
          },
          "bairro_prestador": {
            "type": "string",
            "description": "Bairro do prestador"
          },
          "telefone_prestador": {
            "type": "string",
            "description": "Telefone do prestador"
          },
          "email_prestador": {
            "type": "string",
            "format": "email",
            "description": "E-mail do prestador"
          },
          "codigo_opcao_simples_nacional": {
            "type": "string",
            "description": "Código de opção pelo Simples Nacional"
          },
          "regime_tributario_simples_nacional": {
            "type": "string",
            "description": "Regime tributário do Simples Nacional"
          },
          "regime_especial_tributacao": {
            "type": "string",
            "description": "Regime especial de tributação"
          },
          "cnpj_tomador": {
            "type": "string",
            "description": "CNPJ do tomador do serviço"
          },
          "cpf_tomador": {
            "type": "string",
            "description": "CPF do tomador quando pessoa física"
          },
          "nif_tomador": {
            "type": "string",
            "description": "Número de Identificação Fiscal fornecido por órgão de administração tributária no exterior"
          },
          "motivo_ausencia_nif_tomador": {
            "type": "string",
            "description": "Motivo da ausência de NIF do tomador"
          },
          "caepf_tomador": {
            "type": "string",
            "description": "Número do Cadastro de Atividade Econômica da Pessoa Física (CAEPF) do tomador do serviço"
          },
          "inscricao_municipal_tomador": {
            "type": "string",
            "description": "Inscrição municipal do tomador"
          },
          "razao_social_tomador": {
            "type": "string",
            "description": "Nome / Razão Social do tomador"
          },
          "codigo_municipio_tomador": {
            "type": "string",
            "description": "Código IBGE do município do tomador"
          },
          "cep_tomador": {
            "type": "string",
            "description": "CEP do tomador"
          },
          "codigo_pais_ext_tomador": {
            "type": "string",
            "description": "Código do país do endereço do tomador do serviço (Tabela de Países ISO)"
          },
          "cep_ext_tomador": {
            "type": "string",
            "description": "Código alfanumérico do Endereçamento Postal no exterior do tomador do serviço"
          },
          "nome_cidade_ext_tomador": {
            "type": "string",
            "description": "Nome da cidade do tomador no exterior"
          },
          "regiao_ext_tomador": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior do tomador do serviço"
          },
          "logradouro_tomador": {
            "type": "string",
            "description": "Tipo e nome do logradouro do endereço do tomador do serviço"
          },
          "numero_tomador": {
            "type": "string",
            "description": "Número do endereço do tomador"
          },
          "complemento_tomador": {
            "type": "string",
            "description": "Complemento do endereço do tomador"
          },
          "bairro_tomador": {
            "type": "string",
            "description": "Bairro do tomador do serviço"
          },
          "telefone_tomador": {
            "type": "string",
            "description": "Telefone de contato do tomador"
          },
          "email_tomador": {
            "type": "string",
            "format": "email",
            "description": "Endereço de e-mail do tomador"
          },
          "cnpj_intermediario": {
            "type": "string",
            "description": "CNPJ do intermediário do serviço"
          },
          "cpf_intermediario": {
            "type": "string",
            "description": "CPF do intermediário quando pessoa física"
          },
          "nif_intermediario": {
            "type": "string",
            "description": "Número de Identificação Fiscal fornecido por órgão de administração tributária no exterior"
          },
          "motivo_ausencia_nif_intermediario": {
            "type": "string",
            "description": "Motivo da ausência do NIF do intermediário"
          },
          "caepf_intermediario": {
            "type": "string",
            "description": "Número do Cadastro de Atividade Econômica da Pessoa Física (CAEPF) do intermediario do serviço"
          },
          "inscricao_municipal_intermediario": {
            "type": "string",
            "description": "Inscrição municipal do intermediário"
          },
          "razao_social_intermediario": {
            "type": "string",
            "description": "Nome / Razão Social do intermediario"
          },
          "codigo_municipio_intermediario": {
            "type": "string",
            "description": "Código IBGE do município do intermediário"
          },
          "cep_intermediario": {
            "type": "string",
            "description": "CEP do endereço do intermediário"
          },
          "codigo_pais_ext_intermediario": {
            "type": "string",
            "description": "Código do país do endereço do intermediario do serviço (Tabela de Países ISO)"
          },
          "cep_ext_intermediario": {
            "type": "string",
            "description": "Código alfanumérico do Endereçamento Postal no exterior do intermediario do serviço"
          },
          "nome_cidade_ext_intermediario": {
            "type": "string",
            "description": "Nome da cidade do intermediário no exterior"
          },
          "regiao_ext_intermediario": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior do intermediario do serviço"
          },
          "logradouro_intermediario": {
            "type": "string",
            "description": "Tipo e nome dogradouro do endereço do intermediário"
          },
          "numero_intermediario": {
            "type": "string",
            "description": "Número do endereço do intermediário"
          },
          "complemento_intermediario": {
            "type": "string",
            "description": "Complemento do endereço do intermediário"
          },
          "bairro_intermediario": {
            "type": "string",
            "description": "Bairro do intermediário"
          },
          "telefone_intermediario": {
            "type": "string",
            "description": "Telefone de contato do intermediário"
          },
          "email_intermediario": {
            "type": "string",
            "format": "email",
            "description": "Endereço de e-mail do intermediário"
          },
          "codigo_municipio_prestacao": {
            "type": "string",
            "description": "Código IBGE do município onde o serviço foi prestado"
          },
          "codigo_pais_prestacao": {
            "type": "string",
            "description": "Código do país onde o serviço foi prestado"
          },
          "codigo_pais_consumo_servico": {
            "type": "string",
            "description": "Código do país onde ocorreu a prestação do serviço(Tabela de Países ISO)"
          },
          "codigo_tributacao_nacional_iss": {
            "type": "string",
            "description": "Código de tributação nacional do ISSQN"
          },
          "codigo_tributacao_municipal_iss": {
            "type": "string",
            "description": "Código de tributação municipal do ISSQN"
          },
          "descricao_servico": {
            "type": "string",
            "description": "Descrição detalhada do serviço prestado"
          },
          "codigo_nbs": {
            "type": "string",
            "description": "Código NBS (Nomenclatura Brasileira de Serviços)"
          },
          "codigo_interno_contribuinte": {
            "type": "string",
            "description": "Código interno do contribuinte"
          },
          "modo_prestacao": {
            "type": "string",
            "description": "Modo de Prestação"
          },
          "vinculo_negocio": {
            "type": "string",
            "description": "Vínculo entre as partes no negócio"
          },
          "codigo_moeda": {
            "type": "string",
            "description": "Identifica a moeda da transação comercial"
          },
          "valor_servico_ext": {
            "type": "number",
            "format": "double",
            "description": "Valor do serviço prestado expresso em moeda estrangeira"
          },
          "mecanismo_comercio_ext_prestador": {
            "type": "string",
            "description": "Mecanismo de comércio exterior aplicado ao prestador"
          },
          "mecanismo_comercio_ext_tomador": {
            "type": "string",
            "description": "Mecanismo de comércio exterior aplicado ao tomador"
          },
          "movimentacao_temporaria_bens": {
            "type": "string",
            "description": "Vínculo da Operação à Movimentação Temporária de Bens"
          },
          "numero_declaracao_importacao": {
            "type": "string",
            "description": "Número da Declaração de Importação (DI/DSI/DA/DRI-E) averbado"
          },
          "numero_registro_exportacao": {
            "type": "string",
            "description": "Número do Registro de Exportação (RE) averbado"
          },
          "mdic": {
            "type": "string",
            "description": "Indicador se a NFS-e deverá ser disponibilizada ao MDIC"
          },
          "inscricao_imobiliaria": {
            "type": "string",
            "description": "Inscrição imobiliária fiscal (código fornecido pela Prefeitura Municipal para a identificação da obra ou para fins de recolhimento do IPTU)"
          },
          "codigo_obra": {
            "type": "string",
            "description": "Número de identificação da obra. Cadastro Nacional de Obras (CNO) ou Cadastro Específico do INSS (CEI)"
          },
          "cep_obra": {
            "type": "string",
            "description": "Código de Endereçamento Postal numérico do endereço nacional da obra"
          },
          "cep_ext_obra": {
            "type": "string",
            "description": "Código de Endereçamento Postal alfanumérico do endereço no exterior da obra"
          },
          "nome_cidade_ext_obra": {
            "type": "string",
            "description": "Nome da cidade no exterior, local da obra"
          },
          "regiao_ext_obra": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior, local da obra"
          },
          "logradouro_obra": {
            "type": "string",
            "description": "Tipo e nome do logradouro do endereço da obra"
          },
          "numero_obra": {
            "type": "string",
            "description": "Número do endereço da obra"
          },
          "complemento_obra": {
            "type": "string",
            "description": "Complemento do endereço da obra"
          },
          "bairro_obra": {
            "type": "string",
            "description": "Bairro da localização da obra"
          },
          "nome_evento": {
            "type": "string",
            "description": "Nome do evento Artístico, Cultural, Esportivo, ..."
          },
          "data_inicio_evento": {
            "type": "string",
            "format": "date",
            "description": "Data de início do evento"
          },
          "data_fim_evento": {
            "type": "string",
            "format": "date",
            "description": "Data de término do evento"
          },
          "codigo_evento": {
            "type": "string",
            "description": "Código identificador do evento"
          },
          "cep_evento": {
            "type": "string",
            "description": "Código de Endereçamento Postal numérico do endereço nacional da atividade de evento"
          },
          "cep_ext_evento": {
            "type": "string",
            "description": "Código de Endereçamento Postal alfanumérico do endereço no exterior da atividade de evento"
          },
          "nome_cidade_ext_evento": {
            "type": "string",
            "description": "Nome da cidade no exterior, local da atividade de evento"
          },
          "regiao_ext_evento": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior, local da atividade de evento"
          },
          "logradouro_evento": {
            "type": "string",
            "description": "Tipo e nome do logradouro do endereço da atividade de evento"
          },
          "numero_evento": {
            "type": "string",
            "description": "Número no logradouro do endereço da atividade de evento"
          },
          "complemento_evento": {
            "type": "string",
            "description": "Complemento do endereço da atividade de evento"
          },
          "bairro_evento": {
            "type": "string",
            "description": "Bairro do endereço da atividade de evento"
          },
          "codigo_documento_tecnico": {
            "type": "string",
            "description": "Identificador de Documento de Responsabilidade Técnica - ART, RRT, DRT, Outros."
          },
          "documento_referencia": {
            "type": "string",
            "description": "Chave da nota, número identificador da nota, número do contrato ou outro identificador de documento emitido pelo prestador de serviços, que subsidia a emissão dessa nota pelo tomador do serviço ou intermediário (preenchimento obrigatório caso a nota esteja sendo emitida pelo Tomador ou intermediário do serviço)"
          },
          "informacoes_complementares": {
            "type": "string",
            "description": "Campo livre para preenchimento pelo contribuinte"
          },
          "valor_recebido_intermediario": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário recebido pelo intermediário do serviço (R$)"
          },
          "valor_servico": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do serviço (R$)"
          },
          "desconto_incondicionado": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do desconto incondicionado (R$)"
          },
          "desconto_condicionado": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do desconto condicionado (R$)"
          },
          "percentual_deducao_servico": {
            "type": "number",
            "format": "double",
            "description": "Valor percentual padrão para dedução/redução do valor do serviço"
          },
          "valor_deducao_servico": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário padrão para dedução/redução do valor do serviço"
          },
          "documentos": {
            "type": "array",
            "description": "Documentos Dedução",
            "items": {
              "$ref": "#/components/schemas/Documentos"
            }
          },
          "tributacao_iss": {
            "type": "string",
            "description": "Tipo de tributação do ISS aplicada ao serviço"
          },
          "codigo_pais_exportacao": {
            "type": "string",
            "description": "Código do país onde se verficou o resultado da prestação do serviço para o caso de Exportação de Serviço(Tabela de Países ISO)"
          },
          "numero_beneficio_municipal": {
            "type": "string",
            "description": "Identificador do benefício municipal parametrizado pelo município"
          },
          "valor_reducao_base_calculo": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário (R$) informado pelo emitente para redução da base de cálculo (BC) do ISSQN devido a um Benefício Municipal (BM)"
          },
          "percentual_reducao_base_calculo": {
            "type": "number",
            "format": "double",
            "description": "Valor percentual (%) informado pelo emitente para redução da base de cálculo (BC) do ISSQN devido a um Benefício Municipal (BM)"
          },
          "tipo_exigibilidade_suspensao": {
            "type": "string",
            "description": "Opção para Exigibilidade Suspensa"
          },
          "numero_processo_suspensao": {
            "type": "string",
            "description": "Número do processo judicial ou administrativo de suspensão da exigibilidade"
          },
          "tipo_imunidade": {
            "type": "string",
            "description": "Tipos de Imunidades"
          },
          "tipo_retencao_iss": {
            "type": "string",
            "description": "Tipo de retencao do ISSQN"
          },
          "percentual_aliquota_relativa_municipio": {
            "type": "number",
            "format": "double",
            "description": "Valor da alíquota (%) do serviço prestado relativo ao município sujeito ativo (município de incidência) do ISSQN. Se o município de incidência pertence ao Sistema Nacional NFS-e a alíquota estará parametrizada e, portanto, será fornecida pelo sistema. Se o município de incidência não pertence ao Sistema Nacional NFS-e a alíquota não estará parametrizada e, por isso, deverá ser fornecida pelo emitente"
          },
          "situacao_tributaria_pis_cofins": {
            "type": "string",
            "description": "Código de Situação Tributária do PIS/COFINS (CST)"
          },
          "base_calculo_pis_cofins": {
            "type": "number",
            "format": "double",
            "description": "Valor da Base de Cálculo do PIS/COFINS (R$)"
          },
          "aliquota_pis": {
            "type": "number",
            "format": "double",
            "description": "Valor da Alíquota do PIS (%)"
          },
          "aliquota_cofins": {
            "type": "number",
            "format": "double",
            "description": "Valor da Alíquota da COFINS (%)"
          },
          "valor_pis": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do PIS (R$)"
          },
          "valor_cofins": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do COFINS (R$)"
          },
          "tipo_retencao_pis_cofins": {
            "type": "string",
            "description": "Tipo de retencao do Pis/Cofins"
          },
          "valor_cp": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do CP(R$)"
          },
          "valor_irrf": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do IRRF (R$)"
          },
          "valor_csll": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário do CSLL (R$)"
          },
          "valor_total_tributos_federais": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário total aproximado dos tributos federais (R$)"
          },
          "valor_total_tributos_estaduais": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário total aproximado dos tributos estaduais (R$)"
          },
          "valor_total_tributos_municipais": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário total aproximado dos tributos municipais (R$)"
          },
          "percentual_total_tributos_federais": {
            "type": "number",
            "format": "double",
            "description": "Valor percentual total aproximado dos tributos federais (%)"
          },
          "percentual_total_tributos_estaduais": {
            "type": "number",
            "format": "double",
            "description": "Valor percentual total aproximado dos tributos estaduais (%)"
          },
          "percentual_total_tributos_municipais": {
            "type": "number",
            "format": "double",
            "description": "Valor percentual total aproximado dos tributos municipais (%)"
          },
          "indicador_total_tributacao": {
            "type": "string",
            "description": "Indicador de informação de valor total de tributos"
          },
          "percentual_total_tributos_simples_nacional": {
            "type": "number",
            "format": "double",
            "description": "Valor percentual aproximado do total dos tributos da alíquota do Simples Nacional (%)"
          },
          "finalidade_emissao": {
            "type": "string",
            "description": "Indicador da finalidade da emissão de NFS-e"
          },
          "consumidor_final": {
            "type": "string",
            "description": "Indica operação de uso ou consumo pessoal"
          },
          "codigo_indicador_operacao": {
            "type": "string",
            "description": "Código indicador da operação de fornecimento, conforme tabela código indicador de operação"
          },
          "tipo_operacao_governamental": {
            "type": "string",
            "description": "Tipo de Operação com Entes Governamentais ou outros serviços sobre bens imóveis"
          },
          "chaves_nfse_referenciadas": {
            "type": "array",
            "description": "NFS-es referenciadas",
            "items": {
              "$ref": "#/components/schemas/NFSeReferenciadaXML"
            }
          },
          "tipo_ente_governamental": {
            "type": "string",
            "description": "Tipo de ente governamental"
          },
          "indicador_destinatario": {
            "type": "string",
            "description": "A respeito do Destinatário dos serviços"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "Número da inscrição no Cadastro Nacional de Pessoa Jurídica (CNPJ) do destinatário de serviço"
          },
          "cpf_destinatario": {
            "type": "string",
            "description": "Número da inscrição no Cadastro Nacional de Pessoa Física (CPF) do destinatário do serviço"
          },
          "nif_destinatario": {
            "type": "string",
            "description": "Número de identificação fiscal fornecido por órgão de administração tributária no exterior"
          },
          "motivo_ausencia_nif_destinatario": {
            "type": "string",
            "description": "Motivo para não informação do NIF"
          },
          "razao_social_destinatario": {
            "type": "string",
            "description": "Nome / Nome Empresarial do destinatário"
          },
          "codigo_municipio_destinatario": {
            "type": "string",
            "description": "Código do município do endereço do destinatário do serviço (Tabela do IBGE)"
          },
          "cep_destinatario": {
            "type": "string",
            "description": "Código numérico do Endereçamento Postal nacional (CEP) do endereço do destinatário do serviço"
          },
          "codigo_pais_ext_destinatario": {
            "type": "string",
            "description": "Código do país do endereço do destinatário do serviço (Tabela de Países ISO)"
          },
          "cep_ext_destinatario": {
            "type": "string",
            "description": "Código alfanumérico do Endereçamento Postal no exterior do destinatário do serviço"
          },
          "nome_cidade_ext_destinatario": {
            "type": "string",
            "description": "Nome da cidade no exterior do destinatário do serviço"
          },
          "regiao_ext_destinatario": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior do destinatário do serviço"
          },
          "logradouro_destinatario": {
            "type": "string",
            "description": "Tipo e nome do logradouro do endereço do destinatário do serviço"
          },
          "numero_destinatario": {
            "type": "string",
            "description": "Número no logradouro do endereço do destinatário do serviço"
          },
          "complemento_destinatario": {
            "type": "string",
            "description": "Complemento do endereço do destinatário do serviço"
          },
          "bairro_destinatario": {
            "type": "string",
            "description": "Bairro do endereço do destinatário do serviço"
          },
          "telefone_destinatario": {
            "type": "string",
            "description": "Número do telefone do destinatário"
          },
          "email_destinatario": {
            "type": "string",
            "description": "E-mail do destinatário"
          },
          "inscricao_imobiliaria_imovel": {
            "type": "string",
            "description": "Inscrição imobiliária fiscal do imóvel"
          },
          "codigo_cib_imovel": {
            "type": "string",
            "description": "Código do Cadastro Imobiliário Brasileiro - CIB"
          },
          "cep_imovel": {
            "type": "string",
            "description": "Código de Endereçamento Postal numérico do endereço nacional do imóvel"
          },
          "cep_ext_imovel": {
            "type": "string",
            "description": "Código de Endereçamento Postal alfanumérico do endereço no exterior do imóvel"
          },
          "nome_cidade_ext_imovel": {
            "type": "string",
            "description": "Nome da cidade no exterior, local do imóvel"
          },
          "regiao_ext_imovel": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior, local do imóvel"
          },
          "logradouro_imovel": {
            "type": "string",
            "description": "Tipo e nome do logradouro do endereço do imóvel"
          },
          "numero_imovel": {
            "type": "string",
            "description": "Número no logradouro do endereço do imóvel"
          },
          "complemento_imovel": {
            "type": "string",
            "description": "Complemento do endereço do imóvel"
          },
          "bairro_imovel": {
            "type": "string",
            "description": "Bairro do endereço do imóvel"
          },
          "documentos_referenciados": {
            "type": "array",
            "description": "Documentos Referenciados",
            "items": {
              "$ref": "#/components/schemas/DocumentosDfe"
            }
          },
          "ibs_cbs_situacao_tributaria": {
            "type": "string",
            "description": "Código da Situação Tributária do IBS/CBS"
          },
          "ibs_cbs_classificacao_tributaria": {
            "type": "string",
            "description": "Código de Classificação Tributária do IBS/CBS"
          },
          "ibs_cbs_credito_codigo_classificacao": {
            "type": "string",
            "description": "Código de Classificação do Crédito Presumido"
          },
          "ibs_cbs_situacao_tributaria_regular": {
            "type": "string",
            "description": "Código da Situação Tributária do IBS e CBS"
          },
          "ibs_cbs_classificacao_tributaria_regular": {
            "type": "string",
            "description": "Código de Classificação Tributária do IBS e CBS"
          },
          "ibs_uf_percentual_diferimento": {
            "type": "number",
            "format": "double",
            "description": "Percentual de diferimento para o IBS estadual"
          },
          "ibs_mun_percentual_diferimento": {
            "type": "number",
            "format": "double",
            "description": "Percentual de diferimento para o IBS municipal"
          },
          "cbs_percentual_diferimento": {
            "type": "number",
            "format": "double",
            "description": "Percentual de diferimento para a CBS"
          }
        }
      },
      "Documentos": {
        "title": "Documentos Dedução",
        "type": "object",
        "properties": {
          "chave_nfse": {
            "type": "string",
            "description": "Chave de acesso da NFS-e (padrão nacional)"
          },
          "chave_nfe": {
            "type": "string",
            "description": "Chave de acesso da NF-e"
          },
          "codigo_municipio_emissor": {
            "type": "string",
            "description": "Código IBGE de 7 dígitos do município do emissor da nota eletrônica municipal"
          },
          "numero_nfse": {
            "type": "string",
            "description": "Número da nota eletrônica municipal"
          },
          "codigo_verificacao": {
            "type": "string",
            "description": "Código de Verificação da nota eletrônica municipal"
          },
          "numero_nota": {
            "type": "string",
            "description": "Número da Nota Fiscal NF ou NFS"
          },
          "modelo_nota": {
            "type": "string",
            "description": "Modelo da Nota Fiscal NF ou NFS"
          },
          "serie_nota": {
            "type": "string",
            "description": "SSérie Nota Fiscal NF ou NFS"
          },
          "numero_documento_fiscal": {
            "type": "string",
            "description": "Identificador de documento fiscal diferente dos demais do grupo"
          },
          "numero_documento": {
            "type": "string",
            "description": "Identificador de documento não fiscal diferente dos demais do grupo"
          },
          "tipo_deducao": {
            "type": "string",
            "description": "Tipo da Dedução/Redução"
          },
          "descricao_deducao": {
            "type": "string",
            "description": "Descrição da Dedução/Redução quando a opção é \"99 – Outras Deduções\""
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data da emissão do documento dedutível."
          },
          "valor_dedutivel": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário total dedutível/redutível no documento informado (R$)"
          },
          "valor_deducao": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário utilizado para dedução/redução do valor do serviço da NFS-e que está sendo emitida (R$)"
          },
          "cnpj_fornecedor": {
            "type": "string",
            "description": "CNPJ do fornecedor do serviço"
          },
          "cpf_fornecedor": {
            "type": "string",
            "description": "CPF do fornecedor quando pessoa física"
          },
          "nif_fornecedor": {
            "type": "string",
            "description": "Número de Identificação Fiscal fornecido por órgão de administração tributária no exterior"
          },
          "motivo_ausencia_nif_fornecedor": {
            "type": "string",
            "description": "Motivo da ausência de NIF do fornecedor"
          },
          "numero_caepf_fornecedor": {
            "type": "string",
            "description": "Número do Cadastro de Atividade Econômica da Pessoa Física (CAEPF) do fornecedor do serviço"
          },
          "inscricao_municipal_fornecedor": {
            "type": "string",
            "description": "Inscrição municipal do fornecedor"
          },
          "razao_social_fornecedor": {
            "type": "string",
            "description": "Nome / Razão Social do fornecedor"
          },
          "codigo_municipio_fornecedor": {
            "type": "string",
            "description": "Código IBGE do município do fornecedor"
          },
          "cep_fornecedor": {
            "type": "string",
            "description": "CEP do endereço do fornecedor"
          },
          "codigo_pais_ext_fornecedor": {
            "type": "string",
            "description": "Código do país do endereço do fornecedor do serviço (Tabela de Países ISO)"
          },
          "cep_ext_fornecedor": {
            "type": "string",
            "description": "Código alfanumérico do Endereçamento Postal no exterior do fornecedor do serviço"
          },
          "nome_cidade_ext_fornecedor": {
            "type": "string",
            "description": "Nome da cidade do fornecedor no exterior"
          },
          "regiao_ext_fornecedor": {
            "type": "string",
            "description": "Estado, província ou região da cidade no exterior do fornecedor do serviço"
          },
          "logradouro_fornecedor": {
            "type": "string",
            "description": "Tipo e nome do logradouro do endereço do fornecedor do serviço"
          },
          "numero_fornecedor": {
            "type": "string",
            "description": "Número do endereço do fornecedor"
          },
          "complemento_fornecedor": {
            "type": "string",
            "description": "Complemento do endereço do fornecedor"
          },
          "bairro_fornecedor": {
            "type": "string",
            "description": "Bairro do fornecedor"
          },
          "telefone_fornecedor": {
            "type": "string",
            "description": "Telefone de contato do fornecedor"
          },
          "email_fornecedor": {
            "type": "string",
            "format": "email",
            "description": "Endereço de e-mail do fornecedor"
          }
        }
      },
      "NFSeReferenciadaXML": {
        "title": "NFS-es referenciadas",
        "type": "object",
        "properties": {
          "chave_nfse": {
            "type": "string",
            "description": "Chave da NFS-e referenciada"
          }
        }
      },
      "DocumentosDfe": {
        "title": "Documentos Referenciados",
        "type": "object",
        "properties": {
          "tipo_chave_dfe": {
            "type": "string",
            "description": "Documento fiscal a que se refere a chaveDfe que seja um dos documentos do Repositório Nacional"
          },
          "descricao_chave_dfe": {
            "type": "string",
            "description": "Descrição da DF-e a que se refere a chaveDfe que seja um dos documentos do Repositório Nacional"
          },
          "chave_dfe": {
            "type": "string",
            "description": "Chave do Documento Fiscal eletrônico do repositório nacional referenciado para os casos de operações já tributadas"
          },
          "codigo_municipio_documento_fiscal_outro": {
            "type": "string",
            "description": "Código do município emissor do documento fiscal que não se encontra no repositório nacional"
          },
          "numero_documento_fiscal_outro": {
            "type": "string",
            "description": "Número do documento fiscal que não se encontra no repositório nacional"
          },
          "descricao_documento_fiscal_outro": {
            "type": "string",
            "description": "Descrição do documento fiscal"
          },
          "numero_documento_nao_fiscal_outro": {
            "type": "string",
            "description": "Número do documento não fiscal"
          },
          "descricao_documento_nao_fiscal_outro": {
            "type": "string",
            "description": "Descrição do documento não fiscal"
          },
          "cnpj_fornecedor": {
            "type": "string",
            "description": "Número da inscrição no Cadastro Nacional de Pessoa Jurídica (CNPJ) do fornecedor"
          },
          "cpf_fornecedor": {
            "type": "string",
            "description": "Número da inscrição no Cadastro Nacional de Pessoa Física (CPF) do fornecedor"
          },
          "nif_fornecedor": {
            "type": "string",
            "description": "Número de identificação fiscal fornecido por órgão de administração tributária no exterior"
          },
          "motivo_ausencia_nif_fornecedor": {
            "type": "string",
            "description": "Motivo para não informação do NIF"
          },
          "razao_social_fornecedor": {
            "type": "string",
            "description": "Nome / Nome Empresarial do fornecedor"
          },
          "data_emissao_documento_dedutivel": {
            "type": "string",
            "description": "Data da emissão do documento dedutível. Ano, mês e dia (AAAA-MM-DD)"
          },
          "data_competencia_documento_dedutivel": {
            "type": "string",
            "description": "Data da competência do documento dedutível. Ano, mês e dia (AAAA-MM-DD)"
          },
          "tipo_valor_incluido": {
            "type": "string",
            "description": "Tipo de valor incluído neste documento, recebido por motivo de operações de reembolso, repasse ou ressarcimento já tributadas"
          },
          "descricao_tipo_valor_incluido": {
            "type": "string",
            "description": "Descrição do reembolso ou ressarcimento quando a opção é Outros reembolsos ou ressarcimentos recebidos por valores pagos relativos a operações por conta e ordem de terceiro"
          },
          "valor_repasse": {
            "type": "number",
            "format": "double",
            "description": "Valor monetário utilizado para não inclusão na base de cálculo do ISS, IBS e CBS da NFS-e que está sendo emitida (R$)"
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
            "description": "Mensagem do erro"
          }
        }
      }
    },
    "examples": {
      "NfsenRecebidaCompleta": {
        "value": {
          "versao": "1.00",
          "id_tag": "NFS10690212345678000123000000000023025115480913123",
          "descricao_municipio_emissor": "Florianópolis",
          "descricao_municipio_prestacao": "Florianópolis",
          "numero": "24",
          "codigo_municipio_incidencia": "4205407",
          "descricao_municipio_incidencia": "Florianópolis",
          "descricao_tributacao_nacional": "Suporte técnico em informática, inclusive instalação, configuração e manutenção de programas de computação e bancos de dados.",
          "versao_aplicacao_nfse": "SefinNac_Pre_1.4.0",
          "ambiente_gerador": "2",
          "tipo_emissao": "1",
          "processo_emissao": "1",
          "status_mensagem": "100",
          "data_processo": "2025-12-08T16:44:06-03:00",
          "numero_dfse": "15656",
          "cnpj_emitente": "12345678000123",
          "razao_social_emitente": "Empresa emitente LTDA",
          "logradouro_emitente": "Rua emitente",
          "numero_emitente": "123",
          "bairro_emitente": "CENTRO",
          "codigo_municipio_emitente": "4205407",
          "uf_emitente": "SC",
          "cep_emitente": "88015100",
          "telefone_emitente": "4100000000",
          "email_emitente": "email@emitente.com.br",
          "iss_base_calculo": "180.00",
          "iss_aliquota": "2.00",
          "iss_valor": "3.60",
          "valor_total_retencao": "0.00",
          "valor_liquido": "180.00",
          "versao_dps": "1.00",
          "id_dps": "DPS42054071234567800012300001123456780001231",
          "ambiente": "2",
          "data_emissao": "2025-12-08T00:00:00-03:00",
          "versao_aplicacao_dps": "FocusNfe_1.0.0",
          "serie": "1",
          "numero_dps": "1",
          "data_competencia": "2025-12-08",
          "emitente_dps": "1",
          "codigo_municipio_emissora": "4205407",
          "cnpj_prestador": "12345678000123",
          "codigo_opcao_simples_nacional": "1",
          "regime_especial_tributacao": "0",
          "cnpj_tomador": "12345678000123",
          "razao_social_tomador": "Nome Tomador",
          "logradouro_tomador": "Rua Tomador",
          "numero_tomador": ".",
          "bairro_tomador": "Centro",
          "email_tomador": "email@tomador.com.br",
          "codigo_municipio_prestacao": "4205407",
          "codigo_tributacao_nacional_iss": "010701",
          "descricao_servico": "Prestação de serviços como Assistente Técnico Contábil da Creditas S.A.",
          "valor_servico": "180.00",
          "documentos": [],
          "tributacao_iss": "1",
          "tipo_retencao_iss": "1",
          "percentual_total_tributos_federais": "11.33",
          "percentual_total_tributos_estaduais": "0",
          "percentual_total_tributos_municipais": "2.00"
        }
      }
    }
  }
}
```