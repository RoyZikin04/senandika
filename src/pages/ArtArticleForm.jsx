import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  fetchArtCategories,
  fetchArtArticleBySlug,
  createArtArticle,
  updateArtArticle,
  getCurrentUser,
} from '../services/api';
import {
  ART_STATUS,
  canPublishArtDirectly,
  canEditArtArticle,
  isEditorOrAdmin,
} from '../utils/permissions';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { CornerUpLeft, Palette, Info, AlertTriangle, ImagePlus } from 'lucide-react';

export default function ArtArticleForm() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const isEditMode = Boolean(slug);

  const editorRef = useRef(null);
  const quillInstance = useRef(null);

  const [currentUser] = useState(getCurrentUser());
  const canPublishDirect = canPublishArtDirectly(currentUser);

  const [article, setArticle] = useState(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [artMedium, setArtMedium] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState(
    canPublishDirect ? ART_STATUS.PUBLISHED : ART_STATUS.PENDING_REVIEW
  );
  const [readyForQuill, setReadyForQuill] = useState(!isEditMode);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const cats = await fetchArtCategories();
        const catList = Array.isArray(cats) ? cats : [];
        setCategories(catList);

        if (isEditMode) {
          const loaded = await fetchArtArticleBySlug(slug);
          if (!loaded || !canEditArtArticle(currentUser, loaded)) {
            navigate('/dashboard');
            return;
          }
          setArticle(loaded);
          setTitle(loaded.title);
          setCategoryId(String(loaded.category_id || (catList[0]?.id ?? '')));
          setArtMedium(loaded.art_medium || '');
          setCoverUrl(loaded.cover_image || '');
          setCoverPreview(loaded.cover_image || '');
          setExcerpt(loaded.excerpt || '');
          setContent(loaded.content || '');
          if (canPublishDirect) {
            setStatus(loaded.status || ART_STATUS.PUBLISHED);
          } else {
            setStatus(
              loaded.status === ART_STATUS.DRAFT
                ? ART_STATUS.DRAFT
                : ART_STATUS.PENDING_REVIEW
            );
          }
          setReadyForQuill(true);
        } else if (catList.length > 0) {
          setCategoryId(String(catList[0].id));
        }
      } catch {
        navigate('/dashboard');
      }
    };
    load();
  }, [isEditMode, slug, currentUser, canPublishDirect, navigate]);

  useEffect(() => {
    if (!readyForQuill || !editorRef.current || quillInstance.current || !window.Quill) {
      return;
    }

    const prevSibling = editorRef.current.previousElementSibling;
    if (prevSibling && prevSibling.classList.contains('ql-toolbar')) {
      prevSibling.remove();
    }

    quillInstance.current = new window.Quill(editorRef.current, {
      theme: 'snow',
      placeholder: 'Tuliskan esai, kritik, atau ulasan seni Anda di sini...',
      modules: {
        toolbar: [
          ['bold', 'italic', 'underline', 'strike'],
          ['blockquote', 'code-block'],
          [{ header: 1 }, { header: 2 }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['clean'],
        ],
      },
    });

    if (isEditMode && article?.content) {
      quillInstance.current.root.innerHTML = article.content;
    }

    quillInstance.current.on('text-change', () => {
      const html = quillInstance.current.root.innerHTML;
      setContent(html === '<p><br></p>' ? '' : html);
    });
  }, [readyForQuill, isEditMode, article]);

  const handleCoverFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleCoverUrlChange = (e) => {
    const val = e.target.value;
    setCoverUrl(val);
    if (!coverFile) {
      setCoverPreview(val);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert('Judul dan isi artikel seni wajib diisi!');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        category_id: categoryId,
        art_medium: artMedium.trim(),
        excerpt: excerpt.trim(),
        content,
        status,
        coverFile,
        coverUrl: coverUrl.trim(),
      };

      if (isEditMode && article) {
        await updateArtArticle(article.id, payload);
        const isEditingOthers = Number(article.author_id ?? article.user_id) !== Number(currentUser?.id);
        if (isEditingOthers && isEditorOrAdmin(currentUser)) {
          navigate('/editor');
          return;
        }
      } else {
        await createArtArticle(payload);
      }
      navigate('/dashboard');
    } catch (err) {
      alert(err.message || 'Gagal menyimpan artikel seni.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentCategoryName =
    categories.find((c) => String(c.id) === String(categoryId))?.name || 'Artikel Seni';

  if (isEditMode && !article) return null;

  return (
    <div className="min-h-screen bg-[#F8F6F2] dark:bg-[#0A0A0A] py-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="mb-8 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-300 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors bg-white dark:bg-[#1A1A1A] px-5 py-2.5 rounded-full shadow-sm border border-stone-200 dark:border-stone-800 hover:shadow-md cursor-pointer"
          >
            <CornerUpLeft className="h-4 w-4" />
            Kembali
          </button>
        </div>

        {isEditMode && article?.review_note && (
          <div className="mb-8 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-2xl p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-sm text-rose-800 dark:text-rose-200">
              <p className="font-bold mb-1">Catatan Revisi dari Editor:</p>
              <p>{article.review_note}</p>
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-12">

          {/* Form Editor */}
          <div className="lg:w-1/2 space-y-8">
            <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] p-8 shadow-sm border border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2 mb-6">
                <Palette className="w-6 h-6 text-[#8B5E3C] dark:text-[#C9A27C]" />
                <h2 className="text-2xl font-serif font-bold text-stone-900 dark:text-stone-100">
                  {isEditMode ? 'Edit Artikel Seni' : 'Tulis Artikel Seni'}
                </h2>
              </div>

              <form onSubmit={handleSave} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Judul Artikel Seni
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Jejak Sapuan Kuas dalam Seni Lukis Kontemporer..."
                    className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                      Kategori Seni
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                      Fokus / Medium (Opsional)
                    </label>
                    <input
                      type="text"
                      value={artMedium}
                      onChange={(e) => setArtMedium(e.target.value)}
                      placeholder="Mis. Lukisan, Pameran, Esai Musik"
                      className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500">
                    Gambar Sampul (Upload File atau URL, Opsional)
                  </label>
                  <label className="flex items-center justify-center gap-2 w-full bg-stone-50 dark:bg-[#151515] border border-dashed border-stone-300 dark:border-stone-700 rounded-xl px-4 py-3 text-xs font-bold text-stone-600 dark:text-stone-300 cursor-pointer hover:border-[#8B5E3C]">
                    <ImagePlus className="w-4 h-4" />
                    <span>{coverFile ? coverFile.name : 'Upload file gambar dari komputer (JPG/PNG, maks 4MB)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={coverUrl}
                    onChange={handleCoverUrlChange}
                    placeholder="Atau tempel URL gambar (https://...)"
                    className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Ringkasan / Excerpt (Opsional)
                  </label>
                  <textarea
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Ringkasan singkat gagasan utama artikel seni Anda..."
                    rows={2}
                    className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Isi Artikel Seni
                  </label>
                  <div className="bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl overflow-hidden">
                    <div ref={editorRef} className="text-[#1A1A1A] dark:text-[#EAEAEA]" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Status Pengajuan / Publikasi
                  </label>

                  {canPublishDirect ? (
                    <div className="grid grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setStatus(ART_STATUS.PUBLISHED)}
                        className={`py-3 px-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          status === ART_STATUS.PUBLISHED
                            ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                            : 'bg-stone-50 text-stone-600 dark:bg-[#151515] dark:text-stone-400'
                        }`}
                      >
                        Terbitkan
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus(ART_STATUS.PENDING_REVIEW)}
                        className={`py-3 px-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          status === ART_STATUS.PENDING_REVIEW
                            ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                            : 'bg-stone-50 text-stone-600 dark:bg-[#151515] dark:text-stone-400'
                        }`}
                      >
                        Antrean Review
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus(ART_STATUS.DRAFT)}
                        className={`py-3 px-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          status === ART_STATUS.DRAFT
                            ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                            : 'bg-stone-50 text-stone-600 dark:bg-[#151515] dark:text-stone-400'
                        }`}
                      >
                        Simpan Draf
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setStatus(ART_STATUS.PENDING_REVIEW)}
                          className={`py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
                            status === ART_STATUS.PENDING_REVIEW
                              ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                              : 'bg-stone-50 text-stone-600 dark:bg-[#151515] dark:text-stone-400'
                          }`}
                        >
                          Ajukan ke Editor
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatus(ART_STATUS.DRAFT)}
                          className={`py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
                            status === ART_STATUS.DRAFT
                              ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                              : 'bg-stone-50 text-stone-600 dark:bg-[#151515] dark:text-stone-400'
                          }`}
                        >
                          Simpan Draf
                        </button>
                      </div>
                      <div className="mt-3 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 rounded-xl p-3">
                        <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          Tulisan Anda akan ditinjau oleh Editor terlebih dahulu sebelum diterbitkan di katalog Artikel Seni.
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 bg-[#8B5E3C] hover:bg-[#704B30] dark:bg-[#C9A27C] dark:hover:bg-[#DEB887] text-white dark:text-[#1A1A1A] rounded-xl font-bold text-xs uppercase tracking-widest shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'Menyimpan...'
                    : status === ART_STATUS.PENDING_REVIEW && !canPublishDirect
                    ? 'Kirim untuk Review Editor'
                    : isEditMode
                    ? 'Perbarui Artikel Seni'
                    : 'Simpan Artikel Seni'}
                </button>
              </form>
            </div>
          </div>

          {/* Real-time Preview */}
          <div className="lg:w-1/2">
            <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] overflow-hidden shadow-sm border border-stone-100 dark:border-stone-800 sticky top-28">
              {coverPreview && (
                <div className="w-full h-56 overflow-hidden bg-stone-100 dark:bg-[#151515]">
                  <img
                    src={coverPreview}
                    alt="Pratinjau Sampul"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="p-8 md:p-12">
                <span className="text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-[0.3em] mb-4 inline-block bg-[#8B5E3C]/10 dark:bg-[#C9A27C]/10 px-4 py-1.5 rounded-full">
                  Pratinjau Artikel Seni
                </span>

                <div className="text-center mb-10 pb-8 border-b border-stone-100 dark:border-stone-800">
                  <div className="flex flex-wrap justify-center gap-2 mb-6">
                    <span className="inline-block px-4 py-1.5 rounded-full bg-stone-50 dark:bg-[#151515] text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-wider">
                      {currentCategoryName}
                    </span>
                    {artMedium && (
                      <span className="inline-block px-4 py-1.5 rounded-full bg-[#8B5E3C]/10 dark:bg-[#C9A27C]/10 text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-wider">
                        {artMedium}
                      </span>
                    )}
                  </div>
                  <h1 className="text-3xl md:text-4xl font-serif text-[#1A1A1A] dark:text-[#EAEAEA] tracking-tight mb-4 font-bold leading-tight">
                    {title || 'Judul Artikel Seni Anda...'}
                  </h1>
                  <p className="text-stone-400 dark:text-stone-600 text-xs font-bold uppercase tracking-widest mt-2">
                    Oleh {currentUser?.name || 'Anda'}
                  </p>
                </div>

                {content ? (
                  <div
                    className="font-serif text-lg leading-loose text-[#1A1A1A] dark:text-[#EAEAEA] max-w-lg mx-auto quill-content"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
                  />
                ) : (
                  <div className="text-center py-20 text-stone-400 dark:text-stone-600 font-serif italic text-lg">
                    Mulai menulis di editor untuk melihat pratinjau artikel seni Anda di sini...
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
