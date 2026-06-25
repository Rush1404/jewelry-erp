import React from "react";
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
} from "@react-pdf/renderer";
import { COMPANY } from "@/lib/company";

export interface PoPdfData {
  poNumber: string;
  orderDate: string;
  reqReceiptDate: string;
  carrier: string;
  status: string;
  currency: string;
  vendor: { name: string; addressLines: string[] } | null;
  shipTo: { name: string; addressLines: string[] } | null;
  terms: string;
  notes?: string | null;
  lines: {
    itemNo: string;
    description: string;
    quantity: number;
    unitCost: number;
    amount: number;
  }[];
  total: number;
}

const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(n || 0);

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 9, fontFamily: "Helvetica", color: "#111" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  company: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  companyLine: { fontSize: 8, color: "#333", marginTop: 2 },
  docTitle: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  rule: { borderBottomWidth: 2, borderBottomColor: "#111", marginTop: 8, marginBottom: 14 },

  infoRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  box: { borderWidth: 1, borderColor: "#999", padding: 6, flex: 1 },
  boxLabel: { fontSize: 7, fontFamily: "Helvetica-Bold", backgroundColor: "#eee", padding: 2, marginBottom: 4 },
  metaCol: { width: 160 },
  metaRow: { flexDirection: "row", borderWidth: 1, borderColor: "#999" },
  metaRowStacked: { flexDirection: "row", borderWidth: 1, borderTopWidth: 0, borderColor: "#999" },
  metaLabel: { fontSize: 7, fontFamily: "Helvetica-Bold", backgroundColor: "#eee", padding: 2, width: "50%" },
  metaValue: { padding: 2, fontSize: 9, width: "50%" },

  th: { flexDirection: "row", backgroundColor: "#f0f0f0", borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#999" },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#ccc" },
  cell: { padding: 4 },
  cellHead: { padding: 4, fontFamily: "Helvetica-Bold", fontSize: 8 },
  cQty: { width: "12%", textAlign: "right" },
  cItem: { width: "13%" },
  cDesc: { width: "47%" },
  cCost: { width: "14%", textAlign: "right" },
  cAmt: { width: "14%", textAlign: "right" },

  totalWrap: { flexDirection: "row", justifyContent: "flex-end", marginTop: 12 },
  totalBox: { width: "45%" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: "#111", paddingTop: 4 },
  bold: { fontFamily: "Helvetica-Bold" },
  currencyNote: { textAlign: "right", marginTop: 6, fontSize: 8, color: "#333" },
  termsBox: { borderWidth: 1, borderColor: "#999", padding: 4, marginTop: 8, alignSelf: "flex-end", width: "45%" },
  notes: { marginTop: 20, fontSize: 8, color: "#333", lineHeight: 1.4 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderColor: "#111",
    paddingTop: 6,
    fontSize: 7,
    color: "#333",
  },
});

export function buildPurchaseOrderDocument(data: PoPdfData): React.ReactElement {
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.company}>{COMPANY.name}</Text>
            {COMPANY.addressLines.map((l) => (
              <Text key={l} style={styles.companyLine}>{l}</Text>
            ))}
            <Text style={styles.companyLine}>Tel: {COMPANY.tel}</Text>
          </View>
          <Text style={styles.docTitle}>Purchase Order</Text>
        </View>
        <View style={styles.rule} />

        <View style={styles.infoRow}>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Vendor</Text>
            <Text>{data.vendor?.name ?? "—"}</Text>
            {data.vendor?.addressLines.map((l, i) => <Text key={i}>{l}</Text>)}
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Ship to</Text>
            <Text>{data.shipTo?.name ?? COMPANY.name}</Text>
            {(data.shipTo?.addressLines ?? COMPANY.addressLines).map((l, i) => (
              <Text key={i}>{l}</Text>
            ))}
          </View>
          <View style={styles.metaCol}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Order no.</Text>
              <Text style={styles.metaValue}>{data.poNumber}</Text>
            </View>
            <View style={styles.metaRowStacked}>
              <Text style={styles.metaLabel}>Order Date</Text>
              <Text style={styles.metaValue}>{data.orderDate}</Text>
            </View>
            <View style={styles.metaRowStacked}>
              <Text style={styles.metaLabel}>Req. Receipt</Text>
              <Text style={styles.metaValue}>{data.reqReceiptDate}</Text>
            </View>
            <View style={styles.metaRowStacked}>
              <Text style={styles.metaLabel}>Carrier</Text>
              <Text style={styles.metaValue}>{data.carrier}</Text>
            </View>
            <View style={styles.metaRowStacked}>
              <Text style={styles.metaLabel}>Status</Text>
              <Text style={styles.metaValue}>{data.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.th}>
          <Text style={[styles.cellHead, styles.cQty]}>Quantity</Text>
          <Text style={[styles.cellHead, styles.cItem]}>Item no.</Text>
          <Text style={[styles.cellHead, styles.cDesc]}>Description</Text>
          <Text style={[styles.cellHead, styles.cCost]}>Unit Cost</Text>
          <Text style={[styles.cellHead, styles.cAmt]}>Amount</Text>
        </View>
        {data.lines.map((l, i) => (
          <View key={i} style={styles.tr} wrap={false}>
            <Text style={[styles.cell, styles.cQty]}>{l.quantity}</Text>
            <Text style={[styles.cell, styles.cItem]}>{l.itemNo}</Text>
            <Text style={[styles.cell, styles.cDesc]}>{l.description}</Text>
            <Text style={[styles.cell, styles.cCost]}>{money(l.unitCost, data.currency)}</Text>
            <Text style={[styles.cell, styles.cAmt]}>{money(l.amount, data.currency)}</Text>
          </View>
        ))}

        <View style={styles.totalWrap}>
          <View style={styles.totalBox}>
            <View style={styles.totalRow}>
              <Text style={styles.bold}>Total</Text>
              <Text style={styles.bold}>{money(data.total, data.currency)}</Text>
            </View>
          </View>
        </View>
        <Text style={styles.currencyNote}>
          {new Intl.NumberFormat("en", { style: "currency", currency: data.currency })
            .formatToParts(0)
            .find((p) => p.type === "currency")?.value ?? data.currency}{" "}
          {data.currency}
        </Text>
        <View style={styles.termsBox}>
          <Text>Terms: {data.terms || "Payable on Receipt"}</Text>
        </View>

        {data.notes ? <Text style={styles.notes}>{data.notes}</Text> : null}

        <View style={styles.footer} fixed>
          <Text>{COMPANY.name}    {COMPANY.taxLabel}: {COMPANY.taxNumber}</Text>
          <Text>{COMPANY.addressLines.join("  ")}   Tel: {COMPANY.tel}</Text>
        </View>
      </Page>
    </Document>
  );
}