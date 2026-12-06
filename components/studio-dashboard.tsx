"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { LogOut, Plus, UploadCloud, Video, Film, Clapperboard, RefreshCw } from "lucide-react";

type Drama = {
  id: string;
  slug: string;
  title: string;
  genre: string;
  release_year: number;
  synopsis: string;
  poster_url: string;
  episode_count: number;
  is_published: boolean;
  is_featured: boolean;
};
type Episode = {
  id: string;
  drama_id: string;
  season_number: number;
  episode_number: number;
  title: string;
  duration_seconds: number | null;
  is_published: boolean;
};
type Media = { episode_id: string; cloudflare_video_uid: string; status: string };

function slugify(value: string) {
  return value.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}
function makeId(value: string) {
  return slugify(value).slice(0, 90) + "-" + crypto.randomUUID().slice(0, 8);
}

export default function StudioDashboard({ email }: { email: string }) {
  const [dramas, setDramas] = useState<Drama[]>([]);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [dramaTitle, setDramaTitle] = useState("");
  const [genre, setGenre] = useState("Romance");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [synopsis, setSynopsis] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [episodeDramaId, setEpisodeDramaId] = useState("");
  const [episodeTitle, setEpisodeTitle] = useState("");
  const [season, setSeason] = useState("1");
  const [episodeNumber, setEpisodeNumber] = useState("1");
  const [uploadEpisodeId, setUploadEpisodeId] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  async function loadData() {
    const supabase = createClient();
    setLoading(true);
    setError("");
    const [dramaResult, episodeResult, mediaResult] = await Promise.all([
      supabase.from("dramas").select("id,slug,title,genre,release_year,synopsis,poster_url,episode_count,is_published,is_featured").order("created_at", { ascending: false }),
      supabase.from("episodes").select("id,drama_id,season_number,episode_number,title,duration_seconds,is_published").order("created_at", { ascending: false }),
      supabase.from("episode_media").select("episode_id,cloudflare_video_uid,status"),
    ]);
    const failed = dramaResult.error ?? episodeResult.error ?? mediaResult.error;
    if (failed) setError(failed.message);
    setDramas(dramaResult.data ?? []);
    setEpisodes(episodeResult.data ?? []);
    setMedia(mediaResult.data ?? []);
    setLoading(false);
  }

  useEffect(() => { void loadData(); }, []);

  const selectedEpisodeOptions = useMemo(
    () => episodes.map((episode) => ({
      ...episode,
      dramaTitle: dramas.find((drama) => drama.id === episode.drama_id)?.title ?? "Unknown drama",
    })),
    [episodes, dramas],
  );

  async function createDrama(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    setBusy(true); setError(""); setNotice("");
    const slug = slugify(dramaTitle);
    if (!slug || !posterUrl.trim()) {
      setError("A valid title and poster URL are required.");
      setBusy(false);
      return;
    }
    const id = makeId(dramaTitle);
    const { error: insertError } = await supabase.from("dramas").insert({
      id, slug, title: dramaTitle.trim(), genre, release_year: Number(year),
      synopsis: synopsis.trim(), poster_url: posterUrl.trim(),
      episode_count: 0, rating: 0, is_published: false, is_featured: false,
    });
    if (insertError) setError(insertError.message);
    else {
      setNotice("Drama created as a draft.");
      setDramaTitle(""); setSynopsis(""); setPosterUrl("");
      await loadData();
    }
    setBusy(false);
  }

  async function createEpisode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    setBusy(true); setError(""); setNotice("");
    const parent = dramas.find((drama) => drama.id === episodeDramaId);
    if (!parent || !episodeTitle.trim()) {
      setError("Select a drama and enter an episode title.");
      setBusy(false);
      return;
    }
    const id = `${parent.slug}-s${season}-e${episodeNumber}`;
    const { error: insertError } = await supabase.from("episodes").insert({
      id, drama_id: parent.id, season_number: Number(season),
      episode_number: Number(episodeNumber), title: episodeTitle.trim(),
      synopsis: "", is_published: false,
    });
    if (insertError) setError(insertError.message);
    else {
      const { count } = await supabase.from("episodes").select("id", { count: "exact", head: true }).eq("drama_id", parent.id);
      await supabase.from("dramas").update({ episode_count: count ?? parent.episode_count + 1 }).eq("id", parent.id);
      setNotice("Episode created as a draft.");
      setEpisodeTitle("");
      await loadData();
    }
    setBusy(false);
  }

  async function togglePublish(drama: Drama) {
    const supabase = createClient();
    setBusy(true); setError(""); setNotice("");
    if (!drama.is_published && !episodes.some((episode) => episode.drama_id === drama.id && episode.is_published)) {
      setError("Publish at least one processed episode before publishing this drama.");
      setBusy(false);
      return;
    }
    const { error: updateError } = await supabase.from("dramas")
      .update({ is_published: !drama.is_published }).eq("id", drama.id);
    if (updateError) setError(updateError.message);
    else { setNotice(drama.is_published ? "Drama unpublished." : "Drama published."); await loadData(); }
    setBusy(false);
  }

  async function toggleEpisodePublish(episode: Episode) {
    const supabase = createClient();
    setBusy(true); setError(""); setNotice("");
    if (!episode.is_published && !media.some((item) => item.episode_id === episode.id && item.status === "ready")) {
      setError("This episode cannot be published until its Cloudflare video has finished processing.");
      setBusy(false);
      return;
    }
    const { error: updateError } = await supabase.from("episodes")
      .update({ is_published: !episode.is_published }).eq("id", episode.id);
    if (updateError) setError(updateError.message);
    else { setNotice(episode.is_published ? "Episode unpublished." : "Episode published."); await loadData(); }
    setBusy(false);
  }

  async function uploadVideo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice(""); setUploadProgress(0);
    if (!uploadEpisodeId || !uploadFile) {
      setError("Select an episode and a video file.");
      return;
    }
    if (!uploadFile.type.startsWith("video/")) {
      setError("Choose a valid video file.");
      return;
    }
    setBusy(true);
    try {
      const tokenResponse = await fetch("/api/studio/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ episodeId: uploadEpisodeId, maxDurationSeconds: 7200 }),
      });
      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok) throw new Error(tokenData.error ?? "Could not create upload.");
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", tokenData.uploadUrl);
        xhr.upload.onprogress = (progressEvent) => {
          if (progressEvent.lengthComputable) setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
        };
        xhr.onload = () => xhr.status >= 200 && xhr.status < 300
          ? resolve()
          : reject(new Error("Cloudflare rejected the video upload."));
        xhr.onerror = () => reject(new Error("Network error during video upload."));
        const form = new FormData();
        form.append("file", uploadFile);
        xhr.send(form);
      });
      setNotice("Upload completed. Cloudflare is processing the video; its status will update when the signed webhook arrives.");
      setUploadFile(null);
      await loadData();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    window.location.assign("/");
  }

  return (
    <main className="studio-shell">
      <header className="studio-topbar">
        <Link className="studio-brand" href="/"><span className="studio-brand-icon"><Clapperboard size={17} /></span> DRAMORA <span>STUDIO</span></Link>
        <div className="studio-user"><span>{email}</span><button onClick={signOut} aria-label="Sign out"><LogOut size={16} /></button></div>
      </header>
      <div className="studio-content">
        <div className="studio-heading">
          <div><span className="studio-kicker">PRIVATE CONTENT MANAGEMENT</span><h1>Creator Studio</h1><p>Manage your dramas, episodes, and video uploads.</p></div>
          <button className="studio-refresh" onClick={() => void loadData()} disabled={loading}><RefreshCw size={15} /> Refresh</button>
        </div>

        <div className="studio-stats">
          <div><span>DRAMAS</span><strong>{dramas.length}</strong></div>
          <div><span>EPISODES</span><strong>{episodes.length}</strong></div>
          <div><span>PUBLISHED</span><strong>{dramas.filter((item) => item.is_published).length}</strong></div>
          <div><span>VIDEOS READY</span><strong>{media.filter((item) => item.status === "ready").length}</strong></div>
        </div>

        {notice && <p className="studio-notice" role="status">{notice}</p>}
        {error && <p className="studio-error" role="alert">{error}</p>}

        <div className="studio-columns">
          <section className="studio-panel">
            <div className="studio-panel-title"><Film size={18} /><div><h2>Create a drama</h2><p>New titles start unpublished.</p></div></div>
            <form className="studio-form" onSubmit={createDrama}>
              <label>Drama title<input required maxLength={180} value={dramaTitle} onChange={(e) => setDramaTitle(e.target.value)} /></label>
              <div className="studio-form-row">
                <label>Genre<select value={genre} onChange={(e) => setGenre(e.target.value)}>{["Romance","Mystery","Thriller","Fantasy","Slice of Life","Sci-Fi","Drama","Comedy","Action"].map((value) => <option key={value}>{value}</option>)}</select></label>
                <label>Release year<input type="number" min="1900" max="2200" value={year} onChange={(e) => setYear(e.target.value)} required /></label>
              </div>
              <label>Poster image URL<input type="url" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} placeholder="https://..." required /></label>
              <label>Synopsis<textarea rows={3} maxLength={5000} value={synopsis} onChange={(e) => setSynopsis(e.target.value)} /></label>
              <button className="studio-primary" disabled={busy}><Plus size={16} /> Create draft</button>
            </form>
          </section>

          <section className="studio-panel">
            <div className="studio-panel-title"><Clapperboard size={18} /><div><h2>Add an episode</h2><p>Episodes remain unpublished until ready.</p></div></div>
            <form className="studio-form" onSubmit={createEpisode}>
              <label>Drama<select required value={episodeDramaId} onChange={(e) => setEpisodeDramaId(e.target.value)}><option value="">Select a drama</option>{dramas.map((drama) => <option key={drama.id} value={drama.id}>{drama.title}</option>)}</select></label>
              <label>Episode title<input required maxLength={180} value={episodeTitle} onChange={(e) => setEpisodeTitle(e.target.value)} /></label>
              <div className="studio-form-row">
                <label>Season<input type="number" min="1" max="100" value={season} onChange={(e) => setSeason(e.target.value)} /></label>
                <label>Episode no.<input type="number" min="1" max="10000" value={episodeNumber} onChange={(e) => setEpisodeNumber(e.target.value)} /></label>
              </div>
              <button className="studio-primary" disabled={busy || dramas.length === 0}><Plus size={16} /> Create episode</button>
            </form>
          </section>
        </div>

        <section className="studio-panel studio-upload-panel">
          <div className="studio-panel-title"><UploadCloud size={18} /><div><h2>Video library</h2><p>Upload licensed video directly to Cloudflare Stream. API credentials stay on the server.</p></div></div>
          <form className="studio-upload-form" onSubmit={uploadVideo}>
            <label>Episode<select required value={uploadEpisodeId} onChange={(e) => setUploadEpisodeId(e.target.value)}><option value="">Choose episode</option>{selectedEpisodeOptions.map((episode) => <option key={episode.id} value={episode.id}>{episode.dramaTitle} · S{episode.season_number} E{episode.episode_number} — {episode.title}</option>)}</select></label>
            <label className="studio-file-picker">Video file<input type="file" accept="video/*" onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)} /><span>{uploadFile ? uploadFile.name : "Select a video file"}</span></label>
            <button className="studio-primary" disabled={busy || !uploadFile || !uploadEpisodeId}><UploadCloud size={16} /> {busy ? "Uploading…" : "Upload video"}</button>
          </form>
          {uploadProgress > 0 && <div className="studio-progress"><span style={{ width: uploadProgress + "%" }} /></div>}
          <div className="studio-media-list">
            {media.length === 0 ? <p className="studio-empty">No video uploads yet.</p> : media.map((item) => {
              const episode = episodes.find((entry) => entry.id === item.episode_id);
              return <div className="studio-media-row" key={item.episode_id}><Video size={17} /><div><strong>{episode?.title ?? item.episode_id}</strong><small>{item.cloudflare_video_uid}</small></div><span className={`studio-status studio-status-${item.status}`}>{item.status.replace("_", " ")}</span></div>;
            })}
          </div>
        </section>

        <section className="studio-panel">
          <div className="studio-panel-title"><Video size={18} /><div><h2>Episode publishing</h2><p>Only processed videos can be published.</p></div></div>
          {loading ? <p className="studio-empty">Loading episodes…</p> : episodes.length === 0 ? <p className="studio-empty">Create an episode to begin.</p> : <div className="studio-drama-list">{episodes.map((episode) => {
            const parent = dramas.find((drama) => drama.id === episode.drama_id);
            const videoReady = media.some((item) => item.episode_id === episode.id && item.status === "ready");
            return <article key={episode.id} className="studio-drama-row studio-episode-row"><div className="studio-episode-icon"><Video size={17} /></div><div className="studio-drama-copy"><strong>{parent?.title ?? "Drama"} · S{episode.season_number} E{episode.episode_number}</strong><span>{episode.title} · {videoReady ? "Video processed" : "Video not ready"}</span></div><span className={`studio-status ${episode.is_published ? "studio-status-ready" : "studio-status-draft"}`}>{episode.is_published ? "published" : videoReady ? "ready" : "draft"}</span><button className="studio-publish" onClick={() => void toggleEpisodePublish(episode)} disabled={busy || (!episode.is_published && !videoReady)}>{episode.is_published ? "Unpublish" : "Publish"}</button></article>;
          })}</div>}
        </section>

        <section className="studio-panel">
          <div className="studio-panel-title"><Film size={18} /><div><h2>Your catalog</h2><p>Publish dramas after at least one episode is ready.</p></div></div>
          {loading ? <p className="studio-empty">Loading catalog…</p> : dramas.length === 0 ? <p className="studio-empty">No dramas created yet.</p> : <div className="studio-drama-list">{dramas.map((drama) => <article key={drama.id} className="studio-drama-row"><div className="studio-poster" style={{ backgroundImage: `url("${drama.poster_url}")` }} /><div className="studio-drama-copy"><strong>{drama.title}</strong><span>{drama.genre} · {drama.release_year} · {episodes.filter((ep) => ep.drama_id === drama.id).length} episodes</span></div><span className={`studio-status ${drama.is_published ? "studio-status-ready" : "studio-status-draft"}`}>{drama.is_published ? "published" : "draft"}</span><button className="studio-publish" onClick={() => void togglePublish(drama)} disabled={busy}>{drama.is_published ? "Unpublish" : "Publish"}</button></article>)}</div>}
        </section>
        <p className="studio-footnote">Publishing a drama exposes only its published metadata. Video playback remains unavailable until Stream processing, signed playback, and the player are configured.</p>
      </div>
    </main>
  );
}
