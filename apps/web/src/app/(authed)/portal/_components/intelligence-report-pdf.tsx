'use client';

import { pdf, Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { ReactElement } from 'react';

export type InvestigationType = 'ip' | 'domain' | 'bitcoin' | 'evm';

export interface InvestigationResult {
  type: InvestigationType;
  target: string;
  summary: Record<string, unknown>;
  attribution: Record<string, unknown>;
  sources: Array<{ name: string; status: string; error?: string }>;
  observedAt: string;
  disclaimer: string;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 62,
    paddingBottom: 54,
    paddingHorizontal: 46,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#172033',
    lineHeight: 1.45,
  },
  header: {
    position: 'absolute',
    top: 24,
    left: 46,
    right: 46,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#d8e0e9',
    paddingBottom: 10,
  },
  brand: { fontSize: 12, fontFamily: 'Helvetica-Bold', color: '#0e7490', letterSpacing: 1.2 },
  headerLabel: { fontSize: 8, color: '#64748b' },
  title: { fontSize: 21, fontFamily: 'Helvetica-Bold', color: '#101828', marginBottom: 5 },
  subtitle: { fontSize: 9, color: '#64748b', marginBottom: 18 },
  section: { marginTop: 16 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#0e7490',
    marginBottom: 7,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#d8e0e9',
  },
  meta: { flexDirection: 'row', marginBottom: 5 },
  metaLabel: { width: 92, color: '#64748b', fontFamily: 'Helvetica-Bold' },
  metaValue: { flex: 1, color: '#172033' },
  code: {
    fontFamily: 'Courier',
    fontSize: 7.2,
    lineHeight: 1.4,
    color: '#263449',
    backgroundColor: '#f4f7fa',
    padding: 9,
  },
  sourceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#edf1f5',
  },
  sourceName: { fontFamily: 'Helvetica-Bold', width: '38%' },
  sourceStatus: { flex: 1, color: '#334155' },
  sourceError: { marginTop: 2, fontSize: 7, color: '#9f1239' },
  disclaimer: { marginTop: 8, fontSize: 8, color: '#64748b', lineHeight: 1.5 },
  footer: {
    position: 'absolute',
    bottom: 22,
    left: 46,
    right: 46,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#d8e0e9',
    paddingTop: 7,
    fontSize: 7,
    color: '#64748b',
  },
});

function limitLargeValues(value: unknown): unknown {
  if (Array.isArray(value)) {
    const visible = value.slice(0, 60).map(limitLargeValues);
    if (value.length > 60) visible.push(`… ${value.length - 60} additional entries omitted from this report`);
    return visible;
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, limitLargeValues(child)]),
    );
  }
  return value;
}

function pretty(value: Record<string, unknown>): string {
  return JSON.stringify(limitLargeValues(value), null, 2);
}

export function InvestigationReportDocument({
  result,
}: {
  result: InvestigationResult;
}): ReactElement {
  const observed = new Date(result.observedAt);
  const observedLabel = Number.isNaN(observed.getTime())
    ? result.observedAt
    : observed.toISOString().replace('T', ' ').replace('Z', ' UTC');

  return (
    <Document
      title={`VUNVAULT Intelligence Report - ${result.target}`}
      author="VUNVAULT"
      subject={`Public-source intelligence report for ${result.target}`}
    >
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header} fixed>
          <Text style={styles.brand}>VUNVAULT</Text>
          <Text style={styles.headerLabel}>INTELLIGENCE REPORT</Text>
        </View>

        <Text style={styles.title}>Intelligence Report</Text>
        <Text style={styles.subtitle}>
          Public-source investigation summary · Generated from the result returned to your account
        </Text>

        <View>
          <View style={styles.meta}>
            <Text style={styles.metaLabel}>Identifier type</Text>
            <Text style={styles.metaValue}>{result.type.toUpperCase()}</Text>
          </View>
          <View style={styles.meta}>
            <Text style={styles.metaLabel}>Target</Text>
            <Text style={styles.metaValue}>{result.target}</Text>
          </View>
          <View style={styles.meta}>
            <Text style={styles.metaLabel}>Observed at</Text>
            <Text style={styles.metaValue}>{observedLabel}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Investigation summary</Text>
          <Text style={styles.code}>{pretty(result.summary)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Attribution assessment</Text>
          <Text style={styles.code}>{pretty(result.attribution)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data sources</Text>
          {result.sources.map((source) => (
            <View key={source.name} style={styles.sourceRow} wrap={false}>
              <Text style={styles.sourceName}>{source.name}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.sourceStatus}>{source.status}</Text>
                {source.error ? <Text style={styles.sourceError}>{source.error}</Text> : null}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Important limitations</Text>
          <Text style={styles.disclaimer}>{result.disclaimer}</Text>
          <Text style={styles.disclaimer}>
            This report reflects information available from the listed public sources at the
            observation time. Registration details, network operators, wallet labels and service
            categories do not independently establish the identity or beneficial ownership of a
            person or organisation.
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>VUNVAULT · Confidential account report</Text>
          <Text>{observedLabel}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadInvestigationPdf(result: InvestigationResult): Promise<void> {
  const blob = await pdf(
    <InvestigationReportDocument result={result} />,
  ).toBlob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeTarget = result.target.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').slice(0, 80);
  anchor.href = url;
  anchor.download = `vunvault-intelligence-${result.type}-${safeTarget || 'report'}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
