import React, { useState } from 'react';
import { Briefcase, Search, SlidersHorizontal } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../apiConfig';

const glass =
  'rounded-3xl border border-white/60 bg-white/85 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150';

const Dashboard = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [jobsFetched, setJobsFetched] = useState(() => sessionStorage.getItem('jobsFetched') === 'true');
  const [jobs, setJobs] = useState(() => {
    const saved = sessionStorage.getItem('fetchedJobsData');
    return saved ? JSON.parse(saved) : [];
  });
  const [isFetchingJobs, setIsFetchingJobs] = useState(false);

  const handleFetchJobs = async () => {
    setIsFetchingJobs(true);
    try {
      const userEmail = sessionStorage.getItem('userEmail') || 'guest@example.com';
      const response = await fetch(`${API_BASE_URL}/students/${encodeURIComponent(userEmail)}/jobs`);
      const data = await response.json();

      if (data && data.jobs) {
        setJobs(data.jobs);
        sessionStorage.setItem('fetchedJobsData', JSON.stringify(data.jobs));
        setJobsFetched(true);
        sessionStorage.setItem('jobsFetched', 'true');
      }
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
      alert('Failed to connect to the SkilliFire Backend.');
    } finally {
      setIsFetchingJobs(false);
    }
  };

  const filteredJobs = jobs.filter((job) => {
    const company = job.company_name || job.company || '';
    const matchesSearch =
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      company.toLowerCase().includes(searchQuery.toLowerCase());

    let matchesFilter = true;
    if (activeFilter !== 'All') {
      const locations = Array.isArray(job.location) ? job.location : [job.location];
      const jobType = job.employmentType || job.type || '';
      const workMode = job.workMode || '';

      if (activeFilter === 'Remote' || activeFilter === 'Hybrid' || activeFilter === 'On-site') {
        matchesFilter = locations.some((l) => l.includes(activeFilter)) || workMode === activeFilter;
      } else {
        matchesFilter = jobType.replace(/_/g, ' ').toLowerCase().includes(activeFilter.toLowerCase());
      }
    }

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-8 lg:ml-[280px] lg:px-10 lg:py-12">
        <div className="animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
          <h1 className="text-4xl font-black tracking-tight text-slate-900">Discover Your Next Role</h1>
          <p className="mt-2 text-lg font-medium text-slate-500">
            Explore available opportunities below. Select a job and match your resume to see your compatibility and get preparation tips.
          </p>
        </div>

        {!jobsFetched ? (
          <div
            className={`${glass} mx-auto mt-10 flex max-w-2xl flex-col items-center px-8 py-12 text-center animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]`}
          >
            <Briefcase size={48} className="text-[#ff4d00]" />
            <h2 className="mt-4 text-2xl font-bold text-slate-900">Ready to find your perfect match?</h2>
            <p className="mt-2 text-slate-500">
              Fetch personalized job opportunities directly from the Codegnan team based on your profile.
            </p>
            <button
              type="button"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-orange-400 via-[#ff4d00] to-pink-600 px-8 py-4 text-lg font-medium text-white shadow-[0_4px_15px_rgba(255,77,0,0.3)] transition-all hover:-translate-y-0.5 disabled:opacity-60"
              onClick={handleFetchJobs}
              disabled={isFetchingJobs}
            >
              {isFetchingJobs ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Fetching your personalized jobs...
                </>
              ) : (
                'Fetch Jobs from Codegnan'
              )}
            </button>
          </div>
        ) : (
          <>
            <div className="mt-10 flex flex-col gap-6 rounded-3xl bg-white p-6 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.05)] animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="text"
                  placeholder="Search by job title or company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border-2 border-slate-100 bg-slate-50 py-4 pl-14 pr-4 text-base font-semibold transition-all focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/5"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {['All', 'Full-time', 'Contract', 'Hybrid', 'Remote', 'On-site'].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                        activeFilter === filter
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                      onClick={() => setActiveFilter(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  <SlidersHorizontal size={16} /> Filters
                </button>
              </div>
            </div>

            <div className="mt-8 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_forwards] opacity-0 [animation-fill-mode:forwards]">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">Available Jobs</h3>
                <span className="rounded-lg bg-slate-100 px-3 py-1 text-sm font-bold text-slate-600">{filteredJobs.length} found</span>
              </div>
              <div className="flex flex-col gap-4">
                {filteredJobs.length > 0 ? (
                  filteredJobs.map((job) => (
                    <div
                      key={job.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/dashboard/job/${job.id}`)}
                      onKeyDown={(e) => e.key === 'Enter' && navigate(`/dashboard/job/${job.id}`)}
                      className={`${glass} group relative flex cursor-pointer flex-col p-8 transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02] hover:border-slate-200 hover:shadow-2xl`}
                    >
                      <div className="mb-4 flex justify-between gap-4">
                        <div>
                          <h4 className="text-xl font-black text-slate-900">{job.title}</h4>
                          <p className="mt-1 text-sm font-semibold text-slate-500">
                            {job.company_name || job.company} • {Array.isArray(job.location) ? job.location.join(' | ') : job.location}
                          </p>
                        </div>
                        <div className="absolute right-8 top-8 rounded-full bg-slate-100 px-3 py-1.5 text-[0.65rem] font-extrabold uppercase text-slate-900">
                          {job.employmentType?.replace(/_/g, ' ') || job.type}
                        </div>
                      </div>
                      <p className="mb-4 flex-1 text-sm leading-relaxed text-slate-600">{job.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {job.tags.map((tag) => (
                          <span key={tag} className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-slate-100 bg-white py-12 text-center text-slate-500">
                    <p>No jobs found matching your criteria. Try adjusting your filters.</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
