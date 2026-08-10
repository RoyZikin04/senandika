<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Poem;
use App\Models\Category;
use App\Models\User;

class HomeController extends Controller
{
    public function index()
    {
        try {
            // 1. Cerita Terbaru (Paginated)
            $latestPoems = Poem::where('status', 'published')
                ->with(['user', 'category'])
                ->withCount('likes')
                ->latest()
                ->paginate(10);

            // 2. Cerita Populer
            $popularPoems = Poem::where('status', 'published')
                ->with(['user'])
                ->withCount('likes')
                ->orderByDesc('likes_count')
                ->orderByDesc('views')
                ->take(5)
                ->get();

            // 3. Cerita dari Penulis yang Diikuti
            $followingPoems = collect();
            if (auth()->check()) {
                $followingIds = auth()->user()->following()->pluck('users.id');
                $followingPoems = Poem::whereIn('user_id', $followingIds)
                    ->where('status', 'published')
                    ->with(['user', 'category'])
                    ->withCount('likes')
                    ->latest()
                    ->take(5)
                    ->get();
            }

            // 4. Sidebar: Penulis Populer
            $topWriters = User::withCount('followers')
                ->where('role', 'writer')
                ->orderByDesc('followers_count')
                ->take(5)
                ->get();
        } catch (\Throwable $e) {
            logger()->warning('Home page data unavailable, using empty fallback', ['exception' => $e->getMessage()]);

            $latestPoems = collect();
            $popularPoems = collect();
            $followingPoems = collect();
            $topWriters = collect();
        }

        return view('welcome', compact(
            'latestPoems',
            'popularPoems',
            'followingPoems',
            'topWriters'
        ));
    }
}
