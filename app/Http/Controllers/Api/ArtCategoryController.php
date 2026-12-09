<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ArtCategoryController extends Controller
{
    public function index()
    {
        $categories = ArtCategory::orderBy('name')->get();
        return response()->json($categories);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:art_categories,name'],
        ]);

        $slug = Str::slug($validated['name']);
        if (ArtCategory::where('slug', $slug)->exists()) {
            $slug .= '-' . rand(100, 999);
        }

        $category = ArtCategory::create([
            'name' => trim($validated['name']),
            'slug' => $slug,
        ]);

        return response()->json([
            'message' => 'Kategori artikel seni berhasil ditambahkan.',
            'category' => $category,
        ], 201);
    }

    public function update(Request $request, ArtCategory $artCategory)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:art_categories,name,' . $artCategory->id],
        ]);

        $slug = Str::slug($validated['name']);
        if (ArtCategory::where('slug', $slug)->where('id', '!=', $artCategory->id)->exists()) {
            $slug .= '-' . $artCategory->id;
        }

        $artCategory->update([
            'name' => trim($validated['name']),
            'slug' => $slug,
        ]);

        return response()->json([
            'message' => 'Kategori artikel seni berhasil diperbarui.',
            'category' => $artCategory->fresh(),
        ]);
    }

    public function destroy(ArtCategory $artCategory)
    {
        $artCategory->delete();

        return response()->json([
            'message' => 'Kategori artikel seni berhasil dihapus.',
        ]);
    }
}
