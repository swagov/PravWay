# 🚀 Быстрый старт — Правовой Выход

## Запуск проекта (Docker)

```bash
# 1. Настройка окружения
cp .env.example .env
# Отредактируйте .env (минимум: пароли для БД и Redis)

# 2. Запуск всех сервисов
docker-compose up -d

# 3. Применение миграций БД
docker-compose exec backend npx prisma migrate deploy

# 4. Заполнение тестовыми данными
docker-compose exec backend npx prisma db seed

# 5. Проверка
curl http://localhost:3001/health
curl http://localhost:3000

# Готово! 🎉
```

## Доступы

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Swagger Docs**: http://localhost:3001/api/docs
- **Prisma Studio**: `docker-compose exec backend npx prisma studio`

## Тестовые пользователи

После выполнения seed:
- **Admin**: +79001234567
- **Lawyer**: +79009876543
- **Client**: +79005555555

**OTP код** в dev режиме выводится в консоль:
```bash
docker-compose logs -f backend | grep "OTP Code"
```

## Локальная разработка (без Docker)

### Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Полезные команды

```bash
# Логи
docker-compose logs -f backend
docker-compose logs -f frontend

# Перезапуск
docker-compose restart backend
docker-compose restart frontend

# Остановка
docker-compose down

# Полная очистка (включая volumes)
docker-compose down -v

# Пересборка
docker-compose build
docker-compose up -d
```

## Документация

- [README.md](./README.md) — обзор проекта
- [DEVELOPMENT.md](./DEVELOPMENT.md) — руководство разработчика
- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — статус разработки
- [docs/deployment/production.md](./docs/deployment/production.md) — деплой на продакшн

## Помощь

При возникновении проблем:
1. Проверьте логи: `docker-compose logs`
2. Проверьте статус сервисов: `docker-compose ps`
3. Проверьте .env файл (все ли переменные заданы)
4. Убедитесь, что порты 3000, 3001, 5432, 6379 свободны

## Следующие шаги

После успешного запуска см. [DEVELOPMENT.md](./DEVELOPMENT.md) для:
- Реализации недостающих модулей
- Создания frontend страниц
- Настройки интеграций
- Написания тестов
