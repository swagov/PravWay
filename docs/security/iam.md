# Управление идентификацией и доступом (IAM)

## Аутентификация

### OTP по SMS (Passwordless)

**Реализация**: `backend/src/modules/auth/auth.service.ts`

1. **Запрос OTP** (`POST /api/auth/login`):
   - Пользователь вводит номер телефона
   - Система генерирует 6-значный код (криптографически случайный)
   - Код хэшируется (SHA-256) перед сохранением в БД
   - Отправка по SMS через провайдера
   - Срок жизни: 5 минут
   - Rate limiting: 3 запроса / 15 минут / номер

2. **Проверка OTP** (`POST /api/auth/verify-otp`):
   - Пользователь вводит полученный код
   - Система проверяет хэш кода
   - Максимум 3 попытки на один код
   - При успехе: выдача JWT токенов

3. **Защита от brute-force**:
   ```typescript
   // Rate limiting
   @Throttle({ default: { limit: 3, ttl: 900000 } }) // 3 requests / 15 min
   
   // Проверка в БД
   const recentOtps = await prisma.otpCode.count({
     where: {
       phone: normalizedPhone,
       createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) }
     }
   });
   if (recentOtps >= 3) throw TooManyRequestsException();
   ```

### JWT токены

**Access Token**:
- Срок жизни: 15 минут
- Передача: `Authorization: Bearer <token>` header
- Payload:
  ```json
  {
    "sub": "user_id",
    "phone": "+79001234567",
    "role": "CLIENT",
    "iat": 1234567890,
    "exp": 1234568790
  }
  ```

**Refresh Token**:
- Срок жизни: 30 дней
- Хранение: HttpOnly Cookie (Secure, SameSite=Strict)
- Ротация: новый refresh при каждом обновлении
- Отзыв: удаление из таблицы `sessions` при logout

**Безопасность**:
```typescript
// HttpOnly cookie предотвращает XSS-атаки
res.cookie('refreshToken', token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 30 * 24 * 60 * 60 * 1000
});
```

## Авторизация

### Ролевая модель (RBAC)

```typescript
enum UserRole {
  CLIENT,    // Клиент — доступ только к своим данным
  LAWYER,    // Юрист — доступ к делам своих клиентов
  ADMIN      // Администратор — полный доступ
}
```

### Guards и Decorators

```typescript
// Защита маршрута
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.LAWYER, UserRole.ADMIN)

// Получение текущего пользователя
@CurrentUser() user: User
```

### Матрица доступа

| Ресурс          | CLIENT | LAWYER | ADMIN |
|----------------|--------|--------|-------|
| Свой профиль    | RW     | R      | RW    |
| Чужой профиль   | —      | R (свои клиенты) | RW |
| Свои документы  | RW     | R      | RW    |
| Чужие документы | —      | R (свои клиенты) | RW |
| Создать дело    | —      | RW     | RW    |
| Платежи         | R      | R      | RW    |
| Настройки системы | —    | —      | RW    |

**Реализация проверки владения**:
```typescript
// В сервисе
async canUserAccessDocument(user: User, document: Document): Promise<boolean> {
  if (user.role === UserRole.ADMIN) return true;
  
  if (user.role === UserRole.LAWYER) {
    const case = await prisma.case.findFirst({
      where: { id: document.caseId, lawyerId: user.id }
    });
    return !!case;
  }
  
  if (user.role === UserRole.CLIENT) {
    const case = await prisma.case.findFirst({
      where: { id: document.caseId, client: { userId: user.id } }
    });
    return !!case;
  }
  
  return false;
}
```

## Управление сессиями

### Ограничения

- **Максимум 3 активных устройства** на пользователя
- **Автоматический logout** при неактивности (опционально, настраивается)
- **Принудительный logout** всех сессий при смене критичных данных

### Хранение

```prisma
model Session {
  id           String   @id
  userId       String
  refreshToken String   @unique
  deviceInfo   String?  // User-Agent
  ipAddress    String?
  fingerprint  String?  // Device fingerprint (опционально)
  expiresAt    DateTime
  lastUsedAt   DateTime
}
```

### Отзыв токенов

```typescript
// Logout конкретной сессии
async logout(userId: string, refreshToken?: string) {
  await prisma.session.deleteMany({
    where: { userId, refreshToken }
  });
}

// Logout всех сессий
async logoutAll(userId: string) {
  await prisma.session.deleteMany({
    where: { userId }
  });
}
```

## Аудит аутентификации

Все события аутентификации логируются:

```typescript
await prisma.auditLog.create({
  data: {
    userId: user.id,
    action: 'LOGIN', // или 'LOGOUT', 'LOGIN_FAILED'
    entityType: 'User',
    entityId: user.id,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  }
});
```

## Дополнительные меры

### Device Fingerprinting (опционально, Phase 2)

- Сбор характеристик браузера/устройства
- Уведомление при входе с нового устройства
- Требование повторной OTP-верификации

### Two-Factor Authentication (Phase 2)

- Поддержка TOTP (Google Authenticator)
- Backup codes
- Настройка в `UserSettings.twoFactorEnabled`

## Тестирование

### Security Tests

```bash
# Тест: brute-force OTP
npm run test:security -- auth.brute-force

# Тест: истечение токенов
npm run test:security -- auth.token-expiry

# Тест: IDOR (Insecure Direct Object Reference)
npm run test:security -- auth.idor
```

### Penetration Testing Checklist

- [ ] Brute-force OTP
- [ ] Обход rate limiting
- [ ] Подделка JWT
- [ ] Session fixation
- [ ] CSRF на logout
- [ ] Параллельные сессии
- [ ] Доступ к чужим ресурсам (IDOR)
