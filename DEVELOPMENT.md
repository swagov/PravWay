# Руководство по разработке — Правовой Выход

## 🎯 Что уже реализовано (Phase 1)

### ✅ Инфраструктура
- Docker Compose конфигурация для всех сервисов
- Nginx reverse proxy с SSL и security headers
- PostgreSQL 15 с начальной настройкой
- Redis для кэширования и очередей
- Полная структура директорий проекта

### ✅ База данных
- **Prisma Schema** — полная схема БД с 25+ моделями:
  - Пользователи и аутентификация (User, OtpCode, Session, UserSettings)
  - Клиенты и дела (Client, Case, CaseStage, Creditor, Hearing)
  - Документы (Document с версионностью)
  - Коммуникация (Message, Notification, NotificationTemplate)
  - Задачи (Task)
  - Платежи (Payment, PaymentSchedule, PaymentInstallment)
  - Интеграции (CrmSync, Webhook, WebhookLog)
  - Аудит (AuditLog)
  - Система (SystemConfig)

### ✅ Backend (NestJS)
- **Полная структура модулей**:
  - ✅ Auth Module — OTP аутентификация, JWT токены, guards
  - ✅ Users Module — управление профилями
  - ✅ Prisma Module — глобальный доступ к БД
  - ✅ Health Module — health checks
  - 🔨 Cases, Documents, Messages, Payments (заглушки, требуют реализации)
- **Безопасность**:
  - Rate limiting (Throttler)
  - Валидация (class-validator)
  - Helmet security headers
  - CORS настройки
  - Аудит логирование
- **Интеграции** (заглушки):
  - SMS Service
  - Email, 1C, Bitrix24, Telegram (требуют реализации)

### ✅ Frontend (Next.js 14)
- App Router структура
- TypeScript конфигурация
- Tailwind CSS + shadcn/ui готовы к использованию
- Providers (React Query, Toast notifications)
- SEO настройки (metadata, OpenGraph)
- 301 редиректы со старого сайта
- Analytics заготовки (Яндекс.Метрика, GTM)

### ✅ Документация
- Политики безопасности (OWASP ASVS L2, 152-ФЗ)
- IAM документация
- Руководство по деплою на продакшн
- README с полным описанием проекта

## 🚧 Что нужно доработать

### Критичные задачи (MVP)

#### Backend
1. **Cases Module** — полная реализация:
   - CRUD операций для дел
   - Управление этапами (CaseStage)
   - Автоматическое обновление прогресса
   - Уведомления при смене статуса

2. **Documents Module**:
   - Загрузка файлов (multer/multipart)
   - Валидация MIME-типов
   - Антивирус сканирование (ClamAV или аналог)
   - EXIF strip для изображений
   - Подписанные URL для скачивания
   - Версионность документов

3. **Messages Module** (Чат):
   - WebSocket/Socket.io реализация
   - Сохранение сообщений
   - Уведомления о новых сообщениях
   - Поддержка вложений

4. **Notifications Module**:
   - Шаблоны уведомлений
   - Отправка через Email/SMS/Telegram
   - Очереди (BullMQ)
   - Retry logic
   - Планирование (напоминания о заседаниях)

5. **Payments Module**:
   - Интеграция с ЮKassa
   - Обработка вебхуков
   - Идемпотентность платежей
   - График рассрочки
   - Напоминания об оплате

6. **Tasks Module**:
   - CRUD задач
   - Автоматическая пометка просроченных
   - Уведомления о приближающихся дедлайнах

7. **Hearings Module**:
   - CRUD судебных заседаний
   - Экспорт в .ics (календарь)
   - Напоминания

#### Интеграции
1. **SMS Service** — реализовать с реальным провайдером (SMS.RU/Twilio)
2. **Email Service** — настроить SMTP, шаблоны писем
3. **Telegram Bot**:
   - Команды (/start, /status, /documents, etc.)
   - Привязка аккаунта (/connect)
   - Уведомления
4. **1C Integration** (SOAP):
   - Синхронизация клиентов
   - Создание договоров
   - Получение платежей
5. **Bitrix24** (REST):
   - Синхронизация лидов/сделок
   - Двусторонняя синхронизация
6. **ЮKassa**:
   - Создание платежей
   - Обработка вебхуков
   - Возвраты

#### Frontend
1. **Публичные страницы**:
   - ✅ Главная (с калькулятором банкротства) — требует верстки
   - ⏳ Услуги (`/services/*`)
   - ⏳ Команда (`/team`)
   - ⏳ Кейсы и отзывы (`/cases`)
   - ⏳ Блог (`/blog`)
   - ⏳ Контакты (`/contacts`)
   - ⏳ Документы (`/documents/*`)

2. **Личный кабинет клиента** (`/cabinet`):
   - Аутентификация (OTP форма)
   - Дашборд
   - Профиль
   - Документы (загрузка, просмотр)
   - Чат с юристом
   - Календарь (заседания, задачи)

