<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cte_recebida_individual_xml -->

---
updatedAt: 2026-09-29T19:12:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Baixar o XML

Este endpoint retorna os dados de um conhecimento de transporte específico em formato xml. Como retorno você receberá os dados da nota em formato xml.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe Recebidas",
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
      "name": "CTe Recebidas",
      "description": "Operações relacionadas a Conhecimentos de Transporte Eletrônicos recebidos"
    }
  ],
  "paths": {
    "/ctes_recebidas/{chave}.xml": {
      "get": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Baixar o XML",
        "description": "Este endpoint retorna os dados de um conhecimento de transporte específico em formato xml. Como retorno você receberá os dados da nota em formato xml.\n",
        "operationId": "consultar_cte_recebida_individual_xml",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Chave de acesso do CT-e"
          }
        ],
        "responses": {
          "200": {
            "$ref": "#/components/responses/XmlCTe"
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CTeRecebidaNaoEncontrada"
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
      "CTeRecebidaNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrada",
              "mensagem": "Documento fiscal não encontrado"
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
      "XmlCTe": {
        "description": "Requisição processada com sucesso",
        "content": {
          "application/xml": {
            "schema": {
              "type": "object",
              "xml": {
                "name": "cteProc"
              },
              "description": "XML do CT-e no formato padrão da SEFAZ"
            },
            "example": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<cteProc xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n    <CTe xmlns=\"http://www.portalfiscal.inf.br/cte\">\n        <infCte Id=\"CTe35250912345678000123570010000002161461986590\" versao=\"4.00\">\n            <ide>\n                <cUF>35</cUF>\n                <cCT>46198659</cCT>\n                <CFOP>5352</CFOP>\n                <natOp>Prestação de serviço de transporte a estabeleciment</natOp>\n                <mod>57</mod>\n                <serie>1</serie>\n                <nCT>216</nCT>\n                <dhEmi>2025-09-24T22:50:57-03:00</dhEmi>\n                <tpImp>1</tpImp>\n                <tpEmis>1</tpEmis>\n                <cDV>0</cDV>\n                <tpAmb>1</tpAmb>\n                <tpCTe>0</tpCTe>\n                <procEmi>0</procEmi>\n                <verProc>2019.1</verProc>\n                <cMunEnv>3505708</cMunEnv>\n                <xMunEnv>Barueri</xMunEnv>\n                <UFEnv>SP</UFEnv>\n                <modal>01</modal>\n                <tpServ>0</tpServ>\n                <cMunIni>3515004</cMunIni>\n                <xMunIni>Embu das Artes</xMunIni>\n                <UFIni>SP</UFIni>\n                <cMunFim>3518800</cMunFim>\n                <xMunFim>Guarulhos</xMunFim>\n                <UFFim>SP</UFFim>\n                <retira>1</retira>\n                <indIEToma>1</indIEToma>\n                <toma3>\n                    <toma>0</toma>\n                </toma3>\n            </ide>\n            <compl>\n                <ObsCont xCampo=\"Lei da Transparencia\">\n                    <xTexto>Lei 12.741/2012: Empresas do Simples Nacional devem destacar uma estimativa da carga tributária. Valor aproximado dos tributos R$ 77,78, fonte IBPT</xTexto>\n                </ObsCont>\n            </compl>\n            <emit>\n                <CNPJ>12345678000123</CNPJ>\n                <IE>123456789123</IE>\n                <xNome>M SILVA PRIME TRANSPORTES E LOGISTICA LTDA</xNome>\n                <xFant>M.SILVA TRANSPORTES</xFant>\n                <enderEmit>\n                    <xLgr>Alameda Rio Negro</xLgr>\n                    <nro>1030</nro>\n                    <xCpl>Cond Stadium Escritório 2304</xCpl>\n                    <xBairro>Alphaville Centro Industrial</xBairro>\n                    <cMun>3505708</cMun>\n                    <xMun>Barueri</xMun>\n                    <CEP>06454000</CEP>\n                    <UF>SP</UF>\n                    <fone>1147811818</fone>\n                </enderEmit>\n                <CRT>1</CRT>\n            </emit>\n            <rem>\n                <CNPJ>12345678000123</CNPJ>\n                <IE>298440353111</IE>\n                <xNome>KANAFLEX IND.COM.DE PLASTICOS LTDA</xNome>\n                <xFant>KANAFLEX IND.COM.DE PLASTICOS LTDA</xFant>\n                <enderReme>\n                    <xLgr>R: JOSE SEMIAO RODRIGUES AGOSTINHO</xLgr>\n                    <nro>272</nro>\n                    <xBairro>QUINHAU</xBairro>\n                    <cMun>3515004</cMun>\n                    <xMun>Embu das Artes</xMun>\n                    <CEP>06833300</CEP>\n                    <UF>SP</UF>\n                    <cPais>1058</cPais>\n                    <xPais>BRASIL</xPais>\n                </enderReme>\n            </rem>\n            <receb>\n                <CNPJ>12345678000123</CNPJ>\n                <IE>127985940116</IE>\n                <xNome>DEZLOG TRANSPORTES LTDA</xNome>\n                <fone>1129878853</fone>\n                <enderReceb>\n                    <xLgr>RUA INDIAPORA</xLgr>\n                    <nro>22</nro>\n                    <xBairro>CIDADE INDUSTRIAL SATELITE DE SAO PAULO</xBairro>\n                    <cMun>3518800</cMun>\n                    <xMun>Guarulhos</xMun>\n                    <CEP>07232090</CEP>\n                    <UF>SP</UF>\n                    <cPais>1058</cPais>\n                    <xPais>BRASIL</xPais>\n                </enderReceb>\n                <email>point1@uol.com.br</email>\n            </receb>\n            <dest>\n                <CNPJ>12345678000123</CNPJ>\n                <IE>128241128</IE>\n                <xNome>BIOFIX AGRI LTDA</xNome>\n                <enderDest>\n                    <xLgr>R: DAS ANDIROBAS QD 44</xLgr>\n                    <nro>18</nro>\n                    <xBairro>RENASCENCA</xBairro>\n                    <cMun>2111300</cMun>\n                    <xMun>São Luís</xMun>\n                    <CEP>65075040</CEP>\n                    <UF>MA</UF>\n                    <cPais>1058</cPais>\n                    <xPais>BRASIL</xPais>\n                </enderDest>\n            </dest>\n            <vPrest>\n                <vTPrest>489.20</vTPrest>\n                <vRec>489.20</vRec>\n                <Comp>\n                    <xNome>Frete</xNome>\n                    <vComp>489.20</vComp>\n                </Comp>\n            </vPrest>\n            <imp>\n                <ICMS>\n                    <ICMSSN>\n                        <CST>90</CST>\n                        <indSN>1</indSN>\n                    </ICMSSN>\n                </ICMS>\n            </imp>\n            <infCTeNorm>\n                <infCarga>\n                    <vCarga>6195.00</vCarga>\n                    <proPred>TUBO PEAD KANADREN SW DN 65 CINZA COM 50M</proPred>\n                    <infQ>\n                        <cUnid>01</cUnid>\n                        <tpMed>PESO BRUTO</tpMed>\n                        <qCarga>330.0000</qCarga>\n                    </infQ>\n                    <vCargaAverb>6195.00</vCargaAverb>\n                </infCarga>\n                <infDoc>\n                    <infNFe>\n                        <chave>35250912345678000123550010000352391509639750</chave>\n                    </infNFe>\n                </infDoc>\n                <infModal versaoModal=\"4.00\">\n                    <rodo>\n                        <RNTRC>57343333</RNTRC>\n                    </rodo>\n                </infModal>\n            </infCTeNorm>\n            <autXML>\n                <CNPJ>12345678000123</CNPJ>\n            </autXML>\n            <infRespTec>\n                <CNPJ>12345678000123</CNPJ>\n                <xContato>Luís Antônio Ben</xContato>\n                <email>luisantonio@sbsistemas.com.br</email>\n                <fone>5433426666</fone>\n            </infRespTec>\n        </infCte>\n        <infCTeSupl>\n            <qrCodCTe>\n                <![CDATA[https://nfe.fazenda.sp.gov.br/CTeConsulta/qrCode?chCTe=35250912345678000123570010000002161461986590&tpAmb=1]]>\n            </qrCodCTe>\n        </infCTeSupl>\n        <Signature xmlns=\"http://www.w3.org/2000/09/xmldsig#\">\n            <SignedInfo>\n                <CanonicalizationMethod Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                <SignatureMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#rsa-sha1\"/>\n                <Reference URI=\"#CTe35250912345678000123570010000002161461986590\">\n                    <Transforms>\n                        <Transform Algorithm=\"http://www.w3.org/2000/09/xmldsig#enveloped-signature\"/>\n                        <Transform Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                    </Transforms>\n                    <DigestMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#sha1\"/>\n                    <DigestValue>kI24V/oBkR6rIu2Fa5FjHb3yK1o=</DigestValue>\n                </Reference>\n            </SignedInfo>\n            <SignatureValue>a3Oi8PSBlRKwfvoBI8EIk9CB4kDNBCYJzEaT0lekBDotLVfePM1Cw7Vycko3npZ5oUCd9RPHkosuAy/f9PE2SMc/9z3f//OqApRToc0QnJ+WzHNXM14lEl+3njjprhuI3t+u9qI5rK6wSsRyxe16GmkhbtZPj+AguAqwWhjBuG9iARV7Cc9bjpHAzBjzhD5Ko4+vvMxQjE2x8ZmqMzDufpwo9XOuizK9cycQHlqLIDkaWudzOT54vcTl/S+a+s0SzA4UyjcNfDRGpVDWOoChE7y53nfjo9ds9SMkVvRTVOhpSNRJCRWLNpwA8DYq7o+PBRQ91+WRhhtXIBW4YKqL0A==</SignatureValue>\n            <KeyInfo>\n                <X509Data>\n                    <X509Certificate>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</X509Certificate>\n                </X509Data>\n            </KeyInfo>\n        </Signature>\n    </CTe>\n    <protCTe versao=\"4.00\">\n        <infProt>\n            <tpAmb>1</tpAmb>\n            <verAplic>SP-CTe-2025-08-11-1</verAplic>\n            <chCTe>35250912345678000123570010000002161461986590</chCTe>\n            <dhRecbto>2025-09-24T22:50:58-03:00</dhRecbto>\n            <nProt>135253015968603</nProt>\n            <digVal>kI24V/oBkR6rIu2Fa5FjHb3yK1o=</digVal>\n            <cStat>100</cStat>\n            <xMotivo>Autorizado o uso do CT-e</xMotivo>\n        </infProt>\n    </protCTe>\n</cteProc>\n"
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