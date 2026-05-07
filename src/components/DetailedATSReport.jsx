import React, { useState } from 'react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import ATSReportPDF from './ATSReportPDF';
import './DetailedATSReport.css';

/* ── helpers ── */
const MatchGauge = ({ score }) => {
  const r = 52, cx = 64, cy = 64;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score || 0, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const color = pct >= 80 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <svg width="128" height="128" viewBox="0 0 128 128">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="10"
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" transform="rotate(-90 64 64)"
        style={{ transition: 'stroke-dashoffset 1s ease' }} />
      <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle"
        fontSize="22" fontWeight="800" fill={color}>{pct}%</text>
    </svg>
  );
};

const StatusIcon = ({ status }) => {
  if (status === 'pass') return <span className="si si-pass">✓</span>;
  if (status === 'fail') return <span className="si si-fail">✕</span>;
  return <span className="si si-warn">⚠</span>;
};

const Badge = ({ text, type }) => (
  <span className={`jb-badge jb-badge--${type}`}>{text}</span>
);

const SectionRow = ({ label, status, description, action }) => (
  <div className={`jr-row jr-row--${status}`}>
    <StatusIcon status={status} />
    <div className="jr-row__body">
      <span className="jr-row__desc">{description}</span>
      {action && <a className="jr-row__action">{action}</a>}
    </div>
  </div>
);

