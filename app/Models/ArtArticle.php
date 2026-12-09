<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ArtArticle extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'category_id',
        'reviewed_by',
        'title',
        'slug',
        'art_medium',
        'cover_image',
        'excerpt',
        'content',
        'status',
        'review_note',
        'views',
        'reviewed_at',
        'published_at',
    ];

    protected $casts = [
        'reviewed_at' => 'datetime',
        'published_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function category()
    {
        return $this->belongsTo(ArtCategory::class, 'category_id');
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function likes()
    {
        return $this->hasMany(ArtLike::class, 'art_article_id');
    }

    public function comments()
    {
        return $this->hasMany(ArtComment::class, 'art_article_id');
    }
}
