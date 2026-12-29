import React, { useState, useEffect } from 'react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { getDirectImageUrl } from '../lib/imageUrl';
import { signInWithPopup, onAuthStateChanged, User, signOut } from 'firebase/auth';
import { doc, getDocFromServer, setDoc, collection, getDocsFromServer, deleteDoc, writeBatch } from 'firebase/firestore';
import { motion } from 'motion/react';
import { LOCATIONS, LocationData, TimelineEvent, MainLine, Singer, Album, DEFAULT_SINGERS, DEFAULT_ALBUMS } from '../constants';
import { Save, LogOut, ChevronLeft, Image as ImageIcon, Music, Type, ExternalLink, X, GitBranch, History, Trash2, Disc } from 'lucide-react';
import { getSpotifyEmbedUrl } from './SingerAlbums';
import { ImageUploadInput } from './ImageUploadInput';
import PendingReleases from './PendingReleases';
import { MAP_UPDATE } from '../content/mapUpdate';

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
  const [archiveCoverImage, setArchiveCoverImage] = useState('');
  const [coverLogoUrl, setCoverLogoUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState<{name: string, url: string}[]>([]);
  
  // Locations Data (shadowing constants for local editing)
  const [localLocations, setLocalLocations] = useState<LocationData[]>([]);

  // Timeline Data
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [mainLines, setMainLines] = useState<MainLine[]>([]);
  const [activeTab, setActiveTab] = useState<'locations' | 'timeline' | 'albums' | 'pending'>('locations');

  // Singers & Albums Data
  const [adminSingers, setAdminSingers] = useState<Singer[]>([]);
  const [adminAlbums, setAdminAlbums] = useState<Album[]>([]);
  const [fetchingSpotifyId, setFetchingSpotifyId] = useState<string | null>(null);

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

  // Editing is blocked until everything has loaded: saving half-loaded or
  // placeholder data would overwrite the real content.
  const [dataState, setDataState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [dataError, setDataError] = useState('');

  const fetchData = async () => {
    setDataState('loading');
    try {
      // Fetch Settings
      const settingsDoc = await getDocFromServer(doc(db, 'config', 'general'));
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        setCoverBg(data.coverBackgroundUrl || '');
        setMapBg(data.mapBackgroundUrl || '');
        setArchiveCoverImage(data.archiveCoverImage || '');
        setCoverLogoUrl(data.coverLogoUrl || '');
        setSocialLinks(data.socialLinks || []);
      }

      // Fetch Locations
      const locsSnap = await getDocsFromServer(collection(db, 'locations'));
      if (locsSnap.empty) {
        setLocalLocations(LOCATIONS.map(l => ({ ...l })));
      } else {
        const fetched = locsSnap.docs.map(d => d.data() as LocationData);
        const remoteIds = new Set(fetched.map(f => f.id));
        const missingFromRemote = LOCATIONS.filter(l => !remoteIds.has(l.id));
        setLocalLocations([...fetched, ...missingFromRemote]);
      }

      // Fetch Main Lines
      const linesSnap = await getDocsFromServer(collection(db, 'main_lines'));
      let fetchedLines: MainLine[] = [];
      if (!linesSnap.empty) {
        fetchedLines = linesSnap.docs.map(d => ({ ...d.data(), id: d.id } as MainLine));
      }
      if (fetchedLines.length === 0) {
        fetchedLines = [{ id: 'main', name: '預設主線', color: '#7af0ff', order: 0 }];
      }
      setMainLines(fetchedLines.sort((a, b) => a.order - b.order));

      // Fetch Timeline
      const timelineSnap = await getDocsFromServer(collection(db, 'timeline'));
      if (!timelineSnap.empty) {
        const fetched = timelineSnap.docs.map(d => ({ ...d.data(), id: d.id } as TimelineEvent));
        setTimelineEvents(fetched.sort((a, b) => a.order - b.order));
      }

      // Fetch Singers
      const singersSnap = await getDocsFromServer(collection(db, 'singers'));
      if (singersSnap.empty) {
        setAdminSingers(DEFAULT_SINGERS.map(s => ({ ...s })));
      } else {
        const fetched = singersSnap.docs.map(d => ({ ...d.data(), id: d.id } as Singer));
        setAdminSingers(fetched.sort((a, b) => a.order - b.order));
      }

      // Fetch Albums
      const albumsSnap = await getDocsFromServer(collection(db, 'albums'));
      if (albumsSnap.empty) {
        setAdminAlbums(DEFAULT_ALBUMS.map(a => ({ ...a })));
      } else {
        const fetched = albumsSnap.docs.map(d => ({ ...d.data(), id: d.id } as Album));
        setAdminAlbums(fetched.sort((a, b) => a.order - b.order));
      }
      setDataState('ready');
    } catch (e: any) {
      console.error(e);
      setDataError(e.code === 'resource-exhausted'
        ? '資料庫今天的免費讀取量用完了，大約台灣時間下午 4 點（夏令時間為 3 點）重置後就能使用。'
        : `原因：${e.message}`);
      setDataState('failed');
    }
  };

  const addSinger = () => {
    const newId = `singer-${Date.now()}`;
    const newSinger: Singer = {
      id: newId,
      name: "新歌手名稱",
      nameEn: "New Singer",
      avatarUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=400&auto=format&fit=crop",
      description: "描述這個歌手...",
      order: adminSingers.length > 0 ? Math.max(...adminSingers.map(s => s.order)) + 1 : 0
    };
    setAdminSingers([...adminSingers, newSinger]);
  };

  const handleSaveSinger = async (singer: Singer) => {
    if (!user) return;
    setSaving(true);
    try {
      const cleanData = JSON.parse(JSON.stringify(singer));
      await setDoc(doc(db, 'singers', singer.id), cleanData);
      setFeedback({ msg: `歌手「${singer.name}」已儲存！`, type: 'success' });
    } catch (e: any) {
      console.error('Singer save error:', e);
      setFeedback({ msg: `儲存失敗！${e.message}`, type: 'error' });
      handleFirestoreError(e, OperationType.WRITE, `singers/${singer.id}`);
    } finally {
      setSaving(false);
    }
  };

  const [deletingSingerId, setDeletingSingerId] = useState<string | null>(null);
  const handleDeleteSinger = async (id: string, name: string) => {
    if (!user) return;
    if (deletingSingerId !== id) {
      setDeletingSingerId(id);
      setTimeout(() => setDeletingSingerId(prev => prev === id ? null : prev), 3000);
      return;
    }
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'singers', id));
      setAdminSingers(prev => prev.filter(s => s.id !== id));
      setFeedback({ msg: `已移除歌手「${name}」`, type: 'success' });
      setDeletingSingerId(null);
    } catch (e: any) {
      console.error('Singer delete error:', e);
      setFeedback({ msg: `刪除失敗！${e.message}`, type: 'error' });
      handleFirestoreError(e, OperationType.DELETE, `singers/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const addAlbum = () => {
    const newId = `album-${Date.now()}`;
    const defaultSingerId = adminSingers.length > 0 ? adminSingers[0].id : '';
    const newAlbum: Album = {
      id: newId,
      singerId: defaultSingerId,
      title: "新專輯名稱",
      coverImage: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=400&auto=format&fit=crop",
      spotifyEmbedUrl: "",
      releaseDate: new Date().toISOString().split('T')[0],
      description: "說明此專輯的音樂背景...",
      order: adminAlbums.length > 0 ? Math.max(...adminAlbums.map(a => a.order)) + 1 : 0
    };
    setAdminAlbums([...adminAlbums, newAlbum]);
  };

  const handleSaveAlbum = async (album: Album) => {
    if (!user) return;
    setSaving(true);
    try {
      const formattedEmbedUrl = getSpotifyEmbedUrl(album.spotifyEmbedUrl);
      const cleanData = {
        ...JSON.parse(JSON.stringify(album)),
        spotifyEmbedUrl: formattedEmbedUrl
      };
      await setDoc(doc(db, 'albums', album.id), cleanData);
      
      setAdminAlbums(prev => prev.map(a => a.id === album.id ? cleanData : a));
      setFeedback({ msg: `專輯「${album.title}」已儲存！`, type: 'success' });
    } catch (e: any) {
      console.error('Album save error:', e);
      setFeedback({ msg: `儲存失敗！${e.message}`, type: 'error' });
      handleFirestoreError(e, OperationType.WRITE, `albums/${album.id}`);
    } finally {
      setSaving(false);
    }
  };

  const [deletingAlbumId, setDeletingAlbumId] = useState<string | null>(null);
  const handleDeleteAlbum = async (id: string, title: string) => {
    if (!user) return;
    if (deletingAlbumId !== id) {
      setDeletingAlbumId(id);
      setTimeout(() => setDeletingAlbumId(prev => prev === id ? null : prev), 3000);
      return;
    }
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'albums', id));
      setAdminAlbums(prev => prev.filter(a => a.id !== id));
      setFeedback({ msg: `已移除專輯「${title}」`, type: 'success' });
      setDeletingAlbumId(null);
    } catch (e: any) {
      console.error('Album delete error:', e);
      setFeedback({ msg: `刪除失敗！${e.message}`, type: 'error' });
      handleFirestoreError(e, OperationType.DELETE, `albums/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAllSingers = async () => {
    if (!user) return;
    setSaving(true);
    try {
       for (const singer of adminSingers) {
         const cleanData = JSON.parse(JSON.stringify(singer));
         await setDoc(doc(db, 'singers', singer.id), cleanData);
       }
       setFeedback({ msg: '所有歌手資料已成功儲存至雲端資料庫！', type: 'success' });
    } catch (e: any) {
       console.error('Save all singers error:', e);
       setFeedback({ msg: `批次儲存失敗！${e.message}`, type: 'error' });
    } finally {
       setSaving(false);
    }
  };

  const handleImportDefaultSingers = () => {
    setAdminSingers(DEFAULT_SINGERS.map(s => ({ ...s })));
    setFeedback({ msg: '已將 13 位音樂島預設歌手載入至表單！請點擊下方「儲存所有歌手」以同步至雲端資料庫。', type: 'success' });
  };

  const fetchSpotifyMetadata = async (albumId: string, spotifyUrl: string) => {
    if (!spotifyUrl) {
      setFeedback({ msg: '請先輸入 Spotify 專輯連結！', type: 'error' });
      return;
    }
    setFetchingSpotifyId(albumId);
    let url = spotifyUrl.trim();
    if (url.includes('spotify.com/embed/')) {
      url = url.replace('spotify.com/embed/', 'spotify.com/');
    }
    if (url.includes('?')) {
      url = url.split('?')[0];
    }
    try {
      const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
      if (res.ok) {
        const data = await res.json();
        const next = [...adminAlbums];
        const idx = next.findIndex(a => a.id === albumId);
        if (idx !== -1) {
          if (data.thumbnail_url) {
            next[idx].coverImage = data.thumbnail_url;
          }
          if (data.title && (!next[idx].title || next[idx].title === '新專輯名稱' || next[idx].title === '新專輯')) {
            next[idx].title = data.title;
          }
          setAdminAlbums(next);
          setFeedback({ msg: '成功從 Spotify 自動抓取封面與資訊！', type: 'success' });
        }
      } else {
        setFeedback({ msg: '無法獲取此 Spotify 連結的資訊，請檢查網址是否正確。', type: 'error' });
      }
    } catch (e: any) {
      console.error('Fetch spotify oembed error:', e);
      setFeedback({ msg: `抓取失敗：${e.message || '網路錯誤'}`, type: 'error' });
    } finally {
      setFetchingSpotifyId(null);
    }
  };

  const handleSaveAllAlbums = async () => {
    if (!user) return;
    setSaving(true);
    try {
      for (const album of adminAlbums) {
        const formattedEmbedUrl = getSpotifyEmbedUrl(album.spotifyEmbedUrl);
        const cleanData = {
          ...JSON.parse(JSON.stringify(album)),
          spotifyEmbedUrl: formattedEmbedUrl
        };
        await setDoc(doc(db, 'albums', album.id), cleanData);
      }
      // Sync local state URLs
      const updatedAlbums = adminAlbums.map(album => ({
        ...album,
        spotifyEmbedUrl: getSpotifyEmbedUrl(album.spotifyEmbedUrl)
      }));
      setAdminAlbums(updatedAlbums);
      setFeedback({ msg: '所有專輯資料已成功儲存至雲端資料庫！', type: 'success' });
    } catch (e: any) {
      console.error('Save all albums error:', e);
      setFeedback({ msg: `批次儲存失敗！${e.message}`, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const [loginError, setLoginError] = useState('');
  const handleLogin = async () => {
    setLoginError('');
    // Always show the account picker, so a wrong account can be switched.
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e: any) {
      console.error(e);
      const reasons: Record<string, string> = {
        'auth/unauthorized-domain': `這個網址（${window.location.hostname}）還沒加入 Firebase 的授權網域，請到 Firebase 後台 → Authentication → 設定 → 授權網域新增。`,
        'auth/popup-blocked': '瀏覽器擋住了登入視窗，請允許這個網站的彈出式視窗後再試一次。',
        'auth/popup-closed-by-user': '登入視窗被關閉了，請再試一次。',
        'auth/cancelled-popup-request': '',
        'auth/network-request-failed': '網路連線失敗，請稍後再試。',
      };
      setLoginError(reasons[e.code] ?? `登入失敗：${e.code || e.message}`);
    }
  };

  const handleSaveSettings = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'general'), { 
        coverBackgroundUrl: coverBg,
        mapBackgroundUrl: mapBg,
        archiveCoverImage: archiveCoverImage,
        coverLogoUrl: coverLogoUrl,
        socialLinks: socialLinks.filter(l => l.name && l.url) // Clean empty ones
      });
      setFeedback({ msg: '全域設定與封面已儲存成功！', type: 'success' });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'config/general');
    } finally {
      setSaving(false);
    }
  };

  // Only touches the listed fields, and all of them succeed or fail together.
  const applyMapUpdate = async () => {
    setSaving(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'config', 'general'), MAP_UPDATE.config);
      for (const [id, fields] of Object.entries(MAP_UPDATE.locations)) batch.update(doc(db, 'locations', id), fields);
      await batch.commit();
      setFeedback({ msg: '地圖更新已套用', type: 'success' });
      await fetchData();
    } catch (e: any) {
      console.error(e);
      setFeedback({ msg: `套用失敗：${e.message}`, type: 'error' });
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
          {user && <p className="mt-4 text-sm text-orange-300">目前登入的是 {user.email}，這個帳號沒有管理權限，請換一個帳號。</p>}
          {loginError && <p role="alert" className="mt-4 text-sm text-red-400 leading-relaxed">{loginError}</p>}
          <button onClick={onClose} className="mt-4 text-white/40 text-xs underline">返回地圖</button>
        </div>
      </div>
    );
  }

  if (dataState !== 'ready') {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl p-6">
        <div className="max-w-md w-full glass p-8 rounded-2xl text-center text-white">
          {dataState === 'loading' ? <p className="font-bold">讀取後台資料中…</p> : (
            <>
              <h2 className="text-xl font-bold mb-4">暫時讀不到後台資料</h2>
              <p className="text-sm text-white/70 leading-relaxed">{dataError}</p>
              <p className="text-sm text-white/70 leading-relaxed mt-2">為了避免蓋掉正式資料，先暫停編輯。</p>
              <button onClick={fetchData} className="mt-6 w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-white/90 transition-colors">重新讀取</button>
            </>
          )}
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

        <p className="-mt-6 mb-8 text-xs text-white/50 leading-relaxed">
          儲存或發布後，網站會在每天 04:20、10:20、16:20、22:20 左右更新。急著上線可以到{' '}
          <a href="https://github.com/dobe2589/freesoul-music/actions/workflows/export-site-data.yml" target="_blank" rel="noopener noreferrer" className="text-amber-300 underline underline-offset-2">GitHub</a>
          {' '}按「Run workflow」。
        </p>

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
          <button 
            onClick={() => setActiveTab('albums')}
            className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all border ${
              activeTab === 'albums' ? 'bg-cyan-400 text-black border-cyan-400' : 'bg-white/5 text-white/40 border-white/5 hover:bg-white/10'
            }`}
          >
            歌手與專輯管理
          </button>
          <button 
            onClick={() => setActiveTab('pending')}
            className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all border ${
              activeTab === 'pending' ? 'bg-amber-400 text-black border-amber-400' : 'bg-white/5 text-white/40 border-white/5 hover:bg-white/10'
            }`}
          >
            待審作品
          </button>
        </div>

        {activeTab === 'locations' ? (
          <>
            {mapBg !== MAP_UPDATE.config.mapBackgroundUrl && (
              <section className="mb-8 p-6 rounded-2xl border border-accent/40 bg-accent/10">
                <h2 className="font-bold mb-2">電子江湖地圖更新</h2>
                <p className="text-sm text-white/70 leading-relaxed mb-4">
                  換上新地圖、開放電子江湖，並把守護者換成機械觀音與錯誤眼球。影片和播放清單不會變動，但會蓋掉這一頁尚未儲存的修改。
                </p>
                <button onClick={applyMapUpdate} disabled={saving} className="px-5 py-3 bg-accent text-black text-sm font-bold rounded-lg disabled:opacity-50">
                  {saving ? '套用中…' : '套用電子江湖地圖更新'}
                </button>
              </section>
            )}
            {/* General Settings */}
        <section className="mb-16">
          <div className="glass p-6 rounded-2xl space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <ImageUploadInput
                label="首頁封面背景大圖"
                recommendedSize="建議 1920x1080px (橫幅背景圖)"
                value={coverBg}
                onChange={setCoverBg}
                maxDimension={1600}
                placeholder="點擊或拖曳上傳封面背景圖片..."
              />
              <ImageUploadInput
                label="地圖背景星空底圖"
                recommendedSize="建議 2560x1440px (高解析度星空底圖)"
                value={mapBg}
                onChange={setMapBg}
                maxDimension={1920}
                placeholder="點擊或拖曳上傳地圖背景圖片..."
              />
              <ImageUploadInput
                label="舊音軌存放區 · 主視覺封面建築物"
                recommendedSize="建議 1200x800px 或去背 PNG 建築立繪"
                value={archiveCoverImage}
                onChange={setArchiveCoverImage}
                maxDimension={1400}
                placeholder="點擊或拖曳上傳舊音軌存放區主視覺封面建築..."
              />
              <ImageUploadInput
                label="首頁右上角 FreeSoul LOGO 標誌"
                recommendedSize="建議透明 PNG 橫幅或徽章圖標"
                value={coverLogoUrl}
                onChange={setCoverLogoUrl}
                maxDimension={800}
                placeholder="點擊或拖曳上傳右上角品牌 LOGO..."
              />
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

                        <div className="pt-2 border-t border-white/5">
                          <div className="mb-3">
                            <span className="text-[10px] uppercase tracking-widest text-accent font-bold">島嶼與角色視覺圖片</span>
                            <p className="text-[10px] text-white/40">可分別自訂首頁 Cover 底部斜條角色卡片、大地圖浮動角色以及島嶼背景地貌。</p>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <ImageUploadInput
                              label="1. 封面角色卡片圖 (首頁 Cover)"
                              recommendedSize="展示於首頁進場底部斜條 (900x1200px)"
                              value={loc.coverImage || ''}
                              onChange={val => {
                                const next = [...localLocations];
                                next[globalIdx].coverImage = val;
                                // If character.image is still empty, initialize it too
                                if (!next[globalIdx].character.image) {
                                  next[globalIdx].character.image = val;
                                }
                                setLocalLocations(next);
                              }}
                              maxDimension={1200}
                              placeholder="點擊或拖曳上傳首頁封面角色大圖..."
                            />
                            <ImageUploadInput
                              label="2. 地圖角色立繪 (大地圖浮動)"
                              recommendedSize="建議去背透明 PNG (600x800px)"
                              value={loc.character.image || ''}
                              onChange={val => {
                                const next = [...localLocations];
                                next[globalIdx].character.image = val;
                                setLocalLocations(next);
                              }}
                              maxDimension={900}
                              placeholder="上傳地圖浮動角色立繪..."
                            />
                            <ImageUploadInput
                              label="3. 島嶼封面地景 (彈窗背景)"
                              recommendedSize="建議 800x600px 景觀圖片"
                              value={loc.sceneImage || ''}
                              onChange={val => {
                                const next = [...localLocations];
                                next[globalIdx].sceneImage = val;
                                setLocalLocations(next);
                              }}
                              maxDimension={900}
                              placeholder="上傳島嶼地貌地景圖片..."
                            />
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

            {/* Archive Section Main Building Visual Cover */}
            <div className="glass p-6 rounded-3xl border border-white/10 mb-8 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <Disc className="text-accent" size={18} />
                    舊音軌存放區 · 主視覺封面建築物立繪
                  </h3>
                  <p className="text-[11px] text-white/50 mt-1">
                    展示於使用者向下滾動進入「舊音軌存放區」時，標題正上方浮空漂浮的奇幻建築物主視覺圖片。
                  </p>
                </div>
                <button
                  disabled={saving}
                  onClick={handleSaveSettings}
                  className="px-5 py-2.5 bg-white text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-accent transition-all flex items-center gap-2 shrink-0 cursor-pointer shadow-lg"
                >
                  <Save size={13} /> {saving ? 'SAVING...' : '儲存舊音軌主封面'}
                </button>
              </div>

              <ImageUploadInput
                label="舊音軌主視覺封面 / 建築物立繪"
                recommendedSize="建議 1200x800px 或去背透明 PNG 奇幻建築主圖"
                value={archiveCoverImage}
                onChange={setArchiveCoverImage}
                maxDimension={1600}
                placeholder="點擊或拖曳上傳舊音軌存放區主視覺封面建築..."
              />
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
                      <ImageUploadInput
                        label="唱片封面圖片"
                        recommendedSize="建議 600x600px 正方形"
                        value={loc.sceneImage || ''}
                        onChange={val => {
                          const next = [...localLocations];
                          next[globalIdx].sceneImage = val;
                          setLocalLocations(next);
                        }}
                        maxDimension={700}
                        placeholder="上傳唱片封面圖片..."
                      />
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
    ) : activeTab === 'timeline' ? (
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
                          <ImageUploadInput
                            label="背景圖片 / 劇照"
                            recommendedSize="建議 800x450px (16:9)"
                            value={event.image || ''}
                            onChange={val => {
                              const next = [...timelineEvents];
                              next[idx].image = val;
                              setTimelineEvents(next);
                            }}
                            maxDimension={900}
                            placeholder="上傳紀事背景圖片..."
                          />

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
        ) : null}

        {activeTab === 'pending' && (
          <PendingReleases
            singers={adminSingers}
            albums={adminAlbums}
            locations={localLocations}
            onAlbumAdded={album => setAdminAlbums(prev => [...prev, album])}
            events={timelineEvents}
            onVideoAdded={({ locationId, eventId, title, url }) => {
              if (locationId) setLocalLocations(prev => prev.map(l => l.id === locationId ? { ...l, videos: [...(l.videos || []), { title, url }] } : l));
              if (eventId) setTimelineEvents(prev => prev.map(ev => ev.id === eventId ? { ...ev, media: [...(ev.media || []), { type: 'video', title, url }] } : ev));
            }}
          />
        )}

        {activeTab === 'albums' && (
          <section className="space-y-16 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Singers Administration */}
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-cyan-400 pl-4">
                <div>
                  <h2 className="text-2xl font-black uppercase italic tracking-widest text-white">歌手管理 (Singers)</h2>
                  <p className="text-cyan-400 text-[10px] uppercase font-bold tracking-widest">Artist Profiles</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button 
                    onClick={handleImportDefaultSingers}
                    className="px-5 py-2 border border-cyan-400/50 hover:border-cyan-400 text-cyan-300 hover:text-cyan-200 font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform cursor-pointer"
                  >
                    匯入 13 位預設歌手
                  </button>
                  <button 
                    onClick={handleSaveAllSingers}
                    disabled={saving}
                    className="px-6 py-2 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                  >
                    {saving ? '儲存中...' : '儲存所有歌手'}
                  </button>
                  <button 
                    onClick={addSinger}
                    className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform cursor-pointer"
                  >
                    + 新增歌手
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {adminSingers.map((singer, idx) => (
                  <div key={singer.id} className="glass p-6 rounded-3xl border border-white/5 relative group">
                    <button 
                      onClick={() => handleDeleteSinger(singer.id, singer.name)}
                      className="absolute top-4 right-4 p-2 text-white/20 hover:text-red-500 transition-colors cursor-pointer"
                      title="刪除歌手"
                    >
                      <Trash2 size={16} />
                    </button>

                    {deletingSingerId === singer.id && (
                      <div className="absolute inset-0 bg-black/95 rounded-3xl flex items-center justify-center z-10 p-4">
                        <div className="text-center">
                          <p className="text-red-400 font-bold text-xs mb-3">確定要從音樂宇宙移除這名歌手嗎？</p>
                          <div className="flex justify-center gap-3">
                            <button onClick={() => handleDeleteSinger(singer.id, singer.name)} className="px-4 py-1.5 bg-red-600 text-white rounded text-[10px] font-bold">確定刪除</button>
                            <button onClick={() => setDeletingSingerId(null)} className="px-4 py-1.5 bg-white/10 text-white rounded text-[10px] font-bold">取消</button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">歌手名稱</label>
                          <input type="text" value={singer.name} onChange={e => {
                            const next = [...adminSingers];
                            next[idx].name = e.target.value;
                            setAdminSingers(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-sans" />
                        </div>

                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">英文名稱 / 藝名拼音</label>
                          <input type="text" value={singer.nameEn || ''} onChange={e => {
                            const next = [...adminSingers];
                            next[idx].nameEn = e.target.value;
                            setAdminSingers(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-sans" />
                        </div>

                        <ImageUploadInput
                          label="大頭貼 / 代表圖"
                          recommendedSize="建議 400x400px (正方形頭像)"
                          value={singer.avatarUrl || ''}
                          onChange={val => {
                            const next = [...adminSingers];
                            next[idx].avatarUrl = val;
                            setAdminSingers(next);
                          }}
                          maxDimension={600}
                          placeholder="點擊或拖曳上傳歌手大頭貼..."
                        />
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">歌手介紹</label>
                          <textarea value={singer.description || ''} onChange={e => {
                            const next = [...adminSingers];
                            next[idx].description = e.target.value;
                            setAdminSingers(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs h-24 resize-none font-sans" />
                        </div>

                        <div className="flex justify-between items-center pt-2">
                          <div className="flex items-center gap-2">
                            <label className="text-[10px] text-white/30">排序</label>
                            <input type="number" value={singer.order} onChange={e => {
                              const next = [...adminSingers];
                              next[idx].order = Number(e.target.value);
                              setAdminSingers(next);
                            }} className="w-16 bg-white/5 border border-white/10 rounded p-1 text-xs" />
                          </div>

                          <button 
                            onClick={() => handleSaveSinger(singer)}
                            disabled={saving}
                            className="px-6 py-2 bg-cyan-400 text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:scale-105 transition-all cursor-pointer"
                          >
                            {saving ? 'Saving...' : '儲存歌手'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {adminSingers.length === 0 && (
                  <div className="py-12 border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center gap-4 text-white/10">
                    <Music size={32} />
                    <p className="text-xs uppercase tracking-widest font-black italic">尚未建立任何歌手</p>
                  </div>
                )}
              </div>
            </div>

            {/* Albums Administration */}
            <div className="space-y-6 pt-8 border-t border-white/5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-purple-500 pl-4">
                <div>
                  <h2 className="text-2xl font-black uppercase italic tracking-widest text-white">專輯管理 (Albums)</h2>
                  <p className="text-purple-400 text-[10px] uppercase font-bold tracking-widest">Spotify Album Connections</p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={handleSaveAllAlbums}
                    disabled={saving}
                    className="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.3)]"
                  >
                    {saving ? '儲存中...' : '儲存所有專輯'}
                  </button>
                  <button 
                    onClick={addAlbum}
                    className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white font-black text-xs tracking-widest uppercase rounded-full hover:scale-105 transition-transform cursor-pointer"
                  >
                    + 新增專輯
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {adminAlbums.map((album, idx) => (
                  <div key={album.id} className="glass p-6 rounded-3xl border border-white/5 relative group">
                    <button 
                      onClick={() => handleDeleteAlbum(album.id, album.title)}
                      className="absolute top-4 right-4 p-2 text-white/20 hover:text-red-500 transition-colors cursor-pointer"
                      title="刪除專輯"
                    >
                      <Trash2 size={16} />
                    </button>

                    {deletingAlbumId === album.id && (
                      <div className="absolute inset-0 bg-black/95 rounded-3xl flex items-center justify-center z-10 p-4">
                        <div className="text-center">
                          <p className="text-red-400 font-bold text-xs mb-3">確定要從音樂宇宙移除這張專輯嗎？</p>
                          <div className="flex justify-center gap-3">
                            <button onClick={() => handleDeleteAlbum(album.id, album.title)} className="px-4 py-1.5 bg-red-600 text-white rounded text-[10px] font-bold">確定刪除</button>
                            <button onClick={() => setDeletingAlbumId(null)} className="px-4 py-1.5 bg-white/10 text-white rounded text-[10px] font-bold">取消</button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">專輯名稱</label>
                          <input type="text" value={album.title} onChange={e => {
                            const next = [...adminAlbums];
                            next[idx].title = e.target.value;
                            setAdminAlbums(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-sans" />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] text-white/30 uppercase mb-2">隸屬歌手</label>
                            <select 
                              value={album.singerId} 
                              onChange={e => {
                                const next = [...adminAlbums];
                                next[idx].singerId = e.target.value;
                                setAdminAlbums(next);
                              }} 
                              className="w-full bg-[#111122] text-white border border-white/10 rounded-lg p-2 text-xs outline-none"
                            >
                              <option value="">選擇歌手...</option>
                              {adminSingers.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] text-white/30 uppercase mb-2">發行日期 (YYYY-MM-DD)</label>
                            <input type="text" value={album.releaseDate || ''} onChange={e => {
                              const next = [...adminAlbums];
                              next[idx].releaseDate = e.target.value;
                              setAdminAlbums(next);
                            }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-mono" placeholder="e.g. 2026-07-05" />
                          </div>
                        </div>

                         <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">Spotify 專輯連結 / 嵌入碼</label>
                          <div className="flex gap-2">
                            <input type="text" value={album.spotifyEmbedUrl} onChange={e => {
                              const next = [...adminAlbums];
                              next[idx].spotifyEmbedUrl = e.target.value;
                              setAdminAlbums(next);
                            }} className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-mono text-cyan-300 outline-none focus:border-cyan-500/50" placeholder="e.g. https://open.spotify.com/album/2KHaq9Wfeq..." />
                            <button 
                              type="button"
                              onClick={() => fetchSpotifyMetadata(album.id, album.spotifyEmbedUrl)}
                              disabled={fetchingSpotifyId === album.id}
                              className="px-4 bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-500/30 text-cyan-300 rounded-lg text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all duration-300 cursor-pointer active:scale-95 disabled:opacity-50"
                            >
                              {fetchingSpotifyId === album.id ? '獲取中...' : '自動獲取'}
                            </button>
                          </div>
                          <p className="text-[8px] text-white/30 mt-1.5 flex items-center gap-1">
                            <span className="w-1 h-1 rounded-full bg-cyan-400 animate-pulse"></span>
                            輸入連結後點擊「自動獲取」可直接同步真實 Spotify 封面圖與專輯標題！
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <ImageUploadInput
                          label="專輯封面圖片"
                          recommendedSize="建議 500x500px (或使用上方 Spotify 自動獲取)"
                          value={album.coverImage || ''}
                          onChange={val => {
                            const next = [...adminAlbums];
                            next[idx].coverImage = val;
                            setAdminAlbums(next);
                          }}
                          maxDimension={700}
                          placeholder="點擊上傳或使用 Spotify 自動獲取..."
                        />

                        <div>
                          <label className="block text-[10px] text-white/30 uppercase mb-2">專輯描述 / 備註</label>
                          <textarea value={album.description || ''} onChange={e => {
                            const next = [...adminAlbums];
                            next[idx].description = e.target.value;
                            setAdminAlbums(next);
                          }} className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs h-16 resize-none font-sans" />
                        </div>

                        <div className="flex justify-between items-center pt-2">
                          <div className="flex items-center gap-2">
                            <label className="text-[10px] text-white/30">排序</label>
                            <input type="number" value={album.order} onChange={e => {
                              const next = [...adminAlbums];
                              next[idx].order = Number(e.target.value);
                              setAdminAlbums(next);
                            }} className="w-16 bg-white/5 border border-white/10 rounded p-1 text-xs" />
                          </div>

                          <button 
                            onClick={() => handleSaveAlbum(album)}
                            disabled={saving}
                            className="px-6 py-2 bg-purple-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:scale-105 transition-all cursor-pointer"
                          >
                            {saving ? 'Saving...' : '儲存專輯'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {adminAlbums.length === 0 && (
                  <div className="py-12 border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center gap-4 text-white/10">
                    <Disc size={32} />
                    <p className="text-xs uppercase tracking-widest font-black italic">尚未建立任何專輯</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default Admin;
