# Data Ownership Matrix

Определяет "источник истины" для каждой категории данных и правила синхронизации между системами.

## Категории данных

### 1. Маркетинг и лиды

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| Лид с сайта | Bitrix24 | Наша БД (read-only) | Webhook → | Real-time |
| Статус лида | Bitrix24 | Наша БД | Webhook → | Real-time |
| История звонков | Bitrix24 | — | — | — |
| Email-кампании | Bitrix24 | — | — | — |

**Правило**: Все изменения лидов только в Bitrix24. Наша система читает для аналитики.

### 2. Сделки (после перевода из лида)

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| Сделка | Bitrix24 | Наша БД (Case) | Двусторонняя | Real-time |
| Статус сделки | Bitrix24 | Case.status (маппинг) | Webhook → | Real-time |
| Ответственный | Bitrix24 | Case.lawyerId | Webhook → | Real-time |
| Стоимость услуги | Bitrix24 | — | — | — |

**Правило**: Создание Case у нас → создание/обновление сделки в Bitrix24. Смена статуса в Bitrix24 → обновление у нас.

**Маппинг статусов**:
```typescript
Bitrix24 → Наша БД
'NEW' → DRAFT
'ANALYSIS' → ANALYSIS
'IN_WORK' → IN_PROGRESS
'SUCCESS' → COMPLETED
'FAILED' → REJECTED
```

### 3. Клиенты (физлица)

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| ФИО, телефон | Наша БД | Bitrix24 (контакт) | ← Webhook | При регистрации |
| Email | Наша БД | Bitrix24 | ← Webhook | При обновлении |
| Паспортные данные | Наша БД (шифрованные) | 1С (контрагент) | → SOAP | При создании Case |
| ИНН, СНИЛС | Наша БД | 1С | → SOAP | При создании Case |
| Адреса | Наша БД | 1С | → SOAP | При создании Case |

**Правило**: ПДн клиентов хранятся только у нас (зашифрованные). В Bitrix24 и 1С отправляем минимум для идентификации.

### 4. Дела о банкротстве

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| Статус дела | Наша БД | Bitrix24 (сделка) | ← Webhook | Real-time |
| Этапы (CaseStage) | Наша БД | — | — | — |
| Прогресс (%) | Наша БД | — | — | — |
| Номер дела в суде | Наша БД | — | — | — |
| Кредиторы | Наша БД | — | — | — |
| Судебные заседания | Наша БД | — | — | — |

**Правило**: Вся операционная информация по делу — только у нас. Bitrix24 получает только общий статус.

### 5. Договоры и финансы

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| Договор | 1С | Наша БД (номер договора) | ← SOAP | При создании |
| Сумма договора | 1С | Bitrix24 (сделка) | — | — |
| Платежи | 1С | Наша БД (Payment) | ← SOAP | Ежечасно + webhook |
| Рассрочка | 1С | Наша БД (график) | ← SOAP | При создании |
| Баланс | 1С | Наша БД | ← SOAP | Ежечасно |

**Правило**: Все финансовые операции отражаются в 1С. Мы синхронизируем статусы платежей для отображения клиенту.

### 6. Документы

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| Файлы | S3/MinIO | — | — | — |
| Метаданные | Наша БД | — | — | — |
| Статус проверки | Наша БД | — | — | — |
| Версии | Наша БД | — | — | — |

**Правило**: Все документы хранятся только у нас. Не отправляем в 1С/Bitrix24.

### 7. Коммуникации

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| Чат (Message) | Наша БД | — | — | — |
| Уведомления | Наша БД | — | — | — |
| Задачи | Наша БД | — | — | — |
| Email-история | Bitrix24 | Наша БД (лог) | Webhook → | Real-time |

**Правило**: Внутренние коммуникации — только у нас. Email-кампании из Bitrix24 логируются у нас.

### 8. Аналитика и отчетность

| Данные | Source of Truth | Вторичные системы | Sync | Частота |
|--------|----------------|-------------------|------|---------|
| Воронка продаж | Bitrix24 | Наша БД (дашборды) | Webhook → | Real-time |
| Финансовые отчеты | 1С | — | — | — |
| Операционные метрики | Наша БД | — | — | — |

---

## Правила разрешения конфликтов

### Конфликт 1: Разные статусы в Bitrix24 и у нас

**Сценарий**: Менеджер меняет статус сделки в Bitrix24 на "Проиграна", но у нас дело в статусе "В процессе".

**Решение**: Приоритет у Bitrix24 для статуса сделки. Автоматически обновляем Case.status на основе маппинга. Создаем уведомление юристу.

### Конфликт 2: Разные суммы в 1С и у нас

**Сценарий**: В 1С сумма договора изменилась (допсоглашение), но у нас старая.

**Решение**: Приоритет у 1С. Ежечасная синхронизация обновит данные. Создаем аудит-запись о расхождении.

