"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AuthControl from "@/components/auth-control";
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Compass,
  Flame,
  Menu,
  Play,
  Search,
  Sparkles,
  Tv,
  X
} from "lucide-react";

type Drama = {
  id: string;
  title: string;
  genre: string;
  year: number;
  rating: string;
  episodes: number;
  description: string;
  image: string;
  progress?: number;
  badge?: string;
};

const categories = ["All", "Romance", "Mystery", "Thriller", "Fantasy", "Slice of Life", "Sci-Fi"];

function PosterCard({
  drama,
  saved,
  onSave,
  onSelect,
  compact = false
}: {
  drama: Drama;
  saved: boolean;
  onSave: (id: string) => void;
  onSelect: (drama: Drama) => void;
  compact?: boolean;
}) {
  return (
    <article className={`poster-card ${compact ? "poster-card-compact" : ""}`}>
      <button
        className="poster-art"
        style={{ backgroundImage: `linear-gradient(180deg, transparent 35%, rgba(8,8,14,.92) 100%), url("${drama.image}")` }}
        onClick={() => onSelect(drama)}
        aria-label={`View ${drama.title}`}
      >
        {drama.badge && <span className="poster-badge">{drama.badge}</span>}
        <span className="poster-play"><Play size={17} fill="currentColor" /></span>
        {typeof drama.progress === "number" && (
          <span className="progress-track"><span style={{ width: `${drama.progress}%` }} /></span>
        )}
      </button>
      <div className="poster-info">
        <div className="poster-title-row">
          <button className="poster-title" onClick={() => onSelect(drama)}>{drama.title}</button>
          <button
            className={`save-button ${saved ? "is-saved" : ""}`}
            onClick={() => onSave(drama.id)}
            aria-label={saved ? `Remove ${drama.title} from watchlist` : `Save ${drama.title} to watchlist`}
          >
            {saved ? <Check size={15} /> : <Bookmark size={15} />}
          </button>
        </div>
        <p>{drama.genre} <span>·</span> {drama.year} <span>·</span> ★ {drama.rating}</p>
      </div>
    </article>
  );
}

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [dramas, setDramas] = useState<Drama[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("dramas")
        .select("id,title,genre,release_year,rating,episode_count,synopsis,poster_url,badge,is_featured")
        .eq("is_published", true)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) {
        console.error("Unable to load DRAMORA catalog:", error.message);
        setCatalogError("The drama catalog could not be loaded. Please refresh to try again.");
      } else {
        setDramas((data ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          genre: row.genre,
          year: row.release_year,
          rating: Number(row.rating).toFixed(1),
          episodes: row.episode_count,
          description: row.synopsis,
          image: row.poster_url,
          badge: row.badge ?? undefined
        })));
      }
      setCatalogLoading(false);
    }
    void loadCatalog();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadWatchlist(nextUserId: string | null) {
      if (!active) return;
      setUserId(nextUserId);
      if (!nextUserId) {
        setSavedIds([]);
        return;
      }

      const { data, error } = await supabase
        .from("watchlist")
        .select("drama_id")
        .eq("user_id", nextUserId);

      if (!active) return;
      if (error) {
        console.error("Unable to load DRAMORA watchlist:", error.message);
      } else {
        setSavedIds((data ?? []).map((row) => row.drama_id));
      }
    }

    supabase.auth.getUser().then(({ data }) => loadWatchlist(data.user?.id ?? null));
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadWatchlist(session?.user?.id ?? null);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);
  const [selectedDrama, setSelectedDrama] = useState<Drama | null>(null);
  const [episodes, setEpisodes] = useState<{ id: string; season_number: number; episode_number: number; title: string; duration_seconds: number | null }[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [watchlistOnly, setWatchlistOnly] = useState(false);

  const filteredDramas = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return dramas.filter((drama) => {
      const matchesCategory = activeCategory === "All" || drama.genre === activeCategory;
      const matchesQuery = !normalizedQuery ||
        drama.title.toLowerCase().includes(normalizedQuery) ||
        drama.genre.toLowerCase().includes(normalizedQuery);
      const matchesWatchlist = !watchlistOnly || savedIds.includes(drama.id);
      return matchesCategory && matchesQuery && matchesWatchlist;
    });
  }, [activeCategory, query, savedIds, watchlistOnly]);

  const toggleSaved = async (id: string) => {
    if (!userId) {
      window.location.assign("/auth");
      return;
    }

    const supabase = createClient();
    const isSaved = savedIds.includes(id);
    const request = isSaved
      ? supabase.from("watchlist").delete().eq("user_id", userId).eq("drama_id", String(id))
      : supabase.from("watchlist").insert({ user_id: userId, drama_id: String(id) });

    const { error } = await request;
    if (error) {
      console.error("Unable to update DRAMORA watchlist:", error.message);
      window.alert("Your watchlist could not be updated. Please try again.");
      return;
    }

    setSavedIds((current) =>
      isSaved ? current.filter((savedId) => savedId !== id) : [...current, id]
    );
  };

  useEffect(() => {
    let active = true;
    async function loadEpisodes() {
      if (!selectedDrama) {
        setEpisodes([]);
        return;
      }
      setEpisodesLoading(true);
      const supabase = createClient();
      const { data, error } = await supabase
        .from("episodes")
        .select("id,season_number,episode_number,title,duration_seconds")
        .eq("drama_id", selectedDrama.id)
        .eq("is_published", true)
        .order("season_number", { ascending: true })
        .order("episode_number", { ascending: true });
      if (!active) return;
      if (error) {
        console.error("Unable to load episode list:", error.message);
        setEpisodes([]);
      } else {
        setEpisodes(data ?? []);
      }
      setEpisodesLoading(false);
    }
    void loadEpisodes();
    return () => { active = false; };
  }, [selectedDrama]);

  const closeModal = () => setSelectedDrama(null);

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#" aria-label="DRAMORA home">
          <span className="brand-mark"><Play size={15} fill="currentColor" /></span>
          <span>DRAMORA</span>
        </a>
        <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`} aria-label="Main navigation">
          <a className="nav-link active" href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a className="nav-link" href="#discover" onClick={() => setMenuOpen(false)}>Discover</a>
          <button className={`nav-link ${watchlistOnly ? "active" : ""}`} onClick={() => { setWatchlistOnly(!watchlistOnly); setMenuOpen(false); }}>
            My List
          </button>
        </nav>
        <div className="topbar-actions">
          <label className="search-box">
            <Search size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search dramas..." aria-label="Search dramas" />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}
          </label>
          <AuthControl />
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-image" />
        <div className="hero-content">
          <div className="eyebrow"><Sparkles size={14} /> YOUR NEXT OBSESSION STARTS HERE</div>
          <p className="hero-kicker">THE DRAMORA ORIGINAL</p>
          <h1>Every story<br /><em>leaves a mark.</em></h1>
          <p className="hero-description">
            Step into unforgettable worlds, complex characters, and stories that stay with you long after the credits roll.
          </p>
          <div className="hero-meta"><span>2026</span><span className="meta-dot" /><span>Drama · Romance</span><span className="meta-dot" /><span>Explore the catalog</span></div>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => { const featured = dramas.find((drama) => drama.badge === "TRENDING") ?? dramas[0]; if (featured) setSelectedDrama(featured); }} disabled={catalogLoading || dramas.length === 0}><Play size={17} fill="currentColor" /> Explore series</button>
            <button className="secondary-button" onClick={() => toggleSaved("1")}>
              {savedIds.includes("1") ? <Check size={17} /> : <Bookmark size={17} />}
              {savedIds.includes(1) ? "In My List" : "My List"}
            </button>
          </div>
        </div>
        <div className="hero-pagination"><span className="pagination-active" /><span /><span /><span /></div>
        <div className="hero-scroll">SCROLL TO DISCOVER <ChevronDown size={14} /></div>
      </section>

      <section className="content-section" id="discover">
        <div className="section-heading">
          <div>
            <p className="section-kicker"><Flame size={14} /> MADE FOR YOUR MOOD</p>
            <h2>{watchlistOnly ? "Your watchlist" : query ? "Search results" : "Discover stories"}</h2>
            <p className="section-subtitle">{watchlistOnly ? "The stories you saved for later." : "Find the story you didn't know you needed."}</p>
          </div>
          <button className="view-all" onClick={() => { setActiveCategory("All"); setQuery(""); setWatchlistOnly(false); }}>
            Explore all <ChevronRight size={16} />
          </button>
        </div>

        <div className="category-row" role="group" aria-label="Filter by genre">
          {categories.map((category) => (
            <button
              key={category}
              className={`category-chip ${activeCategory === category ? "selected" : ""}`}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {catalogLoading ? (
          <div className="empty-state"><p>Loading drama catalog…</p></div>
        ) : catalogError ? (
          <div className="empty-state"><p role="alert">{catalogError}</p></div>
        ) : filteredDramas.length > 0 ? (
          <div className="poster-grid">
            {filteredDramas.map((drama) => (
              <PosterCard key={drama.id} drama={drama} saved={savedIds.includes(drama.id)} onSave={toggleSaved} onSelect={setSelectedDrama} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Compass size={30} />
            <h3>No stories found</h3>
            <p>Try another title or genre, or add dramas to your list.</p>
            <button className="secondary-button" onClick={() => { setQuery(""); setActiveCategory("All"); setWatchlistOnly(false); }}>Reset filters</button>
          </div>
        )}
      </section>

      <footer className="footer">
        <a className="brand footer-brand" href="#"><span className="brand-mark"><Play size={13} fill="currentColor" /></span><span>DRAMORA</span></a>
        <p>Where every story comes alive.</p>
        <span>© 2026 DRAMORA. Independent entertainment concept.</span>
      </footer>

      {selectedDrama && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
          <section className="drama-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button className="modal-close" onClick={closeModal} aria-label="Close details"><X size={20} /></button>
            <div className="modal-art" style={{ backgroundImage: `linear-gradient(0deg, #111019 0%, transparent 80%), url("${selectedDrama.image}")` }} />
            <div className="modal-body">
              <p className="section-kicker"><Clapperboard size={14} /> SERIES DETAILS</p>
              <h2 id="modal-title">{selectedDrama.title}</h2>
              <div className="modal-meta">{selectedDrama.year} <span>·</span> {selectedDrama.genre} <span>·</span> {selectedDrama.episodes} episodes <span>·</span> ★ {selectedDrama.rating}</div>
              <p className="modal-description">{selectedDrama.description}</p>
              <div className="episode-list">
                <div className="episode-list-heading"><strong>Episodes</strong><span>{episodes.length} available</span></div>
                {episodesLoading ? <p className="modal-note">Loading episodes…</p> : episodes.length ? episodes.map((episode) => (
                  <div className="episode-row" key={episode.id}>
                    <span className="episode-number">S{episode.season_number} · E{episode.episode_number}</span>
                    <span className="episode-name">{episode.title}</span>
                    <span className="episode-duration">{episode.duration_seconds ? Math.round(episode.duration_seconds / 60) + " min" : "Not rated"}</span>
                  </div>
                )) : <p className="modal-note">No published episodes are available yet.</p>}
              </div>
              <div className="modal-actions">
                <button className="primary-button" onClick={() => window.alert("Video playback will be connected when a licensed video catalog is configured.")}>
                  <Play size={16} fill="currentColor" /> Play trailer
                </button>
                <button className="secondary-button" onClick={() => toggleSaved(selectedDrama.id)}>
                  {savedIds.includes(selectedDrama.id) ? <Check size={16} /> : <Bookmark size={16} />}
                  {savedIds.includes(selectedDrama.id) ? "Saved" : "Add to My List"}
                </button>
              </div>
              <p className="modal-note">Preview interface · Streaming playback is not connected yet.</p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
