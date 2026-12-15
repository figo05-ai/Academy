# syntax=docker/dockerfile:1.7
# Multi-stage production image. Runtime credentials must NEVER be provided as build args.
FROM node:22-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM php:8.5-fpm-alpine3.23 AS php-build

RUN apk add --no-cache \
    freetype icu-libs libjpeg-turbo libpng libwebp libzip \
    && apk add --no-cache --virtual .build-deps \
    $PHPIZE_DEPS freetype-dev icu-dev libjpeg-turbo-dev \
    libpng-dev libwebp-dev libzip-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j2 \
    bcmath exif gd intl pcntl pdo_mysql zip \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && apk del .build-deps \
    && rm -rf /tmp/pear

FROM php:8.5-fpm-alpine3.23 AS php-runtime

# Pull the latest Alpine security patches for the runtime OS packages.
RUN apk upgrade --no-cache

# Match the existing Contabo production UID/GID.
# Preserve access to shared public and private storage volumes.
RUN set -eux; \
    test "$(id -u www-data)" = "82"; \
    test "$(id -g www-data)" = "82"; \
    awk -F: '$3 == 33 {exit 1}' /etc/passwd; \
    awk -F: '$3 == 33 {exit 1}' /etc/group; \
    sed -i 's/^www-data:x:82:82:/www-data:x:33:33:/' /etc/passwd; \
    sed -i 's/^www-data:x:82:/www-data:x:33:/' /etc/group; \
    test "$(id -u www-data)" = "33"; \
    test "$(id -g www-data)" = "33"


RUN apk add --no-cache \
    freetype icu-libs libjpeg-turbo libpng libwebp libzip

COPY --from=php-build /usr/local/lib/php/extensions/ /usr/local/lib/php/extensions/
COPY --from=php-build /usr/local/etc/php/conf.d/ /usr/local/etc/php/conf.d/

RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && printf '%s\n' \
       'expose_php=Off' \
       'opcache.enable=1' \
       'opcache.enable_cli=0' \
       'opcache.memory_consumption=192' \
       'opcache.interned_strings_buffer=16' \
       'opcache.max_accelerated_files=20000' \
       'opcache.validate_timestamps=0' \
       'realpath_cache_size=4096K' \
       'realpath_cache_ttl=600' \
       > "$PHP_INI_DIR/conf.d/zz-production.ini" \
    && printf '%s\n' \
       'upload_max_filesize=2048M' \
       'post_max_size=2100M' \
       'max_input_time=1800' \
       'max_execution_time=1800' \
       > "$PHP_INI_DIR/conf.d/zzz-uploads.ini"

FROM php-runtime AS backend
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
ENV COMPOSER_ALLOW_SUPERUSER=1
COPY composer.json composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-progress --no-scripts --no-autoloader
COPY . .
# Build-time package discovery must not require production storage secrets.
ENV APP_ENV=local
RUN composer dump-autoload --no-dev --optimize --no-interaction

# Remove unused third-party Swagger Dockerfile from the production image.
RUN test -f /app/vendor/swagger-api/swagger-ui/Dockerfile \
    && rm /app/vendor/swagger-api/swagger-ui/Dockerfile

FROM php-runtime AS production
LABEL org.opencontainers.image.source="https://github.com/figo05-ai/Academy" \
      org.opencontainers.image.title="Academy Contabo Application"
WORKDIR /var/www
ENV APP_ENV=production APP_DEBUG=false
COPY --from=backend /app /var/www
COPY --from=frontend /app/public/build /var/www/public/build
RUN test -f /var/www/public/index.php \
    && test -s /var/www/public/build/manifest.json \
    && mkdir -p \
       /var/www/storage/framework/cache \
       /var/www/storage/framework/sessions \
       /var/www/storage/framework/views \
       /var/www/storage/logs \
       /var/www/bootstrap/cache \
    && chown -R root:root /var/www \
    && find /var/www -type d -exec chmod 755 {} \; \
    && find /var/www -type f -exec chmod 644 {} \; \
    && chown -R www-data:www-data /var/www/storage /var/www/bootstrap/cache \
    && chmod -R ug+rwX /var/www/storage /var/www/bootstrap/cache
USER www-data
EXPOSE 9000
CMD ["php-fpm"]