### Конфликт 3: Дублирование клиента

**Сценарий**: Клиент уже есть в Bitrix24 (по телефону), но регистрируется на сайте повторно.

**Решение**: 
1. При регистрации проверяем наличие в Bitrix24 по телефону (API запрос).
2. Если найден → связываем существующего (CrmSync).
3. Если не найден → создаем нового.

---

## Синхронизация: Детальные сценарии

### Сценарий A: Новый лид с сайта

```mermaid
sequenceDiagram
    participant Client
    participant Frontend
    participant Backend
    participant Bitrix24

    Client->>Frontend: Заполняет форму лида
    Frontend->>Backend: POST /api/leads
    Backend->>Bitrix24: REST API - создать лид
    Bitrix24-->>Backend: leadId
    Backend->>Backend: Сохранить CrmSync (Lead, leadId)
    Backend-->>Frontend: Success
    Frontend-->>Client: "Спасибо, мы свяжемся"
```

### Сценарий B: Сделка → Создание дела

```mermaid
sequenceDiagram
    participant Bitrix24
    participant Backend
    participant 1C
    participant DB

    Bitrix24->>Backend: Webhook (сделка → "В работе")
    Backend->>Backend: Найти/создать User по телефону
    Backend->>DB: Создать Client
    Backend->>DB: Создать Case (status=DRAFT)
    Backend->>1C: SOAP - syncClient (создать контрагента)
    1C-->>Backend: clientId (1C)
    Backend->>DB: Сохранить CrmSync (Client, clientId)
    Backend->>1C: SOAP - createContract
    1C-->>Backend: contractNumber
    Backend->>DB: Обновить Case (номер договора)
    Backend->>DB: Сохранить CrmSync (Case, contractNumber)
    Backend->>Backend: NotificationService (приветственное письмо)
```

### Сценарий C: Ежечасная синхронизация платежей

```mermaid
sequenceDiagram
    participant Scheduler
    participant Backend
    participant 1C
    participant DB

    Scheduler->>Backend: Cron (каждый час)
    Backend->>DB: Найти все Case с активными договорами
    loop Для каждого договора
        Backend->>1C: SOAP - fetchPayments(contractNumber)
        1C-->>Backend: payments[]
        Backend->>DB: Обновить Payment (status, amount, date)
        alt Новый платеж
            Backend->>Backend: NotificationService (клиенту)
        end
    end
```

---

## API Контракты синхронизации

### Bitrix24 Webhooks

**Endpoint**: `POST /webhooks/bitrix24`

**Payload (новый лид)**:
```json
{
  "event": "ONCRMLEAD_ADD",
  "data": {
    "FIELDS": {
      "ID": "123",
      "TITLE": "Лид с сайта",
      "NAME": "Иван",
      "LAST_NAME": "Иванов",
      "PHONE": [{"VALUE": "+79001234567"}],
      "EMAIL": [{"VALUE": "test@example.com"}]
    }
  }
}
```

**Payload (сделка перешла в работу)**:
```json
{
  "event": "ONCRMDEALADD",
  "data": {
    "FIELDS": {
      "ID": "456",
      "STAGE_ID": "C1:IN_WORK",
      "ASSIGNED_BY_ID": "10",
      "OPPORTUNITY": "50000"
    }
  }
}
```

### 1C SOAP

**syncClient (создание контрагента)**:
```xml
<soap:Envelope>
  <soap:Body>
    <CreateCounterparty>
      <Name>Иванов Иван Иванович</Name>
      <INN>123456789012</INN>
      <Phone>+79001234567</Phone>
    </CreateCounterparty>
  </soap:Body>
</soap:Envelope>
```

**Response**:
```xml
<CreateCounterpartyResponse>
  <CounterpartyId>00001234-5678-90ab-cdef-000000000001</CounterpartyId>
</CreateCounterpartyResponse>
```

---

## Таблица CrmSync

Используется для отслеживания связей между нашими сущностями и внешними системами.

```prisma
model CrmSync {
  id           String   @id
  entityType   String   // "Client", "Case", "Lead"
  entityId     String   // ID в нашей БД
  crmSystem    String   // "bitrix24", "1c"
  crmEntityId  String   // ID во внешней системе
  lastSyncedAt DateTime?
  syncStatus   String?  // "success", "failed", "pending"
  syncError    String?
  
  @@unique([crmSystem, crmEntityId])
  @@index([entityType, entityId])
}
```

**Примеры записей**:
```
entityType=Client, entityId=abc123, crmSystem=1c, crmEntityId=00001234-...
entityType=Case, entityId=def456, crmSystem=bitrix24, crmEntityId=456
entityType=Case, entityId=def456, crmSystem=1c, crmEntityId=DOG-2025-001
```

---

**Версия**: 1.0  
**Последнее обновление**: 2025-01-XX
