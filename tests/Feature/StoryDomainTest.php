<?php

namespace Tests\Feature;

use Tests\TestCase;

class StoryDomainTest extends TestCase
{
    public function test_home_page_uses_story_terminology(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertSeeText('Cerita Terbaru');
        $response->assertSeeText('Cerita Populer');
        $response->assertDontSeeText('Puisi');
    }
}
