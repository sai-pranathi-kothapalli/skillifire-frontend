import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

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

const gradientText =
  'bg-gradient-to-r from-blue-800 via-purple-400 to-orange-500 bg-clip-text font-[inherit] text-transparent';
const gradientTextLight = 'bg-gradient-to-r from-orange-500 to-purple-400 bg-clip-text font-[inherit] text-transparent';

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
    <div className="relative min-h-screen overflow-x-hidden bg-[#0a0a23] font-sans text-zinc-50">
      <div
        className="pointer-events-none fixed z-0 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.15)_0%,transparent_70%)] transition-[left,top] duration-100 ease-out"
        style={{ left: mousePos.x - 200, top: mousePos.y - 200 }}
      />

      <nav className="sticky top-0 z-[100] flex items-center justify-between border-b border-white/5 bg-[#0a0a23] px-6 py-2.5 lg:px-[60px]">
        <div className="flex cursor-pointer items-center gap-2.5 text-xl font-extrabold text-zinc-50">
          <img src="/logo.png" alt="SkilliFire" className="h-[60px] w-[60px] object-contain" />
          <span>SkilliFire</span>
        </div>
        <div className="hidden gap-9 lg:flex">
          <a href="#how" className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-50">
            How it Works
          </a>
          <a href="#features" className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-50">
            Features
          </a>
          <a href="#stats" className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-50">
            Stats
          </a>
        </div>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="rounded-full bg-gradient-to-br from-blue-800 via-purple-500 to-orange-500 px-7 py-3 text-sm font-bold text-zinc-50 shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all hover:scale-105 hover:shadow-[0_0_40px_rgba(249,115,22,0.5)]"
        >
          Sign In
        </button>
      </nav>

      <section
        ref={heroRef}
        className="relative z-[1] bg-[linear-gradient(rgba(249,115,22,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(249,115,22,0.05)_1px,transparent_1px)] bg-[length:60px_60px] px-6 pb-20 pt-[120px] text-center lg:px-10"
      >
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-5 py-2 text-sm font-semibold text-orange-400 animate-[fadeIn_0.8s_ease-out_forwards]">
          ✨ AI-Powered Recruitment Pipeline
        </div>
        <h1 className="mb-7 text-[clamp(3rem,8vw,7rem)] font-black leading-[1.05] tracking-[-3px] animate-[fadeIn_0.9s_ease-out_forwards]">
          <span className={gradientText}>Stop Getting Ghosted by ATS.</span>
        </h1>
        <p className="mx-auto mb-12 max-w-[600px] text-[clamp(1rem,2vw,1.25rem)] font-normal leading-relaxed text-zinc-400 animate-[fadeIn_1s_ease-out_forwards]">
          SkilliFire simulates real Applicant Tracking Systems — the same ones used by Fortune 500s. Upload your resume, get scored, fix the gaps, and get
          placed. No cap.
        </p>
        <div className="mb-20 flex flex-wrap justify-center gap-4 animate-[fadeIn_1.1s_ease-out_forwards]">
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="rounded-full bg-gradient-to-br from-blue-800 via-purple-500 to-orange-500 px-11 py-[18px] text-lg font-bold text-zinc-50 shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all hover:-translate-y-1 hover:scale-105"
          >
            Sign in to continue ⚡
          </button>
        </div>

        <div className="flex justify-center animate-[fadeIn_1.2s_ease-out_forwards]">
          <div className="w-full max-w-[520px] rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-left shadow-[0_0_60px_rgba(249,115,22,0.1)] backdrop-blur-xl">
            <div className="mb-6 flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-red-500" />
              <span className="h-3 w-3 rounded-full bg-amber-500" />
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              <span className="ml-2 text-xs font-medium text-zinc-500">ATS Report — Embedded AI Engineer</span>
            </div>
            <div className="mb-5 flex items-center justify-between">
              <span className="text-sm font-semibold text-zinc-400">Match Score</span>
              <span className={`text-4xl font-black ${gradientText}`}>96%</span>
            </div>
            <div className="mb-5 flex flex-col gap-3">
              {[
                { label: 'Keyword Match', pct: 95 },
                { label: 'Experience', pct: 90 },
                { label: 'Formatting', pct: 100 },
                { label: 'Soft Skills', pct: 88 },
              ].map((b) => (
                <div key={b.label} className="flex items-center gap-3 text-xs text-zinc-400">
                  <span className="min-w-[120px]">{b.label}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-800 to-purple-500"
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                  <span className="min-w-9 text-right font-bold text-zinc-50">{b.pct}%</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2.5 text-center text-sm font-bold text-emerald-400">
              🎉 BULLSEYE! Quiz Unlocked
            </div>
          </div>
        </div>
      </section>

      <section
        id="stats"
        className="relative z-[1] flex flex-wrap justify-center border-y border-white/[0.06] bg-white/[0.02]"
      >
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col items-center gap-1.5 border-b border-white/[0.06] px-8 py-12 last:border-r-0 sm:border-r sm:border-b-0 lg:px-[60px] lg:py-12"
          >
            <span className={`text-5xl font-black leading-none ${gradientText}`}>{s.value}</span>
            <span className="text-sm font-medium text-zinc-500">{s.label}</span>
          </div>
        ))}
      </section>

      <section id="how" className="relative z-[1] mx-auto max-w-[1200px] px-6 py-24 lg:px-[60px] lg:py-[100px]">
        <div className="mb-6 inline-flex rounded-full border border-purple-400/30 bg-purple-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
          The Playbook
        </div>
        <h2 className="mb-4 text-[clamp(2rem,5vw,3.5rem)] font-black leading-tight tracking-tight text-zinc-50">
          <span className={gradientText}>From Upload to Offer Letter</span>
        </h2>
        <p className="mb-16 max-w-[500px] text-lg text-zinc-500">Four brutal stages. Only the best make it through.</p>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div
              key={i}
              className="relative rounded-3xl border border-white/20 bg-white/[0.07] p-7 shadow-[0_10px_30px_rgba(0,0,0,0.3)] transition-all hover:-translate-y-2 hover:border-orange-500/20 hover:bg-orange-500/[0.05]"
            >
              <div className="mb-4 text-xs font-bold tracking-[2px] text-orange-400">{s.num}</div>
              <div className="mb-4 text-4xl">{s.icon}</div>
              <h3 className="mb-2.5 text-lg font-bold text-zinc-50">{s.title}</h3>
              <p className="text-sm leading-relaxed text-zinc-500">{s.desc}</p>
              {i < steps.length - 1 && (
                <div className="absolute -right-8 top-1/2 hidden -translate-y-1/2 text-orange-400 lg:block">
                  <ArrowRight size={32} className="drop-shadow-[0_0_15px_rgba(249,115,22,0.5)]" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="relative z-[1] mx-auto max-w-[1200px] px-6 py-24 lg:px-[60px] lg:py-[100px]">
        <div className="mb-6 inline-flex rounded-full border border-purple-400/30 bg-purple-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
          Why SkilliFire Hits Different
        </div>
        <h2 className="mb-4 text-[clamp(2rem,5vw,3.5rem)] font-black leading-tight tracking-tight text-zinc-50">
          <span className={gradientText}>Built for the Real World</span>
        </h2>
        <p className="mb-16 max-w-[500px] text-lg text-zinc-500">Not just a resume checker. A full placement pipeline with receipts.</p>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <div
              key={i}
              className="rounded-3xl border border-white/20 bg-white/[0.07] p-8 shadow-[0_10px_30px_rgba(0,0,0,0.3)] transition-all hover:-translate-y-1.5 hover:border-purple-400/30 hover:bg-purple-500/[0.05]"
            >
              <span className="mb-4 block text-4xl">{f.icon}</span>
              <h3 className="mb-2.5 text-base font-bold text-zinc-50">{f.title}</h3>
              <p className="text-sm leading-relaxed text-zinc-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-[1] mx-5 my-16 overflow-hidden rounded-[32px] border border-orange-500/20 bg-gradient-to-br from-[#06061a] to-blue-900 px-6 py-24 text-center lg:mx-[60px] lg:px-[60px] lg:py-[100px]">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E")`,
          }}
        />
        <h2 className="relative mb-4 text-[clamp(2rem,5vw,3.5rem)] font-black tracking-tight">
          <span className={gradientText}>Your dream job is waiting.</span>
          <br />
          <span className={gradientTextLight}>Are you ATS-ready?</span>
        </h2>
        <p className="relative mb-12 text-lg text-zinc-400">Join thousands of students who stopped guessing and started getting placed.</p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="relative rounded-full bg-gradient-to-br from-blue-800 via-purple-500 to-orange-500 px-11 py-[18px] text-lg font-bold text-zinc-50 shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all hover:scale-105"
        >
          Sign in 🚀
        </button>
      </section>

      <footer className="relative z-[1] flex flex-col items-center justify-between gap-6 border-t border-white/[0.06] px-6 py-10 text-center sm:flex-row sm:px-[60px] sm:text-left">
        <div className="flex items-center gap-2.5 text-xl font-extrabold text-zinc-50">
          <img src="/logo.png" alt="SkilliFire" className="h-[60px] w-[60px] object-contain" />
          <span>SkilliFire</span>
        </div>
        <p className="text-sm text-zinc-600">© 2026 SkilliFire by Codegnan. All rights reserved.</p>
        <div className="flex gap-6 text-sm text-zinc-600">
          <a href="#how" className="cursor-pointer transition-colors hover:text-zinc-50">
            How it Works
          </a>
          <a href="#features" className="cursor-pointer transition-colors hover:text-zinc-50">
            Features
          </a>
          <button type="button" onClick={() => navigate('/auth')} className="cursor-pointer transition-colors hover:text-zinc-50">
            Login
          </button>
        </div>
      </footer>
    </div>
  );
};

export default Homepage;
