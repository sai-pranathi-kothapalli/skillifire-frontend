import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', backgroundColor: '#ffffff' },
  header: { marginBottom: 20, borderBottom: '2px solid #10b981', paddingBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#065f46' },
  scoreBox: { backgroundColor: '#ecfdf5', padding: '8px 16px', borderRadius: 6, border: '1px solid #a7f3d0' },
  scoreText: { fontSize: 18, color: '#059669', fontWeight: 'bold' },
  section: { marginTop: 20, marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#374151', backgroundColor: '#f3f4f6', padding: '6px 10px', marginBottom: 10, borderRadius: 4, textTransform: 'uppercase' },
  qCard: { marginBottom: 15, padding: 12, border: '1px solid #e5e7eb', borderRadius: 6 },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, borderBottom: '1px solid #f3f4f6', paddingBottom: 4 },
  qNum: { fontSize: 12, fontWeight: 'bold', color: '#111827' },
  diffBadge: { fontSize: 9, padding: '2px 6px', borderRadius: 4, color: '#ffffff' },
  qText: { fontSize: 11, color: '#1f2937', marginBottom: 10, lineHeight: 1.4 },
  optionRow: { flexDirection: 'row', marginBottom: 4, paddingLeft: 10 },
  bullet: { width: 15, fontSize: 10, color: '#6b7280' },
  optionText: { fontSize: 10, color: '#4b5563' },
  resultRow: { marginTop: 8, paddingTop: 8, borderTop: '1px solid #f3f4f6', flexDirection: 'row', gap: 20 },
  resultLabel: { fontSize: 9, fontWeight: 'bold', color: '#6b7280' },
  resultVal: { fontSize: 10, fontWeight: 'bold' },
  footer: { position: 'absolute', bottom: 30, left: 40, right: 40, borderTop: '1px solid #e5e7eb', paddingTop: 10, textAlign: 'center', fontSize: 8, color: '#9ca3af' }
});

const QuizReportPDF = ({ quizAttempt }) => {
  const answers = typeof quizAttempt.answers === 'string' ? JSON.parse(quizAttempt.answers) : (quizAttempt.answers || []);
  const score = quizAttempt.score;
  const status = quizAttempt.passed ? 'PASSED' : 'FAILED';

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Technical Assessment Report</Text>
            <Text style={{ fontSize: 10, color: '#6b7280' }}>Adaptive Assessment via SkilliFire AI</Text>
          </View>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreText}>{score}% ({status})</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance Breakdown</Text>
          {answers.map((ans, i) => {
            if (ans.type === 'screening_failure') return null;
            
            const isCorrect = ans.correct || ans.isCorrect;
            const statusColor = isCorrect ? '#10b981' : '#ef4444';
            const diffColor = ans.difficulty === 'hard' ? '#7c3aed' : (ans.difficulty === 'medium' ? '#2563eb' : '#059669');

            return (
              <View key={i} style={styles.qCard}>
                <View style={styles.qHeader}>
                  <Text style={styles.qNum}>Question {i + 1}</Text>
                  <View style={{ backgroundColor: diffColor, borderRadius: 4, padding: '2px 6px' }}>
                    <Text style={{ fontSize: 8, color: '#ffffff', fontWeight: 'bold' }}>{ans.difficulty?.toUpperCase()}</Text>
                  </View>
                </View>
                
                <Text style={styles.qText}>{ans.question}</Text>
                
                {(ans.options || []).map((opt, idx) => (
                  <View key={idx} style={styles.optionRow}>
                    <Text style={styles.bullet}>{opt.charAt(0)}.</Text>
                    <Text style={styles.optionText}>{opt.substring(3)}</Text>
                  </View>
                ))}

                <View style={styles.resultRow}>
                  <View>
                    <Text style={styles.resultLabel}>YOUR ANSWER</Text>
                    <Text style={[styles.resultVal, { color: statusColor }]}>
                        {ans.user_answer || (isCorrect ? ans.correct_answer : 'Incorrect')}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.resultLabel}>CORRECT OPTION</Text>
                    <Text style={[styles.resultVal, { color: '#059669' }]}>{ans.correct_answer}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        <Text style={styles.footer}>
          This technical assessment is generated and verified by SkilliFire AI. Scores are calculated based on accuracy and adaptive difficulty weighting.
        </Text>
      </Page>
    </Document>
  );
};

export default QuizReportPDF;
