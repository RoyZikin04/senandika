<?php

declare(strict_types=1);

// Vercel serverless functions mount the project read-only except /tmp (Linux).
if (getenv('VERCEL') || DIRECTORY_SEPARATOR === '/') {
    $tmpRoot = '/tmp';
    $storagePath = $tmpRoot . '/storage';
    $viewsPath = $tmpRoot . '/views';

    foreach ([
        $storagePath . '/framework/views',
        $storagePath . '/framework/cache/data',
        $storagePath . '/framework/sessions',
        $storagePath . '/logs',
        $storagePath . '/app/public',
        $viewsPath,
    ] as $dir) {
        if (! is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }
    }

    $runtimeOverrides = [
        'APP_STORAGE' => $storagePath,
        'APP_CONFIG_CACHE' => $tmpRoot . '/config.php',
        'APP_EVENTS_CACHE' => $tmpRoot . '/events.php',
        'APP_PACKAGES_CACHE' => $tmpRoot . '/packages.php',
        'APP_ROUTES_CACHE' => $tmpRoot . '/routes.php',
        'APP_SERVICES_CACHE' => $tmpRoot . '/services.php',
        'VIEW_COMPILED_PATH' => $viewsPath,
    ];

    foreach ($runtimeOverrides as $key => $value) {
        if (empty($_ENV[$key])) {
            $_ENV[$key] = $value;
        }
        if (empty($_SERVER[$key])) {
            $_SERVER[$key] = $value;
        }
        if (getenv($key) === false || getenv($key) === '') {
            putenv("{$key}={$value}");
        }
    }
}

// Prevent Symfony/Laravel from stripping /api when Vercel rewrites /api/(.*) -> /api/index.php
$_SERVER['SCRIPT_FILENAME'] = dirname(__DIR__) . '/public/index.php';
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';

require __DIR__ . '/../public/index.php';