/* ── main component ── */
const DetailedATSReport = ({ report }) => {
  const [activeSection, setActiveSection] = useState('searchability');

  if (!report?.overall) {
    return (
      <div className="jr-empty">
        <span style={{ fontSize: 40 }}>⚠️</span>
        <h3>Report Unavailable</h3>
        <p>Please re-run the ATS audit to see results.</p>
      </div>
    );
  }

  const score        = report.overall?.match_score || 0;
  const deepAnalysis = report.deep_analysis || {};
  const dims         = report.dimensions || {};
  const detChecks    = report.deterministic_checks || {};
  const formatting   = dims.formatting || {};
  const experience   = dims.experience || {};
  const education    = dims.education || {};
  const keywords     = dims.keywords || {};
  const health       = deepAnalysis.resume_health || {};
  const secFeedback  = deepAnalysis.section_feedback || {};
  const jdAnchors    = report.jd_anchors || {};

  // New High-Value LLM Fields
  const titleMatch = report.title_match || deepAnalysis.title_match || null;
  const expAuth = report.experience_authenticity || deepAnalysis.experience_authenticity || null;
  const overQual = report.overqualification_risk || deepAnalysis.overqualification_risk || null;
  const kwFreq = report.keyword_frequency || deepAnalysis.keyword_frequency || null;
  const missingSugs = report.missing_keyword_suggestions || deepAnalysis.missing_keyword_suggestions || null;
  const impactSentences = report.impact_sentences || deepAnalysis.impact_sentences || null;
  const rewrittenSummary = report.rewritten_summary || null;
  const coverLetter = report.cover_letter_skeleton || null;
  const recruiterPersona = report.recruiter_persona || deepAnalysis.recruiter_persona || null;
  const interviewQuestions = report.interview_risk_questions || deepAnalysis.interview_risk_questions || [];
  const aiDetection = report.ai_writing_detection || deepAnalysis.ai_writing_detection || null;
  const jdGapMatrix = report.jd_gap_matrix || deepAnalysis.jd_gap_matrix || [];

  /* ── section issue counts for sidebar ── */
  const hasEmail   = Boolean(
    detChecks.email_detected ??
    health.email_present ??
    health.contact_info_present ??
    detChecks.contact_detected ??
    true
  );
  const hasPhone   = Boolean(
    detChecks.phone_detected ??
    health.phone_present ??
    health.contact_info_present ??
    detChecks.contact_detected ??
    true
  );
  const hasAddress = Boolean(detChecks.address_detected ?? true);
  const hasSummary = Boolean(secFeedback.summary?.status === 'strong' || secFeedback.professional_summary?.status === 'strong' || detChecks.sections_found?.includes('summary'));
  const hasEduSec  = Boolean(secFeedback.education?.status !== 'missing' || detChecks.sections_found?.includes('education'));
  const hasExpSec  = Boolean(secFeedback.experience?.status !== 'missing' || secFeedback.work_experience?.status !== 'missing' || detChecks.sections_found?.includes('experience'));
  const yearsFoundNum = parseFloat(experience.years_found);
  const hasInternshipEvidence =
    Boolean(experience.fresher_evidence?.internships_found) ||
    /internship|intern/i.test(String(experience.years_found || ""));
  const hasWorkHist= Boolean(
    detChecks.sections_found?.includes('experience') ||
    (Number.isFinite(yearsFoundNum) && yearsFoundNum >= 0) ||
    hasInternshipEvidence
  );
  const jobTitleOk = experience.title_alignment === 'exact' || experience.title_alignment === 'adjacent';
  const eduMatchOk = Boolean(education.degree_found);
  const dateFormOk = !(formatting.issues || []).some(i =>
    JSON.stringify(i).toLowerCase().includes('date'));

  const searchIssues = [!hasEmail, !hasPhone, !hasSummary, !jobTitleOk, !eduMatchOk, !dateFormOk].filter(Boolean).length;

  const hardSkillsMatched = keywords.matched || [];
  const hardSkillsMissing = keywords.missing || [];
  const hardIssues = hardSkillsMissing.length;

  const softSkillsMatched = deepAnalysis.soft_skills_matched || [];
  const softIssues = softSkillsMatched.length === 0 ? 1 : 0;

  const hasLinkedIn = Boolean(detChecks.linkedin_detected || health.linkedin_present);
  const hasWebPresence = Boolean(detChecks.professional_profile_detected) || hasLinkedIn;
  const measurableOk = (deepAnalysis.quantification_gaps || []).length === 0;
  const toneOk = (deepAnalysis.buzzwords_to_remove || []).length === 0 && (deepAnalysis.weak_verbs_found || []).length === 0;
  const wordCountOk = health.length_verdict === 'optimal';
  const jobLevelOk = experience.seniority_alignment === 'match' || experience.seniority_alignment === 'over';
  const recruiterIssues = [!jobLevelOk, !measurableOk, !toneOk, !hasWebPresence, !wordCountOk].filter(Boolean).length;

  const layoutIssues = (formatting.issues || []).filter(i => JSON.stringify(i).toLowerCase().includes('layout') || JSON.stringify(i).toLowerCase().includes('column') || JSON.stringify(i).toLowerCase().includes('table'));
  const fontIssues = (formatting.issues || []).filter(i => JSON.stringify(i).toLowerCase().includes('font') || JSON.stringify(i).toLowerCase().includes('color'));
  const pageIssues = (formatting.issues || []).filter(i => JSON.stringify(i).toLowerCase().includes('page') || JSON.stringify(i).toLowerCase().includes('margin'));
  const formattingIssues = layoutIssues.length + fontIssues.length + pageIssues.length;

  const navItems = [
    { id: 'searchability', label: 'Searchability', issues: searchIssues },
    { id: 'hardskills',    label: 'Hard Skills',   issues: hardIssues },
    { id: 'softskills',    label: 'Soft Skills',   issues: softIssues },
    { id: 'recruiter',     label: 'Recruiter Tips', issues: recruiterIssues },
    { id: 'formatting',    label: 'Formatting',    issues: formattingIssues },
    { id: 'interview',     label: 'Interview Prep', issues: interviewQuestions.length },
    { id: 'assets',        label: 'Assets & Fixes', issues: 0 },
  ];

  /* ── section renderers ── */
  const renderSearchability = () => {
    const contactRows = [
      { label: 'Address', ok: hasAddress, desc: hasAddress ? 'You provided your physical address. Recruiters use your address to validate your location for job matches.' : 'Physical address not found. Adding it helps location-based filtering.' },
      { label: 'Email',   ok: hasEmail,   desc: hasEmail   ? 'You provided your email. Recruiters use your email to contact you for job matches.' : 'Email address is missing from your resume.' },
      { label: 'Phone',   ok: hasPhone,   desc: hasPhone   ? 'You provided your phone number.' : 'Phone number is missing from your resume.' },
    ];
    const summaryDesc = hasSummary
      ? 'We found a summary section on your resume. Good job! The summary provides a quick overview of your qualifications.'
      : 'A professional summary is missing. Add a 2-3 sentence overview targeting this role.';
    const sectionRows = [
      { ok: hasEduSec,  desc: hasEduSec ? 'We found the education section in your resume.' : 'Education section not found. Ensure you use standard headers like "Education".' },
      { ok: hasExpSec,  desc: hasExpSec ? 'We found the work experience section in your resume.' : 'Work experience section not found. Ensure you use standard headers like "Experience".' },
      { ok: hasWorkHist,desc: hasWorkHist ? 'We found work history in your resume.' : 'No specific roles or work history found under your experience section.' },
    ];
    let jobTitleDesc = 'No job title match was found. Make sure your resume title aligns with the role.';
    let jobTitleFix = 'Update scan information';
    
    if (titleMatch) {
      jobTitleDesc = `JD Title: "${titleMatch.jd_title}" vs Resume Title: "${titleMatch.resume_title}". Match level: ${titleMatch.match_level}.`;
      jobTitleFix = titleMatch.recommendation;
    } else if (jobTitleOk) {
      jobTitleDesc = `Job title match detected: ${experience.title_alignment}.`;
      jobTitleFix = null;
    }
    const dateDesc = dateFormOk
      ? 'The dates in your work experience section are properly formatted.'
      : 'Some date formats may not parse correctly in ATS systems.';
    const eduDesc = eduMatchOk
      ? `Education found: ${education.degree_found}.`
      : 'Your education information is missing or does not match JD requirements.';

    return (
      <div className="jr-section animate-in">
        <div className="jr-section__head">
          <h2>Searchability</h2>
          <Badge text="IMPORTANT" type="important" />
        </div>
        <p className="jr-section__lead">An ATS is used by 90%+ of companies to search and manage resumes. Below is how well your resume appears in an ATS search.</p>
        <p className="jr-section__tip"><strong>Tip:</strong> Fix the red ✕ items to ensure your resume is easily searchable by recruiters and parsed correctly.</p>

        <div className="jr-card">
          <div className="jr-group-label">Contact Information</div>
          {contactRows.map((r, i) => <SectionRow key={i} status={r.ok ? 'pass' : 'fail'} description={r.desc} />)}
          {detChecks.detected_profile_links && detChecks.detected_profile_links.length > 0 && (
             <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
               <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#334155', marginBottom: '8px' }}>Detected Profiles:</div>
               <ul style={{ margin: '0 0 0 20px', padding: 0, fontSize: '14px' }}>
                 {detChecks.detected_profile_links.map((link, idx) => (
                    <li key={idx}><a href={link} target="_blank" rel="noreferrer" style={{ color: '#2563eb', textDecoration: 'none' }}>{link}</a></li>
                 ))}
               </ul>
             </div>
          )}
        </div>

        {detChecks.sections_missing && detChecks.sections_missing.length > 0 && (
          <div className="jr-card" style={{ border: '1px solid #fecaca', background: '#fef2f2' }}>
            <div className="jr-group-label" style={{ color: '#991b1b', borderBottomColor: '#fecaca' }}>Missing Critical Sections</div>
            {detChecks.sections_missing.map((sec, i) => (
              <SectionRow key={i} status="fail" description={`Missing Section: "${sec.toUpperCase()}"`} action="Please add this section to your resume." />
            ))}
          </div>
        )}

        <div className="jr-card">
          <div className="jr-group-label">Summary</div>
          <SectionRow status={hasSummary ? 'pass' : 'fail'} description={summaryDesc} />
        </div>

        <div className="jr-card">
          <div className="jr-group-label">Section Headings</div>
          {sectionRows.map((r, i) => <SectionRow key={i} status={r.ok ? 'pass' : 'fail'} description={r.desc} />)}
        </div>

        <div className="jr-card">
          <div className="jr-group-label">Job Title Match</div>
          <SectionRow 
            status={titleMatch ? (titleMatch.match_level === 'exact' ? 'pass' : (titleMatch.match_level === 'partial' ? 'warn' : 'fail')) : (jobTitleOk ? 'pass' : 'fail')} 
            description={jobTitleDesc}
            action={jobTitleFix} />
        </div>

        <div className="jr-card">
          <div className="jr-group-label">Date Formatting</div>
          <SectionRow status={dateFormOk ? 'pass' : 'warn'} description={dateDesc} />
        </div>

        <div className="jr-card">
          <div className="jr-group-label">Education Match</div>
          <SectionRow status={eduMatchOk ? 'pass' : 'warn'} description={eduDesc}
            action={!eduMatchOk ? 'Update required education level' : null} />
        </div>
      </div>
    );
  };

  const renderHardSkills = () => {
    let tableRows = [];
    if (kwFreq && kwFreq.length > 0) {
      tableRows = kwFreq.map(k => ({ skill: k.term, resume: k.resume_count, jd: k.jd_count }));
    } else {
      tableRows = [
        ...hardSkillsMatched.map(s => ({ skill: typeof s === 'string' ? s : s.term || s, resume: 1, jd: 1 })),
        ...hardSkillsMissing.map(s => ({ skill: typeof s === 'string' ? s : s.term || s, resume: 0, jd: 1 })),
      ];
    }
    
    return (
      <div className="jr-section animate-in">
        <div className="jr-section__head">
          <h2>Hard Skills & Keywords</h2>
          <Badge text="HIGH SCORE IMPACT" type="high" />
        </div>
        <p className="jr-section__lead">Hard skills enable you to perform job-specific duties. We check frequency and exact matches.</p>
        
        {tableRows.length === 0 ? (
          <div className="jr-empty-state">No skills data available for this evaluation.</div>
        ) : (
          <div className="jr-card jr-card--table">
            <table className="jr-skills-table">
              <thead>
                <tr>
                  <th>Skill</th>
                  <th className="center">Resume Count</th>
                  <th className="center">JD Count</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((s, i) => (
                  <tr key={i} className={s.resume === 0 ? 'missing-row' : ''}>
                    <td>{s.skill}</td>
                    <td className="center">
                      <span className={`skill-count ${s.resume === 0 ? 'skill-count--zero' : ''}`}>{s.resume}</span>
                    </td>
                    <td className="center">
                      <span className="skill-count">{s.jd}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {missingSugs && missingSugs.length > 0 && (
          <div className="jr-card" style={{ marginTop: '20px' }}>
            <div className="jr-group-label" style={{ background: '#fef2f2', color: '#991b1b', borderBottomColor: '#fecaca' }}>Missing Keyword Action Plan</div>
            {missingSugs.map((sug, i) => (
              <SectionRow key={i} status="fail" description={<strong>Missing: {sug.missing}</strong>} action={sug.suggested_addition} />
            ))}
          </div>
        )}

        {jdGapMatrix && jdGapMatrix.length > 0 && (
          <div className="jr-card" style={{ marginTop: '20px' }}>
            <div className="jr-group-label">JD Gap Analysis</div>
            {jdGapMatrix.map((gap, i) => (
              <SectionRow key={i} status={gap.gap_severity === 'none' ? 'pass' : (gap.gap_severity === 'high' ? 'fail' : 'warn')} description={<strong>Requirement: {gap.requirement}</strong>} action={`Evidence: ${gap.resume_evidence}`} />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSoftSkills = () => (
    <div className="jr-section animate-in">
      <div className="jr-section__head">
        <h2>Soft Skills</h2>
        <Badge text="MEDIUM SCORE IMPACT" type="medium" />
      </div>
      <p className="jr-section__lead">Soft skills are traits and abilities not unique to any one job — they're part of your personality and can be demonstrated in how you write your experience bullets.</p>
      <p className="jr-section__tip"><strong>Tip:</strong> Prioritize hard skills to get interviews, then showcase soft skills in the interview to get the job.</p>

      <div className="jr-card">
        {softSkillsMatched.length === 0 ? (
          <div className="jr-no-match">
            <span className="jr-no-match__icon">ℹ</span>
            <div>
              <strong>No matching soft skills</strong>
              <p>We did not find any matching soft skills in your resume that are included in the job description. We recommend you update your resume and rescan.</p>
            </div>
          </div>
        ) : (
          <table className="jr-skills-table">
            <thead><tr><th>Skill</th><th className="center">Resume</th><th className="center">Job Description</th></tr></thead>
            <tbody>
              {softSkillsMatched.map((s, i) => (
                <tr key={i}><td>{typeof s === 'string' ? s : s.term || s}</td><td className="center"><span className="skill-count">1</span></td><td className="center"><span className="skill-count">1</span></td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  const renderRecruiter = () => {
    const wordCount = health.word_count || health.approximate_word_count || null;
    const rows = [
      {
        label: 'Job Level Match',
        status: jobLevelOk ? 'pass' : 'warn',
        desc: jobLevelOk
          ? `Seniority alignment: ${experience.seniority_alignment}. Years found: ${experience.years_found || 0}.`
          : `No specific years of experience match was found. Focus on aligning your skills with the role's requirements.`,
      },
      {
        label: 'Measurable Results',
        status: measurableOk ? 'pass' : 'fail',
        desc: measurableOk
          ? 'There are mentions of measurable results in your resume. Keep it up — employers like to see the impact you had.'
          : `Found ${(deepAnalysis.quantification_gaps || []).length} bullets lacking quantified results. Add metrics like percentages, dollar amounts, or time savings.`,
      },
      {
        label: 'Resume Tone',
        status: toneOk ? 'pass' : 'warn',
        desc: toneOk
          ? 'The tone of your resume is generally positive and no common clichés or buzzwords were found. Good job!'
          : `Found ${(deepAnalysis.buzzwords_to_remove || []).length} weak/buzzword phrases. Replace with specific, results-oriented language.`,
      },
      {
        label: 'Web Presence',
        status: hasWebPresence ? 'pass' : 'warn',
        desc: hasWebPresence
          ? `Nice — you've linked to a professional profile. Recruiters appreciate the credibility associated with a professional online presence.`
          : 'No LinkedIn or professional profile link detected. Adding one builds recruiter trust.',
      },
      {
        label: 'Word Count',
        status: wordCountOk ? 'pass' : 'warn',
        desc: wordCount
          ? `There are ${wordCount} words in your resume. ${wordCountOk ? 'This is under the suggested 1000 words for readability.' : 'Consider adjusting length to the 1-2 page sweet spot.'}`
          : `Resume length is ${health.length_verdict || 'unknown'}. ${wordCountOk ? 'Good length.' : 'Aim for 1-2 pages for optimal readability.'}`,
      },
    ];
    return (
      <div className="jr-section animate-in">
        <div className="jr-section__head">
          <h2>Recruiter Tips & Intelligence</h2>
          <Badge text="IMPORTANT" type="important" />
        </div>
        <p className="jr-section__lead">These checks highlight what human recruiters look for beyond keywords — readability, results, and trajectory.</p>
        
        {/* New Intelligence Flags */}
        {(expAuth?.mismatch_detected || overQual?.detected) && (
          <div className="jr-card" style={{ border: '1px solid #fcd34d', background: '#fffbeb' }}>
            <div className="jr-group-label" style={{ background: '#fef3c7', color: '#92400e', borderBottom: '1px solid #fde68a' }}>Recruiter Flags</div>
            {expAuth?.mismatch_detected && (
              <SectionRow status="warn" description={<strong>Experience Mismatch:</strong>} action={expAuth.note} />
            )}
            {overQual?.detected && (
              <SectionRow status="warn" description={<strong>Overqualification Risk: {overQual.reason}</strong>} action={`Concern: ${overQual.recruiter_concern}`} />
            )}
          </div>
        )}

        {aiDetection && (
          <div className="jr-card">
            <div className="jr-group-label">AI Writing Detection</div>
            <SectionRow status={aiDetection.ai_likelihood === 'low' ? 'pass' : 'warn'} description={`AI Likelihood: ${aiDetection.ai_likelihood.toUpperCase()}`} action={aiDetection.recommendation} />
            {aiDetection.human_signals && aiDetection.human_signals.length > 0 && (
              <div style={{ marginTop: '8px', fontSize: '14px', color: '#64748b', paddingLeft: '32px' }}>
                <strong>Human Signals:</strong> {aiDetection.human_signals.join(' | ')}
              </div>
            )}
          </div>
        )}

        <div className="jr-card">
          <div className="jr-group-label">Standard Checks</div>
          {rows.map((r, i) => (
            <div key={i} className={`jr-rec-row jr-row--${r.status}`}>
              <div className="jr-rec-row__label">{r.label}</div>
              <StatusIcon status={r.status} />
              <div className="jr-rec-row__desc">{r.desc}</div>
            </div>
          ))}
        </div>

        {deepAnalysis.weak_bullets && deepAnalysis.weak_bullets.length > 0 && (
          <div className="jr-card">
            <div className="jr-group-label">Weak Bullets (Needs Metrics)</div>
            {deepAnalysis.weak_bullets.map((wb, i) => (
              <div key={i} style={{ borderBottom: i === deepAnalysis.weak_bullets.length - 1 ? 'none' : '1px solid #e2e8f0', paddingBottom: i === deepAnalysis.weak_bullets.length - 1 ? '0' : '12px', marginBottom: i === deepAnalysis.weak_bullets.length - 1 ? '0' : '12px' }}>
                <SectionRow status="fail" description={`"${wb.original}"`} />
                <div style={{ marginLeft: '40px', fontSize: '13px', color: '#64748b', background: '#f8fafc', padding: '8px', borderRadius: '4px', marginTop: '4px' }}>
                  <div style={{ marginBottom: '4px' }}><strong style={{ color: '#dc2626' }}>Problem:</strong> {wb.problem}</div>
                  <div><strong style={{ color: '#059669' }}>Rewrite Suggestion:</strong> {wb.rewrite}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {deepAnalysis.buzzwords_to_remove && deepAnalysis.buzzwords_to_remove.length > 0 && (
          <div className="jr-card">
            <div className="jr-group-label">Buzzwords Found</div>
            {deepAnalysis.buzzwords_to_remove.map((bw, i) => (
              <SectionRow key={i} status="warn" description={`"${bw.term}"`} action={bw.suggestion} />
            ))}
          </div>
        )}

        {deepAnalysis.weak_verbs_found && deepAnalysis.weak_verbs_found.length > 0 && (
          <div className="jr-card">
            <div className="jr-group-label">Weak Verbs Detected</div>
            {deepAnalysis.weak_verbs_found.map((wv, i) => (
              <SectionRow key={i} status="warn" description={`"${wv.term}"`} action={`Try using: ${wv.suggestion}`} />
            ))}
          </div>
        )}

        {impactSentences && impactSentences.length > 0 && (
          <div className="jr-card">
            <div className="jr-group-label">Sentence-Level Impact Score</div>
            {impactSentences.map((imp, i) => (
              <SectionRow key={i} status={imp.impact_level === 'high' ? 'pass' : (imp.impact_level === 'low' ? 'fail' : 'warn')} description={`"${imp.bullet}"`} action={imp.reason} />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderFormatting = () => {
    const issueText = (arr) => arr.map(i => typeof i === 'string' ? i : i.comment || i.reason || JSON.stringify(i));
    const fmtSections = [
      { label: 'Layout',     issues: layoutIssues, generic: ['Use a single-column layout for best ATS compatibility.', 'Avoid tables, text boxes, and multi-column formats.', 'Use standard section headings.', 'Keep consistent spacing throughout.', 'Do not use headers/footers for critical info.'] },
      { label: 'Font Check', issues: fontIssues,   generic: ['Use standard fonts: Arial, Calibri, Times New Roman.', 'Font size should be 10-12pt for body text.', 'Avoid colored fonts — use black or dark grey only.', 'Do not use decorative or script fonts.'] },
      { label: 'Page Setup', issues: pageIssues,   generic: ['Use standard US Letter or A4 page size.', 'Keep margins between 0.5" and 1".', 'Resume should be 1-2 pages.', 'Use PDF format for submission unless otherwise stated.'] },
    ];
    return (
      <div className="jr-section animate-in">
        <div className="jr-section__head">
          <h2>Formatting</h2>
        </div>
        <p className="jr-section__lead">Proper formatting ensures your resume renders correctly in ATS systems and looks professional to human reviewers.</p>
        {fmtSections.map((s, i) => {
          const texts = issueText(s.issues).length > 0 ? issueText(s.issues) : s.generic;
          const hasRealIssues = s.issues.length > 0;
          return (
            <div key={i} className="jr-card">
              <div className="jr-group-label">{s.label}</div>
              {texts.map((t, j) => (
                <SectionRow key={j} status={hasRealIssues && j === 0 ? 'fail' : 'pass'} description={t} />
              ))}
            </div>
          );
        })}
      </div>
    );
  };

  const renderInterview = () => (
    <div className="jr-section animate-in">
      <div className="jr-section__head">
        <h2>Interview Prep</h2>
        <Badge text="PREPARATION" type="medium" />
      </div>
      <p className="jr-section__lead">Based on your resume and the JD, here is how the recruiter perceives you and the difficult questions they might ask.</p>

      {recruiterPersona && (
        <div className="jr-card">
          <div className="jr-group-label">Recruiter Persona (Snap Verdict)</div>
          <div style={{ padding: '12px 16px', fontSize: '15px', color: '#334155' }}>
            <p style={{ margin: '0 0 8px 0' }}><strong>Time to decision:</strong> {recruiterPersona.time_to_decision}</p>
            <p style={{ margin: '0 0 8px 0' }}><strong>First thing noticed:</strong> {recruiterPersona.first_thing_noticed}</p>
            <p style={{ margin: '0 0 8px 0' }}><strong>Deciding factor:</strong> {recruiterPersona.deciding_factor}</p>
            <p style={{ margin: '0 0 8px 0' }}><strong>Doubt sentence:</strong> "{recruiterPersona.doubt_sentence}"</p>
            {recruiterPersona.would_call_because && <p style={{ margin: '0 0 8px 0', color: '#16a34a' }}><strong>Call because:</strong> {recruiterPersona.would_call_because}</p>}
          </div>
        </div>
      )}

      {interviewQuestions.length > 0 && (
        <div className="jr-card">
          <div className="jr-group-label">Interview Risk Questions</div>
          {interviewQuestions.map((q, i) => (
            <div key={i} style={{ padding: '16px', borderBottom: '1px solid #e2e8f0' }}>
              <strong style={{ display: 'block', color: '#1e293b', marginBottom: '8px' }}>Q: {q.question}</strong>
              <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '4px' }}><em>Risk Reason:</em> {q.risk_reason}</div>
              <div style={{ fontSize: '14px', color: '#3b82f6' }}><strong>Prep Tip:</strong> {q.prep_tip}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderAssets = () => (
    <div className="jr-section animate-in">
      <div className="jr-section__head">
        <h2>Assets & Fixes</h2>
        <Badge text="RESOURCES" type="pass" />
      </div>
      <p className="jr-section__lead">Use these AI-generated assets to quickly update your application materials.</p>

      {rewrittenSummary && (
        <div className="jr-card">
          <div className="jr-group-label">Optimized Resume Summary</div>
          <div style={{ padding: '16px', fontSize: '15px', color: '#334155', lineHeight: '1.6' }}>
            {rewrittenSummary}
          </div>
        </div>
      )}

      {coverLetter && (
        <div className="jr-card">
          <div className="jr-group-label">Cover Letter Skeleton</div>
          <div style={{ padding: '16px', fontSize: '15px', color: '#334155', lineHeight: '1.6' }}>
            <p style={{ marginBottom: '12px' }}>{coverLetter.opening}</p>
            <p style={{ marginBottom: '12px' }}>{coverLetter.body}</p>
            <p>{coverLetter.closing}</p>
          </div>
        </div>
      )}
    </div>
  );

  const sectionMap = {
    searchability: renderSearchability,
    hardskills:    renderHardSkills,
    softskills:    renderSoftSkills,
    recruiter:     renderRecruiter,
    formatting:    renderFormatting,
    interview:     renderInterview,
    assets:        renderAssets,
  };

  return (
    <div className="jr-wrap">
      {/* Download Action Bar */}
      <div className="jr-actions-bar">
        <PDFDownloadLink 
          document={<ATSReportPDF report={report} />} 
          fileName={`${titleMatch?.resume_title || 'Resume'}_ATS_Audit.pdf`}
          className="jr-pdf-link"
        >
          {({ loading }) => (
            <button className="jr-download-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="jr-spinner"></span>
                  Generating PDF...
                </>
              ) : (
                <>
                  <span className="jr-btn-icon">📄</span>
                  Download Full Report
                </>
              )}
            </button>
          )}
        </PDFDownloadLink>
      </div>

      {/* Left Panel */}
      <aside className="jr-left">
        <div className="jr-gauge-box">
          <div className="jr-gauge-label">Match Rate</div>
          <MatchGauge score={score} />
        </div>

        <nav className="jr-nav">
          {navItems.map(n => (
            <button key={n.id}
              className={`jr-nav__item ${activeSection === n.id ? 'active' : ''}`}
              onClick={() => setActiveSection(n.id)}>
              <div className="jr-nav__track">
                <span className="jr-nav__name">{n.label}</span>
                {n.issues > 0 && <span className="jr-nav__issues">{n.issues} {n.issues === 1 ? 'issue' : 'issues'} to fix</span>}
              </div>
              <div className="jr-nav__bar">
                <div className="jr-nav__fill" style={{
                  width: `${Math.max(10, 100 - n.issues * 15)}%`,
                  background: n.issues === 0 ? '#22c55e' : n.issues <= 2 ? '#3b82f6' : '#f59e0b'
                }} />
              </div>
            </button>
          ))}
        </nav>
      </aside>

      {/* Right Content */}
      <main className="jr-main">
        {(sectionMap[activeSection] || renderSearchability)()}
      </main>
    </div>
  );
};

export default DetailedATSReport;
