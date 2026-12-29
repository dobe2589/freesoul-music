import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LocationData } from '../constants';
import { getDirectImageUrl } from '../lib/imageUrl';
import { SiteConfig } from '../lib/useSiteData';
import { X, ArrowRight, Youtube, Apple, Disc, Music, History, Gamepad2 } from 'lucide-react';

interface CoverProps {
  locations: LocationData[];
  config: SiteConfig;
  onEnter: () => void;
  onEnterTimeline?: () => void;
  onEnterAlbums?: () => void;
  onEnterGame?: () => void;
  onEnterJianghu?: () => void;
}

const DEFAULT_SOCIALS = [
  { name: 'YouTube', url: 'https://www.youtube.com/channel/UCvRcnkwJ47y3yLlxEEqXCZQ?sub_confirmation=1' },
  { name: 'Apple Music', url: 'https://music.apple.com/tw/artist/freesoul-music/1765920948' },
  { name: 'Spotify', url: 'https://open.spotify.com/artist/6HUPlFIrpswTBROfWLNHMN' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@freesoul_music?is_from_webapp=1&sender_device=pc' },
];

const Cover: React.FC<CoverProps> = ({ locations, config, onEnter, onEnterTimeline, onEnterAlbums, onEnterGame, onEnterJianghu }) => {
  const [hoveredPanel, setHoveredPanel] = useState<string | null>(null);
  const [cycleIndex, setCycleIndex] = useState(0);
  const [selectedCharacter, setSelectedCharacter] = useState<LocationData | null>(null);
  const bgUrl = config.coverBackgroundUrl ? getDirectImageUrl(config.coverBackgroundUrl) : '';
  const logoUrl = config.coverLogoUrl ? getDirectImageUrl(config.coverLogoUrl) : '';
  const socials = config.socialLinks && config.socialLinks.length > 0 ? config.socialLinks : DEFAULT_SOCIALS;

  const getSocialIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('youtube')) return <Youtube size={18} />;
    if (n.includes('apple')) return <Apple size={18} />;
    if (n.includes('spotify') || n.includes('disc')) return <Disc size={18} />;
    if (n.includes('tiktok') || n.includes('music')) return <Music size={18} />;
    return <ArrowRight size={18} />;
  };

  const displayLocations = locations.filter(loc => !loc.isArchive && !['pure-utopia', 'sealed-realm', 'hyakki-yakou'].includes(loc.id));

  useEffect(() => {
    // Auto-cycle for mobile/non-hovered states
    if (hoveredPanel || displayLocations.length === 0) return;
    const cycleInterval = setInterval(() => {
      setCycleIndex(prev => (prev + 1) % displayLocations.length);
    }, 4500);
    return () => clearInterval(cycleInterval);
  }, [hoveredPanel, displayLocations.length]);

  return (
    <div id="cover-container" className="relative w-full h-screen overflow-hidden bg-black flex flex-col font-sans">
      {/* Background Section */}
      {bgUrl && (
        <div
          className="absolute inset-0 z-0 bg-cover bg-center opacity-80 scale-100 transition-all duration-1000"
          style={{ backgroundImage: `url('${bgUrl}')` }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/20 to-black/80 z-10" />
      
      {/* Top Right Logo */}
      <div className="fixed top-6 right-5 md:top-12 md:right-12 z-50 pointer-events-none">
        {logoUrl ? (
          <motion.img
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            src={logoUrl}
            alt="FREESOUL LOGO"
            className="w-20 md:w-48 h-auto drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="text-right">
            <span className="text-xs tracking-[0.4em] font-black uppercase text-white/40 block">FreeSoul</span>
            <span className="text-xl font-black italic tracking-tighter text-white">MUSIC</span>
          </div>
        )}
      </div>

      {/* Floating Space-Time Vortex to Timeline */}
      {onEnterTimeline && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="fixed top-6 left-6 md:top-10 md:left-10 z-50 flex flex-col items-center group cursor-pointer"
          onClick={onEnterTimeline}
        >
          <div className="relative w-16 h-16 md:w-24 md:h-24 flex items-center justify-center">
            {/* Cosmic Glow Aura */}
            <div className="absolute inset-0 bg-purple-600/10 group-hover:bg-purple-600/35 rounded-full blur-[20px] transition-all duration-700 pointer-events-none" />
            <div className="absolute inset-1.5 bg-cyan-600/5 group-hover:bg-cyan-600/25 rounded-full blur-[14px] transition-all duration-700 pointer-events-none" />
            
            {/* Ring 1 - Outer dashed constellation ring */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-dashed border-purple-500/20 group-hover:border-purple-400/50 transition-colors duration-500"
            />
            
            {/* Ring 2 - Orbit particle ring */}
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
              className="absolute inset-1.5 rounded-full border border-dotted border-cyan-500/10 group-hover:border-cyan-400/40 transition-colors duration-500"
            />

            {/* Ring 3 - Double solid focus line */}
            <motion.div 
              animate={{ rotate: 180 }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              className="absolute inset-3 rounded-full border-[1.5px] border-double border-pink-500/10 group-hover:border-pink-400/35 transition-colors duration-500"
            />

            {/* Vortex Swirling Gravitational Waves */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute inset-3 overflow-hidden rounded-full flex items-center justify-center"
            >
              <svg className="w-full h-full opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="portal-swirl-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#a855f7" />
                    <stop offset="35%" stopColor="#f43f5e" />
                    <stop offset="70%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="transparent" />
                  </linearGradient>
                </defs>
                {/* Swirling arms of the vortex */}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                  <path
                    key={angle}
                    d="M 50 50 C 55 35, 75 35, 80 50 C 85 65, 70 80, 50 80 C 30 80, 15 65, 20 50"
                     fill="none"
                    stroke="url(#portal-swirl-gradient)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    transform={`rotate(${angle} 50 50) scale(0.9)`}
                    className="opacity-40 group-hover:opacity-80 transition-opacity duration-500"
                  />
                ))}
              </svg>
            </motion.div>

            {/* Swirling center particle stream */}
            <motion.div 
              animate={{ rotate: -720 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              className="absolute inset-4 pointer-events-none"
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-cyan-400 blur-[0.5px]" />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-pink-400 blur-[0.5px]" />
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-0.5 rounded-full bg-purple-400 blur-[0.5px]" />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-0.5 h-0.5 rounded-full bg-yellow-400 blur-[0.5px]" />
            </motion.div>

            {/* Center core: Pulsing event horizon */}
            <motion.div 
              animate={{ 
                scale: [0.93, 1.12, 0.93],
                boxShadow: [
                  "0 0 10px rgba(168, 85, 247, 0.4)",
                  "0 0 20px rgba(244, 63, 94, 0.6)",
                  "0 0 10px rgba(168, 85, 247, 0.4)"
                ]
              }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="absolute w-6 h-6 md:w-8 md:h-8 rounded-full bg-black/80 border border-purple-500/50 flex items-center justify-center z-10 group-hover:border-cyan-400 transition-colors duration-500"
            >
              <History size={13} className="text-purple-300 group-hover:text-cyan-300 transition-colors duration-500 animate-[spin_10s_linear_infinite_reverse]" />
            </motion.div>
          </div>

          {/* Labels under the vortex */}
          <div className="mt-1.5 text-center pointer-events-none">
            <span className="block text-[8px] md:text-[10px] font-black tracking-[0.3em] bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent group-hover:from-cyan-300 group-hover:to-purple-300 transition-all duration-500 uppercase">
              宇宙紀事
            </span>
            <span className="block text-[5px] md:text-[6px] text-white/30 tracking-[0.4em] uppercase font-bold mt-0.5 group-hover:text-cyan-400/50 transition-colors duration-500">
              Chronos Portal
            </span>
          </div>
        </motion.div>
      )}

      {/* Floating Spotify Albums Vortex */}
      {onEnterAlbums && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="fixed top-6 left-28 md:top-10 md:left-36 z-50 flex flex-col items-center group cursor-pointer"
          onClick={onEnterAlbums}
        >
          <div className="relative w-16 h-16 md:w-24 md:h-24 flex items-center justify-center">
            {/* Cosmic Glow Aura */}
            <div className="absolute inset-0 bg-emerald-600/10 group-hover:bg-emerald-600/35 rounded-full blur-[20px] transition-all duration-700 pointer-events-none" />
            <div className="absolute inset-1.5 bg-cyan-600/5 group-hover:bg-cyan-600/25 rounded-full blur-[14px] transition-all duration-700 pointer-events-none" />
            
            {/* Ring 1 - Outer dashed constellation ring */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-dashed border-emerald-500/20 group-hover:border-emerald-400/50 transition-colors duration-500"
            />
            
            {/* Ring 2 - Orbit particle ring */}
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
              className="absolute inset-1.5 rounded-full border border-dotted border-cyan-500/10 group-hover:border-cyan-400/40 transition-colors duration-500"
            />

            {/* Ring 3 - Double solid focus line */}
            <motion.div 
              animate={{ rotate: 180 }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              className="absolute inset-3 rounded-full border-[1.5px] border-double border-teal-500/10 group-hover:border-teal-400/35 transition-colors duration-500"
            />

            {/* Vortex Swirling Gravitational Waves */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute inset-3 overflow-hidden rounded-full flex items-center justify-center"
            >
              <svg className="w-full h-full opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="spotify-swirl-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="35%" stopColor="#0d9488" />
                    <stop offset="70%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="transparent" />
                  </linearGradient>
                </defs>
                {/* Swirling arms of the vortex */}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                  <path
                    key={angle}
                    d="M 50 50 C 55 35, 75 35, 80 50 C 85 65, 70 80, 50 80 C 30 80, 15 65, 20 50"
                     fill="none"
                    stroke="url(#spotify-swirl-gradient)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    transform={`rotate(${angle} 50 50) scale(0.9)`}
                    className="opacity-40 group-hover:opacity-80 transition-opacity duration-500"
                  />
                ))}
              </svg>
            </motion.div>

            {/* Swirling center particle stream */}
            <motion.div 
              animate={{ rotate: -720 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              className="absolute inset-4 pointer-events-none"
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-cyan-400 blur-[0.5px]" />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-emerald-400 blur-[0.5px]" />
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-0.5 rounded-full bg-teal-400 blur-[0.5px]" />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-0.5 h-0.5 rounded-full bg-emerald-300 blur-[0.5px]" />
            </motion.div>

            {/* Center core: Pulsing event horizon */}
            <motion.div 
              animate={{ 
                scale: [0.93, 1.12, 0.93],
                boxShadow: [
                  "0 0 10px rgba(16, 185, 129, 0.4)",
                  "0 0 20px rgba(13, 148, 136, 0.6)",
                  "0 0 10px rgba(16, 185, 129, 0.4)"
                ]
              }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="absolute w-6 h-6 md:w-8 md:h-8 rounded-full bg-black/80 border border-emerald-500/50 flex items-center justify-center z-10 group-hover:border-cyan-400 transition-colors duration-500"
            >
              <Disc size={13} className="text-emerald-300 group-hover:text-cyan-300 transition-colors duration-500 animate-[spin_6s_linear_infinite]" />
            </motion.div>
          </div>

          {/* Labels under the vortex */}
          <div className="mt-1.5 text-center pointer-events-none">
            <span className="block text-[8px] md:text-[10px] font-black tracking-[0.3em] bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent group-hover:from-cyan-300 group-hover:to-emerald-300 transition-all duration-500 uppercase">
              歌手專輯
            </span>
            <span className="block text-[5px] md:text-[6px] text-white/30 tracking-[0.4em] uppercase font-bold mt-0.5 group-hover:text-cyan-400/50 transition-colors duration-500">
              Spotify Portal
            </span>
          </div>
        </motion.div>
      )}

      {/* Top Brand Area */}
      <div className="relative z-20 flex flex-col items-center pt-[124px] md:pt-20">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center"
        >
          <span className="text-white/40 tracking-[0.5em] text-[8px] md:text-sm uppercase mb-2">FreeSoul Music Presents</span>
          <div className="flex items-center gap-4 mb-6 md:mb-8">
             <div className="w-8 md:w-12 h-0.5 bg-white/20" />
             <h1 className="text-[28px] md:text-6xl font-bold tracking-tighter text-white drop-shadow-2xl whitespace-nowrap">
                SONIC <span className="text-ink-soft">UNIVERSE</span>
             </h1>
             <div className="w-8 md:w-12 h-0.5 bg-white/20" />
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-center"
          >
            <button 
              onClick={onEnter}
              className="group relative px-8 md:px-10 py-2.5 md:py-3 cursor-pointer"
            >
               <div className="absolute inset-0 bg-white/5 border border-white/10 group-hover:bg-white/10 group-hover:border-white/40 transition-all skew-x-[-15deg]" />
               <span className="relative z-10 text-white font-bold tracking-[0.4em] uppercase text-[10px] md:text-xs">Enter Music Studio</span>
            </button>
            <div className="mt-3 md:mt-4 flex flex-wrap items-center justify-center gap-2">
            {onEnterJianghu && (
              <button
                onClick={onEnterJianghu}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 hover:bg-white border border-white shadow-[0_0_18px_rgba(34,211,238,0.45)] transition-all cursor-pointer"
              >
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-teal-700 text-white">NEW</span>
                <span className="text-neutral-900 font-bold tracking-[0.2em] text-[10px] md:text-xs">電子江湖 每週一四解封</span>
              </button>
            )}
            {onEnterGame && (
              <button
                onClick={onEnterGame}
                className="group flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/15 hover:bg-amber-400/30 border border-amber-300/40 hover:border-amber-200 transition-all cursor-pointer"
              >
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-black">NEW</span>
                <Gamepad2 size={14} className="text-amber-300" />
                <span className="text-amber-100 font-bold tracking-[0.2em] text-[10px] md:text-xs">紙箱人X 遊戲開發中</span>
              </button>
            )}
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Interactive Panels Area - Occupying Lower Half */}
      <div className="relative z-20 flex-1 flex items-end justify-center px-0 overflow-hidden">
        <div className="flex w-full h-[52vh] md:h-[60vh] translate-y-4">
          {displayLocations.map((loc, index) => {
            const isActive = hoveredPanel === loc.id || (!hoveredPanel && displayLocations[cycleIndex]?.id === loc.id);
            
            return (
              <motion.div
                key={loc.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 1 }}
                onMouseEnter={() => setHoveredPanel(loc.id)}
                onMouseLeave={() => setHoveredPanel(null)}
                onClick={() => {
                  // On mobile, first click expands, second click opens detail
                  if (window.innerWidth < 768) {
                    if (hoveredPanel === loc.id) {
                      setSelectedCharacter(loc);
                    } else {
                      setHoveredPanel(loc.id);
                    }
                  } else {
                    setSelectedCharacter(loc);
                  }
                }}
                className={`relative group cursor-pointer overflow-hidden transition-all duration-700 ease-in-out border-r border-white/5 last:border-0
                  ${isActive ? 'flex-[14] md:flex-[8]' : 'flex-1'}
                `}
                style={{
                  skewX: '-15deg',
                  marginRight: '-1vw',
                }}
              >
                {/* Image Container - Unskewed inside */}
                <div 
                  className="absolute inset-y-0 h-full w-[120vh] left-1/2 -translate-x-1/2 transition-all duration-700 overflow-hidden pointer-events-none"
                  style={{ skewX: '15deg' }}
                >
                  {(loc.coverImage || loc.character.image) && (
                    <img 
                      src={getDirectImageUrl(loc.coverImage || loc.character.image)}
                      alt={loc.name}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.opacity = '0';
                      }}
                      className={`absolute inset-0 w-full h-full object-cover object-[center_15%] transition-all duration-700
                        ${isActive ? 'opacity-100 grayscale-0 scale-105' : 'opacity-40 grayscale scale-100'}
                      `}
                    />
                  )}
                  
                  <div className={`absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent transition-opacity duration-700
                    ${isActive ? 'opacity-30' : 'opacity-70'}
                  `} />
                </div>

                {/* Label inside strips */}
                <div 
                  className="absolute bottom-16 md:bottom-24 right-4 md:right-12 z-40 transition-all duration-500"
                  style={{ skewX: '15deg' }}
                >
                  <AnimatePresence>
                    {isActive && (
                        <motion.div
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className="flex flex-col items-end max-w-[150px] md:max-w-[320px] text-right"
                        >
                          <span className="text-accent text-[8px] md:text-[10px] uppercase tracking-widest mb-1 font-bold">{loc.nameEn || loc.id}</span>
                          <h3 className="text-white text-2xl md:text-4xl font-black tracking-tighter shadow-black drop-shadow-xl mb-2 md:mb-3 leading-none italic">{loc.characterName || loc.name}</h3>
                          <div className="w-8 md:w-12 h-1 bg-accent/50 mb-3 md:mb-4" />
                           <motion.p 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-white/80 text-[11px] md:text-[13px] leading-relaxed font-medium line-clamp-3 md:line-clamp-4 italic"
                          >
                            {loc.description}
                          </motion.p>
                          
                          {/* Mobile Tap Indicator */}
                          <div className="mt-4 md:hidden flex items-center gap-2 px-3 py-1 bg-accent/20 border border-accent/30 rounded-full">
                            <span className="text-accent text-[9px] font-bold uppercase tracking-wider whitespace-nowrap">Tap again for profile</span>
                          </div>
                        </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Character Detail Card Modal */}
      <AnimatePresence>
        {selectedCharacter && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-black/95 backdrop-blur-xl"
            onClick={() => setSelectedCharacter(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-4xl bg-zinc-900 border border-white/10 rounded-3xl overflow-hidden flex flex-col md:flex-row shadow-[0_0_100px_rgba(0,0,0,0.8)] max-h-[85vh] md:max-h-[90vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-full md:w-1/2 aspect-square md:aspect-auto h-48 md:h-auto overflow-hidden bg-black/40 shrink-0 relative">
                {(selectedCharacter.coverImage || selectedCharacter.character.image) && (
                  <img 
                    src={getDirectImageUrl(selectedCharacter.coverImage || selectedCharacter.character.image)} 
                    alt={selectedCharacter.characterName || selectedCharacter.name} 
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.opacity = '0';
                    }}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent md:hidden" />
              </div>

              <div className="flex-1 flex flex-col min-h-0 bg-zinc-900 relative">
                <button 
                  onClick={() => setSelectedCharacter(null)}
                  className="absolute top-4 right-4 z-40 w-10 h-10 rounded-full bg-black/40 border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-all backdrop-blur-md"
                >
                  <X size={20} />
                </button>

                <div className="p-6 md:p-12 pb-4 shrink-0">
                  <div className="mb-4">
                    <span className="text-secondary text-[10px] md:text-xs font-bold tracking-[0.3em] uppercase mb-1 block opacity-60">
                      {selectedCharacter.characterTitle || "島嶼守護者"} · {selectedCharacter.name}
                    </span>
                    <h2 className="text-3xl md:text-5xl font-black text-white tracking-tighter leading-none mb-1 italic">
                      {selectedCharacter.characterName || selectedCharacter.name}
                    </h2>
                    <div className="w-16 h-1 bg-accent/30" />
                  </div>
                </div>

                <div 
                  className="flex-1 overflow-y-auto custom-scrollbar px-6 md:px-12 overscroll-contain touch-pan-y"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  <div className="py-4">
                    <p className="text-white/80 text-base md:text-lg leading-relaxed font-medium italic mb-8">
                      「{selectedCharacter.description}」
                    </p>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                        <span className="block text-[10px] uppercase tracking-widest text-white/30 mb-1 font-bold">Location</span>
                        <span className="text-xs md:text-sm text-white/80 font-bold">{selectedCharacter.nameEn || selectedCharacter.id}</span>
                      </div>
                      <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                        <span className="block text-[10px] uppercase tracking-widest text-white/30 mb-1 font-bold">Status</span>
                        <span className={`text-xs md:text-sm font-bold ${selectedCharacter.underConstruction ? 'text-amber-400' : 'text-accent'}`}>
                          {selectedCharacter.underConstruction ? 'Sealed' : 'Active'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 md:p-12 pt-4 border-t border-white/5 shrink-0 mt-auto bg-zinc-900">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCharacter(null);
                      onEnter();
                    }}
                    className="w-full py-4 bg-accent text-black font-black uppercase tracking-[0.2em] text-sm rounded-xl hover:bg-white transition-all transform active:scale-95 shadow-lg shadow-accent/10 relative z-10 cursor-pointer"
                  >
                    進入FreeSoul宇宙 →
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Social Bar */}
      <div className="fixed bottom-8 left-8 md:bottom-12 md:left-12 z-50 flex items-center gap-6">
        {socials.map((social, i) => (
          <motion.a
            key={social.name}
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 + i * 0.1 }}
            className="text-white/40 hover:text-accent transition-all transform hover:scale-110"
            title={social.name}
          >
            {getSocialIcon(social.name)}
          </motion.a>
        ))}
        <div className="w-12 h-0.5 bg-white/10 ml-2" />
      </div>

      {/* Bottom Padding */}
      <div className="h-12 w-full" />
    </div>
  );
};

export default Cover;
