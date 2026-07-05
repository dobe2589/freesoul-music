import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { Singer, Album, DEFAULT_SINGERS, DEFAULT_ALBUMS } from '../constants';
import { ChevronLeft, Disc, Music, Calendar, Search, Play, X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SingerAlbumsProps {
  onBack: () => void;
}

export function getSpotifyEmbedUrl(url: string) {
  if (!url) return '';
  // If it's already an embed link
  if (url.includes('spotify.com/embed/')) return url;
  
  // Match standard share format: open.spotify.com/album/2KHaq9Wfeqox5aZKKkd86K
  const albumMatch = url.match(/spotify\.com\/album\/([a-zA-Z0-9]+)/);
  if (albumMatch && albumMatch[1]) {
    return `https://open.spotify.com/embed/album/${albumMatch[1]}?utm_source=generator&theme=0`;
  }
  return url;
}

const SingerAlbums: React.FC<SingerAlbumsProps> = ({ onBack }) => {
  const [singers, setSingers] = useState<Singer[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [selectedSingerId, setSelectedSingerId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);

  // Subscribe to Singers
  useEffect(() => {
    const q = query(collection(db, 'singers'), orderBy('order', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      const fetched = snap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Singer[];
      
      if (fetched.length === 0) {
        setSingers(DEFAULT_SINGERS);
      } else {
        setSingers(fetched);
      }
    }, (error) => {
      console.warn("Firestore error getting singers, falling back to defaults", error);
      setSingers(DEFAULT_SINGERS);
    });
    return unsub;
  }, []);

  // Subscribe to Albums
  useEffect(() => {
    const q = query(collection(db, 'albums'), orderBy('order', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      const fetched = snap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Album[];
      
      if (fetched.length === 0) {
        setAlbums(DEFAULT_ALBUMS);
      } else {
        setAlbums(fetched);
      }
    }, (error) => {
      console.warn("Firestore error getting albums, falling back to defaults", error);
      setAlbums(DEFAULT_ALBUMS);
    });
    return unsub;
  }, []);

  // Filter & Search Logic
  const filteredAlbums = albums.filter(album => {
    const singer = singers.find(s => s.id === album.singerId);
    const singerName = singer ? singer.name : '';
    const matchesSinger = selectedSingerId === 'all' || album.singerId === selectedSingerId;
    
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || 
      album.title.toLowerCase().includes(query) || 
      singerName.toLowerCase().includes(query) ||
      (album.description && album.description.toLowerCase().includes(query));

    return matchesSinger && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0a1a] via-[#050510] to-[#010103] text-white relative flex flex-col font-sans selection:bg-accent/30 overflow-x-hidden">
      {/* Space Decor Background */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-20 right-0 w-[600px] h-[600px] bg-purple-600/10 blur-[130px] rounded-full" />
        <div className="absolute bottom-10 left-0 w-[500px] h-[500px] bg-cyan-600/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30" />
      </div>

      {/* Header */}
      <header className="relative z-10 px-6 py-8 flex items-center justify-between border-b border-white/5 bg-black/20 backdrop-blur-md">
        <div className="flex items-center gap-6">
          <button 
            onClick={onBack}
            className="p-2.5 hover:bg-white/10 rounded-full transition-colors group cursor-pointer"
          >
            <ChevronLeft className="group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <h1 className="text-xl md:text-2xl font-black italic tracking-tighter uppercase">FreeSoul Discography</h1>
            <p className="text-[9px] md:text-[10px] text-accent font-bold tracking-[0.2em] md:tracking-[0.3em] uppercase opacity-70">歌手專輯 · 聲學星軌</p>
          </div>
        </div>
      </header>

      {/* Filters and Search Bar Container */}
      <div className="relative z-20 bg-black/40 border-b border-white/5 py-4 px-6 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Singer Selector Buttons */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap py-1 flex-1">
            <button
              onClick={() => setSelectedSingerId('all')}
              className={`px-4 py-2 rounded-full text-[10px] font-black tracking-wider uppercase transition-all duration-300 flex items-center gap-2 cursor-pointer border ${
                selectedSingerId === 'all'
                  ? 'bg-accent/15 border-accent text-accent shadow-[0_0_15px_rgba(122,240,255,0.25)]'
                  : 'bg-white/5 border-white/5 text-white/50 hover:text-white/80 hover:border-white/10'
              }`}
            >
              <Music size={11} />
              全部歌手
            </button>
            {singers.map(singer => {
              const isActive = selectedSingerId === singer.id;
              return (
                <button
                  key={singer.id}
                  onClick={() => setSelectedSingerId(singer.id)}
                  className={`px-4 py-2 rounded-full text-[10px] font-black tracking-wider uppercase transition-all duration-300 flex items-center gap-2 cursor-pointer border ${
                    isActive
                      ? 'bg-purple-500/20 border-purple-400 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.25)]'
                      : 'bg-white/5 border-white/5 text-white/50 hover:text-white/80'
                  }`}
                >
                  {singer.avatarUrl && (
                    <img 
                      src={singer.avatarUrl} 
                      alt={singer.name} 
                      className="w-4.5 h-4.5 rounded-full object-cover border border-white/10" 
                    />
                  )}
                  {singer.name}
                </button>
              );
            })}
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-64 shrink-0">
            <input
              type="text"
              placeholder="搜尋專輯或歌手..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-9 pr-4 text-xs text-white placeholder-white/30 focus:outline-none focus:border-accent/50 focus:bg-white/10 transition-all font-sans"
            />
            <Search className="absolute left-3 top-2.5 text-white/30" size={13} />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-white/30 hover:text-white transition-colors"
              >
                <X size={12} />
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Selected Singer Bio (if filtered by single singer) */}
      {selectedSingerId !== 'all' && (
        <div className="relative z-10 py-6 px-6 border-b border-white/5 bg-gradient-to-r from-purple-950/20 to-transparent">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center gap-6">
            {singers.find(s => s.id === selectedSingerId)?.avatarUrl && (
              <img 
                src={singers.find(s => s.id === selectedSingerId)?.avatarUrl} 
                alt="Singer Avatar" 
                className="w-16 h-16 md:w-20 md:h-20 rounded-full object-cover border-2 border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.15)] shrink-0"
              />
            )}
            <div className="text-center md:text-left">
              <h2 className="text-lg md:text-xl font-black text-purple-200">
                {singers.find(s => s.id === selectedSingerId)?.name}
                {singers.find(s => s.id === selectedSingerId)?.nameEn && (
                  <span className="text-xs text-white/40 ml-2 font-medium">({singers.find(s => s.id === selectedSingerId)?.nameEn})</span>
                )}
              </h2>
              <p className="text-xs text-white/60 mt-2 max-w-2xl leading-relaxed italic">
                「{singers.find(s => s.id === selectedSingerId)?.description || '這位音樂家正於音樂宇宙中閃爍著獨特的光芒。'}」
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Albums Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-6 md:p-12 relative z-10">
        
        {/* Dynamic Header details based on filter */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] text-white/40 font-black uppercase tracking-widest">
              {selectedSingerId === 'all' ? '所有聲學專輯' : '精選專輯'} ({filteredAlbums.length})
            </span>
          </div>
        </div>

        {/* Albums Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-8">
          {filteredAlbums.map((album) => {
            const singer = singers.find(s => s.id === album.singerId);
            return (
              <motion.div
                key={album.id}
                layoutId={`album-card-${album.id}`}
                className="group cursor-pointer flex flex-col h-full"
                onClick={() => setSelectedAlbum(album)}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.3 }}
              >
                {/* Image Container with Vinyl Behind Effect */}
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-black/40 border border-white/5 group-hover:border-accent/40 shadow-lg group-hover:shadow-[0_0_20px_rgba(122,240,255,0.15)] transition-all duration-300 mb-4">
                  
                  {/* Vinyl Record Shadow / Peek Effect */}
                  <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-300 z-10" />
                  
                  {/* Album Cover Artwork */}
                  <img
                    src={album.coverImage || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=400&auto=format&fit=crop'}
                    alt={album.title}
                    className="w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />

                  {/* Play Hover Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 backdrop-blur-[2px]">
                    <div className="w-12 h-12 rounded-full bg-accent text-black flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-transform duration-300">
                      <Play size={18} fill="currentColor" className="ml-1" />
                    </div>
                  </div>
                </div>

                {/* Info Text */}
                <div className="flex flex-col flex-1 pl-1">
                  <h3 className="text-sm font-black text-white/90 group-hover:text-accent transition-colors line-clamp-1 mb-1" title={album.title}>
                    {album.title}
                  </h3>
                  <p className="text-[11px] font-bold text-white/40 group-hover:text-purple-300 transition-colors">
                    {singer ? singer.name : '未知歌手'}
                  </p>
                  {album.releaseDate && (
                    <div className="flex items-center gap-1.5 mt-2 text-[9px] text-white/20">
                      <Calendar size={10} />
                      <span>{album.releaseDate}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Empty Search/Filter State */}
        {filteredAlbums.length === 0 && (
          <div className="py-24 border border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center gap-4 text-center px-6">
            <Disc className="w-12 h-12 text-white/10 animate-spin" style={{ animationDuration: '6s' }} />
            <div>
              <p className="text-white/30 text-xs font-black uppercase tracking-[0.2em] mb-1">找不到相關專輯</p>
              <p className="text-white/20 text-[10px]">試試看切換其他歌手，或是輸入其他關鍵字搜尋</p>
            </div>
          </div>
        )}

      </main>

      {/* Spotify Embedded Interactive Player Modal overlay */}
      <AnimatePresence>
        {selectedAlbum && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-md cursor-pointer"
              onClick={() => setSelectedAlbum(null)}
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-4xl bg-[#090915] border border-white/10 rounded-2xl md:rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col md:flex-row"
            >
              
              {/* Close Button */}
              <button
                onClick={() => setSelectedAlbum(null)}
                className="absolute top-4 right-4 z-30 p-2.5 bg-black/60 hover:bg-white/10 text-white/70 hover:text-white rounded-full border border-white/10 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>

              {/* Left Side: Album Details with aesthetic spinning disc */}
              <div className="p-6 md:p-8 flex-1 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/5 bg-gradient-to-b from-purple-950/10 to-transparent">
                <div>
                  {/* Category breadcrumb */}
                  <div className="flex items-center gap-1.5 mb-4 text-[9px] text-accent font-black uppercase tracking-widest">
                    <Disc size={11} className="animate-spin" style={{ animationDuration: '4s' }} />
                    <span>SPACIAL TRACK · 聲軌播放中</span>
                  </div>

                  {/* Album Cover Peek */}
                  <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-xl overflow-hidden border border-white/10 shadow-lg mb-6 group">
                    <img 
                      src={selectedAlbum.coverImage} 
                      alt="Album cover" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/20" />
                  </div>

                  <h2 className="text-xl md:text-2xl font-black text-white leading-tight mb-2">
                    {selectedAlbum.title}
                  </h2>
                  <p className="text-sm font-bold text-purple-300 mb-4">
                    {singers.find(s => s.id === selectedAlbum.singerId)?.name || '未知歌手'}
                  </p>

                  <p className="text-xs text-white/50 leading-relaxed max-w-md italic font-sans">
                    「{selectedAlbum.description || '這是一張充滿情感與旋律光斑的音樂篇章，將指引您穿梭於獨立精神與聲學烏托邦之中。'}」
                  </p>
                </div>

                <div className="mt-6 pt-6 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
                  {selectedAlbum.releaseDate && (
                    <div className="flex items-center gap-2 text-[10px] text-white/30">
                      <Calendar size={12} />
                      <span>發行日期: {selectedAlbum.releaseDate}</span>
                    </div>
                  )}

                  <a 
                    href={selectedAlbum.spotifyEmbedUrl.replace('/embed/', '/')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-[10px] text-accent font-black uppercase tracking-wider hover:underline"
                  >
                    <span>開啟 Spotify App</span>
                    <ExternalLink size={10} />
                  </a>
                </div>

              </div>

              {/* Right Side: Embedded Spotify Player */}
              <div className="p-4 md:p-8 md:w-[450px] shrink-0 bg-black/30 flex items-center justify-center">
                <div className="w-full">
                  <div className="mb-3 text-[10px] text-white/30 uppercase tracking-widest text-center md:text-left font-black">
                    SPOTIFY 互動播放器
                  </div>
                  {/* Embedded Iframe */}
                  <iframe 
                    data-testid="embed-iframe" 
                    style={{ borderRadius: '12px' }} 
                    src={getSpotifyEmbedUrl(selectedAlbum.spotifyEmbedUrl)} 
                    width="100%" 
                    height="352" 
                    frameBorder="0" 
                    allowFullScreen={true}
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
                    loading="lazy"
                    title={`Spotify player for ${selectedAlbum.title}`}
                    className="shadow-2xl border border-white/5"
                  />
                  <div className="mt-3 text-[8px] text-white/20 text-center leading-normal">
                    注意：如無法載入，請確認瀏覽器未封鎖 Spotify 嵌入項目
                  </div>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default SingerAlbums;
