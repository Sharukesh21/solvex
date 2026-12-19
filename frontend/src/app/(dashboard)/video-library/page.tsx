'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, VideoItem } from '@/api/features';
import { api } from '@/api/client';
import { PlayCircle, Plus, Upload, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const CLASS_LEVELS = [6, 7, 8, 9, 10, 11, 12];

export default function VideoLibraryPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';

  const [classLevel, setClassLevel] = useState(12);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [loading, setLoading] = useState(true);

  // Teacher upload modal
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    chapter_id: '', chapter_title: '', video_title: '',
    youtube_id: '', duration_seconds: '', language: 'en', class_level: classLevel,
  });
  const [uploading, setUploading] = useState(false);

  const loadVideos = async () => {
    try {
      setLoading(true);
      setSelectedVideo(null);
      const res = await featuresApi.getVideos(classLevel, 'en');
      setVideos(res);
      if (res.length > 0) setSelectedVideo(res[0]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadVideos());
    return () => cancelAnimationFrame(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classLevel]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const payload = {
        ...uploadForm,
        duration_seconds: parseInt(uploadForm.duration_seconds || '0', 10),
        class_level: parseInt(String(uploadForm.class_level), 10),
      };
      // POST to /videos (teacher-only endpoint)
      const res = await api.post<VideoItem>('/videos', payload);
      setVideos(prev => [res, ...prev]);
      setShowUpload(false);
      setUploadForm({ chapter_id: '', chapter_title: '', video_title: '', youtube_id: '', duration_seconds: '', language: 'en', class_level: classLevel });
    } catch (err) {
      console.error(err);
      alert('Failed to upload video. Check the YouTube ID and try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
            Tamil Nadu State Board Physics
          </span>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] mt-2">Bilingual Video Explanations</h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)]">Conceptual physics animated lectures & derivation walkthroughs — Class 6–12</p>
        </div>
        {isTeacher && (
          <button
            onClick={() => setShowUpload(true)}
            className="clay-btn flex items-center gap-2 text-xs px-4 py-2"
          >
            <Upload className="w-4 h-4" /> Add Video
          </button>
        )}
      </div>

      {/* Class Selector */}
      <div className="flex flex-wrap gap-2">
        {CLASS_LEVELS.map(cls => (
          <button
            key={cls}
            onClick={() => setClassLevel(cls)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
              classLevel === cls
                ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] clay-shadow-sm'
                : 'clay-cushion text-[var(--dp-color-ink-secondary)] hover:text-[var(--dp-color-ink)]'
            }`}
          >
            Class {cls}
          </button>
        ))}
      </div>

      {/* Teacher Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <form onSubmit={handleUpload} className="bg-[var(--dp-color-surface)] rounded-[28px] p-6 shadow-2xl w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--dp-color-ink)]">Add Video to Library</h3>
              <button type="button" onClick={() => setShowUpload(false)}><X className="w-4 h-4" /></button>
            </div>
            {[
              { label: 'YouTube Video ID', key: 'youtube_id', placeholder: 'e.g. dQw4w9WgXcQ' },
              { label: 'Video Title', key: 'video_title', placeholder: 'e.g. Electrostatics One Shot' },
              { label: 'Chapter ID', key: 'chapter_id', placeholder: 'e.g. electrostatics' },
              { label: 'Chapter Title', key: 'chapter_title', placeholder: 'e.g. Electrostatics' },
              { label: 'Duration (seconds)', key: 'duration_seconds', placeholder: 'e.g. 1800' },
            ].map(f => (
              <input key={f.key} type="text" placeholder={`${f.label} — ${f.placeholder}`}
                value={String(uploadForm[f.key as keyof typeof uploadForm] ?? '')}
                onChange={e => setUploadForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
                required={f.key !== 'duration_seconds'}
              />
            ))}
            <div className="grid grid-cols-2 gap-2">
              <select value={uploadForm.class_level} onChange={e => setUploadForm(prev => ({ ...prev, class_level: parseInt(e.target.value) }))}
                className="px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none">
                {CLASS_LEVELS.map(c => <option key={c} value={c}>Class {c}</option>)}
              </select>
              <select value={uploadForm.language} onChange={e => setUploadForm(prev => ({ ...prev, language: e.target.value }))}
                className="px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none">
                <option value="en">English</option>
                <option value="ta">Tamil</option>
                <option value="bi">Bilingual</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowUpload(false)} className="px-4 py-1.5 text-xs font-bold text-[var(--dp-color-ink-secondary)]">Cancel</button>
              <button type="submit" disabled={uploading} className="clay-btn text-xs px-5 py-1.5">
                {uploading ? 'Saving...' : 'Save Video'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-12 gap-6">
        {/* Main Player */}
        <div className="col-span-8 space-y-4">
          {loading ? (
            <div className="aspect-video rounded-[36px] clay-cushion flex items-center justify-center text-xs text-[var(--dp-color-ink-secondary)]">Loading videos for Class {classLevel}...</div>
          ) : selectedVideo ? (
            <div className="rounded-[36px] overflow-hidden bg-black aspect-video clay-shadow">
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${selectedVideo.youtube_id}?autoplay=0`}
                title={selectedVideo.video_title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="aspect-video rounded-[36px] clay-cushion flex items-center justify-center text-xs text-[var(--dp-color-ink-secondary)]">Select a video to stream</div>
          )}

          {selectedVideo && (
            <div className="clay-cushion clay-shadow">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] uppercase">
                {selectedVideo.chapter_title}
              </span>
              <h2 className="text-base font-extrabold text-[var(--dp-color-ink)] mt-2">{selectedVideo.video_title}</h2>
              <div className="flex items-center gap-3 mt-3 text-[11px] text-[var(--dp-color-ink-secondary)] font-medium">
                <span>Class {selectedVideo.class_level}</span>
                <span>•</span>
                <span>Language: {selectedVideo.language === 'ta' ? 'Tamil' : selectedVideo.language === 'bi' ? 'Bilingual' : 'English'}</span>
                <span>•</span>
                <span>{Math.round(selectedVideo.duration_seconds / 60)} Mins</span>
              </div>
            </div>
          )}
        </div>

        {/* Playlist */}
        <div className="col-span-4 space-y-3">
          <h3 className="text-xs font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">Class {classLevel} — {videos.length} Videos</h3>
          <div className="space-y-2.5 overflow-y-auto max-h-[560px] pr-1">
            {!loading && videos.length === 0 && (
              <p className="text-xs text-[var(--dp-color-ink-secondary)] p-3 clay-cushion rounded-2xl">No videos yet for Class {classLevel}.{isTeacher ? ' Use "Add Video" to upload.' : ''}</p>
            )}
            {videos.map(v => {
              const isSelected = selectedVideo?.id === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedVideo(v)}
                  className={`p-3.5 rounded-2xl cursor-pointer transition-all flex items-center gap-3 ${
                    isSelected
                      ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] clay-shadow-sm font-semibold'
                      : 'clay-cushion hover:bg-[var(--dp-color-surface-compare)]/30 text-[var(--dp-color-ink)]'
                  }`}
                >
                  <PlayCircle className="w-5 h-5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{v.video_title}</p>
                    <span className="text-[10px] opacity-75">{v.chapter_title}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

