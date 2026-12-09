<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use App\Models\ArtCategory;

class ArtCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'Seni Rupa',
            'Musik',
            'Teater & Pertunjukan',
            'Sastra & Esai',
            'Fotografi & Film',
            'Arsitektur & Desain',
            'Seni Tradisional',
        ];

        foreach ($categories as $category) {
            ArtCategory::firstOrCreate(
                ['slug' => Str::slug($category)],
                ['name' => $category]
            );
        }
    }
}
