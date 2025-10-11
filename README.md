# Правовой Выход — Система управления делами о банкротстве

Полнофункциональная веб-платформа для юридической компании, специализирующейся на банкротстве физических лиц.

## 🎯 Основные возможности

### Публичный сайт
- **Главная страница** с интерактивным калькулятором банкротства
- **Услуги**: подробное описание процедур банкротства
- **Команда**: информация о юристах и специалистах
- **Кейсы и отзывы**: портфолио успешных дел
- **Блог**: статьи и новости
- **SEO-оптимизация**: микроразметка, 301 редиректы, sitemap

### Личный кабинет клиента
- **Дашборд**: статус дела, прогресс, ближайшие события
- **Документы**: загрузка, просмотр, управление документами
- **Чат**: прямое общение с назначенным юристом
- **Календарь**: судебные заседания, задачи, напоминания
- **Профиль**: управление личными данными и настройками

### Кабинет юриста
- **Управление делами**: создание, редактирование, смена статусов
- **Работа с документами**: проверка, одобрение, загрузка
- **Коммуникация**: чат с клиентами, отправка уведомлений
- **Задачи**: назначение задач клиентам, контроль сроков
- **Заседания**: планирование, информирование клиентов

### Админ-панель
- **Управление пользователями**: создание, редактирование, блокировка
- **Мониторинг**: просмотр активности, аудит-лог
- **Настройки**: шаблоны уведомлений, интеграции

## 🛠 Технологический стек

### Backend
- **NestJS** 10.x — модульная архитектура, Dependency Injection
- **PostgreSQL** 15 — основная СУБД
- **Prisma** 5.x — ORM, миграции
- **Redis** 7.x — кеширование, сессии, очереди
- **Bull** — фоновые задачи и очереди
- **Socket.io** — WebSocket для чата и реалтайм-уведомлений
- **JWT** — аутентификация с access/refresh токенами
- **class-validator** — валидация DTO

### Frontend
- **Next.js** 14 (App Router) — SSR/ISR
- **React** 18 — UI компоненты
- **TypeScript** 5.x — типобезопасность
- **Tailwind CSS** 3.x — стилизация
- **Radix UI / shadcn** — UI-компоненты
- **React Query** — управление состоянием сервера
- **Framer Motion** — анимации

### Infrastructure
- **Docker** — контейнеризация
- **Docker Compose** — оркестрация для dev/staging
- **Nginx** — reverse proxy, SSL, статика
- **GitHub Actions** — CI/CD

### Интеграции
- **1С** (SOAP) — синхронизация клиентов и договоров
- **Bitrix24** (REST) — CRM интеграция
- **ЮKassa** — прием платежей
- **Telegram Bot API** — уведомления и команды
- **SMTP** — email рассылки
- **SMS-провайдер** — OTP и уведомления
- **OpenAI GPT** — анализ договоров

## 🚀 Быстрый старт

### Требования
- **Node.js** 18+ LTS
- **Docker** & **Docker Compose** (для локальной разработки)
- **pnpm** 8+ (или npm/yarn)

### Установка

1. **Клонируйте репозиторий**
```bash
git clone https://github.com/your-org/pravovoi-vyhod.git
cd pravovoi-vyhod
```

2. **Создайте файл окружения**
```bash
cp .env.example .env
# Отредактируйте .env с вашими настройками
```

3. **Запустите Docker Compose**
```bash
docker-compose up -d
```

4. **Выполните миграции базы данных**
```bash
cd backend
npm install
npx prisma migrate deploy
npx prisma db seed
```

5. **Откройте приложение**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Swagger Docs: http://localhost:3001/api/docs

### Разработка

