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
  id: number;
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

const dramas: Drama[] = [
  {
    id: 1,
    title: "The Last Promise",
    genre: "Romance",
    year: 2026,
    rating: "9.2",
    episodes: 16,
    description: "Two strangers make a promise that changes the course of both their lives. Some vows are impossible to forget.",
    image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85",
    progress: 68,
    badge: "TRENDING"
  },
  {
    id: 2,
    title: "Shadows Between Us",
    genre: "Mystery",
    year: 2026,
    rating: "9.0",
    episodes: 12,
    description: "A quiet town hides a secret, and every answer opens another dangerous question.",
    image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=85",
    badge: "NEW EPISODES"
  },
  {
    id: 3,
    title: "Velvet Lies",
    genre: "Thriller",
    year: 2025,
    rating: "8.8",
    episodes: 20,
    description: "Behind a perfect family portrait is a story no one wants told.",
    image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=85"
  },
  {
    id: 4,
    title: "After the Rain",
    genre: "Romance",
    year: 2026,
    rating: "8.9",
    episodes: 10,
    description: "A second chance at love arrives when neither of them is looking for it.",
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=85",
    badge: "DRAMORA ORIGINAL"
  },
  {
    id: 5,
    title: "Kingdom of Ash",
    genre: "Fantasy",
    year: 2025,
    rating: "9.4",
    episodes: 24,
    description: "An exiled heir returns to a kingdom where magic has a price.",
    image: "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=800&q=85"
  },
  {
    id: 6,
    title: "One More Summer",
    genre: "Slice of Life",
    year: 2026,
    rating: "8.7",
    episodes: 8,
    description: "Old friends, unfinished conversations, and one summer to make things right.",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=85"
  },
  {
    id: 7,
    title: "The Silent Witness",
    genre: "Mystery",
    year: 2025,
    rating: "9.1",
    episodes: 14,
    description: "A journalist follows a story that powerful people tried to bury.",
    image: "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=800&q=85"
  },
  {
    id: 8,
    title: "Parallel Hearts",
    genre: "Sci-Fi",
    year: 2026,
    rating: "8.6",
    episodes: 12,
    description: "Across two timelines, two people keep finding each other.",
    image: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=800&q=85"
  }
];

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
  onSave: (id: number) => void;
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
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [watchlistLoading, setWatchlistLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadWatchlist(nextUserId: string | null) {
      if (!active) return;
      setUserId(nextUserId);
      if (!nextUserId) {
        setSavedIds([]);
        setWatchlistLoading(false);
        return;
      }

      setWatchlistLoading(true);
      const { data, error } = await supabase
        .from("watchlist")
        .select("drama_id")
        .eq("user_id", nextUserId);

      if (!active) return;
      if (error) {
        console.error("Unable to load DRAMORA watchlist:", error.message);
      } else {
        setSavedIds((data ?? []).map((row) => Number(row.drama_id)).filter(Number.isSafeInteger));
      }
      setWatchlistLoading(false);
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

  const toggleSaved = async (id: number) => {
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
          <div className="hero-meta"><span>2026</span><span className="meta-dot" /><span>Drama · Romance</span><span className="meta-dot" /><span>16 Episodes</span><span className="rating">★ 9.2</span></div>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => setSelectedDrama(dramas[0])}><Play size={17} fill="currentColor" /> Explore series</button>
            <button className="secondary-button" onClick={() => toggleSaved(1)}>
              {savedIds.includes(1) ? <Check size={17} /> : <Bookmark size={17} />}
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

        {filteredDramas.length > 0 ? (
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

      <section className="continue-section">
        <div className="section-heading compact-heading">
          <div>
            <p className="section-kicker"><Tv size={14} /> PICK UP WHERE YOU LEFT OFF</p>
            <h2>Continue watching</h2>
          </div>
          <span className="demo-label">DEMO CONTENT</span>
        </div>
        <div className="continue-grid">
          {dramas.filter((drama) => drama.progress).map((drama) => (
            <button className="continue-card" key={drama.id} onClick={() => setSelectedDrama(drama)}>
              <span className="continue-image" style={{ backgroundImage: `linear-gradient(90deg, rgba(8,8,14,.25), rgba(8,8,14,.05)), url("${drama.image}")` }}>
                <span className="continue-play"><Play size={16} fill="currentColor" /></span>
              </span>
              <span className="continue-copy">
                <strong>{drama.title}</strong>
                <small>Episode 5 of {drama.episodes}</small>
                <span className="progress-track"><span style={{ width: `${drama.progress}%` }} /></span>
              </span>
            </button>
          ))}
        </div>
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
