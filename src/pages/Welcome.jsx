import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  fetchPublishedPoems,
  fetchPublishedArtArticles,
  fetchWriters,
  toggleFollow,
  getCurrentUser,
} from '../services/api';
import { Heart, Eye, UserPlus, Palette, ArrowRight } from 'lucide-react';

export default function Welcome() {
  const navigate = useNavigate();
  const [poems, setPoems] = useState([]);
  const [artArticles, setArtArticles] = useState([]);
  const [writers, setWriters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(getCurrentUser());

  const loadData = async () => {
    setLoading(true);
    try {
      const [poemsData, artData, writersData] = await Promise.all([
        fetchPublishedPoems(),
        fetchPublishedArtArticles(),
        fetchWriters(),
      ]);
      setPoems(Array.isArray(poemsData) ? poemsData : []);
      setArtArticles(Array.isArray(artData) ? artData.slice(0, 3) : []);
      setWriters(Array.isArray(writersData) ? writersData : []);
    } catch (err) {
      console.error('Gagal memuat beranda:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const handleUserChange = () => {
      setCurrentUser(getCurrentUser());
      loadData();
    };
    window.addEventListener('rk-user-changed', handleUserChange);
    return () => window.removeEventListener('rk-user-changed', handleUserChange);
  }, []);

  const handleFollowToggle = async (writerId) => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    try {
      const res = await toggleFollow(writerId);
      setWriters((prev) =>
        prev.map((w) =>
          Number(w.id) === Number(writerId)
            ? { ...w, is_following: res.is_following, followers_count: res.followers_count }
            : w
        )
      );
    } catch (err) {
      alert(err.message || 'Gagal memperbarui status mengikuti.');
    }
  };

  const visibleWriters = writers.filter((u) => !currentUser || Number(u.id) !== Number(currentUser.id));
  const followingIds = new Set(writers.filter((w) => w.is_following).map((w) => Number(w.id)));
  const followingPoems = poems.filter((p) => followingIds.has(Number(p.user_id)));
  const popularPoems = [...poems].sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0)).slice(0, 3);
  const latestPoems = [...poems].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
      <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">

        {/* Main Feed (Left Column) */}
        <div className="lg:w-2/3 space-y-16">

          {/* Section: Cerita dari Penulis yang Diikuti */}
          {currentUser && (
            <section>
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl md:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA]">
                  Dari Penulis yang Kamu Ikuti
                </h2>
              </div>

              {followingPoems.length > 0 ? (
                <div className="grid grid-cols-1 gap-8">
                  {followingPoems.map((poem) => (
                    <div
                      key={poem.id}
                      className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-sm border border-stone-100 dark:border-stone-800 p-6 md:p-8 hover:shadow-xl transition-all relative overflow-hidden group"
                    >
                      <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 rounded-full bg-stone-100 dark:bg-[#151515] flex items-center justify-center text-stone-600 dark:text-stone-300 font-serif font-bold text-sm shadow-sm border border-stone-100 dark:border-stone-800">
                            {(poem.writer?.name || 'P').charAt(0)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-[#1A1A1A] dark:text-[#EAEAEA]">
                              {poem.writer?.name || 'Penulis'}
                            </span>
                            <span className="text-[10px] text-stone-500 font-bold uppercase tracking-widest">
                              {new Date(poem.published_at || poem.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                              })}
                            </span>
                          </div>
                        </div>
                        <Link to={`/poems/${poem.slug}`} className="block group/title">
                          <h3 className="text-2xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA] group-hover/title:text-[#8B5E3C] dark:group-hover/title:text-[#C9A27C] transition-colors mb-3">
                            {poem.title}
                          </h3>
                          <p className="font-serif italic text-lg leading-relaxed text-stone-600 dark:text-stone-400 line-clamp-3 mb-6">
                            &ldquo;{poem.excerpt || 'Tinta menanti...'}&rdquo;
                          </p>
                        </Link>
                        <div className="flex items-center justify-between mt-4 pt-5 border-t border-stone-100 dark:border-stone-800/60">
                          <div className="flex items-center gap-3 text-stone-500">
                            <span className="flex items-center gap-1.5 font-medium bg-stone-50 dark:bg-[#151515] px-2.5 py-1 rounded-full text-xs">
                              <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                              {poem.likes_count}
                            </span>
                            <span className="flex items-center gap-1.5 font-medium bg-stone-50 dark:bg-[#151515] px-2.5 py-1 rounded-full text-xs">
                              <Eye className="w-4 h-4" />
                              {poem.views || 0}
                            </span>
                          </div>
                          <Link
                            to={`/poems/${poem.slug}`}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-widest bg-[#8B5E3C]/5 dark:bg-[#C9A27C]/5 px-3 py-1.5 rounded-full transition-colors"
                          >
                            Selengkapnya
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white dark:bg-[#1A1A1A] rounded-[3rem] p-10 text-center border border-stone-100 dark:border-stone-800 shadow-sm">
                  <div className="w-16 h-16 bg-stone-50 dark:bg-[#151515] rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-stone-100 dark:border-stone-800">
                    <UserPlus className="w-8 h-8 text-stone-300 dark:text-stone-600" />
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 font-serif italic text-lg mb-6">
                    Ikuti penulis untuk melihat karya mereka secara eksklusif di sini.
                  </p>
                  <Link
                    to="/writers"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#8B5E3C] dark:bg-[#C9A27C] text-white dark:text-[#1A1A1A] rounded-full font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all uppercase tracking-widest text-[10px]"
                  >
                    Temukan Penulis
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* Section: Artikel Seni Terkurasi */}
          <section>
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <Palette className="w-6 h-6 text-[#8B5E3C] dark:text-[#C9A27C]" />
                <h2 className="text-2xl md:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA]">
                  Artikel Seni Terkurasi
                </h2>
              </div>
              <Link
                to="/art-articles"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] hover:underline uppercase tracking-widest"
              >
                Lihat Semua
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {artArticles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {artArticles.map((article) => (
                  <article
                    key={article.id}
                    className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-sm border border-stone-100 dark:border-stone-800 overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
                  >
                    <div>
                      <Link
                        to={`/art-articles/${article.slug}`}
                        className="block relative h-40 overflow-hidden bg-gradient-to-br from-[#8B5E3C]/20 via-stone-100 to-amber-50 dark:from-[#C9A27C]/20 dark:via-[#151515] dark:to-[#1F1A17]"
                      >
                        {article.cover_image ? (
                          <img
                            src={article.cover_image}
                            alt={article.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Palette className="w-8 h-8 text-[#8B5E3C] dark:text-[#C9A27C] opacity-70" />
                          </div>
                        )}
                        <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-widest bg-white/90 dark:bg-[#151515]/90 text-[#8B5E3C] dark:text-[#C9A27C] px-3 py-1 rounded-full shadow-sm">
                          {article.category?.name || 'Artikel Seni'}
                        </span>
                      </Link>
                      <div className="p-6 pb-4">
                        <Link to={`/art-articles/${article.slug}`} className="block group/title">
                          <h3 className="text-xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA] group-hover/title:text-[#8B5E3C] dark:group-hover/title:text-[#C9A27C] transition-colors mb-2 line-clamp-2">
                            {article.title}
                          </h3>
                          <p className="font-serif italic text-sm text-stone-600 dark:text-stone-400 line-clamp-2">
                            {article.excerpt || 'Menyelami wacana seni...'}
                          </p>
                        </Link>
                      </div>
                    </div>

                    <div className="px-6 py-4 border-t border-stone-100 dark:border-stone-800/60 flex items-center justify-between text-xs text-stone-500">
                      <span className="font-bold text-[#1A1A1A] dark:text-[#EAEAEA]">
                        {article.writer?.name || 'Penulis'}
                      </span>
                      <div className="flex items-center gap-3 text-[10px]">
                        <span className="flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                          {article.likes_count}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          {article.views || 0}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-14 text-center bg-white dark:bg-[#1A1A1A] rounded-[2rem] border border-stone-100 dark:border-stone-800 shadow-sm">
                <p className="text-lg font-serif text-stone-500 dark:text-stone-400 italic">
                  {loading ? 'Memuat artikel seni...' : 'Belum ada artikel seni yang diterbitkan.'}
                </p>
              </div>
            )}
          </section>

          {/* Section: Cerita Terbaru */}
          <section>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl md:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA]">
                Cerita Terbaru
              </h2>
            </div>

            {latestPoems.length > 0 ? (
              <div className="space-y-8">
                {latestPoems.map((poem) => (
                  <article
                    key={poem.id}
                    className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-sm border border-stone-100 dark:border-stone-800 p-6 md:p-8 hover:shadow-xl transition-all duration-300 relative overflow-hidden group"
                  >
                    <div className="relative z-10 flex flex-col md:flex-row gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-5">
                          <span className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-[#151515] flex items-center justify-center text-stone-600 dark:text-stone-300 font-serif font-bold text-xs shadow-sm border border-stone-100 dark:border-stone-800">
                              {(poem.writer?.name || 'P').charAt(0)}
                            </div>
                            <span className="text-sm font-bold text-[#1A1A1A] dark:text-[#EAEAEA]">
                              {poem.writer?.name || 'Penulis'}
                            </span>
                          </span>
                          <span className="text-stone-300 dark:text-stone-700 hidden sm:inline">&bull;</span>
                          <span className="text-[10px] text-stone-500 font-bold uppercase tracking-widest">
                            {new Date(poem.published_at || poem.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        <Link to={`/poems/${poem.slug}`} className="block group/title">
                          <h3 className="text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA] group-hover/title:text-[#8B5E3C] dark:group-hover/title:text-[#C9A27C] transition-colors mb-4">
                            {poem.title}
                          </h3>
                          <p className="font-serif italic text-lg leading-relaxed text-stone-600 dark:text-stone-400 mb-8 line-clamp-3">
                            &ldquo;{poem.excerpt || 'Biarkan kata-kata mengalir...'}&rdquo;
                          </p>
                        </Link>

                        <div className="flex items-center justify-between pt-5 border-t border-stone-100 dark:border-stone-800/60">
                          <div className="flex items-center gap-3 text-sm text-stone-500">
                            <span className="flex items-center gap-1.5 font-medium bg-stone-50 dark:bg-[#151515] px-2.5 py-1 rounded-full text-xs">
                              <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                              {poem.likes_count}
                            </span>
                            <span className="flex items-center gap-1.5 font-medium bg-stone-50 dark:bg-[#151515] px-2.5 py-1 rounded-full text-xs">
                              <Eye className="w-4 h-4" />
                              {poem.views || 0}
                            </span>
                          </div>
                          <Link
                            to={`/poems/${poem.slug}`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-50 dark:bg-[#151515] text-[#1A1A1A] dark:text-[#EAEAEA] rounded-full text-[10px] uppercase tracking-widest font-bold hover:bg-[#8B5E3C] hover:text-white dark:hover:bg-[#C9A27C] dark:hover:text-[#1A1A1A] transition-all shadow-sm"
                          >
                            Baca Selengkapnya
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center bg-white dark:bg-[#1A1A1A] rounded-[3rem] border border-stone-100 dark:border-stone-800 shadow-sm">
                <p className="text-xl font-serif text-stone-500 dark:text-stone-400 italic">
                  {loading ? 'Memuat cerita...' : 'Belum ada cerita yang dipublikasikan.'}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Sidebar (Right Column) */}
        <aside className="lg:w-1/3 space-y-12">

          {/* Section: Cerita Populer */}
          <section>
            <h2 className="text-xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA] mb-6 flex items-center gap-2">
              <span className="text-[#8B5E3C] dark:text-[#C9A27C] font-serif">&#10022;</span>
              Cerita Populer
            </h2>
            <div className="space-y-4">
              {popularPoems.map((poem) => (
                <Link
                  key={poem.id}
                  to={`/poems/${poem.slug}`}
                  className="block group p-5 bg-white dark:bg-[#1A1A1A] rounded-[1.5rem] border border-stone-100 dark:border-stone-800 hover:border-[#8B5E3C]/30 dark:hover:border-[#C9A27C]/30 transition-all shadow-sm hover:shadow-md relative overflow-hidden"
                >
                  <div className="relative z-10">
                    <h3 className="text-base font-bold text-[#1A1A1A] dark:text-[#EAEAEA] group-hover:text-[#8B5E3C] dark:group-hover:text-[#C9A27C] transition-colors mb-2 line-clamp-1">
                      {poem.title}
                    </h3>
                    <p className="text-xs text-stone-500 mb-3 font-serif italic">
                      oleh {poem.writer?.name || 'Penulis'}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] text-stone-400 font-bold">
                      <span className="flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                        {poem.likes_count}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        {poem.views || 0}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Section: Sidebar Penulis */}
          <section>
            <h2 className="text-xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA] mb-6 flex items-center gap-2">
              <span className="text-[#8B5E3C] dark:text-[#C9A27C] font-serif">&#10038;</span>
              Penulis Terpopuler
            </h2>
            <div className="space-y-4">
              {visibleWriters.slice(0, 5).map((writer) => (
                <div
                  key={writer.id}
                  className="flex items-center justify-between group bg-white dark:bg-[#1A1A1A] p-4 rounded-[1.5rem] border border-stone-100 dark:border-stone-800 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-stone-100 dark:bg-[#151515] flex items-center justify-center text-stone-600 dark:text-stone-300 font-serif font-bold shadow-sm border border-stone-100 dark:border-stone-800">
                      {writer.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1A1A1A] dark:text-[#EAEAEA] group-hover:text-[#8B5E3C] dark:group-hover:text-[#C9A27C] transition-colors">
                        {writer.name}
                      </h4>
                      <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest mt-0.5">
                        {writer.followers_count || 0} Pengikut
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleFollowToggle(writer.id)}
                    className={`text-[10px] font-bold px-4 py-2 rounded-full transition-all uppercase tracking-widest cursor-pointer ${
                      writer.is_following
                        ? 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-[#151515] dark:text-stone-300 dark:hover:bg-[#202020]'
                        : 'bg-[#8B5E3C] text-white hover:bg-[#704B30] dark:bg-[#C9A27C] dark:text-[#1A1A1A] dark:hover:bg-[#DEB887]'
                    }`}
                  >
                    {writer.is_following ? 'Mengikuti' : 'Ikuti'}
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 text-center">
              <Link
                to="/writers"
                className="text-[10px] font-bold text-[#8B5E3C] dark:text-[#C9A27C] hover:underline uppercase tracking-widest"
              >
                Lihat Semua Penulis
              </Link>
            </div>
          </section>

          <div className="pt-12 text-center">
            <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">
              &copy; {new Date().getFullYear()} RuangKata &middot; RRI Cirebon
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
