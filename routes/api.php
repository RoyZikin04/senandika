<?php

use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\ArtArticleController;
use App\Http\Controllers\Api\ArtCategoryController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\PoemController;
use App\Http\Controllers\Api\WriterController;
use Illuminate\Support\Facades\Route;

// Health Check Route
Route::get('/health', fn () => response()->json([
    'status' => 'ok',
    'app' => config('app.name'),
]));

// Public Auth Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/auth/google/redirect', [AuthController::class, 'googleRedirect']);
Route::get('/auth/google/callback', [AuthController::class, 'googleCallback']);

// Public Catalog Routes
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/art-categories', [ArtCategoryController::class, 'index']);
Route::get('/poems', [PoemController::class, 'index']);
Route::get('/poems/{slug}', [PoemController::class, 'show']);
Route::get('/art-articles', [ArtArticleController::class, 'index']);
Route::get('/art-articles/{slug}', [ArtArticleController::class, 'show']);
Route::get('/writers', [WriterController::class, 'index']);

// Authenticated Routes (admin, editor, pengguna)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::post('/profile', [AuthController::class, 'updateProfile']);

    // Follow / Unfollow Writers
    Route::post('/writers/{user}/follow', [WriterController::class, 'toggleFollow']);

    // Cerita (Poems) - Author & Interactions
    Route::get('/my-poems', [PoemController::class, 'mine']);
    Route::post('/poems', [PoemController::class, 'store']);
    Route::match(['put', 'post'], '/poems/{poem}', [PoemController::class, 'update']);
    Route::delete('/poems/{poem}', [PoemController::class, 'destroy']);
    Route::post('/poems/{poem}/like', [PoemController::class, 'toggleLike']);
    Route::post('/poems/{poem}/comments', [PoemController::class, 'storeComment']);
    Route::delete('/comments/{comment}', [PoemController::class, 'destroyComment']);

    // Artikel Seni - Author Submissions & Interactions
    Route::get('/my-art-articles', [ArtArticleController::class, 'mine']);
    Route::post('/art-articles', [ArtArticleController::class, 'store']);
    Route::match(['put', 'post'], '/art-articles/{artArticle}', [ArtArticleController::class, 'update']);
    Route::delete('/art-articles/{artArticle}', [ArtArticleController::class, 'destroy']);
    Route::post('/art-articles/{artArticle}/like', [ArtArticleController::class, 'toggleLike']);
    Route::post('/art-articles/{artArticle}/comments', [ArtArticleController::class, 'storeComment']);
    Route::delete('/art-comments/{artComment}', [ArtArticleController::class, 'destroyComment']);

    // Editor & Admin Moderation Routes
    Route::middleware('role:editor,admin')->group(function () {
        Route::get('/editor/poems', [PoemController::class, 'all']);
        Route::patch('/poems/{poem}/status', [PoemController::class, 'updateStatus']);

        Route::get('/editor/art-articles', [ArtArticleController::class, 'all']);
        Route::post('/art-articles/{artArticle}/review', [ArtArticleController::class, 'review']);
    });

    // Admin-only Routes
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::patch('/users/{user}/role', [AdminUserController::class, 'updateRole']);
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);

        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

        Route::post('/art-categories', [ArtCategoryController::class, 'store']);
        Route::put('/art-categories/{artCategory}', [ArtCategoryController::class, 'update']);
        Route::delete('/art-categories/{artCategory}', [ArtCategoryController::class, 'destroy']);
    });
});
