import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import usePageStyles from '../hooks/usePageStyles.js';
import useNotifications from '../hooks/useNotifications.js';
import Navbar from '../components/Navbar.jsx';
import DeveloperCard from '../components/developers/DeveloperCard.jsx';
import homeCss from '../styles/home.css?inline';
import developersCss from '../styles/developers.css?inline';

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: 'match', label: 'Best match' },
  { value: 'newest', label: 'Newest' },
  { value: 'active', label: 'Most active' },
  { value: 'popular', label: 'Most liked' },
];

export default function DevelopersPage() {
  usePageStyles(homeCss);
  usePageStyles(developersCss);

  const notifications = useNotifications();

  // ----- recommendations ---------------------------------------------------
  const [recommended, setRecommended] = useState(null); // null = loading
  const [recommendedError, setRecommendedError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/api/developers/recommended?limit=6')
      .then((data) => !cancelled && setRecommended(data))
      .catch((error) => {
        console.error(error);
        if (!cancelled) {
          setRecommendedError(true);
          setRecommended({ personalized: false, developers: [] });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ----- directory ---------------------------------------------------------
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // debounced copy of `search`
  const [skill, setSkill] = useState('');
  const [sort, setSort] = useState('match');
  const [page, setPage] = useState(1);

  const [developers, setDevelopers] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1, topSkills: [], personalized: false });
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    if (page === 1) setStatus((current) => (current === 'ready' ? current : 'loading'));
    else setLoadingMore(true);

    const params = new URLSearchParams({ sort, page: String(page), limit: String(PAGE_SIZE) });
    if (query) params.set('q', query);
    if (skill) params.set('skill', skill);

    api
      .get(`/api/developers?${params}`)
      .then((data) => {
        if (cancelled) return;
        setDevelopers((prev) => (page === 1 ? data.developers : [...prev, ...data.developers]));
        setMeta({
          total: data.total,
          pages: data.pages,
          topSkills: data.topSkills,
          personalized: data.personalized,
        });
        setStatus('ready');
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setStatus('error');
      })
      .finally(() => !cancelled && setLoadingMore(false));

    return () => {
      cancelled = true;
    };
  }, [query, skill, sort, page]);

  const filtersActive = Boolean(query || skill);

  function chooseSkill(name) {
    setSkill((current) => (current === name ? '' : name));
    setPage(1);
  }

  function clearFilters() {
    setSearch('');
    setQuery('');
    setSkill('');
    setPage(1);
  }

  const showRecommended =
    !filtersActive && recommended && recommended.developers.length > 0;

  function renderDirectory() {
    if (status === 'loading') {
      return (
        <div className="feed-loading">
          <div className="loading-spinner"></div>
          <p>Finding developers...</p>
        </div>
      );
    }
    if (status === 'error') {
      return <p className="dev-empty">Unable to load developers. Please try again.</p>;
    }
    if (developers.length === 0) {
      return (
        <div className="dev-empty">
          <div className="dev-empty-icon">🔍</div>
          <h3>{filtersActive ? 'No developers match your search' : 'No other developers yet'}</h3>
          <p>
            {filtersActive
              ? 'Try a different name or skill.'
              : 'Invite your friends — they will show up here once they sign up.'}
          </p>
          {filtersActive && (
            <button className="dev-btn dev-btn-secondary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      );
    }
    return (
      <>
        <div className="dev-grid">
          {developers.map((developer) => (
            <DeveloperCard key={developer.id} developer={developer} />
          ))}
        </div>

        {page < meta.pages && (
          <div className="dev-load-more">
            <button
              className="refresh-feed-button"
              onClick={() => setPage((p) => p + 1)}
              disabled={loadingMore}
            >
              {loadingMore ? 'Loading…' : 'Load more developers'}
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div className="ambient-background">
        <div className="glow glow-one"></div>
        <div className="glow glow-two"></div>
        <div className="glow glow-three"></div>
      </div>

      <Navbar active="developers" notifications={notifications} />

      <main>
        <section className="dev-hero">
          <div className="section-label">
            <span className="section-icon">◈</span>
            COMMUNITY
          </div>
          <h1>Discover developers</h1>
          <p>Find people to build with — matched to your skills and the projects you share.</p>
        </section>

        {/* RECOMMENDED */}
        {recommended === null && !filtersActive && (
          <section className="dev-section">
            <div className="feed-loading">
              <div className="loading-spinner"></div>
              <p>Finding developers for you...</p>
            </div>
          </section>
        )}

        {showRecommended && (
          <section className="dev-section">
            <div className="dev-section-head">
              <h2>{recommended.personalized ? 'Recommended for you' : 'Popular developers'}</h2>
              <p>
                {recommended.personalized
                  ? 'Based on your tech stack, what your projects are looking for, and the posts you like or comment on.'
                  : 'Add your tech stack or share a project to get personalised recommendations.'}
              </p>
            </div>

            {!recommended.personalized && (
              <div className="dev-hint">
                <span>💡 Recommendations get better once we know your skills.</span>
                <Link to="/profile" className="dev-btn dev-btn-primary">
                  Update your profile
                </Link>
              </div>
            )}

            <div className="dev-grid">
              {recommended.developers.map((developer) => (
                <DeveloperCard key={developer.id} developer={developer} highlightReasons />
              ))}
            </div>
          </section>
        )}

        {recommendedError && !filtersActive && (
          <p className="dev-empty">Unable to load recommendations right now.</p>
        )}

        {/* DIRECTORY */}
        <section className="dev-section">
          <div className="dev-section-head">
            <h2>All developers</h2>
            {status === 'ready' && (
              <p>
                {meta.total} developer{meta.total === 1 ? '' : 's'}
                {filtersActive ? ' found' : ''}
              </p>
            )}
          </div>

          <div className="dev-toolbar">
            <input
              type="search"
              className="dev-search"
              placeholder="Search by name, username, bio or skill…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search developers"
            />
            <select
              className="dev-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort developers"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {meta.topSkills.length > 0 && (
            <div className="dev-chips" role="group" aria-label="Filter by skill">
              {meta.topSkills.map(({ name, count }) => (
                <button
                  key={name}
                  className={`dev-chip${skill === name ? ' active' : ''}`}
                  onClick={() => chooseSkill(name)}
                  aria-pressed={skill === name}
                >
                  {name} <span>{count}</span>
                </button>
              ))}
              {filtersActive && (
                <button className="dev-chip dev-chip-clear" onClick={clearFilters}>
                  ✕ Clear
                </button>
              )}
            </div>
          )}

          {renderDirectory()}
        </section>
      </main>
    </>
  );
}
