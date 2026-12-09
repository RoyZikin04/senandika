import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchMyPoems,
  deletePoem,
  fetchMyArtArticles,
  deleteArtArticle,
  getCurrentUser,
} from '../services/api';
import {
  ART_STATUS,
  ART_STATUS_META,
  ROLE_LABELS,
  ROLE_BADGE_CLASSES,
  normalizeRole,
  isAdmin,
  isEditorOrAdmin,
} from '../utils/permissions';
import {
  Edit2,
  Trash2,
  Plus,
  FileText,
  CheckCircle,
  Clock,
  Palette,
  ShieldCheck,
  MessageSquareWarning,
  Users,
} from 'lucide-react';

export default function Dashboard() {
  const [myPoems, setMyPoems] = useState([]);
  const [myArticles, setMyArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('poems');
  const [currentUser, setCurrentUser] = useState(getCurrentUser());

  const loadMine = async () => {
    setLoading(true);
    try {
      const [poemsData, articlesData] = await Promise.all([
        fetchMyPoems(),
        fetchMyArtArticles(),
      ]);
      setMyPoems(Array.isArray(poemsData) ? poemsData : []);
      setMyArticles(Array.isArray(articlesData) ? articlesData : []);
    } catch (err) {
      console.error('Gagal memuat karya:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMine();

    const handleUserChange = () => {
      setCurrentUser(getCurrentUser());
    };
    window.addEventListener('rk-user-changed', handleUserChange);
    return () => window.removeEventListener('rk-user-changed', handleUserChange);
  }, []);

  const handleDeletePoem = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus cerita ini?')) return;
    try {
      await deletePoem(id);
      setMyPoems((prev) => prev.filter((p) => Number(p.id) !== Number(id)));
    } catch (err) {
      alert(err.message || 'Gagal menghapus cerita.');
    }
  };

  const handleDeleteArticle = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus artikel seni ini?')) return;
    try {
      await deleteArtArticle(id);
      setMyArticles((prev) => prev.filter((a) => Number(a.id) !== Number(id)));
    } catch (err) {
      alert(err.message || 'Gagal menghapus artikel seni.');
    }
  };

  const publishedArtCount = myArticles.filter((a) => a.status === ART_STATUS.PUBLISHED).length;
  const pendingArtCount = myArticles.filter((a) => a.status === ART_STATUS.PENDING_REVIEW).length;
  const totalDraftCount =
    myPoems.filter((p) => p.status === 'draft').length +
    myArticles.filter((a) => a.status === ART_STATUS.DRAFT).length;

  const userRole = normalizeRole(currentUser?.role);

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-[#0A0A0A] py-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-12">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100">
                Beranda Penulis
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
              Selamat datang kembali,{' '}
              <span className="font-bold text-[#8B5E3C] dark:text-[#C9A27C]">
                {currentUser?.name}
              </span>
              . Kelola cerita dan pengajuan artikel seni Anda di sini.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard/poems/create"
              className="inline-flex items-center gap-2 bg-[#8B5E3C] hover:bg-[#704B30] dark:bg-[#C9A27C] dark:hover:bg-[#DEB887] text-white dark:text-[#1A1A1A] px-5 py-3 rounded-full font-bold text-xs uppercase tracking-widest transition-all shadow-md hover:shadow-lg"
            >
              <Plus className="h-4 w-4" />
              Tulis Cerita
            </Link>

            <Link
              to="/dashboard/art-articles/create"
              className="inline-flex items-center gap-2 bg-white dark:bg-[#1A1A1A] border border-[#8B5E3C]/40 dark:border-[#C9A27C]/40 text-[#8B5E3C] dark:text-[#C9A27C] hover:bg-[#8B5E3C] hover:text-white dark:hover:bg-[#C9A27C] dark:hover:text-[#1A1A1A] px-5 py-3 rounded-full font-bold text-xs uppercase tracking-widest transition-all shadow-sm"
            >
              <Palette className="h-4 w-4" />
              {isEditorOrAdmin(currentUser) ? 'Tulis Artikel Seni' : 'Ajukan Artikel Seni'}
            </Link>

            {isEditorOrAdmin(currentUser) && (
              <Link
                to="/editor"
                className="inline-flex items-center gap-2 bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 text-sky-700 dark:text-sky-300 px-5 py-3 rounded-full font-bold text-xs uppercase tracking-widest transition-all"
              >
                <ShieldCheck className="h-4 w-4" />
                Panel Editor
              </Link>
            )}

            {isAdmin(currentUser) && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/50 text-purple-700 dark:text-purple-300 px-5 py-3 rounded-full font-bold text-xs uppercase tracking-widest transition-all"
              >
                <Users className="h-4 w-4" />
                Panel Admin
              </Link>
            )}
          </div>
        </div>

        {/* Stats Blocks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-white dark:bg-[#1A1A1A] border border-stone-100 dark:border-stone-800 p-6 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="p-3 bg-stone-50 dark:bg-[#151515] rounded-xl text-stone-600 dark:text-stone-400">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-2xl font-bold font-sans text-stone-900 dark:text-stone-100">
                {myPoems.length}
              </span>
              <span className="text-xs text-stone-500 uppercase tracking-widest font-bold">
                Total Cerita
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
                Artikel Seni Terbit
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1A1A1A] border border-stone-100 dark:border-stone-800 p-6 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-amber-600 dark:text-amber-400">
              <Palette className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-2xl font-bold font-sans text-stone-900 dark:text-stone-100">
                {pendingArtCount}
              </span>
              <span className="text-xs text-stone-500 uppercase tracking-widest font-bold">
                Menunggu Review
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1A1A1A] border border-stone-100 dark:border-stone-800 p-6 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="p-3 bg-stone-50 dark:bg-[#151515] rounded-xl text-stone-400">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-2xl font-bold font-sans text-stone-900 dark:text-stone-100">
                {totalDraftCount}
              </span>
              <span className="text-xs text-stone-500 uppercase tracking-widest font-bold">
                Total Draf
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => setActiveTab('poems')}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === 'poems'
                ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A] shadow-sm'
                : 'bg-white dark:bg-[#1A1A1A] text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            Cerita Saya ({myPoems.length})
          </button>

          <button
            onClick={() => setActiveTab('articles')}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === 'articles'
                ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A] shadow-sm'
                : 'bg-white dark:bg-[#1A1A1A] text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800'
            }`}
          >
            <Palette className="w-4 h-4" />
            Artikel Seni Saya ({myArticles.length})
          </button>
        </div>

        {/* Tab 1: Cerita Saya */}
        {activeTab === 'poems' && (
          <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] border border-stone-100 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-[#151515] flex justify-between items-center">
              <h2 className="font-serif font-bold text-stone-900 dark:text-stone-100 text-lg">
                Daftar Cerita Anda
              </h2>
            </div>

            {myPoems.length > 0 ? (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {myPoems.map((poem) => (
                  <div
                    key={poem.id}
                    className="p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6 hover:bg-stone-50/50 dark:hover:bg-[#151515]/30 transition-colors"
                  >
                    <div className="flex-grow max-w-3xl">
                      <div className="flex items-center gap-3 mb-2">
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
                          {new Date(poem.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-stone-100 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors mb-2">
                        <Link to={`/poems/${poem.slug}`}>{poem.title}</Link>
                      </h3>

                      <p className="text-stone-500 dark:text-stone-400 text-sm italic font-serif line-clamp-1">
                        &ldquo;{poem.excerpt || 'Tidak ada kutipan...'}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <Link
                        to={`/dashboard/poems/edit/${poem.slug}`}
                        className="p-3 bg-stone-50 dark:bg-[#151515] text-stone-600 dark:text-stone-400 hover:bg-[#8B5E3C] hover:text-white dark:hover:bg-[#C9A27C] dark:hover:text-[#1A1A1A] rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm"
                        title="Edit Cerita"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Link>

                      <button
                        onClick={() => handleDeletePoem(poem.id)}
                        className="p-3 bg-stone-50 dark:bg-[#151515] text-stone-400 hover:bg-red-500 hover:text-white rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-16 text-center">
                <p className="text-stone-500 dark:text-stone-400 font-serif italic mb-6">
                  {loading
                    ? 'Memuat daftar cerita...'
                    : 'Anda belum menulis cerita apapun. Mulailah merangkai karya pertamamu!'}
                </p>
                {!loading && (
                  <Link
                    to="/dashboard/poems/create"
                    className="inline-flex items-center gap-2 bg-[#8B5E3C] dark:bg-[#C9A27C] text-white dark:text-[#1A1A1A] px-6 py-3 rounded-full font-bold text-xs uppercase tracking-widest shadow-md hover:shadow-lg transition-all"
                  >
                    Tulis Sekarang
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Artikel Seni Saya */}
        {activeTab === 'articles' && (
          <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] border border-stone-100 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-[#151515] flex justify-between items-center">
              <h2 className="font-serif font-bold text-stone-900 dark:text-stone-100 text-lg">
                Daftar Artikel Seni Anda
              </h2>
            </div>

            {myArticles.length > 0 ? (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {myArticles.map((article) => {
                  const statusMeta = ART_STATUS_META[article.status] || ART_STATUS_META.draft;
                  return (
                    <div
                      key={article.id}
                      className="p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6 hover:bg-stone-50/50 dark:hover:bg-[#151515]/30 transition-colors"
                    >
                      <div className="flex-grow max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2.5 mb-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#8B5E3C]/10 dark:bg-[#C9A27C]/10 text-[#8B5E3C] dark:text-[#C9A27C]">
                            {article.category?.name || 'Artikel Seni'}
                          </span>
                          <span className="text-xs text-stone-400">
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

                        <p className="text-stone-500 dark:text-stone-400 text-sm italic font-serif line-clamp-1">
                          &ldquo;{article.excerpt || 'Tidak ada ringkasan...'}&rdquo;
                        </p>

                        {article.review_note && (
                          <div className="mt-3 inline-flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 px-3.5 py-2 rounded-xl">
                            <MessageSquareWarning className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                              <strong>Catatan Editor:</strong> {article.review_note}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <Link
                          to={`/dashboard/art-articles/edit/${article.slug}`}
                          className="p-3 bg-stone-50 dark:bg-[#151515] text-stone-600 dark:text-stone-400 hover:bg-[#8B5E3C] hover:text-white dark:hover:bg-[#C9A27C] dark:hover:text-[#1A1A1A] rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm"
                          title="Edit Artikel Seni"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Link>

                        <button
                          onClick={() => handleDeleteArticle(article.id)}
                          className="p-3 bg-stone-50 dark:bg-[#151515] text-stone-400 hover:bg-red-500 hover:text-white rounded-full transition-all border border-stone-200 dark:border-stone-800 shadow-sm cursor-pointer"
                          title="Hapus Artikel Seni"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-16 text-center">
                <p className="text-stone-500 dark:text-stone-400 font-serif italic mb-6">
                  {loading
                    ? 'Memuat daftar artikel seni...'
                    : 'Anda belum menulis artikel seni apapun. Ajukan esai atau ulasan seni pertamamu!'}
                </p>
                {!loading && (
                  <Link
                    to="/dashboard/art-articles/create"
                    className="inline-flex items-center gap-2 bg-[#8B5E3C] dark:bg-[#C9A27C] text-white dark:text-[#1A1A1A] px-6 py-3 rounded-full font-bold text-xs uppercase tracking-widest shadow-md hover:shadow-lg transition-all"
                  >
                    {isEditorOrAdmin(currentUser) ? 'Tulis Artikel Seni' : 'Ajukan Artikel Seni'}
                  </Link>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
