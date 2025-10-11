# Руководство по развёртыванию на продакшн

## Требования к серверу

### Минимальные требования

- **OS**: Ubuntu 22.04 LTS или выше
- **CPU**: 2 cores (рекомендуется 4+)
- **RAM**: 4 GB (рекомендуется 8 GB+)
- **Disk**: 50 GB SSD (рекомендуется 100 GB+)
- **Network**: Статический IP, открытые порты 80, 443

### Установленное ПО

- Docker 20.10+
- Docker Compose 2.x
- Git
- Certbot (для Let's Encrypt SSL)

## Пошаговая инструкция

### 1. Подготовка сервера

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Установка Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Установка Certbot
sudo apt install certbot -y

# Создание директорий
sudo mkdir -p /var/www/pravovoi-vyhod
cd /var/www/pravovoi-vyhod
```

### 2. Клонирование репозитория

```bash
# Клонирование (или pull последней версии)
git clone https://github.com/your-org/pravovoi-vyhod.git .

# Или если уже клонирован
git pull origin main
```

### 3. Настройка окружения

```bash
# Создание .env файла
cp .env.example .env

# Редактирование .env
nano .env
```

**Критически важные переменные для продакшена:**

```bash
NODE_ENV=production

# Database
POSTGRES_PASSWORD=<сгенерируйте_сложный_пароль>
DATABASE_URL=postgresql://pravovoi_user:<пароль>@postgres:5432/pravovoi_vyhod?schema=public

# Redis
REDIS_PASSWORD=<сгенерируйте_сложный_пароль>

# JWT
JWT_SECRET=<сгенерируйте_минимум_32_символа>
JWT_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=30d

# Encryption
ENCRYPTION_KEY=<сгенерируйте_64_символа_hex>

# URLs
FRONTEND_URL=https://pravovoi-vyhod.ru
NEXT_PUBLIC_API_URL=https://pravovoi-vyhod.ru/api
NEXT_PUBLIC_SITE_URL=https://pravovoi-vyhod.ru

# SMS (настройте реального провайдера)
SMS_PROVIDER=sms_ru
SMS_API_KEY=<ваш_ключ>

# Email
SMTP_HOST=smtp.yandex.ru
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=noreply@pravovoi-vyhod.ru
SMTP_PASSWORD=<пароль_почты>

# 1C, Bitrix24, Telegram, YuKassa
# ... (заполните согласно интеграциям)

# Analytics
NEXT_PUBLIC_YM_ID=<yandex_metrika_id>
NEXT_PUBLIC_GTM_ID=<google_tag_manager_id>
```

**Генерация секретов:**

```bash
# JWT Secret (32+ символов)
openssl rand -base64 32

# Encryption Key (64 символа hex)
openssl rand -hex 32
```

### 4. Настройка SSL сертификатов

```bash
# Получение Let's Encrypt сертификата
sudo certbot certonly --standalone -d pravovoi-vyhod.ru -d www.pravovoi-vyhod.ru

# Копирование сертификатов в проект
sudo cp /etc/letsencrypt/live/pravovoi-vyhod.ru/fullchain.pem infrastructure/nginx/ssl/
sudo cp /etc/letsencrypt/live/pravovoi-vyhod.ru/privkey.pem infrastructure/nginx/ssl/
sudo chmod 644 infrastructure/nginx/ssl/*

# Автообновление сертификатов (cron)
sudo crontab -e
# Добавить строку:
0 0 * * * certbot renew --quiet && docker-compose restart nginx
```

### 5. Настройка файрвола

```bash
# UFW (Uncomplicated Firewall)
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### 6. Сборка и запуск

```bash
# Сборка Docker образов
docker-compose -f docker-compose.yml build

# Применение миграций базы данных
docker-compose run backend npx prisma migrate deploy

# Заполнение начальными данными (seed)
docker-compose run backend npx prisma db seed

# Запуск всех сервисов
docker-compose up -d

# Проверка статуса
docker-compose ps
```

### 7. Проверка работы

```bash
# Проверка логов
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f nginx

# Health check
curl https://pravovoi-vyhod.ru/health
# Должен вернуть: {"status":"ok",...}

# Проверка фронтенда
curl https://pravovoi-vyhod.ru/
```

### 8. Настройка мониторинга (опционально)

```bash
# Prometheus + Grafana
docker-compose -f docker-compose.monitoring.yml up -d
```

## Обновление приложения

```bash
cd /var/www/pravovoi-vyhod

# Бэкап базы данных перед обновлением
docker-compose exec postgres pg_dump -U pravovoi_user pravovoi_vyhod > backup_$(date +%Y%m%d).sql

# Pull последних изменений
git pull origin main

# Пересборка и перезапуск
docker-compose down
docker-compose build
docker-compose run backend npx prisma migrate deploy
docker-compose up -d

# Проверка
docker-compose ps
curl https://pravovoi-vyhod.ru/health
```

## Откат к предыдущей версии

```bash
# Остановка контейнеров
docker-compose down

# Откат к предыдущему коммиту
git checkout <previous_commit_hash>

# Восстановление из бэкапа (если нужно)
docker-compose up -d postgres
docker-compose exec -T postgres psql -U pravovoi_user pravovoi_vyhod < backup_YYYYMMDD.sql

# Перезапуск
docker-compose up -d
```

## Troubleshooting

### База данных не запускается

```bash
# Проверка логов
docker-compose logs postgres

# Проверка свободного места
df -h

# Пересоздание контейнера
docker-compose down
docker volume rm pravovoi_postgres_data
docker-compose up -d postgres
# Затем восстановить из бэкапа
```

### Превышен лимит памяти

```bash
# Проверка использования
docker stats

# Увеличение лимитов в docker-compose.yml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 2G
```

### SSL сертификат истёк

```bash
# Обновление вручную
sudo certbot renew
docker-compose restart nginx
```

## Безопасность

### Регулярные задачи

1. **Обновление зависимостей** — раз в месяц
2. **Ревизия логов** — еженедельно
3. **Backup verification** — ежемесячно
4. **Security scan** — еженедельно

### Мониторинг

- **Uptime**: ≥99.9%
- **Response time**: p95 <500ms
- **Error rate**: <1%

## Контакты поддержки

- **DevOps**: devops@pravovoi-vyhod.ru
- **Security**: security@pravovoi-vyhod.ru
- **On-call**: +7-XXX-XXX-XX-XX
