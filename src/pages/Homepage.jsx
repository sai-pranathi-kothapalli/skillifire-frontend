import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Homepage.css';
import { ArrowRight, Flame } from 'lucide-react';

const stats = [
  { value: '98%', label: 'ATS Pass Rate' },
  { value: '15K+', label: 'Students Placed' },
  { value: '500+', label: 'Partner Companies' },
  { value: '3 Mins', label: 'Avg. Evaluation Time' },
];

const steps = [
  {
    num: '01',
    icon: '📄',
    title: 'Upload Your Resume',
    desc: 'Drop your PDF or DOCX. Our AI reads every line the same way a real ATS would.',
  },
  {
    num: '02',
    icon: '🤖',
    title: 'AI Scores You Instantly',
    desc: 'Get a breakdown across 5 dimensions — keywords, experience, formatting, skills & more.',
  },
  {
    num: '03',
    icon: '⚡',
    title: 'Adaptive Quiz',
    desc: 'Pass 75%? Unlock a 6-question adaptive quiz powered by the actual Job Description.',
  },
  {
    num: '04',
    icon: '🎤',
    title: 'AI Interview Round',
    desc: 'Clear the quiz? Face a real-time AI interviewer and get placed.',
  },
];

const features = [
  { icon: '🧠', title: 'Semantic Keyword AI', desc: 'Understands "ML" = "Machine Learning". No more false negatives.' },
  { icon: '⚖️', title: 'Bias Audit', desc: 'Flags gendered or discriminatory language in Job Descriptions.' },
  { icon: '🔄', title: 'Career Transition Support', desc: 'Recognises transferable skills for career changers. Fair scoring always.' },
  { icon: '⏱️', title: '10-Second Quiz Timer', desc: 'High-pressure, adaptive questions. 6 rounds. One attempt. No retakes.' },
  { icon: '📊', title: 'Detailed Report', desc: 'Section-by-section feedback with before→after rewrite examples.' },
  { icon: '🔒', title: 'Attempt Integrity', desc: 'Once you pass, no re-uploads. Once you attempt the quiz, it is locked.' },
];

const Homepage = () => {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="hp-root">
      {/* Cursor Glow */}
      <div
        className="cursor-glow"
        style={{ left: mousePos.x - 200, top: mousePos.y - 200 }}
      />

      {/* ─── NAVBAR ─── */}
      <nav className="hp-nav">
        <div className="hp-logo">
          <img src="/logo.png" alt="SkilliFire" className="hp-logo-img" style={{ width: '60px', height: '60px' }} />
          <span>SkilliFire</span>
        </div>
        <div className="hp-nav-links">
          <a href="#how">How it Works</a>
          <a href="#features">Features</a>
          <a href="#stats">Stats</a>
        </div>
        <div className="hp-nav-cta">
          <button className="btn-ghost" onClick={() => navigate('/auth')}>Sign In</button>
          <button className="btn-fire" onClick={() => navigate('/auth')}>Get Started 🔥</button>
        </div>
      </nav>

      {/* ─── HERO ─── */}
      <section className="hp-hero" ref={heroRef}>
        <div className="hp-hero-badge">✨ AI-Powered Recruitment Pipeline</div>
          <h1 className="hp-hero-title"><span className="gradient-text">Stop Getting Ghosted by ATS.</span></h1>
        <p className="hp-hero-sub">
          SkilliFire simulates real Applicant Tracking Systems — the same ones used by Fortune 500s.
          Upload your resume, get scored, fix the gaps, and get placed. No cap.
        </p>
        <div className="hp-hero-btns">
          <button className="btn-fire btn-xl" onClick={() => navigate('/auth')}>
            Check My Resume Now ⚡
          </button>
          <button className="btn-ghost btn-xl" onClick={() => navigate('/auth')}>
            See a Demo →
          </button>
        </div>

        {/* Floating score card preview */}
        <div className="hp-score-preview">
          <div className="score-card-mock">
            <div className="mock-header">
              <span className="mock-dot red"></span>
              <span className="mock-dot yellow"></span>
              <span className="mock-dot green"></span>
              <span className="mock-title">ATS Report — Embedded AI Engineer</span>
            </div>
            <div className="mock-score-row">
              <span className="mock-score-label">Match Score</span>
              <span className="mock-score-val">96%</span>
            </div>
            <div className="mock-bars">
              {[
                { label: 'Keyword Match', pct: 95 },
                { label: 'Experience', pct: 90 },
                { label: 'Formatting', pct: 100 },
                { label: 'Soft Skills', pct: 88 },
              ].map((b) => (
                <div key={b.label} className="mock-bar-row">
                  <span>{b.label}</span>
                  <div className="mock-bar-track">
                    <div className="mock-bar-fill" style={{ width: `${b.pct}%` }} />
                  </div>
                  <span>{b.pct}%</span>
                </div>
              ))}
            </div>
            <div className="mock-badge">🎉 BULLSEYE! Quiz Unlocked</div>
          </div>
        </div>
      </section>

      {/* ─── STATS TICKER ─── */}
      <section className="hp-stats" id="stats">
        {stats.map((s) => (
          <div key={s.label} className="stat-pill">
            <span className="stat-val">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="hp-section" id="how">
        <div className="section-badge">The Playbook</div>
        <h2 className="section-title"><span className="gradient-text">From Upload to Offer Letter</span></h2>
        <p className="section-sub">Four brutal stages. Only the best make it through.</p>

        <div className="steps-grid">
          {steps.map((s, i) => (
            <div key={i} className="step-card">
              <div className="step-num">{s.num}</div>
              <div className="step-icon">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
              {i < steps.length - 1 && (
                <div className="step-arrow">
                  <ArrowRight size={32} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section className="hp-section hp-features-section" id="features">
        <div className="section-badge">Why SkilliFire Hits Different</div>
        <h2 className="section-title"><span className="gradient-text">Built for the Real World</span></h2>
        <p className="section-sub">Not just a resume checker. A full placement pipeline with receipts.</p>

        <div className="features-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card">
              <span className="feature-icon">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── CTA BANNER ─── */}
      <section className="hp-cta-banner">
        <div className="cta-noise" />
        <h2><span className="gradient-text">Your dream job is waiting.</span><br /><span className="gradient-text-light">Are you ATS-ready?</span></h2>
        <p>Join thousands of students who stopped guessing and started getting placed.</p>
        <button className="btn-fire btn-xl" onClick={() => navigate('/auth')}>
          Start For Free — It's Instant 🚀
        </button>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="hp-footer">
        <div className="hp-logo">
          <img src="/logo.png" alt="SkilliFire" className="hp-logo-img" />
          <span>SkilliFire</span>
        </div>
        <p>© 2026 SkilliFire by Codegnan. All rights reserved.</p>
        <div className="footer-links">
          <a href="#how">How it Works</a>
          <a href="#features">Features</a>
          <a onClick={() => navigate('/auth')}>Login</a>
        </div>
      </footer>
    </div>
  );
};

export default Homepage;
