import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Download, Play, Youtube, X, Lock } from 'lucide-react';
import { GAME, STORY, FEATURES, CHARACTERS, CHAPTERS, DEMO_CHAPTERS, BOSSES, SCREENSHOTS, DEVLOGS } from '../content/game';
import { Devlog, fetchGameDevlogs } from '../lib/releases';

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6 },
};

function SectionTitle({ en, zh }: { en: string; zh: string }) {
  return (
    <motion.div {...fadeUp} className="mb-10 md:mb-14 text-center">
      <div className="text-[10px] md:text-xs font-black tracking-[0.5em] uppercase text-violet-300/70 mb-3">{en}</div>
      <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight">{zh}</h2>
      <div className="mx-auto mt-5 h-1 w-16 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-amber-300" />
    </motion.div>
  );
}

export default function GamePage({ onBack }: { onBack: () => void }) {
  const [shotIndex, setShotIndex] = useState<number | null>(null);
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);

  useEffect(() => {
    if (shotIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShotIndex(null);
      if (e.key === 'ArrowRight') setShotIndex(i => (i === null ? i : (i + 1) % SCREENSHOTS.length));
      if (e.key === 'ArrowLeft') setShotIndex(i => (i === null ? i : (i - 1 + SCREENSHOTS.length) % SCREENSHOTS.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shotIndex]);

  // Devlogs approved in the admin page go in front of the built-in ones.
  const [newDevlogs, setNewDevlogs] = useState<Devlog[]>([]);
  useEffect(() => {
    fetchGameDevlogs().then(setNewDevlogs).catch(console.error);
  }, []);
  const devlogs = [...newDevlogs].reverse().concat(DEVLOGS);

  const featured = devlogs[0];
  const current = devlogs.find(v => v.id === playingVideo) ?? featured;

  return (
    <div className="relative min-h-screen bg-[#07051a] text-white overflow-x-hidden">
      {/* Back */}
      <button
        onClick={onBack}
        className="fixed top-4 left-4 md:top-6 md:left-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/15 rounded-full text-white/80 hover:text-white transition-all cursor-pointer"
      >
        <ChevronLeft size={16} />
        <span className="text-[11px] font-bold tracking-widest">回音樂宇宙</span>
      </button>

      {/* HERO */}
      <section className="relative min-h-[100svh] flex flex-col items-center justify-end md:justify-center overflow-hidden">
        <picture>
          <source media="(max-width: 767px)" srcSet="/game/hero-mobile.webp" />
          <img
            src="/game/hero.webp"
            alt="紙箱人X 主視覺：阿愣與 Hikari"
            className="absolute inset-0 w-full h-full object-cover object-[center_30%]"
            fetchPriority="high"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-[#07051a]" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#07051a] via-[#07051a]/70 to-transparent" />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#07051a]/95 via-[#07051a]/80 via-45% to-transparent" />

        {/* Desktop: characters on the right */}
        <motion.img
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, delay: 0.2 }}
          src="/game/hero-mobile.webp"
          alt=""
          className="hidden md:block absolute right-[4%] bottom-0 h-[92%] max-w-[48%] object-contain object-bottom [mask-image:linear-gradient(to_right,transparent,black_30%),linear-gradient(to_bottom,black_70%,transparent)] [mask-composite:intersect] [-webkit-mask-composite:source-in]"
        />

        <div className="relative z-10 w-full max-w-6xl px-6 pb-16 md:py-24 flex flex-col items-center md:items-start text-center md:text-left">
          <motion.img
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            src="/game/logo.webp"
            alt={`${GAME.titleZh} ${GAME.titleEn}`}
            className="w-[88%] max-w-[640px] md:w-[52%] drop-shadow-[0_0_40px_rgba(168,85,247,0.5)]"
          />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-4 text-sm md:text-base font-black tracking-[0.6em] text-amber-200/90"
          >
            {GAME.titleZh}
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-6 text-base md:text-xl text-white/85 font-medium max-w-xl md:max-w-md leading-relaxed"
          >
            {GAME.taglineZh}
          </motion.p>

          <div className="mt-6 flex flex-wrap justify-center md:justify-start gap-2">
            {GAME.badges.map(b => (
              <span key={b} className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wider bg-white/10 border border-white/15 text-white/80">
                {b}
              </span>
            ))}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <a
              href={GAME.links.demo}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black tracking-widest shadow-[0_0_30px_rgba(251,191,36,0.35)] hover:shadow-[0_0_45px_rgba(251,191,36,0.6)] hover:-translate-y-0.5 transition-all"
            >
              <Download size={18} />
              免費下載試玩版
            </a>
            <a
              href="#game-devlog"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('game-devlog')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-bold tracking-widest transition-all"
            >
              <Play size={18} />
              看開發日誌
            </a>
          </div>
          <div className="mt-4 text-[11px] text-white/45 tracking-wider">
            試玩版 v{GAME.demoVersion}・收錄 {GAME.demoContent}・Windows
          </div>
        </div>
      </section>

      {/* STORY */}
      <section className="relative px-6 py-20 md:py-28">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <motion.div {...fadeUp}>
            <div className="text-[10px] md:text-xs font-black tracking-[0.5em] uppercase text-violet-300/70 mb-3">Story</div>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-6">歡迎來到優托邦</h2>
            <p className="text-xl md:text-2xl font-bold text-fuchsia-300/90 mb-6 italic">{STORY.quote}</p>
            <div className="space-y-4 text-white/70 leading-relaxed text-[15px] md:text-base">
              {STORY.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </motion.div>
          <motion.div {...fadeUp} className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-violet-600/30 to-amber-400/20 blur-3xl rounded-full" />
            <img
              src="/game/keyart.webp"
              alt="紙箱人X 宣傳圖"
              loading="lazy"
              className="relative w-full rounded-2xl border border-white/10 shadow-2xl"
            />
          </motion.div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="px-6 py-20 md:py-24 bg-gradient-to-b from-transparent via-violet-950/30 to-transparent">
        <SectionTitle en="Features" zh="遊戲特色" />
        <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              {...fadeUp}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-violet-400/40 hover:bg-white/[0.07] transition-colors"
            >
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="text-lg font-black mb-2">{f.title}</h3>
              <p className="text-sm text-white/60 leading-relaxed">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CHARACTERS */}
      <section className="px-6 py-20 md:py-24">
        <SectionTitle en="Characters" zh="角色" />
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
          {CHARACTERS.map((c, i) => (
            <motion.div
              key={c.name}
              {...fadeUp}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group rounded-2xl overflow-hidden bg-gradient-to-b from-violet-900/40 to-black/40 border border-white/10"
            >
              <div className="relative h-80 flex items-end justify-center pb-6 bg-[radial-gradient(circle_at_50%_75%,rgba(168,85,247,0.28),transparent_65%)]">
                <div className="absolute bottom-5 w-44 h-4 rounded-[50%] bg-black/60 blur-[3px]" />
                <img
                  src={c.image}
                  alt={`${c.name} 遊戲內動畫`}
                  loading="lazy"
                  className="relative h-64 w-auto group-hover:-translate-y-1 transition-transform duration-500"
                />
              </div>
              <div className="p-6">
                <div className="text-[10px] font-black tracking-[0.4em] text-amber-300/70">{c.nameEn}</div>
                <h3 className="text-2xl font-black mt-1 mb-3">{c.name}</h3>
                <p className="text-sm text-white/60 leading-relaxed">{c.text}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CHAPTERS = SONGS */}
      <section className="px-6 py-20 md:py-24 bg-gradient-to-b from-transparent via-fuchsia-950/20 to-transparent">
        <SectionTitle en="Chapters" zh="每一章都是一首歌" />
        <div className="max-w-4xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CHAPTERS.map((c, i) => {
            const inDemo = i < DEMO_CHAPTERS;
            return (
              <motion.div
                key={c.ep}
                {...fadeUp}
                transition={{ duration: 0.4, delay: i * 0.04 }}
                className="flex items-center gap-4 px-5 py-4 rounded-xl bg-white/[0.04] border border-white/10"
              >
                <div className="text-xs font-black text-violet-300 w-10 shrink-0">{c.ep}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold truncate">♪ {c.song}</div>
                  {c.sub && <div className="text-[11px] text-white/40">{c.sub}</div>}
                </div>
                {inDemo && (
                  <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-300/30">
                    試玩
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
        <p className="text-center text-xs text-white/40 mt-8">改編自 FreeSoul Music 音樂劇場版《打破常規 BREAK THE NORM》</p>
      </section>

      {/* BOSSES */}
      <section className="px-6 py-20 md:py-24">
        <SectionTitle en="Bosses" zh="系統的守門人" />
        <p className="-mt-6 mb-10 text-center text-sm text-white/50">結束只是另一個開始</p>
        <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
          {BOSSES.map((b, i) => (
            <motion.div
              key={b.image}
              {...fadeUp}
              transition={{ duration: 0.4, delay: (i % 4) * 0.06 }}
              className={`group relative rounded-2xl overflow-hidden border transition-colors ${b.locked ? '' : 'col-span-2 sm:col-span-1'} ${b.locked ? 'border-white/5 bg-black/40' : 'border-white/10 bg-gradient-to-b from-slate-900/80 via-violet-950/40 to-black/80 hover:border-fuchsia-400/50'}`}
            >
              <div className={`relative aspect-square flex items-end justify-center ${b.locked ? 'p-4' : 'mb-2'}`}>
                {!b.locked && (
                  <>
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_70%,rgba(217,70,239,0.18),transparent_60%)] opacity-60 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-3/4 h-3 rounded-[50%] bg-black/70 blur-[3px]" />
                  </>
                )}
                <img
                  src={b.image}
                  alt={b.locked ? '尚未公開的 Boss' : `${b.name} 變身二階動畫`}
                  loading="lazy"
                  decoding="async"
                  className={`relative ${b.locked ? 'object-contain max-h-full max-w-full opacity-70 self-center' : 'w-full h-full'}`}
                />
                {b.locked && <Lock className="absolute inset-0 m-auto w-6 h-6 text-white/30" />}
              </div>
              <div className="px-3 pb-4 text-center">
                <div className="text-[11px] sm:text-[9px] font-black tracking-[0.3em] text-white/40">{b.ep ? `${b.ep}・` : ''}{b.nameEn}</div>
                <div className={`font-black ${b.locked ? 'text-white/30' : 'text-xl sm:text-base'}`}>{b.name}</div>
                {b.quote && (
                  <p className="mt-1.5 text-sm sm:text-[11px] leading-snug text-fuchsia-200/60 line-clamp-2">「{b.quote}」</p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* SCREENSHOTS */}
      <section className="px-6 py-20 md:py-24 bg-gradient-to-b from-transparent via-violet-950/30 to-transparent">
        <SectionTitle en="Screenshots" zh="遊戲畫面" />
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {SCREENSHOTS.map(({ src, caption }, i) => (
            <motion.button
              key={src}
              {...fadeUp}
              transition={{ duration: 0.4, delay: (i % 3) * 0.06 }}
              onClick={() => setShotIndex(i)}
              className={`group relative overflow-hidden rounded-xl border border-white/10 cursor-zoom-in ${i === 0 ? 'col-span-2 md:col-span-2 md:row-span-2' : ''}`}
            >
              <img
                src={src}
                alt={caption}
                loading="lazy"
                className="w-full h-full object-cover aspect-video group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute left-0 bottom-0 right-0 px-3 py-2 text-left text-[11px] font-bold bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">{caption}</span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* DEVLOG */}
      <section id="game-devlog" className="px-6 py-20 md:py-24 scroll-mt-10">
        <SectionTitle en="Devlog" zh="開發日誌" />
        <div className="max-w-5xl mx-auto">
          <motion.div {...fadeUp} className="mb-8">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-white/70">目前完成度</span>
              <span className="font-black text-amber-300">{GAME.progress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${GAME.progress}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1.4, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-amber-300"
              />
            </div>
          </motion.div>

          <VideoFacade id={current.id} title={current.title} autoplay={!!playingVideo} key={current.id} />

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            {devlogs.map(v => (
              <button
                key={v.id}
                onClick={() => {
                  setPlayingVideo(v.id);
                  document.getElementById('game-devlog')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`group text-left rounded-xl overflow-hidden border transition-colors cursor-pointer ${current.id === v.id ?'border-fuchsia-400/70' : 'border-white/10 hover:border-white/30'}`}
              >
                <div className="relative aspect-video bg-black">
                  <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                  <Play className="absolute inset-0 m-auto w-7 h-7 text-white/80" />
                </div>
                <div className="p-2.5 text-[12px] font-bold leading-snug line-clamp-2">{v.title}</div>
              </button>
            ))}
          </div>

          <div className="mt-6 text-center">
            <a href={GAME.links.playlist} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors">
              <Youtube size={16} className="text-red-500" />
              在 YouTube 看完整播放清單「紙箱人X 開箱計畫」
            </a>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative px-6 py-24 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.25),transparent_60%)]" />
        <motion.div {...fadeUp} className="relative max-w-2xl mx-auto text-center">
          <img src="/game/logo.webp" alt="" loading="lazy" className="w-64 md:w-80 mx-auto mb-8 opacity-90" />
          <h2 className="text-2xl md:text-4xl font-black mb-4">現在就打破常規</h2>
          <p className="text-white/60 mb-8">試玩版免費下載，玩完記得留言告訴我們你的想法！</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={GAME.links.demo}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black tracking-widest hover:-translate-y-0.5 transition-all"
            >
              <Download size={18} />
              itch.io 下載試玩版
            </a>
            {GAME.links.steam ? (
              <a href={GAME.links.steam} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-[#1b2838] border border-white/20 font-bold tracking-widest hover:bg-[#2a475e] transition-all">
                加入 Steam 願望清單
              </a>
            ) : (
              <span className="flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-white/40 font-bold tracking-widest">
                Steam 版準備中
              </span>
            )}
          </div>
        </motion.div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {shotIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setShotIndex(null)}
          >
            <button className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 flex items-center justify-center" onClick={() => setShotIndex(null)} aria-label="關閉">
              <X />
            </button>
            <button
              className="absolute left-2 md:left-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              onClick={(e) => { e.stopPropagation(); setShotIndex((shotIndex - 1 + SCREENSHOTS.length) % SCREENSHOTS.length); }}
              aria-label="上一張"
            >
              <ChevronLeft />
            </button>
            <img
              src={SCREENSHOTS[shotIndex].src}
              alt={SCREENSHOTS[shotIndex].caption}
              className="max-w-full max-h-[85vh] rounded-lg [image-rendering:pixelated]"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              className="absolute right-2 md:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              onClick={(e) => { e.stopPropagation(); setShotIndex((shotIndex + 1) % SCREENSHOTS.length); }}
              aria-label="下一張"
            >
              <ChevronRight />
            </button>
            <div className="absolute bottom-5 text-xs text-white/60">{SCREENSHOTS[shotIndex].caption}・{shotIndex + 1} / {SCREENSHOTS.length}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Shows a thumbnail first and only loads the YouTube player when clicked,
// so the page stays fast.
function VideoFacade({ id, title, autoplay }: { id: string; title: string; autoplay: boolean; key?: string }) {
  const [active, setActive] = useState(autoplay);
  return (
    <motion.div {...fadeUp} className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black shadow-2xl">
      {active ? (
        <iframe
          className="absolute inset-0 w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button onClick={() => setActive(true)} className="group absolute inset-0 w-full h-full cursor-pointer">
          <img src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`} alt={title} loading="lazy" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-red-600 group-hover:scale-110 transition-transform flex items-center justify-center shadow-2xl">
              <Play className="w-9 h-9 text-white fill-white ml-1" />
            </div>
          </div>
        </button>
      )}
    </motion.div>
  );
}
