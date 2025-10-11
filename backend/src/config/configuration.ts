export default () => ({
  port: parseInt(process.env.PORT, 10) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  database: {
    url: process.env.DATABASE_URL,
  },

  redis: {
    host: process.env.REDIS_HOST || 'redis',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD,
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'changeme-secret-key',
    accessTokenExpiration: process.env.JWT_EXPIRATION || '15m',
    refreshTokenExpiration: process.env.JWT_REFRESH_EXPIRATION || '30d',
  },

  encryption: {
    key: process.env.ENCRYPTION_KEY,
  },

  otp: {
    expiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES, 10) || 5,
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS, 10) || 3,
  },

  sms: {
    provider: process.env.SMS_PROVIDER || 'sms_ru',
    apiKey: process.env.SMS_API_KEY,
    sender: process.env.SMS_SENDER || 'PRAVOVOI',
  },

  email: {
    smtp: {
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    },
    from: process.env.EMAIL_FROM || 'noreply@pravovoi-vyhod.ru',
  },

  oneC: {
    baseUrl: process.env.ONEC_BASE_URL,
    username: process.env.ONEC_USERNAME,
    password: process.env.ONEC_PASSWORD,
    database: process.env.ONEC_DATABASE,
    syncInterval: parseInt(process.env.ONEC_SYNC_INTERVAL, 10) || 3600000,
  },

  bitrix24: {
    webhookUrl: process.env.BITRIX24_WEBHOOK_URL,
    userId: process.env.BITRIX24_USER_ID || '1',
    syncEnabled: process.env.BITRIX24_SYNC_ENABLED === 'true',
  },

  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN,
    webhookUrl: process.env.TELEGRAM_WEBHOOK_URL,
  },

  yukassa: {
    shopId: process.env.YUKASSA_SHOP_ID,
    secretKey: process.env.YUKASSA_SECRET_KEY,
    returnUrl: process.env.YUKASSA_RETURN_URL,
    webhookUrl: process.env.YUKASSA_WEBHOOK_URL,
  },

  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4',
    maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS, 10) || 2000,
  },

  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 10485760, // 10MB
    allowedFileTypes: (process.env.ALLOWED_FILE_TYPES || '').split(','),
  },

  frontend: {
    url: process.env.FRONTEND_URL || 'http://localhost:3000',
  },

  security: {
    corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
  },
});
