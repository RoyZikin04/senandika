import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchAllArtArticles,
  reviewArtArticle,
  deleteArtArticle,
  fetchAllPoems,
  updatePoemStatus,
  deletePoem,
  getCurrentUser,
} from '../services/api';
import {
  ART_STATUS,
  ART_STATUS_META,
  ROLE_LABELS,
  ROLE_BADGE_CLASSES,
  normalizeRole,
} from '../utils/permissions';
import {
  ShieldCheck,
  Palette,
  BookOpen,
  Clock,
  CheckCircle,
  AlertTriangle,
  Edit2,
  Trash2,
  Plus,
  Check,
  XCircle,
  MessageSquareWarning,
} from 'lucide-react';

export default function EditorPanel() {
  const [currentUser] = useState(getCurrentUser());
  const [activeTab, setActiveTab] = useState('articles');
  const [statusFilter, setStatusFilter] = useState(ART_STATUS.PENDING_REVIEW);
  const [articles, setArticles] = useState([]);
  const [poems, setPoems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [artData, poemData] = await Promise.all([
        fetchAllArtArticles(),
        fetchAllPoems(),
      ]);
      setArticles(Array.isArray(artData) ? artData : []);
      setPoems(Array.isArray(poemData) ? poemData : []);
    } catch (err) {
      console.error('Gagal memuat data kurasi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showFeedback = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleApproveArticle = async (article) => {
    try {
      await reviewArtArticle(article.id, ART_STATUS.PUBLISHED, '');
      await loadData();
      showFeedback(`Artikel "${article.title}" disetujui dan diterbitkan.`);
    } catch (err) {
      alert(err.message || 'Gagal menyetujui artikel.');
    }
  };

  const handleOpenReject = (article) => {
    setRejectingId(article.id);
    setReviewNote(article.review_note || '');
  };

  const handleSubmitReject = async (e, article) => {
    e.preventDefault();
    if (!reviewNote.trim()) {
      alert('Tuliskan catatan revisi agar penulis tahu bagian yang perlu diperbaiki.');
      return;
    }
    try {
      await reviewArtArticle(article.id, ART_STATUS.REJECTED, reviewNote.trim());
      setRejectingId(null);
      setReviewNote('');
      await loadData();
      showFeedback(`Catatan revisi dikirim ke penulis untuk "${article.title}".`);
    } catch (err) {
      alert(err.message || 'Gagal mengirim catatan revisi.');
    }
  };

  const handleDeleteArticle = async (article) => {
    if (!window.confirm(`Hapus artikel seni "${article.title}"?`)) return;
    try {
      await deleteArtArticle(article.id);
      await loadData();
      showFeedback(`Artikel "${article.title}" telah dihapus.`);
    } catch (err) {
      alert(err.message || 'Gagal menghapus artikel.');
    }
  };

  const handleTogglePoemStatus = async (poem) => {
    const nextStatus = poem.status === 'published' ? 'draft' : 'published';
    try {
      await updatePoemStatus(poem.id, nextStatus);
      await loadData();
      showFeedback(`Cerita "${poem.title}" diubah ke ${nextStatus === 'published' ? 'Terbit' : 'Draf'}.`);
    } catch (err) {
      alert(err.message || 'Gagal mengubah status cerita.');
    }
  };

  const handleDeletePoem = async (poem) => {
    if (!window.confirm(`Hapus cerita "${poem.title}"?`)) return;
    try {
      await deletePoem(poem.id);
      await loadData();
      showFeedback(`Cerita "${poem.title}" telah dihapus.`);
    } catch (err) {
      alert(err.message || 'Gagal menghapus cerita.');
    }
  };

  const pendingCount = articles.filter((a) => a.status === ART_STATUS.PENDING_REVIEW).length;
  const publishedArtCount = articles.filter((a) => a.status === ART_STATUS.PUBLISHED).length;
  const rejectedArtCount = articles.filter((a) => a.status === ART_STATUS.REJECTED).length;

  const filteredArticles =
    statusFilter === 'all' ? articles : articles.filter((a) => a.status === statusFilter);

  const userRole = normalizeRole(currentUser?.role);

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-[#0A0A0A] py-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100">
                Panel Kurasi Editor
              </h1>
              <span
                className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border ${
                  ROLE_BADGE_CLASSES[userRole]
                }`}
              >
                {ROLE_LABELS[userRole]}
              </span>
            </div>
            <p className="text-stone-500 dark:text-stone-400 text-sm">
              Tinjau pengajuan Artikel Seni dari pengguna, berikan catatan revisi, dan moderasi Cerita publik.
            </p>
          </div>

          <Link
            to="/dashboard/art-articles/create"
            className="inline-flex items-center gap-2 bg-[#8B5E3C] hover:bg-[#704B30] dark:bg-[#C9A27C] dark:hover:bg-[#DEB887] text-white dark:text-[#1A1A1A] px-6 py-3 rounded-full font-bold text-xs uppercase tracking-widest transition-all shadow-md hover:shadow-lg"
          >
            <Plus className="h-4 w-4" />
            Tulis Artikel Seni
          </Link>
        </div>

        {feedback && (
          <div className="mb-8 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 px-5 py-3.5 rounded-2xl text-sm font-medium flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            {feedback}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-white dark:bg-[#1A1A1A] border border-stone-100 dark:border-stone-800 p-6 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-amber-600 dark:text-amber-400">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-2xl font-bold font-sans text-stone-900 dark:text-stone-100">
                {pendingCount}
              </span>
              <span className="text-xs text-stone-500 uppercase tracking-widest font-bold">
                Menunggu Review
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1A1A1A] border border-stone-100 dark:border-stone-800 p-6 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-2xl font-bold font-sans text-stone-900 dark:text-stone-100">
                {publishedArtCount}
              </span>
              <span className="text-xs text-stone-500 uppercase tracking-widest font-bold">
                Artikel Terbit
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1A1A1A] border border-stone-100 dark:border-stone-800 p-6 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-2xl font-bold font-sans text-stone-900 dark:text-stone-100">
                {rejectedArtCount}
              </span>
              <span className="text-xs text-stone-500 uppercase tracking-widest font-bold">
                Perlu Revisi
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1A1A1A] border border-stone-100 dark:border-stone-800 p-6 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="p-3 bg-stone-50 dark:bg-[#151515] rounded-xl text-[#8B5E3C] dark:text-[#C9A27C]">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-2xl font-bold font-sans text-stone-900 dark:text-stone-100">
                {poems.length}
              </span>
              <span className="text-xs text-stone-500 uppercase tracking-widest font-bold">
                Total Cerita
              </span>
            </div>
          </div>
        </div>

        {/* Main Tabs */}
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => setActiveTab('articles')}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === 'articles'
                ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A] shadow-sm'
                : 'bg-white dark:bg-[#1A1A1A] text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800'
            }`}
          >
            <Palette className="w-4 h-4" />
            Kurasi Artikel Seni
            {pendingCount > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-400 text-[#1A1A1A] text-[10px] font-bold">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('poems')}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === 'poems'
                ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A] shadow-sm'
                : 'bg-white dark:bg-[#1A1A1A] text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Moderasi Cerita ({poems.length})
          </button>
        </div>

        {/* Tab 1: Art Articles Curation */}
        {activeTab === 'articles' && (
          <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] border border-stone-100 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="px-8 py-5 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-[#151515] flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-serif font-bold text-stone-900 dark:text-stone-100 text-lg">
                Daftar Pengajuan &amp; Artikel Seni
              </h2>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: ART_STATUS.PENDING_REVIEW, label: `Menunggu Review (${pendingCount})` },
                  { key: 'all', label: `Semua (${articles.length})` },
                  { key: ART_STATUS.PUBLISHED, label: `Terbit (${publishedArtCount})` },
                  { key: ART_STATUS.REJECTED, label: `Perlu Revisi (${rejectedArtCount})` },
                  { key: ART_STATUS.DRAFT, label: 'Draf' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setStatusFilter(f.key)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                      statusFilter === f.key
                        ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                        : 'bg-white dark:bg-[#1A1A1A] text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredArticles.length > 0 ? (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {filteredArticles.map((article) => {
                  const statusMeta = ART_STATUS_META[article.status] || ART_STATUS_META.draft;
                  const isRejecting = rejectingId === article.id;

                  return (
                    <div
                      key={article.id}
                      className="p-8 hover:bg-stone-50/50 dark:hover:bg-[#151515]/30 transition-colors"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                        <div className="flex-grow max-w-3xl">
                          <div className="flex flex-wrap items-center gap-2 mb-2.5">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#8B5E3C]/10 dark:bg-[#C9A27C]/10 text-[#8B5E3C] dark:text-[#C9A27C]">
                              {article.category?.name || 'Artikel Seni'}
                            </span>
                            {article.art_medium && (
                              <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
                                {article.art_medium}
                              </span>
                            )}
                            <span className="text-xs text-stone-400">
                              &bull; Penulis: <strong className="text-stone-600 dark:text-stone-300">{article.writer?.name || 'Penulis'}</strong>
                            </span>
                            <span className="text-xs text-stone-400">
                              &bull;{' '}
                              {new Date(article.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>

                          <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-stone-100 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors mb-2">
                            <Link to={`/art-articles/${article.slug}`}>{article.title}</Link>
                          </h3>

                          <p className="text-stone-500 dark:text-stone-400 text-sm italic font-serif line-clamp-2">
                            &ldquo;{article.excerpt || 'Tidak ada ringkasan...'}&rdquo;
                          </p>

                          {article.review_note && (
                            <div className="mt-3 inline-flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 px-3.5 py-2 rounded-xl">
                              <MessageSquareWarning className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>
                                <strong>Catatan Revisi:</strong> {article.review_note}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                          {article.status !== ART_STATUS.PUBLISHED && (
                            <button
                              onClick={() => handleApproveArticle(article)}
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Setujui &amp; Terbitkan
                            </button>
                          )}

                          <button
                            onClick={() => (isRejecting ? setRejectingId(null) : handleOpenReject(article))}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40 hover:bg-amber-100 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            {isRejecting ? 'Batal Revisi' : 'Minta Revisi'}
                          </button>

                          <Link
                            to={`/dashboard/art-articles/edit/${article.slug}`}
                            className="p-2.5 bg-stone-50 dark:bg-[#151515] text-stone-600 dark:text-stone-400 hover:bg-[#8B5E3C] hover:text-white dark:hover:bg-[#C9A27C] dark:hover:text-[#1A1A1A] rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm"
                            title="Edit Artikel"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Link>

                          <button
                            onClick={() => handleDeleteArticle(article)}
                            className="p-2.5 bg-stone-50 dark:bg-[#151515] text-stone-400 hover:bg-red-500 hover:text-white rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm cursor-pointer"
                            title="Hapus Artikel"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isRejecting && (
                        <form
                          onSubmit={(e) => handleSubmitReject(e, article)}
                          className="mt-5 p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/40 space-y-3"
                        >
                          <label className="block text-xs font-bold uppercase tracking-widest text-amber-900 dark:text-amber-200">
                            Catatan Revisi untuk Penulis
                          </label>
                          <textarea
                            value={reviewNote}
                            onChange={(e) => setReviewNote(e.target.value)}
                            rows={2}
                            placeholder="Jelaskan bagian yang perlu diperbaiki atau dilengkapi sebelum diterbitkan..."
                            className="w-full bg-white dark:bg-[#151515] border border-amber-200 dark:border-stone-800 rounded-xl px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#EAEAEA] focus:outline-none focus:border-[#8B5E3C]"
                            required
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRejectingId(null)}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 dark:text-stone-300 bg-white dark:bg-[#151515] border border-stone-200 dark:border-stone-800 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
                            >
                              Kirim Catatan Revisi
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-16 text-center">
                <p className="text-stone-500 dark:text-stone-400 font-serif italic">
                  {loading ? 'Memuat antrean kurasi...' : 'Tidak ada artikel seni pada filter status ini.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Poems Moderation */}
        {activeTab === 'poems' && (
          <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] border border-stone-100 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-[#151515]">
              <h2 className="font-serif font-bold text-stone-900 dark:text-stone-100 text-lg">
                Moderasi Seluruh Cerita Pengguna
              </h2>
            </div>

            {poems.length > 0 ? (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {poems.map((poem) => (
                  <div
                    key={poem.id}
                    className="p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6 hover:bg-stone-50/50 dark:hover:bg-[#151515]/30 transition-colors"
                  >
                    <div className="flex-grow max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${
                            poem.status === 'published'
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400'
                              : 'bg-stone-100 text-stone-500 dark:bg-[#151515] dark:text-stone-400'
                          }`}
                        >
                          {poem.status === 'published' ? 'Terbit' : 'Draf'}
                        </span>
                        <span className="text-xs text-stone-400">
                          Penulis: <strong className="text-stone-600 dark:text-stone-300">{poem.writer?.name || 'Penulis'}</strong>
                        </span>
                        <span className="text-xs text-stone-400">
                          &bull;{' '}
                          {new Date(poem.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-stone-100 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors mb-1">
                        <Link to={`/poems/${poem.slug}`}>{poem.title}</Link>
                      </h3>
                      <p className="text-stone-500 dark:text-stone-400 text-sm italic font-serif line-clamp-1">
                        &ldquo;{poem.excerpt || 'Tidak ada kutipan...'}&rdquo;
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleTogglePoemStatus(poem)}
                        className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#151515] text-stone-700 dark:text-stone-200 hover:border-[#8B5E3C] cursor-pointer"
                      >
                        {poem.status === 'published' ? 'Tarik ke Draf' : 'Terbitkan'}
                      </button>

                      <Link
                        to={`/dashboard/poems/edit/${poem.slug}`}
                        className="p-2.5 bg-stone-50 dark:bg-[#151515] text-stone-600 dark:text-stone-400 hover:bg-[#8B5E3C] hover:text-white dark:hover:bg-[#C9A27C] dark:hover:text-[#1A1A1A] rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm"
                        title="Edit Cerita"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Link>

                      <button
                        onClick={() => handleDeletePoem(poem)}
                        className="p-2.5 bg-stone-50 dark:bg-[#151515] text-stone-400 hover:bg-red-500 hover:text-white rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm cursor-pointer"
                        title="Hapus Cerita"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-16 text-center">
                <p className="text-stone-500 dark:text-stone-400 font-serif italic">
                  Belum ada cerita dari pengguna.
                </p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
