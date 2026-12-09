<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('art_likes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('art_article_id')->constrained('art_articles')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'art_article_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('art_likes');
    }
};
