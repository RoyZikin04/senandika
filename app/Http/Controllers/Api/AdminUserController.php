<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    public function index()
    {
        $users = User::withCount(['poems', 'artArticles'])
            ->orderBy('id')
            ->get();

        return response()->json($users);
    }

    public function updateRole(Request $request, User $user)
    {
        $validated = $request->validate([
            'role' => ['required', 'in:admin,editor,pengguna'],
        ]);

        $newRole = $validated['role'];
        $adminCount = User::where('role', 'admin')->count();

        if ($user->role === 'admin' && $newRole !== 'admin' && $adminCount <= 1) {
            return response()->json([
                'message' => 'Minimal harus ada 1 akun Admin aktif.',
            ], 422);
        }

        $user->role = $newRole;
        $user->save();

        return response()->json([
            'message' => "Role {$user->name} diperbarui menjadi {$newRole}.",
            'user' => $user->fresh(),
        ]);
    }

    public function destroy(Request $request, User $user)
    {
        if ((int) $user->id === (int) $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak dapat menghapus akun Anda sendiri.',
            ], 422);
        }

        $adminCount = User::where('role', 'admin')->count();
        if ($user->role === 'admin' && $adminCount <= 1) {
            return response()->json([
                'message' => 'Tidak dapat menghapus Admin terakhir.',
            ], 422);
        }

        $name = $user->name;
        $user->delete();

        return response()->json([
            'message' => "Pengguna {$name} berhasil dihapus.",
        ]);
    }
}
