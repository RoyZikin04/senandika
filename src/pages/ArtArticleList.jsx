import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchPublishedArtArticles, fetchArtCategories, getCurrentUser } from '../services/api';
import { isEditorOrAdmin } from '../utils/permissions';
import { Heart, Eye, Search, Palette, Plus, ShieldCheck } from 'lucide-react';

export default function ArtArticleList() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(getCurrentUser());

  useEffect(() => {
    Promise.all([fetchPublishedArtArticles(), fetchArtCategories()])
      .then(([articlesData, catsData]) => {
        setArticles(Array.isArray(articlesData) ? articlesData : []);
        setCategories(Array.isArray(catsData) ? catsData : []);
      })
      .catch((err) => console.error('Gagal memuat artikel seni:', err))
      .finally(() => setLoading(false));

    const handleUserChange = () => setCurrentUser(getCurrentUser());
    window.addEventListener('rk-user-changed', handleUserChange);
    return () => window.removeEventListener('rk-user-changed', handleUserChange);
  }, []);

  const filteredArticles = articles.filter((article) => {
    const writerName = article.writer?.name || '';
    const matchesCategory = !selectedCategory || Number(article.category_id) === Number(selectedCategory);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      article.title.toLowerCase().includes(q) ||
      writerName.toLowerCase().includes(q) ||
      (article.art_medium || '').toLowerCase().includes(q) ||
      (article.excerpt || '').toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F8F6F2] dark:bg-[#0F0F0F] py-16 md:py-24 transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-[0.3em] mb-4 inline-flex items-center gap-2 bg-[#8B5E3C]/10 dark:bg-[#C9A27C]/10 px-4 py-1.5 rounded-full">
            <Palette className="w-3.5 h-3.5" />
            Rubrik Artikel Seni
          </span>
          <h1 className="text-4xl md:text-5xl font-serif text-[#1A1A1A] dark:text-[#EAEAEA] tracking-tight mb-6 transition-colors font-bold">
            Wacana &amp; Kurasi Seni
          </h1>
          <p className="text-stone-500 dark:text-stone-400 max-w-2xl mx-auto font-serif italic text-lg leading-relaxed mb-8">
            Esai, ulasan pameran, kritik seni rupa, musik, teater, dan budaya visual yang telah dikurasi oleh tim Editor.
          </p>

          {currentUser && (
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/dashboard/art-articles/create"
                className="inline-flex items-center gap-2 bg-[#8B5E3C] hover:bg-[#704B30] dark:bg-[#C9A27C] dark:hover:bg-[#DEB887] text-white dark:text-[#1A1A1A] px-6 py-3 rounded-full font-bold text-xs uppercase tracking-widest transition-all shadow-md hover:shadow-lg"
              >
                <Plus className="w-4 h-4" />
                {isEditorOrAdmin(currentUser) ? 'Tulis Artikel Seni' : 'Ajukan Artikel Seni'}
              </Link>
              {isEditorOrAdmin(currentUser) && (
                <Link
                  to="/editor"
                  className="inline-flex items-center gap-2 bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-200 hover:border-[#8B5E3C] px-6 py-3 rounded-full font-bold text-xs uppercase tracking-widest transition-all shadow-sm"
                >
                  <ShieldCheck className="w-4 h-4 text-[#8B5E3C] dark:text-[#C9A27C]" />
                  Panel Kurasi Editor
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Filters and Search */}
        <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] border border-stone-100 dark:border-stone-800 p-6 shadow-sm mb-12 flex flex-col md:flex-row gap-6 justify-between items-center">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                !selectedCategory
                  ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                  : 'bg-stone-50 text-stone-600 hover:bg-stone-100 dark:bg-[#151515] dark:text-stone-400 dark:hover:bg-[#202020]'
              }`}
            >
              Semua
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  Number(selectedCategory) === Number(cat.id)
                    ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                    : 'bg-stone-50 text-stone-600 hover:bg-stone-100 dark:bg-[#151515] dark:text-stone-400 dark:hover:bg-[#202020]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Cari artikel, medium, atau penulis..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-stone-50 dark:bg-[#151515] text-[#1A1A1A] dark:text-[#EAEAEA] border border-stone-100 dark:border-stone-800 rounded-full py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] transition-all"
            />
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400" />
          </div>
        </div>

        {/* Art Article Cards */}
        {filteredArticles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-sm border border-stone-100 dark:border-stone-800 overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <Link
                    to={`/art-articles/${article.slug}`}
                    className="block relative h-48 overflow-hidden bg-gradient-to-br from-[#8B5E3C]/20 via-stone-100 to-amber-50 dark:from-[#C9A27C]/20 dark:via-[#151515] dark:to-[#1F1A17]"
                  >
                    {article.cover_image ? (
                      <img
                        src={article.cover_image}
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                        <Palette className="w-8 h-8 text-[#8B5E3C] dark:text-[#C9A27C] mb-2 opacity-70" />
                        <span className="font-serif italic text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                          {article.category?.name || 'Artikel Seni'}
                        </span>
                      </div>
                    )}
                    <span className="absolute top-4 left-4 text-[10px] font-bold uppercase tracking-widest bg-white/90 dark:bg-[#151515]/90 backdrop-blur-sm text-[#8B5E3C] dark:text-[#C9A27C] px-3 py-1 rounded-full shadow-sm">
                      {article.category?.name || 'Seni'}
                    </span>
                  </Link>

                  <div className="p-6 pb-4">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
                        {article.art_medium || 'Artikel Seni'}
                      </span>
                      <span className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">
                        {new Date(article.published_at || article.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <Link to={`/art-articles/${article.slug}`} className="block group/title">
                      <h3 className="text-xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA] group-hover/title:text-[#8B5E3C] dark:group-hover/title:text-[#C9A27C] transition-colors mb-3 line-clamp-2 leading-snug">
                        {article.title}
                      </h3>
                      <p className="font-serif italic text-sm leading-relaxed text-stone-600 dark:text-stone-400 line-clamp-3">
                        {article.excerpt || 'Menyelami gagasan dan estetika dalam karya seni...'}
                      </p>
                    </Link>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-stone-100 dark:border-stone-800/60 flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-[#151515] flex items-center justify-center text-stone-600 dark:text-stone-300 font-serif font-bold text-xs border border-stone-100 dark:border-stone-800 shrink-0">
                      {(article.writer?.name || 'P').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1A1A1A] dark:text-[#EAEAEA] truncate">
                        {article.writer?.name || 'Penulis'}
                      </p>
                      {article.reviewer && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">
                          Kurasi: {article.reviewer.name}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-stone-500 shrink-0">
                    <span className="flex items-center gap-1 font-medium bg-stone-50 dark:bg-[#151515] px-2 py-1 rounded-full text-[10px]">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                      {article.likes_count}
                    </span>
                    <span className="flex items-center gap-1 font-medium bg-stone-50 dark:bg-[#151515] px-2 py-1 rounded-full text-[10px]">
                      <Eye className="w-3.5 h-3.5" />
                      {article.views || 0}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center bg-white dark:bg-[#1A1A1A] rounded-[3rem] border border-stone-100 dark:border-stone-800 shadow-sm">
            <p className="text-xl font-serif text-stone-500 dark:text-stone-400 italic">
              {loading
                ? 'Memuat artikel seni...'
                : 'Belum ada artikel seni terbit yang sesuai dengan pencarian Anda.'}
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
