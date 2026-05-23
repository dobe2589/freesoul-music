import React, { useState, useEffect } from 'react';
import { auth, db, googleProvider, handleFirestoreError, OperationType, getDirectImageUrl } from '../lib/firebase';
import { signInWithPopup, onAuthStateChanged, User, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { motion } from 'motion/react';
import { LOCATIONS, LocationData, TimelineEvent, MainLine } from '../constants';
import { Save, LogOut, ChevronLeft, Image as ImageIcon, Music, Type, ExternalLink, X, GitBranch, History, Trash2 } from 'lucide-react';

const ADMIN_EMAIL = "dobe2589@gmail.com";

const Admin: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{msg: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);
  
  // Settings
  const [coverBg, setCoverBg] = useState('');
  const [mapBg, setMapBg] = useState('');
  const [socialLinks, setSocialLinks] = useState<{name: string, url: string}[]>([]);
  
  // Locations Data (shadowing constants for local editing)
  const [localLocations, setLocalLocations] = useState<LocationData[]>([]);

  // Timeline Data
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [mainLines, setMainLines] = useState<MainLine[]>([]);
  const [activeTab, setActiveTab] = useState<'locations' | 'timeline'>('locations');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u?.email === ADMIN_EMAIL) {
        fetchData();
      }
    });
    return unsub;
  }, []);

  const fetchData = async () => {
    try {
      // Fetch Settings
      const settingsDoc = await getDoc(doc(db, 'config', 'general'));
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        setCoverBg(data.coverBackgroundUrl || '');
        setMapBg(data.mapBackgroundUrl || '');
        setSocialLinks(data.socialLinks || []);
      }

      // Fetch Locations
      const locsSnap = await getDocs(collection(db, 'locations'));
      if (locsSnap.empty) {
        setLocalLocations(LOCATIONS.map(l => ({ ...l })));
      } else {
        const fetched = locsSnap.docs.map(d => d.data() as LocationData);
        const remoteIds = new Set(fetched.map(f => f.id));
        const missingFromRemote = LOCATIONS.filter(l => !remoteIds.has(l.id));
        setLocalLocations([...fetched, ...missingFromRemote]);
      }

      // Fetch Main Lines
      const linesSnap = await getDocs(collection(db, 'main_lines'));
      let fetchedLines: MainLine[] = [];
      if (!linesSnap.empty) {
        fetchedLines = linesSnap.docs.map(d => ({ ...d.data(), id: d.id } as MainLine));
      }
      if (fetchedLines.length === 0) {
        fetchedLines = [{ id: 'main', name: '預設主線', color: '#7af0ff', order: 0 }];
      }
      setMainLines(fetchedLines.sort((a, b) => a.order - b.order));

      // Fetch Timeline
      const timelineSnap = await getDocs(collection(db, 'timeline'));
      if (!timelineSnap.empty) {
        const fetched = timelineSnap.docs.map(d => ({ ...d.data(), id: d.id } as TimelineEvent));
        setTimelineEvents(fetched.sort((a, b) => a.order - b.order));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveSettings = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'general'), { 
        coverBackgroundUrl: coverBg,
        mapBackgroundUrl: mapBg,
        socialLinks: socialLinks.filter(l => l.name && l.url) // Clean empty ones
      });
      alert('全域設定儲存成功！');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'config/general');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLocation = async (loc: LocationData) => {
    if (!user) return;
    setSaving(true);
    
    const currentUser = auth.currentUser;
    if (!currentUser) {
      alert("儲存失敗：未偵測到登入狀態，請重新整理頁面。");
      setSaving(false);
      return;
    }

    // Clean data: remove undefined, and prepare for Firestore
    const cleanData = JSON.parse(JSON.stringify(loc));
    
    // Ensure nested objects exist to avoid crashes
    if (!cleanData.hitArea) cleanData.hitArea = { x: 50, y: 50, w: 10, h: 10 };
    if (!cleanData.character) cleanData.character = { x: 50, y: 50, width: 20, image: "" };
    
    // Ensure all required arrays exist even if empty
    if (!Array.isArray(cleanData.playlists)) cleanData.playlists = [];
    if (!Array.isArray(cleanData.audioPreviews)) cleanData.audioPreviews = [];
    if (!Array.isArray(cleanData.videos)) cleanData.videos = [];
    if (cleanData.underConstruction === undefined) cleanData.underConstruction = false;
    if (cleanData.isArchive === undefined) cleanData.isArchive = false;

    console.log(`Saving document ${loc.id} for user ${currentUser.uid}`);
    console.log('Payload:', cleanData);

    try {
      await setDoc(doc(db, 'locations', loc.id), cleanData);
      setFeedback({ msg: `「${loc.name}」已同步至雲端音樂宇宙！`, type: 'success' });
    } catch (e: any) {
      console.error('Save failed details:', e);
      let msg = e.message || String(e);
      if (msg.includes('permission')) {
        msg = "權限不足 (Permission Denied)。請確保您的帳號已授權。";
      }
      setFeedback({ msg: `儲存失敗！原因：${msg}`, type: 'error' });
      handleFirestoreError(e, OperationType.WRITE, `locations/${loc.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTimelineEvent = async (event: TimelineEvent) => {
    if (!user) return;
    setSaving(true);
    try {
      // Ensure data is clean
      const cleanData = JSON.parse(JSON.stringify(event));
      if (!Array.isArray(cleanData.media)) cleanData.media = [];
      
      await setDoc(doc(db, 'timeline', event.id), cleanData);
      
      // Update local state to ensure it's in sync
      setTimelineEvents(prev => prev.map(e => e.id === event.id ? cleanData : e));
      
      setFeedback({ msg: `時間軌事件「${event.title}」已儲存！`, type: 'success' });
    } catch (e: any) {
      console.error('Timeline save error:', e);
      setFeedback({ msg: `儲存失敗！${e.message}`, type: 'error' });
      handleFirestoreError(e, OperationType.WRITE, `timeline/${event.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAllTimeline = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const batchPromises = timelineEvents.map(event => {
        const cleanData = JSON.parse(JSON.stringify(event));
        if (!Array.isArray(cleanData.media)) cleanData.media = [];
        return setDoc(doc(db, 'timeline', event.id), cleanData);
      });
      await Promise.all(batchPromises);
      setFeedback({ msg: '所有時間軌事件已同步至雲端！', type: 'success' });
    } catch (e: any) {
      setFeedback({ msg: `儲存失敗！${e.message}`, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteTimelineEvent = async (id: string, title: string) => {
    if (!user) return;
    
    // First click: set state to confirm
    if (deletingId !== id) {
      setDeletingId(id);
      // Reset after 3 seconds
      setTimeout(() => setDeletingId(prev => prev === id ? null : prev), 3000);
      return;
    }

    // Second click: perform delete
    setSaving(true);
    try {
      console.log('Explicitly deleting timeline event:', id);
      await deleteDoc(doc(db, 'timeline', id));
      setTimelineEvents(prev => prev.filter(e => e.id !== id));
      setFeedback({ msg: `已從時間軌移除「${title}」`, type: 'success' });
      setDeletingId(null);
    } catch (e: any) {
      console.error('Timeline delete error:', e);
      setFeedback({ msg: `刪除失敗！${e.message}`, type: 'error' });
      handleFirestoreError(e, OperationType.DELETE, `timeline/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const addMainLine = () => {
    const newId = `line-${Date.now()}`;
    const newLine: MainLine = {
      id: newId,
      name: "新主線路徑",
      color: "#a855f7", // default hex purple
      order: mainLines.length > 0 ? Math.max(...mainLines.map(ml => ml.order)) + 1 : 0
    };
    setMainLines([...mainLines, newLine]);
  };

  const handleSaveMainLine = async (line: MainLine) => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'main_lines', line.id), line);
      setFeedback({ msg: `主線「${line.name}」已同步至雲端！`, type: 'success' });
    } catch (e: any) {
      console.error('Save mainline error:', e);
      setFeedback({ msg: `儲存失敗！${e.message}`, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const [deletingLineId, setDeletingLineId] = useState<string | null>(null);

  const handleDeleteMainLine = async (id: string, name: string) => {
    if (!user) return;
    if (id === 'main') {
      alert('無法刪除預設主線！');
      return;
    }
    
    if (deletingLineId !== id) {
      setDeletingLineId(id);
      setTimeout(() => setDeletingLineId(prev => prev === id ? null : prev), 3000);
      return;
    }

    setSaving(true);
    try {
      await deleteDoc(doc(db, 'main_lines', id));
      setMainLines(prev => prev.filter(ml => ml.id !== id));
      // Also clean up any timeline events that referred to this track
      setTimelineEvents(prev => prev.map(evt => {
        if (evt.tracks && evt.tracks.includes(id)) {
          return {
            ...evt,
            tracks: evt.tracks.filter(tid => tid !== id)
          };
        }
        return evt;
      }));
      setFeedback({ msg: `已從雲端移除主線「${name}」`, type: 'success' });
      setDeletingLineId(null);
    } catch (e: any) {
      console.error('Delete mainline error:', e);
      setFeedback({ msg: `刪除失敗！${e.message}`, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const addTimelineEvent = () => {
    const newId = `event-${Date.now()}`;
    const defaultTrack = mainLines.length > 0 ? mainLines[0].id : 'main';
    const newEvent: TimelineEvent = {
      id: newId,
      year: "20XX",
      title: "新事件標題",
      description: "說明此事件發生的內容...",
      type: 'main',
      order: timelineEvents.length > 0 ? Math.max(...timelineEvents.map(e => e.order)) + 1 : 0,
      media: [],
      tracks: [defaultTrack]
    };
    setTimelineEvents([...timelineEvents, newEvent]);
  };

  const addLocation = () => {
    const newId = `loc-${Date.now()}`;
    const newLoc: LocationData = {
      id: newId,
      name: "新島嶼地點",
      nameEn: "NEW ISLAND",
      characterName: "新守護者",
      characterTitle: "島嶼守護者",
      isArchive: false,
      underConstruction: false,
      hitArea: { x: 50, y: 50, w: 10, h: 10 },
      character: { x: 50, y: 50, width: 20, image: "" },
      coverImage: "",
      sceneImage: "",
      description: "輸入地點介紹...",
      playlists: [],
      audioPreviews: [],
      videos: []
    };
    setLocalLocations([...localLocations, newLoc]);
  };

  const addArchive = () => {
    const newId = `archive-${Date.now()}`;
    const newArchive: LocationData = {
      id: newId,
      name: "新唱片記錄",
      nameEn: "NEW RECORD",
      characterName: "內容標題",
      characterTitle: "歷史回響",
      isArchive: true,
      underConstruction: false,
      hitArea: { x: 0, y: 0, w: 0, h: 0 },
      character: { x: 0, y: 0, width: 0, image: "" },
      coverImage: "",
      sceneImage: "",
      description: "輸入唱片介紹...",
      playlists: [],
      audioPreviews: [],
      videos: []
    };
    setLocalLocations([...localLocations, newArchive]);
  };

  if (loading) return <div className="p-20 text-white font-bold">載入管理權限中...</div>;

  if (!user || user.email !== ADMIN_EMAIL) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl p-6">
        <div className="max-w-md w-full glass p-8 rounded-2xl text-center">
          <h2 className="text-2xl font-bold text-white mb-6">管理員存取限制</h2>
          <p className="text-white/60 mb-8 text-sm">請使用授權帳號登入</p>
          <button 
            onClick={handleLogin}
            className="w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-white/90 transition-colors"
          >
            使用 Google 帳號登入
          </button>
          <button onClick={onClose} className="mt-4 text-white/40 text-xs underline">返回地圖</button>
        </div>
      </div>
    );
  }

  const mapItems = localLocations.filter(l => !l.isArchive);
  const archiveItems = localLocations.filter(l => l.isArchive);

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white overflow-y-auto font-sans custom-scrollbar">
      {/* Toast Feedback */}
      {feedback && (
        <div className={`fixed top-12 left-1/2 -translate-x-1/2 z-[200] px-6 py-3 rounded-full font-black text-xs uppercase tracking-widest flex items-center gap-3 transition-all animate-in fade-in slide-in-from-top-4 duration-300 ${
          feedback.type === 'success' ? 'bg-accent text-black' : 'bg-red-500 text-white'
        }`}>
          {feedback.type === 'success' ? <Save size={14} /> : <X size={14} />}
          {feedback.msg}
        </div>
      )}

      <div className="max-w-4xl mx-auto p-6 md:p-12 mb-20">
        <header className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-4">
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
              <ChevronLeft />
            </button>
            <h1 className="text-3xl font-black tracking-tighter uppercase italic">後台管理系統</h1>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => signOut(auth)} className="flex items-center gap-2 text-xs text-white/40 hover:text-white mr-4">
              <LogOut size={14} /> 登出
            </button>
            <button 
              onClick={handleSaveSettings}
              className="px-4 py-2 bg-white/10 text-white text-xs font-bold rounded-lg hover:bg-white/20 transition-colors"
            >
              更新全域背景
            </button>
          </div>
        </header>

        {/* Tab System */}
        <div className="flex gap-4 mb-12">
          <button 
            onClick={() => setActiveTab('locations')}
            className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all border ${
              activeTab === 'locations' ? 'bg-accent text-black border-accent' : 'bg-white/5 text-white/40 border-white/5 hover:bg-white/10'
            }`}
          >
            音樂宇宙地圖
          </button>
          <button 
            onClick={() => setActiveTab('timeline')}
            className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all border ${
              activeTab === 'timeline' ? 'bg-purple-500 text-white border-purple-500' : 'bg-white/5 text-white/40 border-white/5 hover:bg-white/10'
            }`}
          >
            宇宙紀事時間軌
          </button>
        </div>

        {activeTab === 'locations' ? (
          <>
            {/* General Settings */}
        <section className="mb-16">
          <div className="glass p-6 rounded-2xl space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[9px] uppercase tracking-widest text-white/40 mb-2 font-bold">封面背景 (URL)</label>
                <input type="text" value={coverBg} onChange={e => setCoverBg(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-xs outline-none" />
              </div>
              <div>
                <label className="block text-[9px] uppercase tracking-widest text-white/40 mb-2 font-bold">地圖背景 (URL)</label>
                <input type="text" value={mapBg} onChange={e => setMapBg(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-xs outline-none" />
              </div>
            </div>

            <div className="pt-4 border-t border-white/5">
              <label className="block text-[9px] uppercase tracking-widest text-accent font-bold mb-4">主頁社交連結 (Social Links)</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {socialLinks.map((link, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input 
                      type="text" 
                      value={link.name} 
                      onChange={e => {
                        const next = [...socialLinks];
                        next[idx].name = e.target.value;
                        setSocialLinks(next);
                      }} 
                      placeholder="名稱"
                      className="w-1/4 bg-black/40 border border-white/10 rounded p-2 text-[10px]"
                    />
                    <input 
                      type="text" 
                      value={link.url} 
                      onChange={e => {
                        const next = [...socialLinks];
                        next[idx].url = e.target.value;
                        setSocialLinks(next);
                      }} 
                      placeholder="URL 連結"
                      className="flex-1 bg-black/40 border border-white/10 rounded p-2 text-[10px]"
                    />
                    <button onClick={() => setSocialLinks(socialLinks.filter((_, i) => i !== idx))} className="text-red-500/50 hover:text-red-500 px-1">×</button>
                  </div>
                ))}
                <button 
                  onClick={() => setSocialLinks([...socialLinks, { name: '', url: '' }])}
                  className="px-4 py-2 border border-dashed border-white/10 rounded-lg text-[9px] uppercase tracking-widest text-white/20 hover:text-white/60 hover:border-white/30 transition-all"
                >
                  + 新增社交連結
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button 
                disabled={saving}
                onClick={handleSaveSettings}
                className="px-6 py-2 bg-white text-black text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-accent transition-colors flex items-center gap-2"
              >
                <Save size={14} /> {saving ? 'SAVING...' : '儲存全域設定'}
              </button>
            </div>
          </div>
        </section>

        {/* Section Tabs / Headers */}
        <div className="space-y-24">
          {/* Main Map Section */}
          <section>
            <div className="flex items-center justify-between mb-8 border-l-4 border-accent pl-4">
              <div>
                <h2 className="text-2xl font-black uppercase italic tracking-widest text-white">主地圖系統</h2>
                <p className="text-accent text-[10px] uppercase font-bold tracking-widest">Main Map Locations</p>
              </div>
              <button 
                onClick={addLocation}
                className="px-6 py-2 bg-accent text-black font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform"
              >
                + 新增地點
              </button>
            </div>

            <div className="space-y-8">
              {mapItems.map((loc) => {
                const globalIdx = localLocations.findIndex(l => l.id === loc.id);
                return (
                  <div key={loc.id} className="glass p-8 rounded-3xl border border-white/5 relative group">
                    <button 
                      onClick={() => setLocalLocations(localLocations.filter(l => l.id !== loc.id))}
                      className="absolute top-4 right-4 p-2 text-white/10 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <X size={16} />
                    </button>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                      <div className="space-y-6">
                        <div className="flex gap-4">
                          <div className="flex-1">
                            <label className="block text-[10px] text-white/30 uppercase mb-2">地點名稱</label>
                            <input type="text" value={loc.name} onChange={e => {
                              const next = [...localLocations];
                              next[globalIdx].name = e.target.value;
                              setLocalLocations(next);
                            }} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-sm" />
                          </div>
                          <div className="flex-1">
                            <label className="block text-[10px] text-accent/50 uppercase mb-2">英文/副標</label>
                            <input type="text" value={loc.nameEn || ''} onChange={e => {
                              const next = [...localLocations];
                              next[globalIdx].nameEn = e.target.value;
                              setLocalLocations(next);
                            }} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-sm text-accent" />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">人物姓名</label>
                          <input type="text" value={loc.characterName} onChange={e => {
                            const next = [...localLocations];
                            next[globalIdx].characterName = e.target.value;
                            setLocalLocations(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-sm" />
                        </div>

                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">人物稱號 (預設: 島嶼守護者)</label>
                          <input type="text" value={loc.characterTitle || ''} onChange={e => {
                            const next = [...localLocations];
                            next[globalIdx].characterTitle = e.target.value;
                            setLocalLocations(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-sm" />
                        </div>

                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">介紹文字</label>
                          <textarea rows={4} value={loc.description} onChange={e => {
                            const next = [...localLocations];
                            next[globalIdx].description = e.target.value;
                            setLocalLocations(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-sm resize-none h-32" />
                        </div>

                        {/* Media Management for Main Locations */}
                        <div className="space-y-6 pt-4 border-t border-white/5">
                          {/* Legacy Single Playlist Field (Keep for data integrity/migration) */}
                          {loc.playlist && (
                            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl mb-4">
                              <label className="block text-[10px] text-amber-500 font-bold uppercase mb-2">舊版單一連結 (Legacy Link)</label>
                              <div className="flex gap-2">
                                <input 
                                  type="text" 
                                  readOnly 
                                  value={loc.playlist} 
                                  className="flex-1 bg-black/20 border border-white/10 rounded p-2 text-[10px] text-white/60"
                                />
                                <button 
                                  onClick={() => {
                                    const next = [...localLocations];
                                    const p = [...(next[globalIdx].playlists || [])];
                                    p.push({ label: 'YouTube 播放清單', url: loc.playlist || '' });
                                    next[globalIdx].playlists = p;
                                    next[globalIdx].playlist = ''; // Clear after migration
                                    setLocalLocations(next);
                                  }}
                                  className="px-3 py-1 bg-amber-500 text-black text-[10px] font-bold rounded hover:bg-amber-400 transition-colors"
                                >
                                  遷移至新清單
                                </button>
                              </div>
                              <p className="text-[9px] text-amber-500/60 mt-2">檢測到舊版資料，請點擊清單遷移以確保能正確顯示多重連結。</p>
                            </div>
                          )}

                          {/* Playlists */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-accent font-bold uppercase tracking-widest">播放清單 (Playlists)</span>
                                <span className="text-[8px] px-1.5 py-0.5 rounded bg-accent/10 text-accent font-mono uppercase tracking-[0.2em]">{loc.playlists?.length || 0}</span>
                              </div>
                              <button 
                                onClick={() => {
                                  const next = [...localLocations];
                                  next[globalIdx].playlists = [...(next[globalIdx].playlists || []), { label: '', url: '' }];
                                  setLocalLocations(next);
                                }}
                                className="text-[10px] text-white/40 hover:text-white px-2 py-1 bg-white/5 rounded"
                              >
                                + 新增
                              </button>
                            </div>
                            <div className="space-y-2">
                               {(loc.playlists || []).map((pl, pIdx) => (
                                 <div key={pIdx} className="flex gap-2">
                                   <input type="text" value={pl.label} onChange={e => {
                                     const next = [...localLocations];
                                     const p = [...(next[globalIdx].playlists || [])];
                                     p[pIdx].label = e.target.value;
                                     next[globalIdx].playlists = p;
                                     setLocalLocations(next);
                                   }} className="w-1/3 bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder="標題 (如: YouTube)"/>
                                   <input type="text" value={pl.url} onChange={e => {
                                     const next = [...localLocations];
                                     const p = [...(next[globalIdx].playlists || [])];
                                     p[pIdx].url = e.target.value;
                                     next[globalIdx].playlists = p;
                                     setLocalLocations(next);
                                   }} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder="URL 連結"/>
                                   <button onClick={() => {
                                     const next = [...localLocations];
                                     next[globalIdx].playlists = (next[globalIdx].playlists || []).filter((_, i) => i !== pIdx);
                                     setLocalLocations(next);
                                   }} className="text-red-500/50 hover:text-red-500 px-2 text-lg">×</button>
                                 </div>
                               ))}
                               {(loc.playlists || []).length === 0 && (
                                 <p className="text-[10px] text-white/20 italic text-center py-2">尚未設定播放清單</p>
                               )}
                            </div>
                          </div>

                          {/* Audio Previews */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-white/60 font-bold uppercase tracking-widest">音軌試聽 (Previews)</span>
                              <button 
                                onClick={() => {
                                  const next = [...localLocations];
                                  next[globalIdx].audioPreviews = [...(next[globalIdx].audioPreviews || []), { title: '', url: '' }];
                                  setLocalLocations(next);
                                }}
                                className="text-[10px] text-white/40 hover:text-white px-2 py-1 bg-white/5 rounded"
                              >
                                + 新增
                              </button>
                            </div>
                            <div className="space-y-2">
                               {(loc.audioPreviews || []).map((ap, aIdx) => (
                                 <div key={aIdx} className="flex gap-2">
                                   <input type="text" value={ap.title} onChange={e => {
                                     const next = [...localLocations];
                                     const a = [...(next[globalIdx].audioPreviews || [])];
                                     a[aIdx].title = e.target.value;
                                     next[globalIdx].audioPreviews = a;
                                     setLocalLocations(next);
                                   }} className="w-1/3 bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder="標題"/>
                                   <input type="text" value={ap.url} onChange={e => {
                                     const next = [...localLocations];
                                     const a = [...(next[globalIdx].audioPreviews || [])];
                                     a[aIdx].url = e.target.value;
                                     next[globalIdx].audioPreviews = a;
                                     setLocalLocations(next);
                                   }} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder="URL"/>
                                   <button onClick={() => {
                                     const next = [...localLocations];
                                     next[globalIdx].audioPreviews = (next[globalIdx].audioPreviews || []).filter((_, i) => i !== aIdx);
                                     setLocalLocations(next);
                                   }} className="text-red-500/50 hover:text-red-500 px-2 text-lg">×</button>
                                 </div>
                               ))}
                            </div>
                          </div>

                          {/* Videos */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-white/60 font-bold uppercase tracking-widest">精選影片 (Videos)</span>
                              <button 
                                onClick={() => {
                                  const next = [...localLocations];
                                  next[globalIdx].videos = [...(next[globalIdx].videos || []), { title: '', url: '' }];
                                  setLocalLocations(next);
                                }}
                                className="text-[10px] text-white/40 hover:text-white px-2 py-1 bg-white/5 rounded"
                              >
                                + 新增
                              </button>
                            </div>
                            <div className="space-y-2">
                               {(loc.videos || []).map((vd, vIdx) => (
                                 <div key={vIdx} className="flex gap-2">
                                   <input type="text" value={vd.title} onChange={e => {
                                     const next = [...localLocations];
                                     const v = [...(next[globalIdx].videos || [])];
                                     v[vIdx].title = e.target.value;
                                     next[globalIdx].videos = v;
                                     setLocalLocations(next);
                                   }} className="w-1/3 bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder="標題"/>
                                   <input type="text" value={vd.url} onChange={e => {
                                     const next = [...localLocations];
                                     const v = [...(next[globalIdx].videos || [])];
                                     v[vIdx].url = e.target.value;
                                     next[globalIdx].videos = v;
                                     setLocalLocations(next);
                                   }} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder="URL"/>
                                   <button onClick={() => {
                                     const next = [...localLocations];
                                     next[globalIdx].videos = (next[globalIdx].videos || []).filter((_, i) => i !== vIdx);
                                     setLocalLocations(next);
                                   }} className="text-red-500/50 hover:text-red-500 px-2 text-lg">×</button>
                                 </div>
                               ))}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] text-white/30 uppercase mb-2">封面地景 URL</label>
                            <input type="text" value={loc.sceneImage || ''} onChange={e => {
                              const next = [...localLocations];
                              next[globalIdx].sceneImage = e.target.value;
                              setLocalLocations(next);
                            }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-[10px] font-mono" />
                          </div>
                          <div>
                            <label className="block text-[10px] text-white/30 uppercase mb-2">角色立繪 URL</label>
                            <input type="text" value={loc.character.image || ''} onChange={e => {
                              const next = [...localLocations];
                              next[globalIdx].character.image = e.target.value;
                              setLocalLocations(next);
                            }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-[10px] font-mono" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div className="bg-black/30 p-6 rounded-2xl border border-white/5">
                           <h4 className="text-[10px] text-accent font-bold uppercase tracking-widest mb-4">地圖座標設定</h4>
                           <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-3">
                                <span className="block text-[9px] text-white/20 uppercase">Hit Area (% x,y,w,h)</span>
                                <div className="grid grid-cols-2 gap-2">
                                  {['x','y','w','h'].map(f => (
                                    <input key={f} type="number" value={(loc.hitArea as any)[f]} onChange={e => {
                                      const next = [...localLocations];
                                      (next[globalIdx].hitArea as any)[f] = Number(e.target.value);
                                      setLocalLocations(next);
                                    }} className="bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder={f} />
                                  ))}
                                </div>
                              </div>
                              <div className="space-y-3">
                                <span className="block text-[9px] text-white/20 uppercase">Char Pos (% x,y,width)</span>
                                <div className="grid grid-cols-2 gap-2">
                                  {['x','y','width'].map(f => (
                                    <input key={f} type="number" value={(loc.character as any)[f]} onChange={e => {
                                      const next = [...localLocations];
                                      (next[globalIdx].character as any)[f] = Number(e.target.value);
                                      setLocalLocations(next);
                                    }} className="bg-white/5 border border-white/10 rounded p-2 text-xs" placeholder={f} />
                                  ))}
                                </div>
                              </div>
                           </div>
                        </div>

                        <div className="flex items-center justify-between pt-4">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={loc.underConstruction} onChange={e => {
                              const next = [...localLocations];
                              next[globalIdx].underConstruction = e.target.checked;
                              setLocalLocations(next);
                            }} className="w-4 h-4 rounded border-white/10 bg-white/5 accent-accent" />
                            <span className="text-xs text-white/40 font-bold uppercase">施工中 (鎖定狀態)</span>
                          </label>
                          <button 
                            disabled={saving}
                            onClick={() => handleSaveLocation(loc)}
                            className="bg-accent px-6 py-2 rounded-xl text-black font-black text-xs uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2"
                          >
                            <Save size={14} /> {saving ? 'SAVING...' : 'SAVE DATA'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Archive Records Section */}
          <section>
            <div className="flex items-center justify-between mb-8 border-l-4 border-white pl-4">
              <div>
                <h2 className="text-2xl font-black uppercase italic tracking-widest text-white">舊音軌存放區</h2>
                <p className="text-white/40 text-[10px] uppercase font-bold tracking-widest">Old Audio Track Archive</p>
              </div>
              <button 
                onClick={addArchive}
                className="px-6 py-2 bg-white text-black font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform"
              >
                + 新增唱片
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {archiveItems.map((loc) => {
                const globalIdx = localLocations.findIndex(l => l.id === loc.id);
                return (
                  <div key={loc.id} className="glass p-6 rounded-3xl border border-white/5 relative group h-full flex flex-col">
                    <button 
                      onClick={() => setLocalLocations(localLocations.filter(l => l.id !== loc.id))}
                      className="absolute top-4 right-4 p-2 text-white/10 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <X size={16} />
                    </button>
                    
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-16 h-16 rounded-full bg-black border border-white/10 flex items-center justify-center overflow-hidden">
                        {loc.sceneImage ? (
                          <img src={getDirectImageUrl(loc.sceneImage)} className="w-full h-full object-cover opacity-60" />
                        ) : (
                          <Music className="w-6 h-6 text-white/10" />
                        )}
                      </div>
                      <div className="flex-1">
                        <input type="text" value={loc.name} onChange={e => {
                          const next = [...localLocations];
                          next[globalIdx].name = e.target.value;
                          setLocalLocations(next);
                        }} className="w-full bg-transparent border-b border-white/10 text-lg font-bold text-white outline-none mb-1" placeholder="唱片名稱" />
                        <input type="text" value={loc.nameEn || ''} onChange={e => {
                          const next = [...localLocations];
                          next[globalIdx].nameEn = e.target.value;
                          setLocalLocations(next);
                        }} className="w-full bg-transparent text-[10px] text-accent font-black uppercase tracking-widest outline-none" placeholder="副標題" />
                      </div>
                    </div>

                    <div className="space-y-4 flex-1">
                      <div>
                        <label className="block text-[9px] text-white/20 uppercase mb-1">封面圖片 URL</label>
                        <input type="text" value={loc.sceneImage || ''} onChange={e => {
                          const next = [...localLocations];
                          next[globalIdx].sceneImage = e.target.value;
                          setLocalLocations(next);
                        }} className="w-full bg-white/5 border border-white/10 rounded p-2 text-[9px] font-mono" />
                      </div>
                      <div>
                        <label className="block text-[9px] text-white/20 uppercase mb-1">內容標題 (字卡大字)</label>
                        <input type="text" value={loc.characterName} onChange={e => {
                          const next = [...localLocations];
                          next[globalIdx].characterName = e.target.value;
                          setLocalLocations(next);
                        }} className="w-full bg-white/5 border border-white/10 rounded p-2 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[9px] text-white/20 uppercase mb-1">回憶描述</label>
                        <textarea value={loc.description} onChange={e => {
                          const next = [...localLocations];
                          next[globalIdx].description = e.target.value;
                          setLocalLocations(next);
                        }} className="w-full bg-white/5 border border-white/10 rounded p-2 text-xs h-24 resize-none" />
                      </div>
                      
                      {/* Media for Archive */}
                      <div className="pt-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] text-accent font-bold uppercase tracking-widest">媒體內容 (Media)</span>
                          <button 
                            onClick={() => {
                              const next = [...localLocations];
                              next[globalIdx].playlists = [...(next[globalIdx].playlists || []), { label: '', url: '' }];
                              setLocalLocations(next);
                            }}
                            className="text-[8px] text-white/40 hover:text-white"
                          >
                            + 新增連結
                          </button>
                        </div>
                        <div className="space-y-2">
                           {(loc.playlists || []).map((pl, pIdx) => (
                             <div key={pIdx} className="flex gap-2">
                               <input type="text" value={pl.label} onChange={e => {
                                 const next = [...localLocations];
                                 const p = [...(next[globalIdx].playlists || [])];
                                 p[pIdx].label = e.target.value;
                                 next[globalIdx].playlists = p;
                                 setLocalLocations(next);
                               }} className="w-1/3 bg-white/5 border border-white/10 rounded p-2 text-[9px]" placeholder="標題"/>
                               <input type="text" value={pl.url} onChange={e => {
                                 const next = [...localLocations];
                                 const p = [...(next[globalIdx].playlists || [])];
                                 p[pIdx].url = e.target.value;
                                 next[globalIdx].playlists = p;
                                 setLocalLocations(next);
                               }} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-[9px]" placeholder="URL"/>
                               <button onClick={() => {
                                 const next = [...localLocations];
                                 next[globalIdx].playlists = (next[globalIdx].playlists || []).filter((_, i) => i !== pIdx);
                                 setLocalLocations(next);
                               }} className="text-red-500/50 hover:text-red-500">×</button>
                             </div>
                           ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/5 flex justify-between items-center">
                       <span className="text-[8px] text-white/20 uppercase font-bold tracking-widest italic">Archive System v1.0</span>
                       <button 
                        disabled={saving}
                        onClick={() => handleSaveLocation(loc)}
                        className="text-[10px] font-black uppercase tracking-widest text-accent hover:text-white transition-colors"
                      >
                        {saving ? 'SAVING...' : 'SAVE CHANGES'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {archiveItems.length === 0 && (
                <div className="col-span-full py-16 border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center gap-4 text-white/10">
                  <Music size={40} />
                  <p className="text-xs uppercase tracking-widest font-black italic">尚無唱片紀錄</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </>
    ) : (
      /* Timeline Management Section */
      <section className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="flex items-center justify-between border-l-4 border-purple-500 pl-4">
              <div>
                <h2 className="text-2xl font-black uppercase italic tracking-widest text-white">宇宙紀事 (Timeline)</h2>
                <p className="text-purple-400 text-[10px] uppercase font-bold tracking-widest">Branching Universe Narrative</p>
              </div>
              <div className="flex gap-4">
                {timelineEvents.length > 0 && (
                  <button 
                    onClick={handleSaveAllTimeline}
                    disabled={saving}
                    className="px-6 py-2 border border-purple-500/30 text-purple-400 font-bold text-xs tracking-widest uppercase rounded-full hover:bg-purple-500/10 transition-all"
                  >
                    全部儲存
                  </button>
                )}
                <button 
                  onClick={addTimelineEvent}
                  className="px-6 py-2 bg-purple-500 text-white font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform"
                >
                  + 新增時間點
                </button>
              </div>
            </div>

            {/* Main Lines Track Manager */}
            <div className="glass p-6 rounded-3xl border border-white/5 space-y-6">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#7af0ff]">主線路徑設定 (Timeline Tracks)</h3>
                  <p className="text-[10px] text-white/40">管理多條可重疊的敘事主軌道，主軌道可設置代表色</p>
                </div>
                <button 
                  onClick={addMainLine}
                  className="px-4 py-1.5 bg-[#7af0ff] text-black font-black text-[10px] uppercase tracking-wider rounded-lg hover:scale-105 transition-transform"
                >
                  + 新增主線軌
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {mainLines.map((line, lIdx) => (
                  <div key={line.id} className="bg-white/5 p-4 rounded-xl border border-white/5 space-y-3 relative">
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <label className="block text-[8px] text-white/40 uppercase mb-1 font-bold">主軌名稱</label>
                        <input 
                          type="text" 
                          value={line.name} 
                          onChange={e => {
                            const next = [...mainLines];
                            next[lIdx].name = e.target.value;
                            setMainLines(next);
                          }} 
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white" 
                        />
                      </div>
                      <div className="w-16">
                        <label className="block text-[8px] text-white/40 uppercase mb-1 font-bold">代表色</label>
                        <input 
                          type="color" 
                          value={line.color?.startsWith('#') ? line.color : `#${line.color}`}
                          onChange={e => {
                            const next = [...mainLines];
                            next[lIdx].color = e.target.value;
                            setMainLines(next);
                          }} 
                          className="w-full h-8 bg-transparent border-none rounded cursor-pointer p-0 block" 
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[8px] text-white/40">排序</span>
                        <input 
                          type="number" 
                          value={line.order} 
                          onChange={e => {
                            const next = [...mainLines];
                            next[lIdx].order = Number(e.target.value);
                            setMainLines(next);
                          }} 
                          className="w-12 bg-black/40 border border-white/10 rounded px-1 py-0.5 text-xs text-white" 
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        {line.id !== 'main' && (
                          <button 
                            onClick={() => handleDeleteMainLine(line.id, line.name)}
                            className={`px-2 py-1 rounded text-[9px] font-bold uppercase tracking-widest transition-all ${
                              deletingLineId === line.id 
                                ? 'bg-red-600 text-white animate-pulse' 
                                : 'bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white'
                            }`}
                          >
                            {deletingLineId === line.id ? '再按確認' : '刪除'}
                          </button>
                        )}
                        <button 
                          disabled={saving}
                          onClick={() => handleSaveMainLine(line)}
                          className="px-2 py-1 bg-purple-500/30 border border-purple-500/20 text-purple-300 hover:bg-purple-500 hover:text-white text-[9px] font-bold rounded transition-colors"
                        >
                          儲存
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              {timelineEvents.map((event, idx) => (
                <div key={event.id} className="glass p-8 rounded-3xl border border-white/5 relative group/card">
                   <div className="absolute top-6 right-6 z-50">
                     <button 
                        disabled={saving}
                        onClick={() => handleDeleteTimelineEvent(event.id, event.title)}
                        className={`p-3 rounded-xl transition-all shadow-xl flex items-center gap-2 font-black text-xs uppercase tracking-widest ${
                          deletingId === event.id 
                            ? 'bg-red-600 text-white animate-pulse' 
                            : 'bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white'
                        }`}
                        title={deletingId === event.id ? "再按一次確認刪除" : "刪除此時間點"}
                      >
                        {deletingId === event.id ? '再按一次確認' : <Trash2 size={22} />}
                      </button>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8">
                       <div className="space-y-4">
                          <div className="flex gap-4">
                             <div className="w-24">
                                <label className="block text-[10px] text-white/30 uppercase mb-2">年份</label>
                                <input type="text" value={event.year} onChange={e => {
                                  const next = [...timelineEvents];
                                  next[idx].year = e.target.value;
                                  setTimelineEvents(next);
                                }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-mono" />
                             </div>
                             <div className="flex-1">
                                <label className="block text-[10px] text-white/30 uppercase mb-2">事件標題</label>
                                <input type="text" value={event.title} onChange={e => {
                                  const next = [...timelineEvents];
                                  next[idx].title = e.target.value;
                                  setTimelineEvents(next);
                                }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs" />
                             </div>
                          </div>

                          <div>
                             <label className="block text-[10px] text-white/30 uppercase mb-2">類型與關聯</label>
                             <div className="flex gap-4">
                               <select 
                                 value={event.type} 
                                 onChange={e => {
                                   const next = [...timelineEvents];
                                   next[idx].type = e.target.value as 'main' | 'branch';
                                   setTimelineEvents(next);
                                 }}
                                 className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 text-xs"
                               >
                                 <option value="main">主線路徑 (Main)</option>
                                 <option value="branch">故事分支 (Branch)</option>
                               </select>
                               {event.type === 'branch' && (
                                 <select 
                                   value={event.parentId || ''} 
                                   onChange={e => {
                                     const next = [...timelineEvents];
                                     next[idx].parentId = e.target.value;
                                     setTimelineEvents(next);
                                   }}
                                   className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 text-xs text-purple-400"
                                 >
                                   <option value="">選擇父級事件...</option>
                                   {timelineEvents.filter(e => e.type === 'main' && e.id !== event.id).map(me => (
                                     <option key={me.id} value={me.id}>{me.year} - {me.title}</option>
                                   ))}
                                 </select>
                               )}

                           {event.type === 'main' && (
                             <div className="mt-4">
                               <label className="block text-[10px] text-white/30 uppercase mb-2 font-bold tracking-wider">所屬主軌道 (可選擇多條主線路徑以支持重疊)</label>
                               <div className="flex flex-wrap gap-2">
                                 {mainLines.map(line => {
                                   const hasTrack = (event.tracks || []).includes(line.id) || (line.id === 'main' && (!event.tracks || event.tracks.length === 0));
                                   return (
                                     <button
                                       key={line.id}
                                       type="button"
                                       onClick={() => {
                                         const next = [...timelineEvents];
                                         const currentTracks = next[idx].tracks || [];
                                         let newTracks: string[];
                                         if (hasTrack) {
                                           newTracks = currentTracks.filter(tid => tid !== line.id);
                                           if (newTracks.length === 0) newTracks = [line.id];
                                         } else {
                                           newTracks = [...currentTracks, line.id];
                                         }
                                         next[idx].tracks = newTracks;
                                         setTimelineEvents(next);
                                       }}
                                       className="px-3 py-1.5 rounded-xl border text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer text-left focus:outline-none"
                                       style={{
                                         borderColor: hasTrack ? line.color : 'rgba(255,255,255,0.1)',
                                         backgroundColor: hasTrack ? `${line.color}15` : 'transparent',
                                         color: hasTrack ? line.color : 'rgba(255,255,255,0.4)'
                                       }}
                                     >
                                       <span className="w-2 h-2 rounded-full" style={{ backgroundColor: line.color }} />
                                       {line.name}
                                     </button>
                                   );
                                 })}
                               </div>
                             </div>
                           )}
                             </div>
                          </div>

                          <div>
                             <label className="block text-[10px] text-white/30 uppercase mb-2">故事描述 (劇情內容)</label>
                             <textarea value={event.description} onChange={e => {
                               const next = [...timelineEvents];
                               next[idx].description = e.target.value;
                               setTimelineEvents(next);
                             }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs h-24 resize-none" />
                          </div>

                          <div>
                             <label className="block text-[10px] text-white/30 uppercase mb-2">分支標籤 (僅分支)</label>
                             <input type="text" value={event.label || ''} onChange={e => {
                               const next = [...timelineEvents];
                               next[idx].label = e.target.value;
                               setTimelineEvents(next);
                             }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs" placeholder="e.g. 虛空線" />
                          </div>
                       </div>

                       <div className="space-y-4">
                          <div>
                             <label className="block text-[10px] text-white/30 uppercase mb-2">背景圖片 URL</label>
                             <input type="text" value={event.image || ''} onChange={e => {
                               const next = [...timelineEvents];
                               next[idx].image = e.target.value;
                               setTimelineEvents(next);
                             }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-[10px] font-mono" />
                          </div>

                          <div className="space-y-4 pt-4 border-t border-white/5">
                             <div className="flex items-center justify-between">
                               <span className="text-[10px] text-accent font-bold uppercase tracking-widest">媒體連結 (Playlists/Videos)</span>
                               <button 
                                 onClick={() => {
                                   const next = [...timelineEvents];
                                   const m = [...(next[idx].media || [])];
                                   m.push({ title: '', url: '', type: 'playlist' });
                                   next[idx].media = m;
                                   setTimelineEvents(next);
                                 }}
                                 className="text-[9px] px-2 py-1 bg-white/5 rounded"
                               >
                                 + 新增
                               </button>
                             </div>
                             <div className="space-y-2">
                               {(event.media || []).map((m, mIdx) => (
                                 <div key={mIdx} className="flex gap-2">
                                   <input type="text" value={m.title} onChange={e => {
                                     const next = [...timelineEvents];
                                     const ml = [...(next[idx].media || [])];
                                     ml[mIdx].title = e.target.value;
                                     next[idx].media = ml;
                                     setTimelineEvents(next);
                                   }} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-[10px]" placeholder="標題"/>
                                   <input type="text" value={m.url} onChange={e => {
                                     const next = [...timelineEvents];
                                     const ml = [...(next[idx].media || [])];
                                     ml[mIdx].url = e.target.value;
                                     next[idx].media = ml;
                                     setTimelineEvents(next);
                                   }} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-[10px]" placeholder="URL"/>
                                   <button 
                                     onClick={() => {
                                       const next = [...timelineEvents];
                                       next[idx].media = (next[idx].media || []).filter((_, i) => i !== mIdx);
                                       setTimelineEvents(next);
                                     }} 
                                     className="text-red-500/50 hover:text-red-500 px-1"
                                     title="移除媒體連結"
                                   >
                                     <X size={16} />
                                   </button>
                                 </div>
                               ))}
                             </div>
                          </div>

                          <div className="flex justify-between items-center pt-4 border-t border-white/5">
                             <div className="flex items-center gap-2">
                               <label className="text-[9px] text-white/30">排序</label>
                               <input type="number" value={event.order} onChange={e => {
                                 const next = [...timelineEvents];
                                 next[idx].order = Number(e.target.value);
                                 setTimelineEvents(next);
                               }} className="w-16 bg-white/5 border border-white/10 rounded p-1 text-xs" />
                             </div>
                             <button 
                               onClick={() => handleSaveTimelineEvent(event)}
                               disabled={saving}
                               className="px-6 py-2 bg-purple-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:scale-105 transition-all"
                             >
                               {saving ? 'Saving...' : '儲存事件'}
                             </button>
                          </div>
                       </div>
                    </div>
                </div>
              ))}
              
              {timelineEvents.length === 0 && (
                <div className="py-20 border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center gap-6">
                  <History className="w-12 h-12 text-white/5" />
                  <p className="text-white/20 text-xs italic uppercase tracking-[0.3em]">尚未建立任何敘事事件</p>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default Admin;