3. **Кабинет юриста** (`/cabinet` с LAWYER ролью):
   - Список дел
   - Карточка дела (полная информация)
   - Управление документами
   - Чат с клиентом
   - Создание задач и заседаний

4. **Админ-панель** (`/admin`):
   - Управление пользователями
   - Просмотр всех дел
   - Назначение юристов
   - Аудит-лог
   - Настройки системы

5. **UI компоненты** (shadcn/ui):
   - Button, Input, Form
   - Card, Modal, Tabs
   - Calendar, DatePicker
   - Toast, Alert
   - FileUpload
   - Chat interface
   - Timeline (для этапов дела)

#### Безопасность
1. **Шифрование ПДн** — middleware для Prisma
2. **File Upload Security**:
   - Антивирус интеграция
   - EXIF strip
   - Размер/тип валидация
3. **Rate Limiting** — детальная настройка по эндпоинтам
4. **CSRF Protection** — токены для форм
5. **Audit Logging** — расширить покрытие

#### Тестирование
1. **E2E Tests** (Playwright):
   - Аутентификация
   - Калькулятор
   - Загрузка документов
   - Чат
   - Календарь
   - Платежи
2. **Security Tests**:
   - Brute-force защита
   - IDOR
   - XSS/CSRF
   - File upload abuse
3. **Unit Tests** — покрытие сервисов ≥80%

#### Дополнительные функции
1. **GPT Contract Analysis** — анализ договоров через OpenAI API
2. **Onboarding Tour** — приветственный тур для новых пользователей
3. **Multi-language** (RU/EN) — i18n
4. **Dark Mode** — переключатель темы
5. **PWA** — offline support (опционально)

## 📋 Приоритетный план разработки

### Неделя 1-2: Backend Core
- [ ] Cases Module (полная реализация)
- [ ] Documents Module (загрузка, валидация)
- [ ] Messages Module (WebSocket чат)
- [ ] Notifications Module (основные каналы)

### Неделя 3: Frontend Public
- [ ] Главная страница (верстка)
- [ ] Калькулятор банкротства
- [ ] Форма захвата лида
- [ ] Услуги
- [ ] Контакты

### Неделя 4: Frontend Cabinet
- [ ] Аутентификация (OTP форма)
- [ ] Дашборд клиента
- [ ] Профиль и настройки
- [ ] Документы (UI)

### Неделя 5: Интеграции
- [ ] SMS Service (реальный провайдер)
- [ ] Email Service (SMTP)
- [ ] Telegram Bot (основные команды)
- [ ] ЮKassa (платежи)

### Неделя 6: Тестирование и безопасность
- [ ] E2E тесты (критичные пути)
- [ ] Security hardening
- [ ] Penetration testing
- [ ] Документация

### Неделя 7-8: Полировка и деплой
- [ ] UI/UX доработки
- [ ] Производительность
- [ ] SEO оптимизация
- [ ] Продакшн деплой

## 🛠 Команды для разработки

### Начало работы

```bash
# Установка зависимостей
cd backend && npm install
cd frontend && npm install

# Запуск в dev режиме (Docker)
docker-compose up -d

# Или локально
cd backend && npm run start:dev
cd frontend && npm run dev
```

### Работа с БД

```bash
# Генерация Prisma Client
cd backend
npx prisma generate

# Создание миграции
npx prisma migrate dev --name <migration_name>

# Применение миграций
npx prisma migrate deploy

# Prisma Studio (GUI)
npx prisma studio

# Seed данных
npx prisma db seed
```

### Тестирование

```bash
# Backend unit tests
cd backend
npm run test

# E2E tests
npm run test:e2e

# Frontend tests
cd frontend
npm run test

# Playwright E2E
npm run test:e2e
```

### Линтинг и форматирование

```bash
# Backend
cd backend
npm run lint
npm run format

# Frontend
cd frontend
npm run lint
```

## 📚 Полезные ссылки

- [Prisma Docs](https://www.prisma.io/docs/)
- [NestJS Docs](https://docs.nestjs.com/)
- [Next.js 14 Docs](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)

## 🐛 Known Issues / TODO

- [ ] Frontend: Создать все публичные страницы
- [ ] Backend: Реализовать полные CRUD для всех сущностей
- [ ] Интеграции: Подключить реальные внешние сервисы
- [ ] Security: Внедрить антивирус для файлов
- [ ] Testing: Написать полноценные E2E тесты
- [ ] Docs: Дополнить API документацию (Swagger)

## 📞 Контакты команды

- **Tech Lead**: [имя]
- **Backend Dev**: [имя]
- **Frontend Dev**: [имя]
- **DevOps**: [имя]
- **QA**: [имя]

---

**Версия**: 1.0 (MVP Phase 1)
**Дата**: 2025-01-XX
