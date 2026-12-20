<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfe_recebida_carta_correcao_xml -->

---
updatedAt: 2026-07-30T14:51:22.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Baixar o XML de carta de correção

Este endpoint o xml da última carta de correção recebida para NF-e consultada. Como retorno você receberá os dados da carta de correção em formato xml.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe Recebidas",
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
      "name": "NFe Recebidas",
      "description": "Operações relacionadas às NFe recebidas e manifestação do destinatário (MDe)."
    }
  ],
  "paths": {
    "/nfes_recebidas/{chave}/carta_correcao.xml": {
      "get": {
        "tags": [
          "NFe Recebidas"
        ],
        "summary": "Baixar o XML de carta de correção",
        "description": "Este endpoint o xml da última carta de correção recebida para NF-e consultada. Como retorno você receberá os dados da carta de correção em formato xml.\n",
        "operationId": "consultar_nfe_recebida_carta_correcao_xml",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Chave de acesso da NFe"
          }
        ],
        "responses": {
          "200": {
            "$ref": "#/components/responses/XmlNfe"
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfeRecebidaNaoEncontrada"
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
      "NfeRecebidaNaoEncontrada": {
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
      "XmlNfe": {
        "description": "Requisição processada com sucesso",
        "content": {
          "application/xml": {
            "schema": {
              "type": "object",
              "xml": {
                "name": "nfeProc"
              },
              "description": "XML da NFe no formato padrão da SEFAZ"
            },
            "example": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<nfeProc xmlns=\"http://www.portalfiscal.inf.br/nfe\" versao=\"4.00\">\n  <NFe xmlns=\"http://www.portalfiscal.inf.br/nfe\">\n    <infNFe versao=\"4.00\" Id=\"NFe41250512345678000123550020000263001893479140\">\n      <ide>\n        <cUF>41</cUF>\n        <cNF>26300</cNF>\n        <natOp>Venda de mercadorias</natOp>\n        <mod>55</mod>\n        <serie>2</serie>\n        <nNF>26300</nNF>\n        <dhEmi>2025-05-28T16:49:12-03:00</dhEmi>\n        <tpNF>1</tpNF>\n        <idDest>1</idDest>\n        <cMunFG>4119152</cMunFG>\n        <tpImp>1</tpImp>\n        <tpEmis>1</tpEmis>\n        <cDV>0</cDV>\n        <tpAmb>1</tpAmb>\n        <finNFe>1</finNFe>\n        <indFinal>0</indFinal>\n        <indPres>0</indPres>\n        <procEmi>0</procEmi>\n        <verProc>Bling 1.1</verProc>\n      </ide>\n      <emit>\n        <CNPJ>12345678000123</CNPJ>\n        <xNome>EMPRESA FORNECEDORA LTDA</xNome>\n        <xFant>EMPRESA FORNECEDORA LTDA</xFant>\n        <enderEmit>\n          <xLgr>Rua das Flores</xLgr>\n          <nro>123</nro>\n          <xBairro>Centro</xBairro>\n          <cMun>3550308</cMun>\n          <xMun>São Paulo</xMun>\n          <UF>SP</UF>\n          <CEP>01234567</CEP>\n          <cPais>1058</cPais>\n          <xPais>Brasil</xPais>\n        </enderEmit>\n        <IE>123456789</IE>\n        <IM>12345678</IM>\n        <CNAE>4637199</CNAE>\n        <CRT>3</CRT>\n      </emit>\n      <dest>\n        <CNPJ>12345678000123</CNPJ>\n        <xNome>EMPRESA DESTINATARIA LTDA</xNome>\n        <enderDest>\n          <xLgr>Rua das Palmeiras</xLgr>\n          <nro>456</nro>\n          <xBairro>Centro</xBairro>\n          <cMun>3304557</cMun>\n          <xMun>Rio de Janeiro</xMun>\n          <UF>RJ</UF>\n          <CEP>20000000</CEP>\n          <cPais>1058</cPais>\n          <xPais>Brasil</xPais>\n        </enderDest>\n        <indIEDest>1</indIEDest>\n        <IE>987654321</IE>\n        <email>example@email.com</email>\n      </dest>\n      <det nItem=\"1\">\n        <prod>\n          <cProd>88888</cProd>\n          <cEAN>7903873281046</cEAN>\n          <xProd>Produto Genérico</xProd>\n          <NCM>18061000</NCM>\n          <CEST>1700601</CEST>\n          <indEscala>S</indEscala>\n          <CFOP>5102</CFOP>\n          <uCom>un</uCom>\n          <qCom>1.0000</qCom>\n          <vUnCom>189.0000000000</vUnCom>\n          <vProd>189.00</vProd>\n          <cEANTrib>7903873281046</cEANTrib>\n          <uTrib>un</uTrib>\n          <qTrib>1.0000</qTrib>\n          <vUnTrib>189.0000000000</vUnTrib>\n          <vFrete>1.46</vFrete>\n          <indTot>1</indTot>\n        </prod>\n        <imposto>\n          <vTotTrib>38.95</vTotTrib>\n          <ICMS>\n            <ICMS51>\n              <orig>0</orig>\n              <CST>51</CST>\n              <modBC>3</modBC>\n              <vBC>190.46</vBC>\n              <pICMS>19.5000</pICMS>\n              <vICMSOp>37.14</vICMSOp>\n              <pDif>38.4600</pDif>\n              <vICMSDif>14.28</vICMSDif>\n              <vICMS>22.86</vICMS>\n            </ICMS51>\n          </ICMS>\n          <PIS>\n            <PIS01>\n              <CST>01</CST>\n              <vBC>167.60</vBC>\n              <pPIS>1.65</pPIS>\n              <vPIS>2.77</vPIS>\n            </PIS01>\n          </PIS>\n          <COFINS>\n            <COFINS01>\n              <CST>01</CST>\n              <vBC>167.60</vBC>\n              <pCOFINS>7.60</pCOFINS>\n              <vCOFINS>12.74</vCOFINS>\n            </COFINS01>\n          </COFINS>\n        </imposto>\n      </det>\n      <total>\n        <ICMSTot>\n          <vBC>2607.40</vBC>\n          <vICMS>252.92</vICMS>\n          <vICMSDeson>0.00</vICMSDeson>\n          <vFCPUFDest>0.00</vFCPUFDest>\n          <vICMSUFDest>0.00</vICMSUFDest>\n          <vICMSUFRemet>0.00</vICMSUFRemet>\n          <vFCP>0.00</vFCP>\n          <vBCST>0.00</vBCST>\n          <vST>0.00</vST>\n          <vFCPST>0.00</vFCPST>\n          <vFCPSTRet>0.00</vFCPSTRet>\n          <vProd>2587.40</vProd>\n          <vFrete>20.00</vFrete>\n          <vSeg>0.00</vSeg>\n          <vDesc>0.00</vDesc>\n          <vII>0.00</vII>\n          <vIPI>0.00</vIPI>\n          <vIPIDevol>0.00</vIPIDevol>\n          <vPIS>20.45</vPIS>\n          <vCOFINS>94.19</vCOFINS>\n          <vOutro>0.00</vOutro>\n          <vNF>2607.40</vNF>\n          <vTotTrib>685.44</vTotTrib>\n        </ICMSTot>\n      </total>\n      <transp>\n        <modFrete>0</modFrete>\n      </transp>\n      <cobr>\n        <fat>\n          <nFat>026300</nFat>\n          <vOrig>2607.40</vOrig>\n          <vDesc>0</vDesc>\n          <vLiq>2607.40</vLiq>\n        </fat>\n        <dup>\n          <nDup>001</nDup>\n          <dVenc>2025-06-17</dVenc>\n          <vDup>1303.70</vDup>\n        </dup>\n        <dup>\n          <nDup>001</nDup>\n          <dVenc>2025-06-25</dVenc>\n          <vDup>1303.70</vDup>\n        </dup>\n      </cobr>\n      <pag>\n        <detPag>\n          <indPag>1</indPag>\n          <tPag>15</tPag>\n          <vPag>1303.70</vPag>\n        </detPag>\n        <detPag>\n          <indPag>1</indPag>\n          <tPag>15</tPag>\n          <vPag>1303.70</vPag>\n        </detPag>\n      </pag>\n      <infAdic>\n        <infAdFisco>Imposto diferido em 38,46%, conforme inciso I, do art. 28, do anexo VIII, Decreto 7871/2017  RICMS/PR.ICMS calculado sobre base de calculo reduzida, conforme o Item 9 do Anexo VI do RICMS/PR.</infAdFisco>\n        <infCpl>Total aproximado de tributos: R$ 685,44 (26,29%)  Federais R$ 350,69 (13,45%)  Estaduais R$ 334,72 (12,84%) . Fonte IBPT.<br />Valor base de diferimento: 1.408,20, Valor diferimento: 105,61<br />ICMS calculado sobre base de calculo reduzida, conforme o Item 9 do Anexo VI do RICMS/PR.</infCpl>\n      </infAdic>\n    </infNFe>\n    <protNFe versao=\"4.00\">\n      <infProt>\n        <tpAmb>1</tpAmb>\n        <verAplic>PR-v4_9_2</verAplic>\n        <chNFe>41250512345678000123550020000263001893479140</chNFe>\n        <dhRecbto>2025-05-28T16:49:13-03:00</dhRecbto>\n        <nProt>141250170769198</nProt>\n        <digVal>GaCC7D23PZ+TkemSUF+bT14FTtc=</digVal>\n        <cStat>100</cStat>\n        <xMotivo>Autorizado o uso da NF-e</xMotivo>\n      </infProt>\n    </protNFe>\n  </NFe>\n</nfeProc>\n"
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