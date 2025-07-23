# Use official PHP image with Apache
FROM php:8.1-apache

# Install required PHP extensions and dependencies
RUN apt-get update && apt-get install -y \
    libfreetype6-dev \
    libjpeg62-turbo-dev \
    libpng-dev \
    libwebp-dev \
    libxpm-dev \
    libzip-dev \
    zip unzip git \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp --with-xpm \
    && docker-php-ext-install gd pdo_mysql mysqli zip

# Enable Apache mod_rewrite for Zend/Laminas routing
RUN a2enmod rewrite

# Set the working directory
WORKDIR /var/www/html

# Copy the application source code to the container
COPY . /var/www/html

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Install dependencies from composer.json
RUN composer install --no-dev --optimize-autoloader

# Adjust ownership and permissions
RUN chown -R www-data:www-data /var/www/html \
    && chmod -R 755 /var/www/html

# Expose port 80
EXPOSE 80

# Set Apache's document root to /var/www/html instead of /var/www/html/public
ENV APACHE_DOCUMENT_ROOT=/var/www/html

# Update the default Apache site configuration to use the custom document root
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf

# Add ServerName to avoid Apache warning
RUN echo "ServerName localhost" >> /etc/apache2/apache2.conf

# Start Apache in the foreground
CMD ["apache2-foreground"]
