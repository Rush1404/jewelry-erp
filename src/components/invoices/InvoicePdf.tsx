import React from "react";
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
} from "@react-pdf/renderer";
import { COMPANY } from "@/lib/company";

export interface InvoicePdfData {
  invoiceNumber: string;
  issueDate: string; // formatted
  currency: string; // ISO code, e.g. "CAD"
  customer: { name: string; addressLines: string[] } | null;
  lines: {
    itemNo: string;
    description: string;
    meta: string[]; // extra product detail lines (already filtered non-blank)
    unitPrice: number;
    quantity: number;
    amount: number;
  }[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  notes?: string | null;
}

const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(n || 0);

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 9, fontFamily: "Helvetica", color: "#111" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  company: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  companyLine: { fontSize: 8, color: "#333", marginTop: 2 },
  docTitle: { fontSize: 22, fontFamily: "Helvetica-Bold" },
  rule: { borderBottomWidth: 2, borderBottomColor: "#111", marginTop: 8, marginBottom: 14 },

  infoRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  box: { borderWidth: 1, borderColor: "#999", padding: 6 },
  boxLabel: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    backgroundColor: "#eee",
    padding: 2,
    marginBottom: 4,
  },
  metaGrid: { flexDirection: "row" },
  metaLabel: { fontSize: 7, fontFamily: "Helvetica-Bold", backgroundColor: "#eee", padding: 2 },
  metaValue: { padding: 2, fontSize: 9 },

  th: { flexDirection: "row", backgroundColor: "#f0f0f0", borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#999" },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#ccc" },
  cell: { padding: 4 },
  cellHead: { padding: 4, fontFamily: "Helvetica-Bold", fontSize: 8 },
  metaLine: { fontSize: 7, color: "#555", marginTop: 1 },

  cQty: { width: "9%", textAlign: "right" },
  cItem: { width: "13%" },
  cDesc: { width: "44%" },
  cPrice: { width: "13%", textAlign: "right" },
  cTax: { width: "8%", textAlign: "center" },
  cAmt: { width: "13%", textAlign: "right" },

  summaryWrap: { flexDirection: "row", justifyContent: "flex-end", marginTop: 12 },
  summary: { width: "45%" },
  sRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  sLabelBold: { fontFamily: "Helvetica-Bold" },
  sTotalRow: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: "#111", paddingTop: 4, marginTop: 4 },
  currencyNote: { textAlign: "right", marginTop: 6, fontSize: 8, color: "#333" },
  termsBox: { borderWidth: 1, borderColor: "#999", padding: 4, marginTop: 8, alignSelf: "flex-end", width: "45%" },

  notes: { marginTop: 24, fontSize: 8, color: "#333", lineHeight: 1.4 },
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

export function buildInvoiceDocument(data: InvoicePdfData): React.ReactElement {
  const balance = data.total - data.amountPaid;
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.company}>{COMPANY.name}</Text>
            {COMPANY.addressLines.map((l) => (
              <Text key={l} style={styles.companyLine}>{l}</Text>
            ))}
            <Text style={styles.companyLine}>Tel: {COMPANY.tel}</Text>
          </View>
          <Text style={styles.docTitle}>Invoice</Text>
        </View>
        <View style={styles.rule} />

        {/* Sold to / Ship to / meta */}
        <View style={styles.infoRow}>
          <View style={[styles.box, { flex: 1 }]}>
            <Text style={styles.boxLabel}>Sold to</Text>
            <Text>{data.customer?.name ?? "Walk-in"}</Text>
            {data.customer?.addressLines.map((l, i) => (
              <Text key={i}>{l}</Text>
            ))}
          </View>
          <View style={[styles.box, { flex: 1 }]}>
            <Text style={styles.boxLabel}>Ship to</Text>
            <Text>Same</Text>
          </View>
          <View style={{ width: 150 }}>
            <View style={[styles.metaGrid, { borderWidth: 1, borderColor: "#999" }]}>
              <Text style={[styles.metaLabel, { width: "50%" }]}>Invoice no.</Text>
              <Text style={[styles.metaValue, { width: "50%" }]}>{data.invoiceNumber}</Text>
            </View>
            <View style={[styles.metaGrid, { borderWidth: 1, borderTopWidth: 0, borderColor: "#999" }]}>
              <Text style={[styles.metaLabel, { width: "50%" }]}>Invoice Date</Text>
              <Text style={[styles.metaValue, { width: "50%" }]}>{data.issueDate}</Text>
            </View>
          </View>
        </View>

        {/* Line items */}
        <View style={styles.th}>
          <Text style={[styles.cellHead, styles.cQty]}>Quantity</Text>
          <Text style={[styles.cellHead, styles.cItem]}>Item no.</Text>
          <Text style={[styles.cellHead, styles.cDesc]}>Description</Text>
          <Text style={[styles.cellHead, styles.cPrice]}>Unit Price</Text>
          <Text style={[styles.cellHead, styles.cTax]}>Tax</Text>
          <Text style={[styles.cellHead, styles.cAmt]}>Amount</Text>
        </View>
        {data.lines.map((l, i) => (
          <View key={i} style={styles.tr} wrap={false}>
            <Text style={[styles.cell, styles.cQty]}>{l.quantity}</Text>
            <Text style={[styles.cell, styles.cItem]}>{l.itemNo}</Text>
            <View style={[styles.cell, styles.cDesc]}>
              <Text>{l.description}</Text>
              {l.meta.map((m, j) => (
                <Text key={j} style={styles.metaLine}>{m}</Text>
              ))}
            </View>
            <Text style={[styles.cell, styles.cPrice]}>{money(l.unitPrice, data.currency)}</Text>
            <Text style={[styles.cell, styles.cTax]} />
            <Text style={[styles.cell, styles.cAmt]}>{money(l.amount, data.currency)}</Text>
          </View>
        ))}

        {/* Summary */}
        <View style={styles.summaryWrap}>
          <View style={styles.summary}>
            <View style={styles.sRow}>
              <Text>Subtotal</Text>
              <Text>{money(data.subtotal, data.currency)}</Text>
            </View>
            {data.discount > 0 && (
              <View style={styles.sRow}>
                <Text>Discount</Text>
                <Text>− {money(data.discount, data.currency)}</Text>
              </View>
            )}
            <View style={styles.sRow}>
              <Text>Tax ({(data.taxRate * 100).toFixed(2)}%)</Text>
              <Text>{money(data.taxAmount, data.currency)}</Text>
            </View>
            <View style={styles.sTotalRow}>
              <Text style={styles.sLabelBold}>Invoice Amount</Text>
              <Text style={styles.sLabelBold}>{money(data.total, data.currency)}</Text>
            </View>
            <View style={styles.sRow}>
              <Text>Amount Paid</Text>
              <Text>{money(data.amountPaid, data.currency)}</Text>
            </View>
            <View style={styles.sRow}>
              <Text style={styles.sLabelBold}>Balance Owing</Text>
              <Text style={styles.sLabelBold}>
                {balance < 0 ? `(${money(Math.abs(balance), data.currency)})` : money(balance, data.currency)}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.termsBox}>
          <Text>Terms: Payable on Receipt</Text>
        </View>

        {data.notes ? <Text style={styles.notes}>{data.notes}</Text> : null}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>
            {COMPANY.name}    {COMPANY.taxLabel}: {COMPANY.taxNumber}
          </Text>
          <Text>
            {COMPANY.addressLines.join("  ")}   Tel: {COMPANY.tel}
          </Text>
        </View>
      </Page>
    </Document>
  );
}