import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  loginUser,
  registerUser,
  setAuthToken,
  fetchCurrentUser,
  clearAuthSession,
  getGoogleOAuthUrl,
} from '../services/api';
import { ROLES } from '../utils/permissions';
import { CornerUpLeft, CheckCircle } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState('login'); // 'login' | 'register'

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirmation, setRegPasswordConfirmation] = useState('');

  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const redirectByRole = (user) => {
    if (user?.role === ROLES.ADMIN) {
      navigate('/admin', { replace: true });
    } else if (user?.role === ROLES.EDITOR) {
      navigate('/editor', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  };

  useEffect(() => {
    const oauthError = searchParams.get('error');
    const oauthToken = searchParams.get('token');

    if (oauthError) {
      setError(oauthError);
      navigate('/login', { replace: true });
      return;
    }

    if (oauthToken) {
      let active = true;
      setOauthLoading(true);
      setAuthToken(oauthToken);
      fetchCurrentUser()
        .then((user) => {
          if (!active) return;
          if (user) {
            redirectByRole(user);
          } else {
            clearAuthSession();
            setError('Gagal memuat profil pengguna dari sesi Google OAuth.');
            navigate('/login', { replace: true });
          }
        })
        .catch(() => {
          if (!active) return;
          clearAuthSession();
          setError('Gagal memverifikasi sesi Google OAuth.');
          navigate('/login', { replace: true });
        })
        .finally(() => {
          if (active) setOauthLoading(false);
        });

      return () => {
        active = false;
      };
    }
  }, [searchParams, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const user = await loginUser(email.trim(), password);
      redirectByRole(user);
    } catch (err) {
      setError(err.message || 'Gagal masuk. Silakan periksa email dan password Anda.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      setError('Semua kolom pendaftaran wajib diisi.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }
    if (regPassword !== regPasswordConfirmation) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        password_confirmation: regPasswordConfirmation,
      });
      setSuccessMsg('Registrasi berhasil! Silakan masuk dengan akun yang baru Anda daftarkan.');
      setEmail(regEmail.trim());
      setPassword('');
      setRegName('');
      setRegEmail('');
      setRegPassword('');
      setRegPasswordConfirmation('');
      setMode('login');
    } catch (err) {
      setError(err.message || 'Registrasi gagal. Silakan periksa kembali data Anda.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError('');
    setOauthLoading(true);
    window.location.href = getGoogleOAuthUrl();
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center px-4 py-12 relative">
      <div className="w-full max-w-md p-8 bg-white dark:bg-[#1A1A1A] rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800 transition-colors duration-300">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-serif text-[#8B5E3C] dark:text-[#C9A27C] mb-2 tracking-tight font-bold">
            RuangKata
          </h1>
          <p className="text-stone-500 dark:text-stone-400 font-serif text-base italic">
            Portal Cerita &amp; Artikel Seni Digital.
          </p>
        </div>

        {/* Mode Tabs: Masuk / Daftar */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-stone-100 dark:bg-[#151515] mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-[#1A1A1A] text-[#8B5E3C] dark:text-[#C9A27C] shadow-sm'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
            }}
            className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-[#1A1A1A] text-[#8B5E3C] dark:text-[#C9A27C] shadow-sm'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            Daftar Akun
          </button>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3.5 rounded-xl mb-5 text-xs text-center border border-red-100 dark:border-red-900/30 font-medium">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 p-3.5 rounded-xl mb-5 text-xs text-center border border-emerald-200 dark:border-emerald-900/40 font-medium flex items-center justify-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4 mb-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan Email Anda"
                className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || oauthLoading}
              className="w-full py-3 bg-[#8B5E3C] dark:bg-[#C9A27C] text-white dark:text-[#1A1A1A] rounded-xl font-bold text-sm hover:opacity-90 transition-opacity uppercase tracking-widest cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4 mb-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Masukkan Nama Lengkap"
                className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                Email
              </label>
              <input
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                Password
              </label>
              <input
                type="password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">
                Konfirmasi Password
              </label>
              <input
                type="password"
                value={regPasswordConfirmation}
                onChange={(e) => setRegPasswordConfirmation(e.target.value)}
                placeholder="Ulangi password"
                className="w-full bg-stone-50 dark:bg-[#151515] border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#8B5E3C] dark:focus:border-[#C9A27C] text-[#1A1A1A] dark:text-[#EAEAEA]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || oauthLoading}
              className="w-full py-3 bg-[#8B5E3C] dark:bg-[#C9A27C] text-white dark:text-[#1A1A1A] rounded-xl font-bold text-sm hover:opacity-90 transition-opacity uppercase tracking-widest cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
            </button>
          </form>
        )}

        <div className="relative flex py-3 items-center mb-4">
          <div className="flex-grow border-t border-stone-200 dark:border-stone-800"></div>
          <span className="flex-shrink mx-4 text-stone-400 text-xs font-bold uppercase tracking-widest">
            atau
          </span>
          <div className="flex-grow border-t border-stone-200 dark:border-stone-800"></div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading || oauthLoading}
          className="w-full flex items-center justify-center gap-3 bg-white dark:bg-[#151515] border border-stone-300 dark:border-stone-700 rounded-xl px-6 py-3 text-stone-700 dark:text-stone-200 font-semibold text-sm hover:bg-stone-50 dark:hover:bg-[#202020] transition-colors focus:ring-2 focus:ring-[#8B5E3C] focus:outline-none cursor-pointer disabled:opacity-50"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>{oauthLoading ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
        </button>

        <p className="mt-6 text-center text-[11px] text-stone-400">
          Dengan masuk atau mendaftar, Anda menyetujui ketentuan penggunaan platform RuangKata.
        </p>
      </div>

      <div className="mt-8">
        <Link to="/" className="text-stone-400 hover:text-[#8B5E3C] flex items-center gap-2 group transition-colors">
          <CornerUpLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