**Backend**
```bash
cd backend
npm install
npm run start:dev  # с hot-reload
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

**Prisma Studio** (GUI для БД)
```bash
cd backend
npx prisma studio
```

## 📁 Структура проекта

```
/workspace
├── backend/                 # NestJS приложение
│   ├── src/
│   │   ├── modules/        # Бизнес-модули
│   │   │   ├── auth/       # Аутентификация (OTP, JWT)
│   │   │   ├── users/      # Управление пользователями
│   │   │   ├── cases/      # Дела о банкротстве
│   │   │   ├── documents/  # Документы
│   │   │   ├── messages/   # Чат
│   │   │   ├── notifications/  # Уведомления
│   │   │   ├── payments/   # Платежи
│   │   │   └── ...
│   │   ├── common/         # Общие утилиты, guards, decorators
│   │   ├── config/         # Конфигурация
│   │   └── integrations/   # Внешние сервисы (1C, Bitrix24, etc.)
│   ├── prisma/
│   │   ├── schema.prisma   # Схема БД
│   │   ├── migrations/     # SQL миграции
│   │   └── seed.ts         # Тестовые данные
│   ├── test/               # E2E тесты
│   └── Dockerfile
├── frontend/               # Next.js приложение
│   ├── app/                # App Router pages
│   │   ├── (public)/       # Публичные страницы
│   │   ├── cabinet/        # Личный кабинет
│   │   ├── auth/           # Авторизация
│   │   └── ...
│   ├── components/         # React компоненты
│   ├── lib/                # Утилиты, API клиент
│   ├── public/             # Статические файлы
│   └── Dockerfile
├── infrastructure/         # Инфраструктурные конфиги
│   ├── nginx/              # Nginx конфигурация
│   ├── postgres/           # PostgreSQL init scripts
│   └── scripts/            # Деплой и утилиты
├── docs/                   # Документация
│   ├── api/                # API спецификация
│   ├── architecture/       # Архитектурные решения
│   ├── security/           # Политики безопасности
│   └── deployment/         # Руководства по деплою
├── docker-compose.yml
├── .env.example
└── README.md
```

## 🔐 Безопасность

### Реализованные меры
- ✅ **OTP аутентификация** по SMS с rate limiting
- ✅ **JWT токены** (access + refresh) с ротацией
- ✅ **RBAC** (Role-Based Access Control)
- ✅ **Шифрование ПДн** в базе данных (AES-256-GCM)
- ✅ **Валидация файлов**: антивирус, EXIF-strip, MIME whitelist
- ✅ **CSRF защита** с двойными токенами
- ✅ **CSP, HSTS, Security Headers**
- ✅ **Rate limiting** на критичных эндпоинтах
- ✅ **Audit Log** для всех критичных действий
- ✅ **SQL Injection** защита через Prisma ORM
- ✅ **XSS защита** через санитизацию

### Соответствие стандартам
- **152-ФЗ** (Персональные данные)
- **OWASP ASVS L2**
- **OWASP Top 10 2021**

Подробнее: [docs/security/README.md](docs/security/README.md)

## 🧪 Тестирование

```bash
# Unit тесты
cd backend
npm run test

# E2E тесты
npm run test:e2e

# Покрытие
npm run test:cov

# Frontend тесты
cd frontend
npm run test

# Playwright E2E
npm run test:e2e
```

## 📊 Мониторинг

- **Health Check**: `GET /health`
- **Metrics**: Prometheus-совместимые метрики на `/metrics`
- **Logs**: Структурированные JSON логи (Winston)
- **APM**: Поддержка Sentry (опционально)

## 🌍 SEO и аналитика

- **Яндекс.Метрика** — веб-аналитика
- **Google Tag Manager** — управление тегами
- **Schema.org разметка** — LegalService, Organization, FAQ
- **301 редиректы** со старого сайта
- **Sitemap.xml** — автогенерация
- **robots.txt** — корректная индексация

## 🚢 Деплой

### Production на Ubuntu Server

1. **Подготовка сервера**
```bash
# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Установка Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

2. **Клонирование и настройка**
```bash
git clone https://github.com/your-org/pravovoi-vyhod.git
cd pravovoi-vyhod
cp .env.example .env
# Настройте prod переменные в .env
```

3. **Сборка и запуск**
```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

4. **Настройка SSL (Let's Encrypt)**
```bash
./infrastructure/scripts/setup-ssl.sh pravovoi-vyhod.ru
```

Подробнее: [docs/deployment/production.md](docs/deployment/production.md)

## 📝 Лицензия

Proprietary — © 2025 Правовой Выход

## 🤝 Контрибьюция

Внутренний проект. Доступ только для авторизованных разработчиков.

## 📞 Контакты

- **Email**: dev@pravovoi-vyhod.ru
- **Офис**: г. Ярославль, ул. Собинова, д.28, оф.6
- **Телефон**: +7 (4852) XX-XX-XX

---

**Статус проекта**: 🚧 В разработке (MVP Phase 1)
