#!/usr/bin/env bash
set -e

PORT_TO_USE="${PORT:-10000}"

# Update Apache listening port to match Render's injected PORT
sed -ri "s/Listen [0-9]+/Listen ${PORT_TO_USE}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT_TO_USE}>/" /etc/apache2/sites-available/000-default.conf

# Ensure Laravel writable directories exist
mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache storage/logs storage/app/public bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

# Optional custom MySQL CA PEM via environment variable
if [ -n "${MYSQL_ATTR_SSL_CA_PEM:-}" ]; then
    if printf '%s' "${MYSQL_ATTR_SSL_CA_PEM}" | grep -q "BEGIN CERTIFICATE"; then
        printf '%s\n' "${MYSQL_ATTR_SSL_CA_PEM}" > /tmp/mysql-ca.pem
    else
        printf '%s' "${MYSQL_ATTR_SSL_CA_PEM}" | base64 -d > /tmp/mysql-ca.pem
    fi
fi

# Ensure public/storage symlink points to storage/app/public
rm -rf public/storage
php artisan storage:link || true

# Clear runtime caches so Render environment variables take effect immediately
php artisan config:clear
php artisan route:clear
php artisan view:clear

# Run database migrations automatically if enabled
if [ "${AUTO_MIGRATE:-true}" = "true" ]; then
    php artisan migrate --force
fi

# Optionally seed initial data once when users table is empty
if [ "${AUTO_SEED:-false}" = "true" ]; then
    USER_COUNT=$(php -r "require 'vendor/autoload.php'; \$app = require 'bootstrap/app.php'; \$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap(); try { echo \App\Models\User::count(); } catch (Throwable \$e) { echo 'ERR'; }")
    if [ "${USER_COUNT}" = "0" ]; then
        php artisan db:seed --force
    fi
fi

exec apache2-foreground
