# Системная Архитектура — Правовой Выход

## Обзор системы

**Правовой Выход** — это полнофункциональная LegalTech платформа для управления делами о банкротстве физических лиц, включающая публичный веб-сайт, личный кабинет клиентов и внутренние инструменты для юристов и администраторов.

## Архитектурные слои

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND LAYER                          │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐ │
│  │ Public Website   │  │ Client Cabinet   │  │ Admin/Lawyer  │ │
│  │ (Next.js SSR)    │  │ (Next.js CSR)    │  │ Panel         │ │
│  └──────────────────┘  └──────────────────┘  └───────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              ↓ HTTPS/WSS
┌─────────────────────────────────────────────────────────────────┐
│                      NGINX REVERSE PROXY                        │
│  • Rate Limiting  • SSL Termination  • Static Cache            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                       BACKEND LAYER (NestJS)                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│  │   Auth   │ │  Cases   │ │Documents │ │ Payments │          │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│  │ Messages │ │Notifications│ Webhooks │ │Integrations│        │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘          │
└─────────────────────────────────────────────────────────────────┘
                    ↓                    ↓
┌───────────────────────┐    ┌──────────────────────────┐
│   PostgreSQL + Prisma │    │    Redis + BullMQ        │
│   • Main Data Store   │    │    • Sessions/Cache      │
│   • Encrypted PII     │    │    • Job Queues          │
└───────────────────────┘    └──────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────────┐
│                    EXTERNAL INTEGRATIONS                        │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐       │
│  │  1C    │ │Bitrix24│ │ЮKassa  │ │Telegram│ │OpenAI  │       │
│  │ (SOAP) │ │ (REST) │ │(webhook│ │  Bot   │ │  API   │       │
│  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘       │
└─────────────────────────────────────────────────────────────────┘
           ↓                          ↓
┌──────────────────┐       ┌──────────────────────┐
│  MinIO/S3        │       │  SMTP/SMS Provider   │
│  • Documents     │       │  • OTP               │
│  • SSE Encrypted │       │  • Notifications     │
└──────────────────┘       └──────────────────────┘
```

## Source of Truth (Истина данных)

| Категория данных | Source of Truth | Sync Direction | Частота |
|-----------------|----------------|----------------|---------|
| Лиды/Сделки | Bitrix24 | Двусторонняя | Real-time webhook |
| Договоры/Платежи | 1С | От 1С к нам | Ежечасно + webhook |
| Дела/Документы | Наша БД | — | — |
| Чат/Уведомления | Наша БД | — | — |
| Файлы | S3/MinIO | — | — |

### Принципы синхронизации

1. **Bitrix24 (CRM)** — основной источник для лидов и сделок:
   - Новый лид с сайта → создается в Bitrix24
   - Смена статуса сделки в Bitrix24 → обновляется статус Case у нас
   - При создании Case у нас → создается/обновляется сделка в Bitrix24

2. **1С (Учет)** — основной источник для финансов:
   - При создании Case → создается договор в 1С
   - Платежи отслеживаются в 1С
   - Периодическая синхронизация статуса платежей

3. **Наша БД** — источник истины для:
   - Операционных данных дел (статусы, этапы, прогресс)
   - Документов (метаданные, статусы проверки)
   - Коммуникаций (чат, уведомления)
   - Задач и заседаний

## Технологический стек

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript 5.3
- **Styling**: Tailwind CSS 3.4 + shadcn/ui
- **State**: React Query (server state), Zustand (local state)
- **Forms**: React Hook Form + Zod
- **Animations**: Framer Motion
- **Real-time**: Socket.io client

### Backend
- **Framework**: NestJS 10
- **Language**: TypeScript 5.3
- **Database**: PostgreSQL 15 + Prisma ORM
- **Cache/Queue**: Redis 7 + BullMQ
- **Auth**: JWT (access/refresh tokens)
- **Validation**: class-validator
- **API Docs**: Swagger/OpenAPI
- **Real-time**: Socket.io
- **Scheduling**: @nestjs/schedule

### Infrastructure
- **Containers**: Docker + Docker Compose
- **Reverse Proxy**: Nginx
- **File Storage**: MinIO/S3 (SSE encrypted)
- **Monitoring**: Prometheus + Grafana + Loki (Phase 2)
- **IaC**: Terraform + Ansible (Phase 2)

### External Services
- **CRM**: Bitrix24 REST API
- **ERP**: 1C SOAP API
- **Payments**: ЮKassa (REST + Webhooks)
- **Messaging**: Telegram Bot API
- **SMS**: SMS.RU / Twilio
- **Email**: SMTP (Yandex/Gmail)
- **AI**: OpenAI GPT-4 (contract analysis)

## Паттерны и практики

### Backend Patterns

1. **Модульная архитектура**
   - Каждый модуль самодостаточен (controllers, services, DTOs)
   - Dependency Injection через NestJS
   - Четкое разделение: domain ↔ application ↔ infrastructure

2. **Anti-Corruption Layer (ACL)**
   - Маппинг DTO внешних систем ↔ наши доменные модели
   - Изоляция от изменений в 1С/Bitrix24

3. **CQRS-lite** (опционально Phase 2)
   - Разделение команд (write) и запросов (read)
   - Оптимизация чтения через кэш

4. **Event-Driven** (частично)
   - События при смене статусов
   - Асинхронная обработка через очереди

5. **Circuit Breaker**
   - Защита от падения внешних сервисов
   - Graceful degradation

### Frontend Patterns

1. **Feature-Sliced Design**
   - Разделение по фичам, а не по типам (не pages/components, а features/)
   - Переиспользуемые UI компоненты в отдельном слое

2. **Compound Components**
   - Сложные компоненты (Калькулятор, Чат) разбиты на подкомпоненты
   - Общий контекст через Context API

3. **Optimistic Updates**
   - Мгновенный UI feedback (например, отправка сообщения)
   - Rollback при ошибке

4. **Code Splitting**
   - Lazy loading по роутам
   - Dynamic imports для тяжелых компонентов

## Data Flow Examples

### Пример 1: Регистрация и создание дела

```
1. Клиент заполняет калькулятор → оставляет телефон
2. Frontend → POST /api/leads (лид)
3. Backend → Webhook Bitrix24 (создание лида)
4. Менеджер в Bitrix24 переводит лид в сделку
5. Bitrix24 Webhook → Backend /webhooks/bitrix24
6. Backend создает User + Client + Case
7. Backend → 1С SOAP createContract
8. 1С возвращает номер договора
9. Backend сохраняет связь в CrmSync
10. Backend → NotificationService (приветственное письмо)
11. Клиент получает SMS/Email с инструкцией по входу
```

### Пример 2: Загрузка документа

```
1. Client → POST /api/documents/upload (multipart/form-data)
2. Backend → Валидация (MIME, размер)
3. Backend → Антивирус сканирование (ClamAV)
4. Backend → EXIF strip (если изображение)
5. Backend → Upload в S3 (зашифрованный)
6. Backend → Создание записи Document (status=PENDING_REVIEW)
7. Backend → NotificationService → Telegram юристу
8. Юрист проверяет → PATCH /api/documents/:id {status: APPROVED}
9. Backend → NotificationService → Клиенту (документ одобрен)
```

### Пример 3: Оплата через ЮKassa

```
1. Client → POST /api/payments (создание платежа)
2. Backend → ЮKassa API (создание платежа)
3. ЮKassa возвращает confirmation_url
4. Client перенаправляется на ЮKassa
5. Клиент оплачивает
6. ЮKassa → Webhook POST /webhooks/yukassa
7. Backend → Проверка подписи
8. Backend → Идемпотентность (WebhookLog.providerEventId)
9. Backend → Обновление Payment (status=PAID)
10. Backend → 1С SOAP (отметка платежа)
11. Backend → NotificationService → Клиенту (платеж получен)
```

## Масштабирование (будущее)

### Horizontal Scaling
- Stateless backend (сессии в Redis)
- Load balancer перед Nginx
- Read replicas для PostgreSQL
- Redis Cluster для очередей

### Performance Optimization
- CDN для статики frontend
- Database query optimization (индексы, N+1)
- Caching layer (Redis) для часто запрашиваемых данных
- Connection pooling (PgBouncer)

### Monitoring & Alerting
- APM (Sentry для ошибок)
- Metrics (Prometheus)
- Logs (Loki)
- Dashboards (Grafana)
- On-call rotation

## Security Layers

### Network Layer
- DDoS protection (провайдер)
- WAF (Web Application Firewall)
- Rate limiting (Nginx + NestJS)

### Application Layer
- OTP authentication
- JWT tokens (short-lived access, long-lived refresh)
- RBAC (роли + permissions)
- Input validation
- Output encoding

### Data Layer
- Encrypted PII (AES-256-GCM)
- Encrypted backups (GPG)
- Encrypted file storage (S3 SSE)
- Audit logs (immutable)

### Infrastructure Layer
- Secrets management (Vault/SOPS)
- Container security (rootless, read-only FS)
- Network segmentation
- Principle of least privilege

## Compliance

- **152-ФЗ (ПДн)**: Политики обработки, согласия, права субъектов
- **OWASP ASVS L2**: Application security verification
- **PCI DSS SAQ-A**: Платежи только через hosted checkout (никогда не касаемся карт)
- **GDPR-ready**: Data portability, right to be forgotten

## Версионирование API

- **URL versioning**: `/api/v1/...`
- **Backward compatibility**: минимум 6 месяцев поддержки старых версий
- **Deprecation warnings**: HTTP заголовок `X-API-Deprecation`

## Disaster Recovery

- **RTO (Recovery Time Objective)**: 4 часа
- **RPO (Recovery Point Objective)**: 24 часа
- **Backup frequency**: Ежедневно (БД), Непрерывно (файлы в S3)
- **Backup retention**: 30 дней (ежедневные), 1 год (ежемесячные)
- **DR testing**: Ежеквартально

---

**Версия документа**: 1.0  
**Последнее обновление**: 2025-01-XX  
**Ответственный**: Tech Lead
