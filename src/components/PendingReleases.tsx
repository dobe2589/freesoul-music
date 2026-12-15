import { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, RotateCcw, Search, X } from 'lucide-react';
import { Album, LocationData, Singer, TimelineEvent } from '../constants';
import { getSpotifyEmbedUrl } from './SingerAlbums';
import type { Devlog } from '../lib/siteData';
import { DEVLOGS } from '../content/game';
import {
  cleanDevlogTitle, fetchGameDevlogs, fetchPending, fetchReviews, guessLocation, guessSinger,
  normalizeTitle, PendingFile, PendingItem, releaseActions, ReviewStatus, VideoPlacement, youtubeId,
} from '../lib/releases';

interface Props {
  singers: Singer[];
  albums: Album[];
  locations: LocationData[];
  events: TimelineEvent[];
  onAlbumAdded: (album: Album) => void;
  onVideoAdded: (video: VideoPlacement) => void;
  actions?: typeof releaseActions;
}

const TYPE_LABEL = { album: '專輯／單曲', video: 'MV／影片', devlog: '遊戲日誌' } as const;
const FILTERS = ['all', 'album', 'video', 'devlog'] as const;

export default function PendingReleases({ singers, albums, locations, events, onAlbumAdded, onVideoAdded, actions = releaseActions }: Props) {
  const [file, setFile] = useState<PendingFile | null>(null);
  const [reviews, setReviews] = useState<Record<string, ReviewStatus>>({});
  const [devlogs, setDevlogs] = useState<Devlog[]>([]);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [showSkipped, setShowSkipped] = useState(false);

  useEffect(() => {
    Promise.all([fetchPending(), fetchReviews(), fetchGameDevlogs()])
      .then(([f, r, d]) => { setFile(f); setReviews(r); setDevlogs(d); })
      .catch(e => setError(e.message));
  }, []);

  // Anything already on the site never needs review.
  const onSite = useMemo(() => ({
    videos: new Set([...locations.flatMap(l => l.videos ?? []), ...events.flatMap(e => e.media ?? [])].map(v => youtubeId(v.url))),
    devlogs: new Set([...DEVLOGS, ...devlogs].map(d => d.id)),
    albums: new Set(albums.map(a => normalizeTitle(a.title))),
  }), [locations, events, devlogs, albums]);

  const open = useMemo(() => (file?.items ?? []).filter(i => {
    if (i.type === 'album') return !onSite.albums.has(normalizeTitle(i.title));
    const id = youtubeId(i.url);
    return i.type === 'video' ? !onSite.videos.has(id) : !onSite.devlogs.has(id!);
  }).filter(i => reviews[i.key] !== 'published'), [file, onSite, reviews]);

  if (error) return <p className="py-12 text-center text-red-400 text-sm">{error}</p>;
  if (!file) return <p className="py-12 text-center text-white/40 text-sm">讀取待審作品中…</p>;

  const skipped = open.filter(i => reviews[i.key] === 'skipped');
  const waiting = open.filter(i => reviews[i.key] !== 'skipped');
  const list = (showSkipped ? skipped : waiting).filter(i => filter === 'all' || i.type === filter);

  const review = async (key: string, status: ReviewStatus) => {
    await actions.setReview(key, status);
    setReviews(prev => ({ ...prev, [key]: status }));
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-l-4 border-amber-400 pl-4">
        <div>
          <h2 className="text-2xl font-black tracking-widest text-white">待審作品</h2>
          <p className="text-white/40 text-xs mt-1">
            每週一早上自動檢查・上次檢查 {new Date(file.checkedAt).toLocaleString('zh-TW')}・按「發布」後，下次網站資料更新時上線
          </p>
        </div>
        <button onClick={() => setShowSkipped(v => !v)} className="text-xs text-white/50 hover:text-white underline underline-offset-4 cursor-pointer">
          {showSkipped ? `回到待審（${waiting.length}）` : `看已略過的（${skipped.length}）`}
        </button>
      </div>

      {file.errors.length > 0 && (
        <p className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300">上次檢查有來源讀取失敗：{file.errors.join('；')}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${filter === f ? 'bg-amber-400 text-black border-amber-400' : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10'}`}
          >
            {f === 'all' ? '全部' : TYPE_LABEL[f]}（{(showSkipped ? skipped : waiting).filter(i => f === 'all' || i.type === f).length}）
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        {list.map(item => (
          <PendingCard
            key={item.key}
            item={item}
            singers={singers}
            albums={albums}
            locations={locations}
            events={events}
            skipped={showSkipped}
            onReview={status => review(item.key, status)}
            onPublish={async p => {
              if (p.album) {
                await actions.publishAlbum(p.album);
                onAlbumAdded(p.album);
              } else if (p.video) {
                await actions.publishVideo(p.video);
                onVideoAdded(p.video);
              } else if (p.devlog) {
                await actions.publishDevlog(p.devlog);
              }
              await review(item.key, 'published');
            }}
          />
        ))}
        {list.length === 0 && <p className="py-16 text-center text-white/30 text-sm border-2 border-dashed border-white/5 rounded-3xl">目前沒有{showSkipped ? '略過的' : '待審的'}作品</p>}
      </div>
    </section>
  );
}

interface Publish { album?: Album; video?: VideoPlacement; devlog?: Devlog }

function PendingCard({ item, singers, albums, locations, events, skipped, onReview, onPublish }: {
  key?: string;
  item: PendingItem;
  singers: Singer[];
  albums: Album[];
  locations: LocationData[];
  events: TimelineEvent[];
  skipped: boolean;
  onReview: (s: ReviewStatus) => Promise<void>;
  onPublish: (p: Publish) => Promise<void>;
}) {
  const [title, setTitle] = useState(item.type === 'devlog' ? cleanDevlogTitle(item.title) : item.title);
  const [singerId, setSingerId] = useState(() => guessSinger(item, singers));
  const [locationId, setLocationId] = useState(() => guessLocation(item, singers, locations));
  const [eventId, setEventId] = useState('');
  const [spotify, setSpotify] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const similar = item.type === 'album' && albums.find(a => {
    const [x, y] = [normalizeTitle(a.title), normalizeTitle(item.title)];
    return Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x));
  });

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e: any) {
      setError(`沒有成功：${e.code === 'not-found' ? '選的地點或紀事還沒存到資料庫，請先到它的分頁儲存' : e.message}`);
      setBusy(false);
    }
  };

  const publish = () => {
    if (!title.trim()) return setError('請填標題');
    if (item.type === 'album') {
      if (!singerId) return setError('請選擇歌手');
      if (!/spotify\.com\/(embed\/|intl-[\w-]+\/)?album\/[A-Za-z0-9]+/.test(spotify)) return setError('請貼上 Spotify 專輯連結（網址裡要有 /album/）');
      const embed = getSpotifyEmbedUrl(spotify.trim().replace(/\/intl-[\w-]+\//, '/'));
      return run(() => onPublish({
        album: {
          id: `album-${item.key}`,
          singerId,
          title: title.trim(),
          coverImage: item.image,
          spotifyEmbedUrl: embed,
          releaseDate: item.date,
          description: '',
          order: albums.length ? Math.max(...albums.map(a => a.order)) + 1 : 0,
        },
      }));
    }
    if (item.type === 'video') {
      if (!locationId && !eventId) return setError('請至少選一個地圖地點或宇宙紀事');
      return run(() => onPublish({ video: { locationId, eventId, title: title.trim(), url: item.url } }));
    }
    return run(() => onPublish({ devlog: { id: youtubeId(item.url)!, title: title.trim() } }));
  };

  const field = 'w-full bg-[#111122] border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-amber-400/60';

  return (
    <div className="glass p-4 rounded-2xl border border-white/10 flex flex-col sm:flex-row gap-4">
      <a href={item.url} target="_blank" rel="noopener noreferrer" className={`shrink-0 w-full ${item.type === 'album' ? 'sm:w-28' : 'sm:w-44'}`}>
        <img src={item.image} alt="" loading="lazy" className={`w-full rounded-lg object-cover ${item.type === 'album' ? 'aspect-square' : 'aspect-video'}`} />
      </a>
      <div className="flex-1 min-w-0 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/50">
          <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold">{TYPE_LABEL[item.type]}</span>
          <span>{item.date}</span>
          <span>{item.source}</span>
          {item.trackCount && <span>{item.trackCount} 首</span>}
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-white"><ExternalLink size={11} />打開來看</a>
        </div>
        {similar && <p className="text-[11px] text-orange-300">可能已經在網站上：「{similar.title}」</p>}
        <input value={title} onChange={e => setTitle(e.target.value)} className={field} aria-label="標題" />
        {item.type === 'album' && (
          <div className="grid sm:grid-cols-[10rem_1fr_auto] gap-2">
            <select value={singerId} onChange={e => setSingerId(e.target.value)} className={field} aria-label="歌手">
              <option value="">選擇歌手…</option>
              {singers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input value={spotify} onChange={e => setSpotify(e.target.value)} placeholder="貼上 Spotify 專輯連結" className={field} aria-label="Spotify 專輯連結" />
            <a href={`https://open.spotify.com/search/${encodeURIComponent(`${item.title} FreeSoul Music`)}/albums`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold whitespace-nowrap">
              <Search size={12} />在 Spotify 找
            </a>
          </div>
        )}
        {item.type === 'video' && (
          <div className="grid sm:grid-cols-2 gap-2">
            <label className="text-[11px] text-white/50 space-y-1">
              <span>音樂宇宙地圖</span>
              <select value={locationId} onChange={e => setLocationId(e.target.value)} className={field}>
                <option value="">不放地圖</option>
                {locations.map(l => <option key={l.id} value={l.id}>{l.name}（{l.characterName}）</option>)}
              </select>
            </label>
            <label className="text-[11px] text-white/50 space-y-1">
              <span>宇宙紀事</span>
              <select value={eventId} onChange={e => setEventId(e.target.value)} className={field}>
                <option value="">不放紀事</option>
                {events.map(e => <option key={e.id} value={e.id}>{e.year}　{e.title}</option>)}
              </select>
            </label>
          </div>
        )}
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex gap-2 justify-end">
          {skipped ? (
            <button disabled={busy} onClick={() => run(() => onReview('pending'))} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer disabled:opacity-50"><RotateCcw size={13} />放回待審</button>
          ) : (
            <>
              <button disabled={busy} onClick={() => run(() => onReview('skipped'))} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer disabled:opacity-50"><X size={13} />略過</button>
              <button disabled={busy} onClick={publish} className="inline-flex items-center gap-1 px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-xs font-black cursor-pointer disabled:opacity-50"><Check size={13} />{busy ? '處理中…' : '發布'}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
