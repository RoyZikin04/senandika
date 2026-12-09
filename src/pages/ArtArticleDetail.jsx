import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  fetchArtArticleBySlug,
  toggleArtLike,
  addArtComment,
  deleteArtComment,
  getCurrentUser,
} from '../services/api';
import {
  ART_STATUS,
  ART_STATUS_META,
  canEditArtArticle,
  isEditorOrAdmin,
} from '../utils/permissions';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import {
  Heart,
  Eye,
  MessageSquare,
  Share2,
  CornerUpLeft,
  Maximize2,
  Minimize2,
  Trash2,
  X,
  ShieldCheck,
  Palette,
  Edit2,
} from 'lucide-react';

export default function ArtArticleDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const commentInputRef = useRef(null);

  const [article, setArticle] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [commentsCount, setCommentsCount] = useState(0);
  const [currentUser] = useState(getCurrentUser());
  const [likersModalOpen, setLikersModalOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    fetchArtArticleBySlug(slug)
      .then((loaded) => {
        if (loaded.status !== ART_STATUS.PUBLISHED && !canEditArtArticle(currentUser, loaded)) {
          navigate('/art-articles');
          return;
        }
        setArticle(loaded);
        const loadedComments = Array.isArray(loaded.comments) ? loaded.comments : [];
        setComments(loadedComments);
        setLikesCount(loaded.likes_count || 0);
        setCommentsCount(loadedComments.length);
        if (currentUser) {
          setIsLiked(loaded.likers?.some((l) => Number(l.id) === Number(currentUser.id)));
        }
      })
      .catch(() => navigate('/art-articles'));
  }, [slug, currentUser, navigate]);

  const handleLikeToggle = async () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    try {
      const res = await toggleArtLike(article.id);
      setIsLiked(res.is_liked);
      setLikesCount(res.likes_count);
      setArticle((prev) => (prev ? { ...prev, likers: res.likers, likes_count: res.likes_count } : prev));
    } catch (err) {
      alert(err.message || 'Gagal memperbarui tanda suka.');
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const comment = await addArtComment(article.id, newComment);
      if (comment) {
        setComments((prev) => [comment, ...prev]);
        setCommentsCount((prev) => prev + 1);
        setNewComment('');
      }
    } catch (err) {
      alert(err.message || 'Gagal mengirim komentar.');
    }
  };

  const handleCommentDelete = async (commentId) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus komentar ini?')) return;
    try {
      await deleteArtComment(commentId);
      setComments((prev) => prev.filter((c) => Number(c.id) !== Number(commentId)));
      setCommentsCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      alert(err.message || 'Gagal menghapus komentar.');
    }
  };

  const handleShare = () => {
    const writerName = article?.writer?.name || 'Penulis';
    if (navigator.share) {
      navigator
        .share({
          title: `${article.title} oleh ${writerName}`,
          text: `Baca artikel seni "${article.title}" di RuangKata.`,
          url: window.location.href,
        })
        .catch(console.error);
    } else {
      navigator.clipboard.writeText(window.location.href).then(() => {
        alert('Tautan artikel seni berhasil disalin ke clipboard!');
      });
    }
  };

  if (!article) return null;

  const writerName = article.writer?.name || 'Penulis';
  const categoryName = article.category?.name || 'Artikel Seni';
  const statusMeta = ART_STATUS_META[article.status] || ART_STATUS_META.draft;
  const isPublished = article.status === ART_STATUS.PUBLISHED;

  return (
    <article className="bg-[#F8F6F2] dark:bg-[#0F0F0F] min-h-screen pt-8 pb-24 transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {!focusMode && !isPublished && (
          <div className="mb-6 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs text-amber-900 dark:text-amber-200">
              <span className="font-bold uppercase tracking-wider mr-2">Status: {statusMeta.label}</span>
              <span>Artikel ini belum tampil di katalog publik.</span>
              {article.review_note && (
                <p className="mt-1 font-medium text-rose-700 dark:text-rose-300">
                  Catatan Editor: {article.review_note}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {canEditArtArticle(currentUser, article) && (
                <Link
                  to={`/dashboard/art-articles/edit/${article.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#1A1A1A] border border-amber-200 dark:border-amber-800 text-xs font-bold text-stone-700 dark:text-stone-200 hover:border-[#8B5E3C]"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </Link>
              )}
              {isEditorOrAdmin(currentUser) && (
                <Link
                  to="/editor"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8B5E3C] dark:bg-[#C9A27C] text-white dark:text-[#1A1A1A] text-xs font-bold"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Kurasi di Panel Editor
                </Link>
              )}
            </div>
          </div>
        )}

        {!focusMode && (
          <div className="mb-8 flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-300 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors bg-white dark:bg-[#1A1A1A] px-5 py-2.5 rounded-full shadow-sm border border-stone-200 dark:border-stone-800 hover:shadow-md cursor-pointer"
            >
              <CornerUpLeft className="h-4 w-4" />
              Kembali
            </button>

            <button
              onClick={() => setFocusMode(true)}
              className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-300 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors bg-white dark:bg-[#1A1A1A] px-5 py-2.5 rounded-full shadow-sm border border-stone-200 dark:border-stone-800 hover:shadow-md cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
              Mode Fokus
            </button>
          </div>
        )}

        {focusMode && (
          <div className="fixed top-8 right-8 z-[90]">
            <button
              onClick={() => setFocusMode(false)}
              className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-300 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors bg-white dark:bg-[#1A1A1A] px-5 py-2.5 rounded-full shadow-lg border border-stone-200 dark:border-stone-800 cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
              Keluar Fokus
            </button>
          </div>
        )}

        <div
          className={`transition-all duration-500 ${
            focusMode
              ? 'shadow-none bg-transparent border-transparent p-4 md:p-8 max-w-2xl mx-auto'
              : 'bg-white dark:bg-[#1A1A1A] rounded-[2rem] overflow-hidden shadow-lg border border-stone-100 dark:border-stone-800'
          }`}
        >
          {!focusMode && article.cover_image && (
            <div className="w-full h-64 md:h-96 overflow-hidden bg-stone-100 dark:bg-[#151515]">
              <img src={article.cover_image} alt={article.title} className="w-full h-full object-cover" />
            </div>
          )}

          <div className={focusMode ? '' : 'p-8 md:p-16'}>
            <header className="text-center mb-12">
              <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-stone-100 dark:bg-[#151515] text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-wider">
                  <Palette className="w-3.5 h-3.5" />
                  {categoryName}
                </span>
                {article.art_medium && (
                  <span className="inline-block px-4 py-1.5 rounded-full bg-[#8B5E3C]/10 dark:bg-[#C9A27C]/10 text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-wider">
                    {article.art_medium}
                  </span>
                )}
              </div>

              <h1 className="text-3xl md:text-5xl font-serif text-[#1A1A1A] dark:text-[#EAEAEA] tracking-tight mb-8 leading-tight transition-colors font-bold">
                {article.title}
              </h1>

              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-4 text-stone-500 dark:text-stone-400 border-b border-stone-100 dark:border-stone-800 pb-8 transition-colors">
                <span className="flex items-center gap-3 bg-stone-50 dark:bg-[#151515] pr-5 rounded-full">
                  <div className="w-10 h-10 rounded-full bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 flex items-center justify-center font-serif text-lg font-bold shadow-sm">
                    {writerName.charAt(0)}
                  </div>
                  <span className="font-bold text-sm sm:text-base">{writerName}</span>
                </span>

                <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                  <span className="bg-stone-50 dark:bg-[#151515] px-4 py-2 rounded-full">
                    {new Date(article.published_at || article.created_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="flex items-center gap-1.5 bg-stone-50 dark:bg-[#151515] px-4 py-2 rounded-full">
                    <Eye className="h-4 w-4" />
                    {article.views || 0}
                  </span>
                  {article.reviewer && (
                    <span className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 px-4 py-2 rounded-full">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Dikurasi oleh {article.reviewer.name}
                    </span>
                  )}
                </div>
              </div>
            </header>

            {article.excerpt && (
              <p className="font-serif italic text-lg md:text-xl text-stone-600 dark:text-stone-400 max-w-2xl mx-auto mb-10 text-center leading-relaxed">
                &ldquo;{article.excerpt}&rdquo;
              </p>
            )}

            <div
              className="font-serif text-lg md:text-xl leading-loose text-[#1A1A1A] dark:text-[#EAEAEA] max-w-2xl mx-auto quill-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(article.content) }}
            />

            {!focusMode && (
              <div className="mt-12 flex flex-wrap justify-center items-center gap-4 border-t border-stone-100 dark:border-stone-800 pt-10">
                <div className="flex items-center bg-stone-50 dark:bg-[#151515] rounded-full overflow-hidden shadow-sm">
                  <button
                    onClick={handleLikeToggle}
                    className={`flex items-center gap-2 hover:text-rose-500 transition-colors px-6 py-3 border-r border-stone-200 dark:border-stone-800 cursor-pointer ${
                      isLiked ? 'text-rose-500' : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    <Heart className={`h-5 w-5 transition-transform ${isLiked ? 'fill-current scale-110' : 'hover:scale-110'}`} />
                    <span className="font-bold font-sans">{likesCount}</span>
                  </button>
                  {likesCount > 0 && (
                    <button
                      onClick={() => setLikersModalOpen(true)}
                      className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-stone-500 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors cursor-pointer"
                    >
                      Lihat
                    </button>
                  )}
                </div>

                <button
                  onClick={() => commentInputRef.current?.focus()}
                  className="flex items-center gap-2 text-stone-500 dark:text-stone-400 hover:text-sky-500 transition-colors bg-stone-50 dark:bg-[#151515] px-6 py-3 rounded-full shadow-sm cursor-pointer"
                >
                  <MessageSquare className="h-5 w-5" />
                  <span className="font-bold font-sans">{commentsCount}</span>
                </button>

                <button
                  onClick={handleShare}
                  className="flex items-center gap-2 text-stone-500 dark:text-stone-400 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors bg-stone-50 dark:bg-[#151515] px-6 py-3 rounded-full shadow-sm cursor-pointer"
                >
                  <Share2 className="h-5 w-5" />
                  <span className="font-bold uppercase text-[10px] tracking-widest">Bagikan</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Comments Section */}
        {!focusMode && (
          <div className="mt-12 max-w-3xl mx-auto">
            <h3 className="text-xl font-serif font-bold text-[#1A1A1A] dark:text-[#EAEAEA] mb-8 flex items-center gap-2">
              Diskusi &amp; Apresiasi{' '}
              <span className="bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400 text-sm px-3 py-1 rounded-full font-sans">
                {commentsCount}
              </span>
            </h3>

            {currentUser ? (
              <form onSubmit={handleCommentSubmit} className="mb-12 flex gap-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-[#8B5E3C] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                    {currentUser.name.charAt(0)}
                  </div>
                </div>
                <div className="flex-grow">
                  <textarea
                    ref={commentInputRef}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows="2"
                    className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-2xl px-4 py-3 text-[#1A1A1A] dark:text-[#EAEAEA] focus:ring-2 focus:ring-[#8B5E3C] focus:border-transparent transition-all resize-none shadow-sm placeholder-stone-400"
                    placeholder="Bagikan tanggapan atau perspektif senimu..."
                    required
                  ></textarea>
                  <div className="mt-2 flex justify-end">
                    <button
                      type="submit"
                      className="bg-[#8B5E3C] hover:bg-[#704B30] dark:bg-[#C9A27C] dark:text-[#1A1A1A] dark:hover:bg-[#DEB887] text-white px-6 py-2 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-md hover:shadow-lg transition-all cursor-pointer"
                    >
                      Kirim Komentar
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="mb-12 bg-white dark:bg-[#1A1A1A] p-6 rounded-[2rem] border border-stone-100 dark:border-stone-800 shadow-sm text-center">
                <p className="text-stone-500 dark:text-stone-400 mb-4 font-serif italic">
                  Masuk untuk ikut berdiskusi dan memberikan apresiasi.
                </p>
                <Link
                  to="/login"
                  className="inline-block bg-[#8B5E3C] dark:bg-[#C9A27C] dark:text-[#1A1A1A] text-white px-6 py-2 rounded-full font-bold text-[10px] uppercase tracking-widest hover:bg-[#704B30] transition-colors shadow-md"
                >
                  Masuk
                </Link>
              </div>
            )}

            <div className="space-y-6">
              {comments.map((comment) => {
                const canDelete =
                  currentUser &&
                  (Number(currentUser.id) === Number(comment.user_id) || isEditorOrAdmin(currentUser));
                return (
                  <div
                    key={comment.id}
                    className="bg-white dark:bg-[#1A1A1A] p-6 rounded-[2rem] shadow-sm border border-stone-100 dark:border-stone-800 flex gap-4 transition-all hover:shadow-md"
                  >
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 rounded-full bg-stone-200 dark:bg-[#151515] border border-stone-100 dark:border-stone-800 text-stone-700 dark:text-stone-300 flex items-center justify-center font-bold text-sm">
                        {(comment.user?.name || 'Pengguna').charAt(0)}
                      </div>
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-center justify-between mb-1">
                        <div>
                          <span className="font-bold text-[#1A1A1A] dark:text-[#EAEAEA]">
                            {comment.user?.name || 'Pengguna'}
                          </span>
                          <span className="text-[10px] text-stone-400 uppercase tracking-widest ml-2">
                            {new Date(comment.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                            })}
                          </span>
                        </div>
                        {canDelete && (
                          <button
                            onClick={() => handleCommentDelete(comment.id)}
                            className="text-stone-400 hover:text-red-500 transition-colors p-1 cursor-pointer"
                            title="Hapus komentar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <p className="text-stone-700 dark:text-stone-300 leading-relaxed font-sans text-sm whitespace-pre-line">
                        {comment.content || comment.body}
                      </p>
                    </div>
                  </div>
                );
              })}
              {comments.length === 0 && (
                <div className="text-center py-10 bg-white dark:bg-[#1A1A1A] rounded-[2rem] border border-stone-100 dark:border-stone-800">
                  <p className="text-stone-400 font-serif italic text-lg">
                    Belum ada komentar. Jadilah yang pertama memberikan tanggapan!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {likersModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setLikersModalOpen(false)}
          ></div>

          <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-2xl w-full max-w-md relative z-10 overflow-hidden transform transition-all">
            <div className="px-6 py-4 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center bg-stone-50 dark:bg-[#151515]">
              <h3 className="font-bold text-[#1A1A1A] dark:text-[#EAEAEA] uppercase tracking-widest text-sm">
                Menyukai Artikel Ini
              </h3>
              <button
                onClick={() => setLikersModalOpen(false)}
                className="text-stone-400 hover:text-[#1A1A1A] dark:hover:text-[#EAEAEA] transition-colors p-1 bg-white dark:bg-[#1A1A1A] rounded-full shadow-sm cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {article.likers?.map((liker) => (
                <div
                  key={liker.id}
                  className="flex items-center gap-3 p-4 hover:bg-stone-50 dark:hover:bg-[#151515] rounded-[1.5rem] transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 flex items-center justify-center font-bold text-sm border border-stone-100 dark:border-stone-800">
                    {liker.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#1A1A1A] dark:text-[#EAEAEA]">{liker.name}</h4>
                    <p className="text-[10px] text-stone-500 uppercase tracking-widest mt-0.5">Pembaca</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
