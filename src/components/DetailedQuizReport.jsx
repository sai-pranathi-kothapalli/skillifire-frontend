import React, { useState, useEffect } from 'react';
import { Trophy, CheckCircle } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import QuizReportPDF from './QuizReportPDF';
import API_BASE_URL from '../apiConfig';

const glass =
  'rounded-3xl border border-white/60 bg-white/85 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150';

const DetailedQuizReport = ({ quizAttempt }) => {
  const [enrichedAnswers, setEnrichedAnswers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const processAnswers = async () => {
      const rawAnswers =
        typeof quizAttempt.answers === 'string' ? JSON.parse(quizAttempt.answers || '[]') : quizAttempt.answers || [];

      const isMissingData = rawAnswers.length > 0 && !rawAnswers[0].question;

      if (isMissingData && quizAttempt.job_id) {
        setIsLoading(true);
        try {
          const response = await fetch(`${API_BASE_URL}/jobs/${quizAttempt.job_id}/quiz`);
          const quizPool = await response.json();

          if (quizPool && quizPool.questions && quizPool.questions.mcqs) {
            const mcqs = quizPool.questions.mcqs;
            const screening = quizPool.screening_questions || [];

            const enriched = rawAnswers.map((ans) => {
              if (ans.type === 'screening_failure') {
                const screenQ = screening.find((sq) => sq.category === ans.category);
                return { ...ans, question: screenQ?.question };
              }
              const fullQ = mcqs.find((q) => q.id === ans.qId);
              if (fullQ) {
                return {
                  ...ans,
                  question: fullQ.question,
                  options: fullQ.options,
                  correct_answer: fullQ.correct,
                  difficulty: fullQ.difficulty,
                };
              }
              return ans;
            });
            setEnrichedAnswers(enriched);
          }
        } catch (err) {
          console.error('Failed to enrich quiz report:', err);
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

  const diffBadge = (d) => {
    const diff = d || 'medium';
    if (diff === 'easy') return 'bg-emerald-100 text-emerald-800';
    if (diff === 'hard') return 'bg-red-100 text-red-800';
    return 'bg-amber-100 text-amber-900';
  };

  return (
    <div className="animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
      <div className={`${glass} p-6 sm:p-8`}>
        <div className="mb-8 text-center">
          <Trophy size={64} className={`mx-auto ${passed ? 'text-emerald-500' : 'text-[#ff4d00]'}`} />
          <h1 className="mt-4 text-3xl font-black text-slate-900">
            {passed ? 'Technical Assessment Cleared!' : 'Assessment Result'}
          </h1>
          <div className="mt-3 text-5xl font-black text-[#ff4d00]">{quizScore}%</div>
          <p className="mt-2 text-slate-600">
            {quizAttempt.feedback || (passed ? 'Excellent performance!' : 'Did not meet the passing threshold.')}
          </p>

          <div className="mt-6">
            <PDFDownloadLink
              document={<QuizReportPDF quizAttempt={{ ...quizAttempt, answers: enrichedAnswers }} />}
              fileName="Technical_Assessment_Report.pdf"
              className="inline-block"
            >
              {({ loading }) => (
                <button
                  type="button"
                  className="mx-auto inline-flex items-center justify-center rounded-xl border-2 border-blue-600 bg-white px-6 py-3 text-sm font-bold text-blue-600 shadow-sm transition hover:bg-blue-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={loading || isLoading}
                >
                  {loading || isLoading ? 'Processing...' : '📄 Download Detailed PDF Report'}
                </button>
              )}
            </PDFDownloadLink>
          </div>
        </div>

        {isLoading && (
          <div className="py-10 text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
            <p className="text-sm text-slate-500">Reconstructing report from database pool...</p>
          </div>
        )}

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className={`${glass} p-4 text-center`}>
            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Total Correct</span>
            <span className="text-2xl font-black text-slate-900">
              {Math.round((quizScore / 100) * 6)} / 6
            </span>
          </div>
          <div className={`${glass} p-4 text-center`}>
            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Status</span>
            <span className={`text-2xl font-black ${passed ? 'text-emerald-600' : 'text-red-600'}`}>
              {passed ? 'PASSED' : 'FAILED'}
            </span>
          </div>
        </div>

        <div>
          <h3 className="mb-6 flex items-center justify-center gap-2 text-lg font-bold text-slate-900 sm:justify-start">
            <CheckCircle size={20} className="text-emerald-500" /> Question-by-Question Analysis
          </h3>
          <div className="space-y-4">
            {enrichedAnswers.map((ans, i) => (
              <div
                key={i}
                className={`${glass} border-l-4 p-5 sm:p-6 ${
                  ans.correct || ans.isCorrect ? 'border-l-emerald-500' : 'border-l-red-500'
                }`}
              >
                {ans.type === 'screening_failure' ? (
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="font-bold text-red-700">Requirement Check: {ans.category}</div>
                    <div className="w-fit rounded-full bg-red-100 px-3 py-1 text-xs font-extrabold text-red-800">
                      Answered: NO
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-400">Question {i + 1}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-extrabold uppercase ${diffBadge(ans.difficulty)}`}>
                          {(ans.difficulty || 'medium').toUpperCase()}
                        </span>
                      </div>
                      <div
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          ans.correct || ans.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {ans.correct || ans.isCorrect ? 'Correct' : 'Incorrect'}
                      </div>
                    </div>
                    <h4 className="mb-4 text-lg font-bold text-slate-800">{ans.question || `Technical Question ${i + 1}`}</h4>

                    {ans.options && (
                      <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {ans.options.map((opt, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div
                        className={`rounded-lg border p-3 ${
                          ans.correct || ans.isCorrect
                            ? 'border-emerald-200 bg-emerald-50'
                            : 'border-red-200 bg-red-50'
                        }`}
                      >
                        <span
                          className={`mb-1 block text-xs font-bold uppercase tracking-wide ${
                            ans.correct || ans.isCorrect ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          Your answer
                        </span>
                        <span
                          className={`font-bold ${
                            ans.correct || ans.isCorrect ? 'text-emerald-900' : 'text-red-900'
                          }`}
                        >
                          {ans.user_answer || (ans.correct ? ans.correct_answer : 'Incorrect')}
                        </span>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-emerald-700">
                          Correct option
                        </span>
                        <span className="font-bold text-emerald-900">{ans.correct_answer || 'N/A'}</span>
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
