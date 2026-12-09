<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use App\Models\Poem;
use App\Models\Category;
use App\Models\User;
use App\Models\Tag;

class PoemSeeder extends Seeder
{
    public function run(): void
    {
        $pengguna = User::where('role', 'pengguna')->first() ?? User::first();
        $editor = User::where('role', 'editor')->first() ?? User::first();
        $categories = Category::all();
        $tags = Tag::all();

        $poems = [
            [
                'title' => 'Senja di Stasiun Kejaksan',
                'excerpt' => 'Catatan singkat tentang perpisahan dan suara kereta sore di kota pelabuhan.',
                'content' => '<p>Di peron tua itu, lampu-lampu mulai menyala satu per satu menyambut angin laut yang asin. Orang-orang bergegas membawa koper dan janji yang belum tentu ditepati.</p><p>Kita hanya berdiri diam, menghitung detik sebelum peluit panjang memisahkan dua kota yang sama-sama kita cintai.</p>',
                'user_id' => $pengguna->id,
                'category_slug' => 'refleksi',
                'views' => 42,
            ],
            [
                'title' => 'Filosofi Daun Kering',
                'excerpt' => 'Belajar tentang keikhlasan dan hadir dari selembar daun yang gugur tanpa suara.',
                'content' => '<p>Tidak ada ranting yang marah ketika daunnya berubah kecokelatan. Musim selalu punya cara paling jujur untuk mengajarkan bahwa melepaskan adalah bagian dari tumbuh.</p>',
                'user_id' => $editor->id,
                'category_slug' => 'filosofi',
                'views' => 67,
            ],
            [
                'title' => 'Pagi Setelah Hujan Pertama',
                'excerpt' => 'Harapan sederhana yang tumbuh dari aroma tanah basah dan secangkir kopi hangat.',
                'content' => '<p>Setelah kemarau panjang menunda banyak rencana, hujan semalam membersihkan debu di atap rumah. Pagi ini langit kembali jernih, seolah memberi kesempatan kedua untuk memulai.</p>',
                'user_id' => $pengguna->id,
                'category_slug' => 'harapan',
                'views' => 29,
            ],
        ];

        foreach ($poems as $idx => $poemData) {
            $category = $categories->firstWhere('slug', $poemData['category_slug']) ?? $categories->first();

            $poem = Poem::updateOrCreate(
                ['slug' => Str::slug($poemData['title'])],
                [
                    'title' => $poemData['title'],
                    'excerpt' => $poemData['excerpt'],
                    'content' => $poemData['content'],
                    'user_id' => $poemData['user_id'],
                    'category_id' => $category?->id,
                    'status' => 'published',
                    'published_at' => now()->subDays(5 - $idx),
                    'views' => $poemData['views'],
                ]
            );

            if ($tags->count() > 0 && $poem->tags()->count() === 0) {
                $poem->tags()->attach(
                    $tags->random(min(2, $tags->count()))->pluck('id')->toArray()
                );
            }
        }
    }
}
