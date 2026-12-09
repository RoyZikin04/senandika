<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class WriterController extends Controller
{
    public function index(Request $request)
    {
        $viewer = $request->user('sanctum');
        $followingIds = $viewer
            ? $viewer->following()->pluck('users.id')->map(fn ($id) => (int) $id)->all()
            : [];

        $users = User::withCount([
            'followers',
            'poems' => fn ($q) => $q->where('status', 'published'),
            'artArticles' => fn ($q) => $q->where('status', 'published'),
        ])
            ->orderByDesc('poems_count')
            ->orderBy('name')
            ->get()
            ->map(function (User $u) use ($followingIds) {
                return [
                    'id' => $u->id,
                    'name' => $u->name,
                    'username' => $u->username,
                    'avatar' => $u->avatar,
                    'bio' => $u->bio,
                    'role' => $u->role,
                    'poems_count' => $u->poems_count,
                    'art_articles_count' => $u->art_articles_count,
                    'followers_count' => $u->followers_count,
                    'is_following' => in_array((int) $u->id, $followingIds, true),
                ];
            });

        return response()->json($users);
    }

    public function toggleFollow(Request $request, User $user)
    {
        $viewer = $request->user();

        if ((int) $viewer->id === (int) $user->id) {
            return response()->json([
                'message' => 'Anda tidak dapat mengikuti diri sendiri.',
            ], 422);
        }

        $isFollowing = $viewer->isFollowing($user);
        if ($isFollowing) {
            $viewer->following()->detach($user->id);
            $nowFollowing = false;
        } else {
            $viewer->following()->syncWithoutDetaching([$user->id]);
            $nowFollowing = true;
        }

        return response()->json([
            'is_following' => $nowFollowing,
            'followers_count' => $user->followers()->count(),
        ]);
    }
}
