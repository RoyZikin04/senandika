import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchCategories, fetchPoemBySlug, updatePoem } from '../services/api';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { CornerUpLeft, ImagePlus } from 'lucide-react';

export default function PoemEdit() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const editorRef = useRef(null);
  const quillInstance = useRef(null);

  const [poem, setPoem] = useState(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('published');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchPoemBySlug(slug)])
      .then(([cats, loadedPoem]) => {
        const list = Array.isArray(cats) ? cats : [];
        setCategories(list);
        setPoem(loadedPoem);
        setTitle(loadedPoem.title);
        setCategoryId(String(loadedPoem.category_id || (list[0]?.id ?? '')));
        setExcerpt(loadedPoem.excerpt || '');
        setContent(loadedPoem.content || '');
        setStatus(loadedPoem.status || 'published');
        setCoverPreview(loadedPoem.cover_image || '');
      })
      .catch(() => navigate('/dashboard'));
  }, [slug, navigate]);

  useEffect(() => {
    if (poem && editorRef.current && !quillInstance.current && window.Quill) {
      const prevSibling = editorRef.current.previousElementSibling;
      if (prevSibling && prevSibling.classList.contains('ql-toolbar')) {
        prevSibling.remove();
      }
      quillInstance.current = new window.Quill(editorRef.current, {
        theme: 'snow',
        placeholder: 'Tuliskan kisahmu di sini...',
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
      quillInstance.current.root.innerHTML = poem.content || '';
      quillInstance.current.on('text-change', () => {
        const html = quillInstance.current.root.innerHTML;
        setContent(html === '<p><br></p>' ? '' : html);
      });
    }
  }, [poem]);

  const handleCoverFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert('Judul dan isi cerita wajib diisi!');
      return;
    }

    setSubmitting(true);
    try {
      await updatePoem(poem.id, {
        title: title.trim(),
        category_id: categoryId,
        excerpt: excerpt.trim(),
        content,
        status,
        coverFile,
      });
      navigate('/dashboard');
    } catch (err) {
      alert(err.message || 'Gagal memperbarui cerita.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentCategoryName =
    categories.find((c) => String(c.id) === String(categoryId))?.name || 'Kategori';

  if (!poem) return null;

  return (
    <div className="min-h-screen bg-[#F8F6F2] dark:bg-[#0A0A0A] py-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-300 hover:text-[#8B5E3C] dark:hover:text-[#C9A27C] transition-colors bg-white dark:bg-[#1A1A1A] px-5 py-2.5 rounded-full shadow-sm border border-stone-200 dark:border-stone-800 hover:shadow-md cursor-pointer"
          >
            <CornerUpLeft className="h-4 w-4" />
            Kembali
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          {/* Form Editor */}
          <div className="lg:w-1/2 space-y-8">
            <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] p-8 shadow-sm border border-stone-100 dark:border-stone-800">
              <h2 className="text-2xl font-serif font-bold text-stone-900 dark:text-stone-100 mb-6">
                Edit Cerita
              </h2>

              <form onSubmit={handleSave} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Judul Cerita
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Masukkan judul cerita yang menarik..."
                    className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Tema/Kategori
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
                    Ganti Gambar Sampul (Opsional)
                  </label>
                  <label className="flex items-center justify-center gap-2 w-full bg-stone-50 dark:bg-[#151515] border border-dashed border-stone-300 dark:border-stone-700 rounded-xl px-4 py-3 text-xs font-bold text-stone-600 dark:text-stone-300 cursor-pointer hover:border-[#8B5E3C]">
                    <ImagePlus className="w-4 h-4" />
                    <span>{coverFile ? coverFile.name : 'Pilih file gambar baru (JPG/PNG, maks 4MB)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Kutipan / Excerpt (Opsional)
                  </label>
                  <textarea
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Pembuka atau gambaran singkat cerita..."
                    rows={2}
                    className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Isi Cerita
                  </label>
                  <div className="bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl overflow-hidden">
                    <div ref={editorRef} className="text-[#1A1A1A] dark:text-[#EAEAEA]" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                    Status Publikasi
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setStatus('published')}
                      className={`py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
                        status === 'published'
                          ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                          : 'bg-stone-50 text-stone-600 dark:bg-[#151515] dark:text-stone-400'
                      }`}
                    >
                      Terbitkan
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus('draft')}
                      className={`py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
                        status === 'draft'
                          ? 'bg-[#8B5E3C] text-white dark:bg-[#C9A27C] dark:text-[#1A1A1A]'
                          : 'bg-stone-50 text-stone-600 dark:bg-[#151515] dark:text-stone-400'
                      }`}
                    >
                      Simpan Draf
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 bg-[#8B5E3C] hover:bg-[#704B30] dark:bg-[#C9A27C] dark:hover:bg-[#DEB887] text-white dark:text-[#1A1A1A] rounded-xl font-bold text-xs uppercase tracking-widest shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Memperbarui...' : 'Perbarui Cerita'}
                </button>
              </form>
            </div>
          </div>

          {/* Real-time Preview */}
          <div className="lg:w-1/2">
            <div className="bg-white dark:bg-[#1A1A1A] rounded-[2rem] overflow-hidden shadow-sm border border-stone-100 dark:border-stone-800 sticky top-28">
              {coverPreview && (
                <div className="w-full h-52 overflow-hidden bg-stone-100 dark:bg-[#151515]">
                  <img src={coverPreview} alt="Pratinjau sampul" className="w-full h-full object-cover" />
                </div>
              )}

              <div className="p-8 md:p-12">
                <span className="text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-[0.3em] mb-4 inline-block bg-[#8B5E3C]/10 dark:bg-[#C9A27C]/10 px-4 py-1.5 rounded-full">
                  Pratinjau Nyata
                </span>

                <div className="text-center mb-10 pb-8 border-b border-stone-100 dark:border-stone-800">
                  <span className="inline-block px-4 py-1.5 rounded-full bg-stone-50 dark:bg-[#151515] text-xs font-bold text-[#8B5E3C] dark:text-[#C9A27C] uppercase tracking-wider mb-6">
                    {currentCategoryName}
                  </span>
                  <h1 className="text-3xl md:text-4xl font-serif text-[#1A1A1A] dark:text-[#EAEAEA] tracking-tight mb-4 font-bold leading-tight">
                    {title || 'Tinta Menanti Sentuhanmu...'}
                  </h1>
                  <p className="text-stone-400 dark:text-stone-600 text-xs font-bold uppercase tracking-widest mt-2">
                    Oleh Anda &bull; Terakhir Diperbarui
                  </p>
                </div>

                {content ? (
                  <div
                    className="font-serif text-lg md:text-xl leading-loose text-center text-[#1A1A1A] dark:text-[#EAEAEA] max-w-lg mx-auto quill-content"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
                  />
                ) : (
                  <div className="text-center py-20 text-stone-400 dark:text-stone-600 font-serif italic text-lg">
                    Mulai menulis di editor untuk melihat pratinjau cerita Anda di sini...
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
