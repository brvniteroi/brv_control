<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfsen_recebida_individual_xml -->

---
updatedAt: 2026-04-08T19:36:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar em formato XML

Este endpoint retorna os dados de uma nota fiscal específica em formato xml.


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
    "/nfsens_recebidas/{chave}.xml": {
      "get": {
        "tags": [
          "NFSe Nacional Recebidas"
        ],
        "summary": "Consultar em formato XML",
        "description": "Este endpoint retorna os dados de uma nota fiscal específica em formato xml.\n",
        "operationId": "consultar_nfsen_recebida_individual_xml",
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
            "$ref": "#/components/responses/XmlNfsen"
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
      },
      "XmlNfsen": {
        "description": "Requisição processada com sucesso",
        "content": {
          "application/xml": {
            "schema": {
              "type": "object",
              "xml": {
                "name": "nfseXml"
              },
              "description": "XML da NFSe no padrão Nacional"
            },
            "example": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<NFSe versao=\"1.00\" xmlns=\"http://www.sped.fazenda.gov.br/nfse\">\n    <infNFSe Id=\"NFS10690212345678000123000000000023025115480913123\">\n        <xLocEmi>Florianópolis</xLocEmi>\n        <xLocPrestacao>Florianópolis</xLocPrestacao>\n        <nNFSe>24</nNFSe>\n        <cLocIncid>4205407</cLocIncid>\n        <xLocIncid>Florianópolis</xLocIncid>\n        <xTribNac>Suporte técnico em informática, inclusive instalação, configuração e manutenção de programas de computação e bancos de dados.</xTribNac>\n        <verAplic>SefinNac_Pre_1.4.0</verAplic>\n        <ambGer>2</ambGer>\n        <tpEmis>1</tpEmis>\n        <procEmi>1</procEmi>\n        <cStat>100</cStat>\n        <dhProc>2025-12-08T16:44:06-03:00</dhProc>\n        <nDFSe>15656</nDFSe>\n        <emit>\n            <CNPJ>12345678000123</CNPJ>\n            <xNome>Empresa emitente LTDA</xNome>\n            <enderNac>\n                <xLgr>Rua emitente</xLgr>\n                <nro>123</nro>\n                <xBairro>CENTRO</xBairro>\n                <cMun>4205407</cMun>\n                <UF>SC</UF>\n                <CEP>88015100</CEP>\n            </enderNac>\n            <fone>4132095554</fone>\n            <email>email@emitente.com.br</email>\n        </emit>\n        <valores>\n            <vBC>180.00</vBC>\n            <pAliqAplic>2.00</pAliqAplic>\n            <vISSQN>3.60</vISSQN>\n            <vTotalRet>0.00</vTotalRet>\n            <vLiq>180.00</vLiq>\n        </valores>\n        <DPS versao=\"1.00\" xmlns=\"http://www.sped.fazenda.gov.br/nfse\">\n            <infDPS Id=\"DPS42054071234567800012300001123456780001231\">\n                <tpAmb>2</tpAmb>\n                <dhEmi>2025-12-08T00:00:00-03:00</dhEmi>\n                <verAplic>FocusNfe_1.0.0</verAplic>\n                <serie>1</serie>\n                <nDPS>23</nDPS>\n                <dCompet>2025-12-08</dCompet>\n                <tpEmit>1</tpEmit>\n                <cLocEmi>4205407</cLocEmi>\n                <prest>\n                    <CNPJ>12345678000123</CNPJ>\n                    <regTrib>\n                        <opSimpNac>1</opSimpNac>\n                        <regEspTrib>0</regEspTrib>\n                    </regTrib>\n                </prest>\n                <toma>\n                    <CNPJ>12345678000123</CNPJ>\n                    <xNome>Nome Tomador</xNome>\n                    <end>\n                        <xLgr>Rua Tomador</xLgr>\n                        <nro>.</nro>\n                        <xBairro>Centro</xBairro>\n                    </end>\n                    <email>email@tomador.com.br</email>\n                </toma>\n                <serv>\n                    <locPrest>\n                        <cLocPrestacao>4205407</cLocPrestacao>\n                    </locPrest>\n                    <cServ>\n                        <cTribNac>010701</cTribNac>\n                        <xDescServ>Prestação de serviços como Assistente Técnico Contábil da Creditas S.A.</xDescServ>\n                    </cServ>\n                </serv>\n                <valores>\n                    <vServPrest>\n                        <vServ>180.00</vServ>\n                    </vServPrest>\n                    <trib>\n                        <tribMun>\n                            <tribISSQN>1</tribISSQN>\n                            <tpRetISSQN>1</tpRetISSQN>\n                        </tribMun>\n                        <totTrib>\n                            <pTotTrib>\n                                <pTotTribFed>11.33</pTotTribFed>\n                                <pTotTribEst>0</pTotTribEst>\n                                <pTotTribMun>2.00</pTotTribMun>\n                            </pTotTrib>\n                        </totTrib>\n                    </trib>\n                </valores>\n            </infDPS>\n        </DPS>\n    </infNFSe>\n</NFSe>\n"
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