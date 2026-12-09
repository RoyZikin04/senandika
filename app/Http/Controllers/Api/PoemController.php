<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Poem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PoemController extends Controller
{
    private function formatPoem(Poem $poem, bool $includeComments = false): array
    {
        $poem->loadMissing(['user', 'category', 'likes.user']);

        $likers = $poem->likes
            ->map(fn ($like) => $like->user ? [
                'id' => $like->user->id,
                'name' => $like->user->name,
                'username' => $like->user->username,
                'avatar' => $like->user->avatar,
            ] : null)
            ->filter()
            ->values();

        $data = [
            'id' => $poem->id,
            'user_id' => $poem->user_id,
            'author_id' => $poem->user_id,
            'category_id' => $poem->category_id,
            'title' => $poem->title,
            'slug' => $poem->slug,
            'excerpt' => $poem->excerpt ?? '',
            'content' => $poem->content,
            'cover_image' => $poem->cover_image ?? '',
            'status' => $poem->status,
            'views' => $poem->views ?? 0,
            'created_at' => $poem->created_at?->toISOString(),
            'updated_at' => $poem->updated_at?->toISOString(),
            'published_at' => $poem->published_at?->toISOString(),
            'writer' => $poem->user ? [
                'id' => $poem->user->id,
                'name' => $poem->user->name,
                'username' => $poem->user->username,
                'avatar' => $poem->user->avatar,
                'bio' => $poem->user->bio,
                'role' => $poem->user->role,
            ] : null,
            'category' => $poem->category ? [
                'id' => $poem->category->id,
                'name' => $poem->category->name,
                'slug' => $poem->category->slug,
            ] : [
                'id' => 0,
                'name' => 'Kategori',
                'slug' => 'kategori',
            ],
            'likers' => $likers,
            'likes_count' => $likers->count(),
            'comments_count' => $poem->comments()->count(),
        ];

        if ($includeComments) {
            $comments = $poem->comments()
                ->with('user')
                ->latest()
                ->get()
                ->map(fn (Comment $comment) => [
                    'id' => $comment->id,
                    'poem_id' => $comment->poem_id,
                    'user_id' => $comment->user_id,
                    'content' => $comment->body,
                    'body' => $comment->body,
                    'created_at' => $comment->created_at?->toISOString(),
                    'user' => $comment->user ? [
                        'id' => $comment->user->id,
                        'name' => $comment->user->name,
                        'username' => $comment->user->username,
                        'avatar' => $comment->user->avatar,
                    ] : [
                        'id' => $comment->user_id,
                        'name' => 'Pengguna',
                    ],
                ])
                ->values();

            $data['comments'] = $comments;
        }

        return $data;
    }

    public function index()
    {
        $poems = Poem::where('status', 'published')
            ->with(['user', 'category', 'likes.user'])
            ->orderByDesc('published_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Poem $poem) => $this->formatPoem($poem));

        return response()->json($poems);
    }

    public function all()
    {
        $poems = Poem::with(['user', 'category', 'likes.user'])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Poem $poem) => $this->formatPoem($poem));

        return response()->json($poems);
    }

    public function mine(Request $request)
    {
        $poems = Poem::where('user_id', $request->user()->id)
            ->with(['user', 'category', 'likes.user'])
            ->orderByDesc('updated_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Poem $poem) => $this->formatPoem($poem));

        return response()->json($poems);
    }

    public function show(Request $request, string $slug)
    {
        $poem = Poem::where('slug', $slug)
            ->with(['user', 'category', 'likes.user'])
            ->firstOrFail();

        $viewer = $request->user('sanctum');
        $canViewUnpublished = $viewer && (
            $viewer->isEditorOrAdmin() || (int) $viewer->id === (int) $poem->user_id
        );

        if ($poem->status !== 'published' && ! $canViewUnpublished) {
            return response()->json(['message' => 'Cerita tidak ditemukan.'], 404);
        }

        if ($poem->status === 'published') {
            $poem->increment('views');
            $poem->refresh();
        }

        return response()->json($this->formatPoem($poem, true));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'exists:categories,id'],
            'content' => ['required', 'string'],
            'excerpt' => ['nullable', 'string', 'max:1000'],
            'status' => ['nullable', 'in:draft,published'],
            'cover_image' => ['nullable', 'image', 'max:4096'],
            'cover_image_url' => ['nullable', 'string', 'max:1000'],
        ]);

        $coverPath = null;
        if ($request->hasFile('cover_image')) {
            $path = $request->file('cover_image')->store('covers', 'public');
            $coverPath = '/storage/' . $path;
        } elseif (! empty($validated['cover_image_url'])) {
            $coverPath = trim($validated['cover_image_url']);
        }

        $baseSlug = Str::slug($validated['title']) ?: 'cerita';
        $slug = $baseSlug;
        $counter = 1;
        while (Poem::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter;
            $counter++;
        }

        $status = $validated['status'] ?? 'published';

        $poem = Poem::create([
            'user_id' => $request->user()->id,
            'category_id' => $validated['category_id'],
            'title' => $validated['title'],
            'slug' => $slug,
            'content' => $validated['content'],
            'excerpt' => $validated['excerpt'] ?? '',
            'cover_image' => $coverPath,
            'status' => $status,
            'views' => 0,
            'published_at' => $status === 'published' ? now() : null,
        ]);

        return response()->json([
            'message' => 'Cerita berhasil disimpan.',
            'poem' => $this->formatPoem($poem, true),
        ], 201);
    }

    public function update(Request $request, Poem $poem)
    {
        $user = $request->user();
        if (! $user->isEditorOrAdmin() && (int) $poem->user_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda tidak memiliki izin mengedit cerita ini.'], 403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'exists:categories,id'],
            'content' => ['required', 'string'],
            'excerpt' => ['nullable', 'string', 'max:1000'],
            'status' => ['nullable', 'in:draft,published'],
            'cover_image' => ['nullable', 'image', 'max:4096'],
            'cover_image_url' => ['nullable', 'string', 'max:1000'],
        ]);

        if ($request->hasFile('cover_image')) {
            if ($poem->cover_image && str_starts_with($poem->cover_image, '/storage/')) {
                Storage::disk('public')->delete(Str::after($poem->cover_image, '/storage/'));
            }
            $path = $request->file('cover_image')->store('covers', 'public');
            $poem->cover_image = '/storage/' . $path;
        } elseif ($request->has('cover_image_url')) {
            $poem->cover_image = trim((string) ($validated['cover_image_url'] ?? '')) ?: null;
        }

        $status = $validated['status'] ?? $poem->status;

        $poem->update([
            'title' => $validated['title'],
            'category_id' => $validated['category_id'],
            'content' => $validated['content'],
            'excerpt' => $validated['excerpt'] ?? $poem->excerpt,
            'cover_image' => $poem->cover_image,
            'status' => $status,
            'published_at' => $status === 'published' ? ($poem->published_at ?? now()) : $poem->published_at,
        ]);

        return response()->json([
            'message' => 'Cerita berhasil diperbarui.',
            'poem' => $this->formatPoem($poem->fresh(), true),
        ]);
    }

    public function updateStatus(Request $request, Poem $poem)
    {
        $validated = $request->validate([
            'status' => ['required', 'in:draft,published'],
        ]);

        $status = $validated['status'];
        $poem->update([
            'status' => $status,
            'published_at' => $status === 'published' ? ($poem->published_at ?? now()) : $poem->published_at,
        ]);

        return response()->json([
            'message' => 'Status cerita diperbarui.',
            'poem' => $this->formatPoem($poem->fresh()),
        ]);
    }

    public function destroy(Request $request, Poem $poem)
    {
        $user = $request->user();
        if (! $user->isEditorOrAdmin() && (int) $poem->user_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda tidak memiliki izin menghapus cerita ini.'], 403);
        }

        if ($poem->cover_image && str_starts_with($poem->cover_image, '/storage/')) {
            Storage::disk('public')->delete(Str::after($poem->cover_image, '/storage/'));
        }

        $poem->delete();

        return response()->json([
            'message' => 'Cerita berhasil dihapus.',
        ]);
    }

    public function toggleLike(Request $request, Poem $poem)
    {
        $user = $request->user();
        $existing = $poem->likes()->where('user_id', $user->id)->first();

        if ($existing) {
            $existing->delete();
            $isLiked = false;
        } else {
            $poem->likes()->create(['user_id' => $user->id]);
            $isLiked = true;
        }

        $formatted = $this->formatPoem($poem->fresh());

        return response()->json([
            'is_liked' => $isLiked,
            'likes_count' => $formatted['likes_count'],
            'likers' => $formatted['likers'],
        ]);
    }

    public function storeComment(Request $request, Poem $poem)
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:1000'],
        ]);

        $comment = $poem->comments()->create([
            'user_id' => $request->user()->id,
            'body' => trim($validated['body']),
            'is_approved' => true,
        ]);
        $comment->load('user');

        return response()->json([
            'comment' => [
                'id' => $comment->id,
                'poem_id' => $comment->poem_id,
                'user_id' => $comment->user_id,
                'content' => $comment->body,
                'body' => $comment->body,
                'created_at' => $comment->created_at?->toISOString(),
                'user' => [
                    'id' => $comment->user->id,
                    'name' => $comment->user->name,
                    'username' => $comment->user->username,
                    'avatar' => $comment->user->avatar,
                ],
            ],
        ], 201);
    }

    public function destroyComment(Request $request, Comment $comment)
    {
        $user = $request->user();
        if ((int) $comment->user_id !== (int) $user->id && ! $user->isEditorOrAdmin()) {
            return response()->json(['message' => 'Tidak diizinkan menghapus komentar ini.'], 403);
        }

        $comment->delete();

        return response()->json([
            'message' => 'Komentar berhasil dihapus.',
        ]);
    }
}
