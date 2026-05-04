import React, { useState } from 'react';
import { Briefcase, Search, SlidersHorizontal, Clock } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import './Dashboard.css';

import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../apiConfig';

const Dashboard = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [jobsFetched, setJobsFetched] = useState(() => {
    return sessionStorage.getItem('jobsFetched') === 'true';
  });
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
      console.error("Failed to fetch jobs:", error);
      alert("Failed to connect to the SkilliFire Backend.");
    } finally {
      setIsFetchingJobs(false);
    }
  };

  const filteredJobs = jobs.filter(job => {
    const company = job.company_name || job.company || "";
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          company.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesFilter = true;
    if (activeFilter !== 'All') {
      const locations = Array.isArray(job.location) ? job.location : [job.location];
      const jobType = job.employmentType || job.type || "";
      const workMode = job.workMode || "";

      if (activeFilter === 'Remote' || activeFilter === 'Hybrid' || activeFilter === 'On-site') {
        matchesFilter = locations.some(l => l.includes(activeFilter)) || workMode === activeFilter;
      } else {
        matchesFilter = jobType.replace(/_/g, ' ').toLowerCase().includes(activeFilter.toLowerCase());
      }
    }
    
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="dashboard-layout">
      <Sidebar />

      {/* Main Content */}
      <main className="dashboard-main">
        <div className="main-header animate-fade-in">
          <h1>Discover Your Next Role</h1>
          <p className="subtitle">
            Explore available opportunities below. Select a job and match your resume to see your compatibility and get preparation tips.
          </p>
        </div>

        {!jobsFetched ? (
          <div className="fetch-jobs-empty-state glass-panel animate-fade-in">
            <Briefcase size={48} className="empty-icon" style={{ color: 'var(--accent)' }} />
            <h2>Ready to find your perfect match?</h2>
            <p className="subtitle">Fetch personalized job opportunities directly from the Codegnan team based on your profile.</p>
            <button 
              className={`btn btn-primary btn-lg mt-3 ${isFetchingJobs ? 'loading' : ''}`}
              onClick={handleFetchJobs}
              disabled={isFetchingJobs}
              style={{ padding: '16px 32px', fontSize: '1.1rem' }}
            >
              {isFetchingJobs ? (
                <>
                  <div className="spinner"></div>
                  Fetching your personalized jobs...
                </>
              ) : (
                'Fetch Jobs from Codegnan'
              )}
            </button>
          </div>
        ) : (
          <>
            <div className="search-filter-section animate-fade-in">
              <div className="search-bar-container">
                <Search className="search-icon" size={20} />
                <input 
                  type="text" 
                  placeholder="Search by job title or company..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
              </div>
              
              <div className="filters-container">
                <div className="filter-chips">
                  {['All', 'Full-time', 'Contract', 'Hybrid', 'Remote', 'On-site'].map(filter => (
                    <button 
                      key={filter}
                      className={`filter-chip ${activeFilter === filter ? 'active' : ''}`}
                      onClick={() => setActiveFilter(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
                <button className="filter-more-btn">
                  <SlidersHorizontal size={16} /> Filters
                </button>
              </div>
            </div>

            <div className="content-grid">
              <div className="jobs-container animate-fade-in animate-delay-1">
                <div className="section-title">
                  <h3>Available Jobs</h3>
                  <span className="badge">{filteredJobs.length} found</span>
                </div>
                
                <div className="jobs-list">
                  {filteredJobs.length > 0 ? filteredJobs.map(job => (
                    <div 
                      key={job.id} 
                      className="job-card glass-panel"
                      onClick={() => navigate(`/dashboard/job/${job.id}`)}
                    >
                      <div className="job-card-header">
                        <div>
                          <h4 className="job-title">{job.title}</h4>
                          <p className="job-company">
                            {job.company_name || job.company} • {Array.isArray(job.location) ? job.location.join(' | ') : job.location}
                          </p>
                        </div>
                        <div className="job-type">{job.employmentType?.replace(/_/g, ' ') || job.type}</div>
                      </div>
                      
                      <p className="job-description">{job.description}</p>
                      
                      <div className="job-footer">
                        <div className="job-tags">
                          {job.tags.map(tag => (
                            <span key={tag} className="tag">{tag}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="no-results">
                      <p>No jobs found matching your criteria. Try adjusting your filters.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
