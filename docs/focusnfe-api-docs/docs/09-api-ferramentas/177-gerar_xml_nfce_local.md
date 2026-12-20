<!-- Fonte: https://doc.focusnfe.com.br/reference/gerar_xml_nfce_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Gerar XML autorizado da NFCe

Retorna o XML autorizado da NFCe.

# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Comunicador Offline",
    "version": "3.4.0-beta",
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
      "url": "http://localhost:{porta}",
      "description": "API Local do Comunicador Offline",
      "variables": {
        "porta": {
          "default": "55555",
          "description": "Porta configurada no Comunicador Offline. Se nenhuma porta válida for atribuída, o aplicativo escolhe uma porta disponível automaticamente."
        }
      }
    }
  ],
  "tags": [
    {
      "name": "API Local NFCe",
      "description": "Operações locais para emissão, consulta e contingência de NFCe"
    }
  ],
  "paths": {
    "/v2/fiscal/nfce/{chave_nfe}.xml": {
      "get": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Gerar XML autorizado da NFCe",
        "description": "Retorna o XML autorizado da NFCe.",
        "operationId": "gerar_xml_nfce_local",
        "parameters": [
          {
            "name": "chave_nfe",
            "in": "path",
            "required": true,
            "description": "Chave da NFCe.",
            "schema": {
              "type": "string",
              "example": "12345678901234567890123456789012345678901234"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "XML gerado com sucesso",
            "content": {
              "application/xml": {
                "schema": {
                  "type": "object",
                  "xml": {
                    "name": "nfeProc"
                  },
                  "description": "XML da NFe no formato padrão da SEFAZ"
                },
                "example": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<nfeProc xmlns=\"http://www.portalfiscal.inf.br/nfe\" versao=\"4.00\">\n  <NFe xmlns=\"http://www.portalfiscal.inf.br/nfe\">\n    <infNFe versao=\"4.00\" Id=\"NFe29260712345678900123650010002725091979836049\">\n      <ide>\n        <cUF>29</cUF>\n        <cNF>97983604</cNF>\n        <natOp>VENDA AO CONSUMIDOR</natOp>\n        <mod>65</mod>\n        <serie>1</serie>\n        <nNF>272509</nNF>\n        <dhEmi>2026-07-13T10:24:39-03:00</dhEmi>\n        <tpNF>1</tpNF>\n        <idDest>1</idDest>\n        <cMunFG>2901304</cMunFG>\n        <tpImp>4</tpImp>\n        <tpEmis>1</tpEmis>\n        <cDV>9</cDV>\n        <tpAmb>1</tpAmb>\n        <finNFe>1</finNFe>\n        <indFinal>1</indFinal>\n        <indPres>1</indPres>\n        <indIntermed>0</indIntermed>\n        <procEmi>0</procEmi>\n        <verProc>0.1.0</verProc>\n      </ide>\n      <emit>\n        <CNPJ>12345678900123</CNPJ>\n        <xNome>EMPRESA EXEMPLO LTDA</xNome>\n        <xFant>EMPRESA EXEMPLO LTDA</xFant>\n        <enderEmit>\n          <xLgr>RUA EXEMPLO</xLgr>\n          <nro>100</nro>\n          <xBairro>BAIRRO EXEMPLO</xBairro>\n          <cMun>2901304</cMun>\n          <xMun>MUNICIPIO EXEMPLO</xMun>\n          <UF>BA</UF>\n          <CEP>00000000</CEP>\n          <cPais>1058</cPais>\n          <xPais>Brasil</xPais>\n        </enderEmit>\n        <IE>123389202</IE>\n        <CRT>3</CRT>\n      </emit>\n      <autXML>\n        <CNPJ>12345678900123</CNPJ>\n      </autXML>\n      <det nItem=\"1\">\n        <prod>\n          <cProd>8</cProd>\n          <cEAN>SEM GTIN</cEAN>\n          <xProd>DESCRIÇÃO DO PRODUTO</xProd>\n          <NCM>27101259</NCM>\n          <CFOP>5405</CFOP>\n          <uCom>LT</uCom>\n          <qCom>1.00</qCom>\n          <vUnCom>6.69</vUnCom>\n          <vProd>80.00</vProd>\n          <cEANTrib>SEM GTIN</cEANTrib>\n          <uTrib>LT</uTrib>\n          <qTrib>1.00</qTrib>\n          <vUnTrib>1.00</vUnTrib>\n          <indTot>1</indTot>\n        </prod>\n        <imposto>\n          <vTotTrib>1.00</vTotTrib>\n          <ICMS>\n            <ICMS60>\n              <orig>0</orig>\n              <CST>60</CST>\n              <vBCSTRet>0.00</vBCSTRet>\n              <pST>0.00</pST>\n              <vICMSSubstituto>0.00</vICMSSubstituto>\n              <vICMSSTRet>0.00</vICMSSTRet>\n            </ICMS60>\n          </ICMS>\n          <IBSCBS>\n            <CST>620</CST>\n            <cClassTrib>620006</cClassTrib>\n          </IBSCBS>\n        </imposto>\n      </det>\n      <total>\n        <ICMSTot>\n          <vBC>0</vBC>\n          <vICMS>0</vICMS>\n          <vICMSDeson>0</vICMSDeson>\n          <vFCP>0</vFCP>\n          <vBCST>0</vBCST>\n          <vST>0</vST>\n          <vFCPST>0</vFCPST>\n          <vFCPSTRet>0</vFCPSTRet>\n          <vProd>80.00</vProd>\n          <vFrete>0</vFrete>\n          <vSeg>0</vSeg>\n          <vDesc>0</vDesc>\n          <vII>0</vII>\n          <vIPI>0</vIPI>\n          <vIPIDevol>0</vIPIDevol>\n          <vPIS>0</vPIS>\n          <vCOFINS>0</vCOFINS>\n          <vOutro>0</vOutro>\n          <vNF>1.00</vNF>\n          <vTotTrib>1.00</vTotTrib>\n        </ICMSTot>\n        <IBSCBSTot>\n          <vBCIBSCBS>0</vBCIBSCBS>\n          <gIBS>\n            <gIBSUF>\n              <vDif>0</vDif>\n              <vDevTrib>0</vDevTrib>\n              <vIBSUF>0</vIBSUF>\n            </gIBSUF>\n            <gIBSMun>\n              <vDif>0</vDif>\n              <vDevTrib>0</vDevTrib>\n              <vIBSMun>0</vIBSMun>\n            </gIBSMun>\n            <vIBS>0</vIBS>\n            <vCredPres>0</vCredPres>\n            <vCredPresCondSus>0</vCredPresCondSus>\n          </gIBS>\n          <gCBS>\n            <vDif>0</vDif>\n            <vDevTrib>0</vDevTrib>\n            <vCBS>0</vCBS>\n            <vCredPres>0</vCredPres>\n            <vCredPresCondSus>0</vCredPresCondSus>\n          </gCBS>\n        </IBSCBSTot>\n      </total>\n      <transp>\n        <modFrete>9</modFrete>\n      </transp>\n      <pag>\n        <detPag>\n          <tPag>03</tPag>\n          <vPag>80.00</vPag>\n          <card>\n            <tpIntegra>2</tpIntegra>\n          </card>\n        </detPag>\n      </pag>\n      <infAdic>\n        <infCpl>INFORMAÇÃO COMPLEMENTAR</infCpl>\n      </infAdic>\n      <infRespTec>\n        <CNPJ>12345678900123</CNPJ>\n        <xContato>CONTATO EXEMPLO</xContato>\n        <email>contato@exemplo.com.br</email>\n        <fone>1234567890</fone>\n      </infRespTec>\n    </infNFe>\n    <infNFeSupl>\n      <qrCode>\n        <![CDATA[ http://nfe.sefaz.ba.gov.br/servicos/nfce/modulos/geral/NFCEC_consulta_chave_acesso.aspx?p=29260712345678900123650010002725091979836049|2|1|1|7A3758C543B3A97F1F7E67CCE093FB656B179331 ]]>\n      </qrCode>\n      <urlChave>http://www.sefaz.ba.gov.br/nfce/consulta</urlChave>\n    </infNFeSupl>\n    <Signature xmlns=\"http://www.w3.org/2000/09/xmldsig#\">\n      <SignedInfo>\n        <CanonicalizationMethod Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n        <SignatureMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#rsa-sha1\"/>\n        <Reference URI=\"#NFe29260712345678900123650010002725091979836049\">\n          <Transforms>\n            <Transform Algorithm=\"http://www.w3.org/2000/09/xmldsig#enveloped-signature\"/>\n            <Transform Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n          </Transforms>\n          <DigestMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#sha1\"/>\n          <DigestValue>fm2+...</DigestValue>\n        </Reference>\n      </SignedInfo>\n      <SignatureValue>FqJE8...</SignatureValue>\n      <KeyInfo>\n        <X509Data>\n          <X509Certificate>MIIHTzCCBT...</X509Certificate>\n        </X509Data>\n      </KeyInfo>\n    </Signature>\n  </NFe>\n  <protNFe versao=\"4.00\">\n    <infProt>\n      <tpAmb>1</tpAmb>\n      <verAplic>SVRSnfce2606251802DR</verAplic>\n      <chNFe>29260712345678900123650010002725091979836049</chNFe>\n      <dhRecbto>2026-07-13T10:24:41-03:00</dhRecbto>\n      <nProt>229260895138781</nProt>\n      <digVal>fm2+...</digVal>\n      <cStat>100</cStat>\n      <xMotivo>Autorizado o uso da NF-e</xMotivo>\n    </infProt>\n  </protNFe>\n</nfeProc>\n"
              }
            }
          }
        }
      }
    }
  }
}
```