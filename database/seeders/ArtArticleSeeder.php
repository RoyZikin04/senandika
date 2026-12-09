<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use App\Models\ArtArticle;
use App\Models\ArtCategory;
use App\Models\User;

class ArtArticleSeeder extends Seeder
{
    public function run(): void
    {
        $editor = User::where('role', 'editor')->first() ?? User::first();
        $pengguna = User::where('role', 'pengguna')->first() ?? User::first();
        $categories = ArtCategory::all();

        $articles = [
            [
                'title' => 'Jejak Sapuan Kuas dan Ruang Sunyi dalam Seni Lukis Kontemporer Nusantara',
                'slug' => 'jejak-sapuan-kuas-dan-ruang-sunyi-seni-lukis-nusantara',
                'category_slug' => 'seni-rupa',
                'art_medium' => 'Lukisan & Pameran',
                'cover_image' => 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1200&q=80',
                'excerpt' => 'Menelusuri bagaimana perupa muda Indonesia mengolah ruang kosong, tekstur tanah, dan ingatan kolektif di atas kanvas.',
                'content' => '<p>Dalam beberapa tahun terakhir, pameran seni rupa kontemporer di berbagai kota menunjukkan kecenderungan baru: keberanian menyisakan ruang sunyi pada bidang kanvas. Alih-alih memenuhi seluruh permukaan dengan warna kontras, banyak perupa justru membiarkan tekstur mentah linen dan sapuan kuas tipis berbicara.</p><blockquote>Ruang kosong bukan ketiadaan makna, melainkan jeda tempat mata dan ingatan pembaca bertemu.</blockquote><p>Pendekatan ini terasa dekat dengan tradisi estetika Nusantara yang menghargai keseimbangan antara isi dan jeda. Ketika pengunjung berdiri di depan karya berukuran besar tersebut, pengalaman melihat berubah menjadi pengalaman merenung yang intim dan personal.</p>',
                'user_id' => $editor->id,
                'status' => 'published',
                'reviewed_by' => $editor->id,
                'reviewed_at' => now()->subDays(2),
                'published_at' => now()->subDays(2),
                'views' => 128,
            ],
            [
                'title' => 'Gamelan Eksperimental dan Lanskap Bunyi Kota',
                'slug' => 'gamelan-eksperimental-dan-lanskap-bunyi-kota',
                'category_slug' => 'musik',
                'art_medium' => 'Esai Musik',
                'cover_image' => 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1200&q=80',
                'excerpt' => 'Dialog antara laras pelog-slendro dengan bunyi elektronik ambient yang lahir dari studio-studio independen.',
                'content' => '<p>Bunyi perunggu yang dipukul perlahan memiliki gema panjang yang sulit ditiru instrumen modern. Di tangan komposer muda, gema tersebut dipadukan dengan rekaman lapangan suasana stasiun, hujan sore, dan synthesizer analog.</p><p>Kolaborasi semacam ini tidak memutus akar tradisi, melainkan memperluas telinga pendengar hari ini agar kembali peka terhadap dinamika nada dan keheningan di tengah bisingnya kota.</p>',
                'user_id' => $editor->id,
                'status' => 'published',
                'reviewed_by' => $editor->id,
                'reviewed_at' => now()->subDay(),
                'published_at' => now()->subDay(),
                'views' => 94,
            ],
            [
                'title' => 'Catatan dari Panggung Monolog Malam: Cahaya, Bayangan, dan Tubuh Aktor',
                'slug' => 'catatan-panggung-monolog-malam-cahaya-bayangan',
                'category_slug' => 'teater-pertunjukan',
                'art_medium' => 'Ulasan Pementasan',
                'cover_image' => 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
                'excerpt' => 'Sebuah tinjauan pementasan teater eksperimental yang mengandalkan satu sumber lampu sorot dan napas aktor.',
                'content' => '<p>Tanpa properti panggung yang megah, pertunjukan monolog berdurasi empat puluh lima menit itu membuktikan kekuatan tata cahaya minimalis. Setiap gerak tangan aktor memanjangkan bayangan di dinding latar, menciptakan tokoh kedua yang terus mengawasi.</p><p>Artikel ini diajukan oleh pengguna untuk rubrik Artikel Seni agar ditinjau oleh Editor sebelum diterbitkan.</p>',
                'user_id' => $pengguna->id,
                'status' => 'pending_review',
                'reviewed_by' => null,
                'reviewed_at' => null,
                'published_at' => null,
                'views' => 0,
            ],
        ];

        foreach ($articles as $data) {
            $category = $categories->firstWhere('slug', $data['category_slug']) ?? $categories->first();

            ArtArticle::updateOrCreate(
                ['slug' => $data['slug'] ?? Str::slug($data['title'])],
                [
                    'user_id' => $data['user_id'],
                    'category_id' => $category?->id,
                    'reviewed_by' => $data['reviewed_by'],
                    'title' => $data['title'],
                    'art_medium' => $data['art_medium'],
                    'cover_image' => $data['cover_image'],
                    'excerpt' => $data['excerpt'],
                    'content' => $data['content'],
                    'status' => $data['status'],
                    'review_note' => null,
                    'views' => $data['views'],
                    'reviewed_at' => $data['reviewed_at'],
                    'published_at' => $data['published_at'],
                ]
            );
        }
    }
}
