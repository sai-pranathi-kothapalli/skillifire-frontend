import React from 'react';
import { Clock, Trophy, ArrowLeft, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import QuizReportPDF from './QuizReportPDF';
import API_BASE_URL from '../apiConfig';
import { useState, useEffect } from 'react';

const DetailedQuizReport = ({ quizAttempt }) => {
    const [enrichedAnswers, setEnrichedAnswers] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const processAnswers = async () => {
            const rawAnswers = typeof quizAttempt.answers === 'string' ? JSON.parse(quizAttempt.answers || '[]') : (quizAttempt.answers || []);
            
            // Check if we already have the full data (new attempts)
            const isMissingData = rawAnswers.length > 0 && !rawAnswers[0].question;

            if (isMissingData && quizAttempt.job_id) {
                setIsLoading(true);
                try {
                    const response = await fetch(`${API_BASE_URL}/jobs/${quizAttempt.job_id}/quiz`);
                    const quizPool = await response.json();
                    
                    if (quizPool && quizPool.questions && quizPool.questions.mcqs) {
                        const mcqs = quizPool.questions.mcqs;
                        const screening = quizPool.screening_questions || [];
                        
                        const enriched = rawAnswers.map(ans => {
                            if (ans.type === 'screening_failure') {
                                const screenQ = screening.find(sq => sq.category === ans.category);
                                return { ...ans, question: screenQ?.question };
                            }
                            const fullQ = mcqs.find(q => q.id === ans.qId);
                            if (fullQ) {
                                return {
                                    ...ans,
                                    question: fullQ.question,
                                    options: fullQ.options,
                                    correct_answer: fullQ.correct,
                                    difficulty: fullQ.difficulty
                                };
                            }
                            return ans;
                        });
                        setEnrichedAnswers(enriched);
                    }
                } catch (err) {
                    console.error("Failed to enrich quiz report:", err);
                    setEnrichedAnswers(rawAnswers);
                } finally {
                    setIsLoading(false);
                }
            } else {
                setEnrichedAnswers(rawAnswers);
            }
        };

        processAnswers();
    }, [quizAttempt]);

    if (!quizAttempt) return null;
    const passed = quizAttempt.passed;
    const quizScore = quizAttempt.score;
    const answerCount = enrichedAnswers.filter(a => a.type !== 'screening_failure').length;
    const totalQuestions = answerCount > 0 ? answerCount : 7;

    return (
        <div className="quiz-report-container animate-fade-in">
            <div className="glass-panel p-5">
                <div className="text-center mb-5">
                    <Trophy size={64} className={passed ? 'text-success' : 'text-primary'} style={{ margin: '0 auto' }} />
                    <h1 className="mt-3">{passed ? "Technical Assessment Cleared!" : "Assessment Result"}</h1>
                    <div className="final-score-display mb-3" style={{ fontSize: '3rem', fontWeight: '900', color: 'var(--accent)' }}>
                        {quizScore}%
                    </div>
                    <p className="subtitle">{quizAttempt.feedback || (passed ? "Excellent performance!" : "Did not meet the passing threshold.")}</p>
                    
                    <div className="mt-4">
                        <PDFDownloadLink 
                            document={<QuizReportPDF quizAttempt={{ ...quizAttempt, answers: enrichedAnswers }} />} 
                            fileName="Technical_Assessment_Report.pdf"
                            className="jr-pdf-link"
                        >
                            {({ loading }) => (
                                <button className="jr-download-btn" style={{ margin: '0 auto' }} disabled={loading || isLoading}>
                                    {loading || isLoading ? 'Processing...' : '📄 Download Detailed PDF Report'}
                                </button>
                            )}
                        </PDFDownloadLink>
                    </div>
                </div>

                {isLoading && (
                    <div className="text-center py-10">
                        <div className="spinner" style={{ margin: '0 auto 15px' }}></div>
                        <p className="text-muted">Reconstructing report from database pool...</p>
                    </div>
                )}

                <div className="stats-row mb-5" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="stat-card glass-panel" style={{ textAlign: 'center', padding: '1rem' }}>
                        <span className="label" style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Total Correct</span>
                        <span className="value" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{Math.round((quizScore / 100) * totalQuestions)} / {totalQuestions}</span>
                    </div>
                    <div className="stat-card glass-panel" style={{ textAlign: 'center', padding: '1rem' }}>
                        <span className="label" style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Status</span>
                        <span className={`value ${passed ? 'text-success' : 'text-error'}`} style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                            {passed ? 'PASSED' : 'FAILED'}
                        </span>
                    </div>
                </div>

                <div className="answers-review mt-5">
                    <h3 className="mb-4 flex items-center gap-2"><CheckCircle size={20} className="text-success" /> Question-by-Question Analysis</h3>
                    <div className="space-y-4">
                        {enrichedAnswers.map((ans, i) => (
                            <div key={i} className="answer-item p-5 glass-panel" style={{ borderLeft: `4px solid ${ (ans.correct || ans.isCorrect) ? '#10b981' : '#ef4444'}` }}>
                                {ans.type === 'screening_failure' ? (
                                    <div className="flex justify-between items-center">
                                        <div className="font-bold text-error">Requirement Check: {ans.category}</div>
                                        <div className="badge badge-error">Answered: NO</div>
                                    </div>
                                ) : ans.qId === 'video_comm_1' ? (
                                    <div className="detailed-q-review video-review">
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="q-meta">
                                                <span className="q-index" style={{ color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase' }}>Question {i+1} (Communication Round)</span>
                                                <span className="difficulty-badge medium" style={{ marginLeft: '10px' }}>
                                                    MULTIMODAL
                                                </span>
                                            </div>
                                            <div className={`status-pill ${ ans.correct ? 'pass' : 'fail'}`}>
                                                { ans.correct ? 'Passed' : 'Failed'}
                                            </div>
                                        </div>
                                        <h4 className="mb-4" style={{ fontSize: '1.1rem', color: '#1e293b' }}>{ans.question}</h4>
                                        
                                        <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 'bold', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>Voice Transcript</div>
                                            <p style={{ fontStyle: 'italic', color: '#334155', margin: 0 }}>"{ans.user_answer}"</p>
                                        </div>

                                        {ans.feedback && (
                                            <div style={{ padding: '12px', background: ans.correct ? '#ecfdf5' : '#fef2f2', borderRadius: '8px', border: `1px solid ${ans.correct ? '#a7f3d0' : '#fecaca'}` }}>
                                                <div style={{ fontSize: '0.8rem', color: ans.correct ? '#059669' : '#dc2626', fontWeight: 'bold', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>AI Recruiter Feedback</div>
                                                <span style={{ fontSize: '0.95rem', color: ans.correct ? '#065f46' : '#991b1b' }}>{ans.feedback}</span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="detailed-q-review">
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="q-meta">
                                                <span className="q-index" style={{ color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase' }}>Question {i+1}</span>
                                                <span className={`difficulty-badge ${ans.difficulty || 'medium'}`} style={{ marginLeft: '10px' }}>
                                                    {(ans.difficulty || 'medium').toUpperCase()}
                                                </span>
                                            </div>
                                            <div className={`status-pill ${ (ans.correct || ans.isCorrect) ? 'pass' : 'fail'}`}>
                                                { (ans.correct || ans.isCorrect) ? 'Correct' : 'Incorrect'}
                                            </div>
                                        </div>
                                        <h4 className="mb-4" style={{ fontSize: '1.1rem', color: '#1e293b' }}>{ans.question || `Technical Question ${i+1}`}</h4>
                                        
                                        {ans.options && (
                                            <div className="options-review-grid mb-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                                {ans.options.map((opt, idx) => (
                                                    <div key={idx} className="opt-review-item" style={{ fontSize: '0.9rem', color: '#64748b', padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #f1f5f9' }}>
                                                        {opt}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className="result-comparison-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                            <div className="user-answer-box" style={{ padding: '12px', background: (ans.correct || ans.isCorrect) ? '#ecfdf5' : '#fef2f2', borderRadius: '8px', border: `1px solid ${(ans.correct || ans.isCorrect) ? '#a7f3d0' : '#fecaca'}` }}>
                                                <span style={{ fontSize: '0.8rem', color: (ans.correct || ans.isCorrect) ? '#059669' : '#dc2626', fontWeight: 'bold', display: 'block', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>YOUR ANSWER</span>
                                                <span style={{ fontSize: '1rem', color: (ans.correct || ans.isCorrect) ? '#065f46' : '#991b1b', fontWeight: 'bold' }}>{ans.user_answer || (ans.correct ? ans.correct_answer : 'Incorrect')}</span>
                                            </div>

                                            <div className="correct-answer-box" style={{ padding: '12px', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                                                <span style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 'bold', display: 'block', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>CORRECT OPTION</span>
                                                <span style={{ fontSize: '1rem', color: '#065f46', fontWeight: 'bold' }}>{ans.correct_answer || 'N/A'}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DetailedQuizReport;
