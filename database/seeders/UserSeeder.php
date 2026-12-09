<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@ruangkata.id'],
            [
                'name' => 'Admin RuangKata',
                'username' => 'admin',
                'password' => Hash::make('password'),
                'bio' => 'Pengelola platform RuangKata RRI Cirebon.',
                'email_verified_at' => now(),
            ]
        );
        $admin->role = 'admin';
        $admin->save();

        $editor = User::updateOrCreate(
            ['email' => 'editor@ruangkata.id'],
            [
                'name' => 'Nadia Kurator',
                'username' => 'nadia_editor',
                'password' => Hash::make('password'),
                'bio' => 'Editor dan kurator rubrik Artikel Seni RuangKata.',
                'email_verified_at' => now(),
            ]
        );
        $editor->role = 'editor';
        $editor->save();

        $pengguna = User::updateOrCreate(
            ['email' => 'pengguna@ruangkata.id'],
            [
                'name' => 'Raka Penulis',
                'username' => 'raka',
                'password' => Hash::make('password'),
                'bio' => 'Penulis cerpen dan penikmat seni rupa.',
                'email_verified_at' => now(),
            ]
        );
        $pengguna->role = 'pengguna';
        $pengguna->save();
    }
}
