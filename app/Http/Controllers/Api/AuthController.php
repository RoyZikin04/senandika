<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $baseUsername = Str::slug(explode('@', $validated['email'])[0]) ?: 'pengguna';
        $username = $baseUsername;
        $counter = 1;
        while (User::where('username', $username)->exists()) {
            $username = $baseUsername . '-' . $counter;
            $counter++;
        }

        $user = new User([
            'name' => $validated['name'],
            'username' => $username,
            'email' => strtolower($validated['email']),
            'password' => Hash::make($validated['password']),
            'bio' => '',
        ]);
        $user->role = 'pengguna';
        $user->save();

        return response()->json([
            'message' => 'Registrasi berhasil. Silakan masuk menggunakan akun Anda.',
            'user' => $user,
        ], 201);
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', strtolower($validated['email']))->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        $token = $user->createToken('ruangkata-web')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function logout(Request $request)
    {
        $token = $request->user()?->currentAccessToken();
        if ($token) {
            $token->delete();
        }

        return response()->json([
            'message' => 'Logout berhasil.',
        ]);
    }

    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['nullable', 'string', 'max:255', 'unique:users,username,' . $user->id],
            'bio' => ['nullable', 'string', 'max:1000'],
            'avatar' => ['nullable', 'image', 'max:2048'],
        ]);

        if ($request->hasFile('avatar')) {
            if ($user->avatar && str_starts_with($user->avatar, '/storage/')) {
                Storage::disk('public')->delete(Str::after($user->avatar, '/storage/'));
            }
            $path = $request->file('avatar')->store('avatars', 'public');
            $user->avatar = '/storage/' . $path;
        }

        $user->name = $validated['name'];
        if (array_key_exists('username', $validated) && $validated['username'] !== null) {
            $user->username = $validated['username'] ?: null;
        }
        $user->bio = $validated['bio'] ?? '';
        $user->save();

        return response()->json([
            'message' => 'Profil berhasil diperbarui.',
            'user' => $user->fresh(),
        ]);
    }

    public function googleRedirect()
    {
        $frontendUrl = rtrim((string) config('services.frontend_url', 'http://localhost:5173'), '/');

        if (empty(config('services.google.client_id')) || empty(config('services.google.client_secret'))) {
            $msg = 'Google OAuth belum dikonfigurasi. Tambahkan GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET pada file .env backend.';
            return redirect()->away($frontendUrl . '/login?error=' . urlencode($msg));
        }

        return Socialite::driver('google')->stateless()->redirect();
    }

    public function googleCallback()
    {
        $frontendUrl = rtrim((string) config('services.frontend_url', 'http://localhost:5173'), '/');

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
            $email = strtolower(trim((string) $googleUser->getEmail()));

            if (! $email) {
                return redirect()->away(
                    $frontendUrl . '/login?error=' . urlencode('Akun Google tidak menyertakan alamat email.')
                );
            }

            $googleId = (string) $googleUser->getId();
            $user = User::where('google_id', $googleId)
                ->orWhere('email', $email)
                ->first();

            if ($user) {
                if (! $user->google_id) {
                    $user->google_id = $googleId;
                }
                if (! $user->avatar && $googleUser->getAvatar()) {
                    $user->avatar = $googleUser->getAvatar();
                }
                if (! $user->email_verified_at) {
                    $user->email_verified_at = now();
                }
                $user->save();
            } else {
                $baseUsername = Str::slug(explode('@', $email)[0]) ?: 'pengguna';
                $username = $baseUsername;
                $counter = 1;
                while (User::where('username', $username)->exists()) {
                    $username = $baseUsername . '-' . $counter;
                    $counter++;
                }

                $user = new User([
                    'name' => $googleUser->getName() ?: $baseUsername,
                    'username' => $username,
                    'email' => $email,
                    'google_id' => $googleId,
                    'avatar' => $googleUser->getAvatar(),
                    'password' => Hash::make(Str::random(32)),
                    'bio' => '',
                    'email_verified_at' => now(),
                ]);
                $user->role = 'pengguna';
                $user->save();
            }

            $token = $user->createToken('ruangkata-google')->plainTextToken;

            return redirect()->away($frontendUrl . '/login?token=' . urlencode($token));
        } catch (\Throwable $e) {
            return redirect()->away(
                $frontendUrl . '/login?error=' . urlencode('Autentikasi Google gagal atau dibatalkan. Silakan coba lagi.')
            );
        }
    }
}
