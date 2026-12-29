import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Lock, Play, Youtube } from 'lucide-react';
import { CHARACTERS, Episode, INTRO, PREQUELS, SCHEDULE, TRAILER_ID, YOUTUBE_CHANNEL, formatDate } from '../content/jianghu';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.6 },
};

function SectionTitle({ en, zh, dark }: { en: string; zh: string; dark?: boolean }) {
  return (
    <motion.div {...fadeUp} className="mb-10 md:mb-14 text-center">
      <div className={`text-[11px] font-bold tracking-[0.4em] mb-3 ${dark ? 'text-cyan-300/80' : 'text-teal-700'}`}>{en}</div>
      <h2 className="text-3xl md:text-5xl font-bold tracking-wide">{zh}</h2>
      <div className="mx-auto mt-5 flex w-24 items-center gap-1.5">
        <span className={`h-px flex-1 ${dark ? 'bg-white/40' : 'bg-neutral-800'}`} />
        <span className="h-1 w-5 bg-cyan-400" />
        <span className="h-1 w-2 bg-cyan-400/60" />
      </div>
    </motion.div>
  );
}

const VideoThumb: React.FC<{ id: string; alt: string }> = ({ id, alt }) => {
  return (
    <img
      src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`}
      alt={alt}
      loading="lazy"
      // 剛上架的影片可能還沒有大圖，先用一定存在的小圖。
      onError={e => {
        const fallback = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
      }}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
};

export default function JianghuPage({ onBack }: { onBack: () => void }) {
  const [episodes, setEpisodes] = useState<Episode[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [tab, setTab] = useState<'story' | 'lyrics'>('story');
  const playerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let alive = true;
    fetch('/data/jianghu.json')
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(data => alive && setEpisodes(data.episodes))
      .catch(err => {
        console.error('Failed to load episodes', err);
        if (alive) setFailed(true);
      });
    return () => { alive = false; };
  }, []);

  const released = new Map<number, Episode>((episodes ?? []).map(e => [e.ep, e] as const));
  const latest = episodes?.at(-1);
  const current = (selected !== null && released.get(selected)) || latest;
  const videoId = current?.videoId ?? TRAILER_ID;
  const nextEp = SCHEDULE.findIndex((_, i) => !released.has(i));

  const openPlayer = (ep: number | null) => {
    if (ep !== null) setSelected(ep);
    setPlaying(ep !== null);
    setTab('story');
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f1efea] font-serif text-neutral-900 selection:bg-cyan-300/50">
      <button
        onClick={onBack}
        className="fixed top-4 left-4 md:top-6 md:left-6 z-50 flex items-center gap-2 rounded-full border border-neutral-900/15 bg-white/80 px-4 py-2.5 text-neutral-800 shadow-sm backdrop-blur-md transition-colors hover:bg-white cursor-pointer"
      >
        <ChevronLeft size={16} />
        <span className="text-xs font-bold tracking-widest">回音樂宇宙</span>
      </button>

      {/* HERO */}
      <section className="relative">
        <div className="mx-auto grid max-w-6xl items-center gap-8 md:gap-12 px-6 pt-20 pb-16 md:min-h-[100svh] md:grid-cols-2 md:py-20">
          <motion.img
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            src="/jianghu/cover.webp"
            alt="《電子江湖》專輯封面：抱著琵琶的 Hikari 與手持破壞劍的阿愣"
            width={1400}
            height={1400}
            fetchPriority="high"
            className="w-full shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] md:order-2"
          />
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
            <div className="text-xs font-bold tracking-[0.35em] text-teal-700">連續劇情專輯・全 13 集</div>
            <h1 className="mt-4 text-5xl md:text-7xl font-bold tracking-wide [text-shadow:3px_0_0_rgba(34,211,238,0.45),-2px_0_0_rgba(244,63,94,0.18)]">電子江湖</h1>
            <p className="mt-6 text-xl md:text-2xl font-semibold leading-relaxed">穿過這片江湖，<br />我只想帶妳回家。</p>

            {episodes && (
              <div className="mt-8 border-l-4 border-cyan-400 pl-4">
                {nextEp >= 0 ? (
                  <>
                    <div className="text-xs font-bold tracking-widest text-neutral-500">下一集</div>
                    <div className="mt-1 text-lg font-bold">EP{nextEp}　{SCHEDULE[nextEp].title}</div>
                    <div className="mt-0.5 text-sm text-neutral-600">{formatDate(SCHEDULE[nextEp].date)}18:00 解封</div>
                  </>
                ) : (
                  <div className="text-lg font-bold">全 13 集已完結</div>
                )}
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => openPlayer(latest?.ep ?? null)}
                className="flex items-center justify-center gap-3 bg-neutral-900 px-7 py-4 font-bold tracking-widest text-white transition-colors hover:bg-teal-900 cursor-pointer"
              >
                <Play size={18} className="text-cyan-300" />
                {latest ? `看最新一集 EP${latest.ep}` : '看正式預告'}
              </button>
              <a
                href={YOUTUBE_CHANNEL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 border border-neutral-900/30 px-7 py-4 font-bold tracking-widest transition-colors hover:bg-white"
              >
                <Youtube size={18} className="text-red-600" />
                訂閱頻道
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* PLAYER */}
      <section ref={playerRef} className="scroll-mt-0 bg-[#0c1114] px-4 pt-24 pb-16 md:px-6 md:py-24 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6">
            <div className="text-sm font-bold tracking-widest text-cyan-300">
              {current ? `EP${current.ep}${current.ep === 0 ? '・序章' : ''}・${formatDate(current.date)}` : '正式預告'}
            </div>
            <h2 className="mt-2 text-3xl md:text-5xl font-bold">{current?.title ?? '穿過虛擬世界，只為帶妳回家'}</h2>
            {current?.tagline && <p className="mt-3 text-lg text-white/70">{current.tagline}</p>}
          </div>

          <div className="relative aspect-video w-full overflow-hidden bg-black">
            {playing ? (
              <iframe
                key={videoId}
                src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                title={current?.title ?? '《電子江湖》正式預告'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <button onClick={() => setPlaying(true)} aria-label="播放影片" className="group absolute inset-0 cursor-pointer">
                <VideoThumb key={videoId} id={videoId} alt="" />
                <span className="absolute inset-0 m-auto flex h-20 w-20 items-center justify-center rounded-full bg-black/60 ring-1 ring-white/40 transition-transform group-hover:scale-110">
                  <Play size={32} className="ml-1 fill-white" />
                </span>
              </button>
            )}
          </div>

          {current ? (
            <div className="mt-8">
              <div className="flex gap-6 border-b border-white/15" role="tablist">
                {([['story', '本集故事'], ['lyrics', '完整歌詞']] as const).map(([key, label]) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                    className={`-mb-px border-b-2 px-1 py-3 text-base font-bold tracking-wider cursor-pointer ${tab === key ? 'border-cyan-400 text-white' : 'border-transparent text-white/50 hover:text-white/80'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {tab === 'story' ? (
                <div className="max-w-3xl pt-6 text-[17px] leading-loose text-white/80">
                  {current.intro && <p className="mb-5 whitespace-pre-line text-white">{current.intro}</p>}
                  <p className="whitespace-pre-line">{current.story || '本集故事請看 YouTube 說明欄。'}</p>
                </div>
              ) : (
                <div className="max-h-[28rem] overflow-y-auto custom-scrollbar pt-6 pr-3 text-[17px] leading-loose text-white/80">
                  <p className="whitespace-pre-line">{current.lyrics || '本集歌詞請看 YouTube 說明欄。'}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-8 max-w-3xl space-y-5 text-[17px] leading-loose text-white/80">
              {INTRO.map(p => <p key={p}>{p}</p>)}
            </div>
          )}
        </div>
      </section>

      {/* EPISODES */}
      <section className="px-4 py-20 md:px-6 md:py-28">
        <SectionTitle en="EPISODES" zh="章節卷軸" />
        <p className="-mt-6 mb-10 text-center text-neutral-600">
          {failed ? '暫時讀不到已公開的集數，請稍後再重新整理。' : '每週一、週四 18:00 解封一集'}
        </p>
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {SCHEDULE.map((s, ep) => {
            const e = released.get(ep);
            const big = ep === 0 ? 'col-span-2 aspect-video lg:row-span-2 lg:aspect-auto' : 'aspect-[4/3] sm:aspect-video';
            if (!e) {
              return (
                <div key={ep} className={`relative overflow-hidden border border-neutral-900/10 bg-[radial-gradient(ellipse_at_80%_110%,rgba(0,0,0,0.22),transparent_60%),linear-gradient(160deg,#fbfaf7,#dedbd4)] p-3 sm:p-4 ${big}`}>
                  <div className="flex items-center justify-between text-xs font-bold tracking-wider text-neutral-500">
                    <span>EP{ep}{ep === 0 && '・序章'}</span>
                    <Lock size={14} aria-label="尚未公開" />
                  </div>
                  <div className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4">
                    <div className="text-xl sm:text-2xl font-bold text-neutral-800/80">{s.title}</div>
                    <div className="mt-1 text-sm text-neutral-600">{formatDate(s.date)}解封</div>
                  </div>
                </div>
              );
            }
            const active = current?.ep === ep;
            return (
              <button
                key={ep}
                onClick={() => openPlayer(ep)}
                className={`group relative overflow-hidden bg-neutral-900 text-left text-white cursor-pointer outline-offset-2 ${active ? 'outline-3 outline-cyan-500' : ''} ${big}`}
              >
                <VideoThumb id={e.videoId} alt="" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent transition-opacity group-hover:opacity-80" />
                <span className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4">
                  <span className="block text-xs font-bold tracking-wider text-cyan-300">EP{ep}{active && '・目前選取'}</span>
                  <span className="block text-xl sm:text-2xl font-bold">{e.title}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* CHARACTERS */}
      <section className="bg-white px-6 py-20 md:py-28">
        <SectionTitle en="CHARACTERS" zh="江湖中人" />
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
          {CHARACTERS.map(c => (
            <motion.div key={c.name} {...fadeUp}>
              <div className={`aspect-[4/5] overflow-hidden ${c.cutout ? 'flex items-center bg-[radial-gradient(circle_at_50%_45%,#3a3323,#0c1114_75%)] p-4' : ''}`}>
                <img src={c.image} alt={c.name} loading="lazy" className={c.cutout ? 'w-full' : 'h-full w-full object-cover'} />
              </div>
              <div className="mt-4 text-[11px] font-bold tracking-[0.3em] text-teal-700">{c.en}</div>
              <h3 className="mt-1 text-2xl font-bold">{c.name}</h3>
              <p className="mt-2 leading-relaxed text-neutral-700">{c.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* PREQUELS */}
      <section className="px-6 py-20 md:py-28">
        <SectionTitle en="BEFORE THE JOURNEY" zh="前情提要" />
        <div className="mx-auto grid max-w-5xl gap-px bg-neutral-900/15 md:grid-cols-3">
          {PREQUELS.map(p => (
            <div key={p.title} className="flex flex-col bg-[#f1efea] p-6 md:p-8">
              <h3 className="text-xl font-bold">{p.title}</h3>
              <p className="mt-3 flex-1 leading-relaxed text-neutral-700">{p.text}</p>
              <a
                href={p.link}
                {...(p.link.startsWith('#') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                className="mt-5 self-start border-b-2 border-cyan-500 pb-0.5 font-bold hover:text-teal-700"
              >
                {p.label}
              </a>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-[#0c1114] px-6 py-10 text-center text-sm text-white/60">《電子江湖》© FreeSoul Music</footer>
    </div>
  );
}
