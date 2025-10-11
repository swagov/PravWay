'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

const leadSchema = z.object({
  name: z.string().min(2, 'Введите ваше имя'),
  phone: z
    .string()
    .regex(/^(\+7|8)\d{10}$/, 'Введите корректный номер телефона'),
  consent: z.boolean().refine((val) => val === true, {
    message: 'Необходимо согласие на обработку данных',
  }),
});

type LeadFormData = z.infer<typeof leadSchema>;

interface LeadCaptureFormProps {
  onSuccess?: () => void;
}

export function LeadCaptureForm({ onSuccess }: LeadCaptureFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
  });

  const onSubmit = async (data: LeadFormData) => {
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name,
          phone: data.phone,
          source: 'calculator',
        }),
      });

      if (!response.ok) {
        throw new Error('Ошибка отправки заявки');
      }

      toast.success('Заявка отправлена!', {
        description: 'Мы свяжемся с вами в ближайшее время.',
      });

      reset();
      onSuccess?.();
    } catch (error) {
      toast.error('Ошибка', {
        description: 'Не удалось отправить заявку. Попробуйте позже.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Получить консультацию
      </h3>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Name field */}
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            Ваше имя
          </label>
          <input
            {...register('name')}
            type="text"
            id="name"
            placeholder="Иван Иванов"
            className={`w-full px-4 py-3 border ${
              errors.name
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
            } rounded-lg focus:ring-2 focus:border-transparent dark:bg-gray-700 dark:text-white`}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        {/* Phone field */}
        <div>
          <label
            htmlFor="phone"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            Номер телефона
          </label>
          <input
            {...register('phone')}
            type="tel"
            id="phone"
            placeholder="+7 (900) 123-45-67"
            className={`w-full px-4 py-3 border ${
              errors.phone
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
            } rounded-lg focus:ring-2 focus:border-transparent dark:bg-gray-700 dark:text-white`}
          />
          {errors.phone && (
            <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
          )}
        </div>

        {/* Consent checkbox */}
        <div className="flex items-start">
          <input
            {...register('consent')}
            type="checkbox"
            id="consent"
            className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="consent" className="ml-2 text-sm text-gray-600 dark:text-gray-400">
            Я согласен на{' '}
            <a
              href="/documents/privacy"
              target="_blank"
              className="text-blue-600 hover:underline"
            >
              обработку персональных данных
            </a>{' '}
            и получение информационных сообщений
          </label>
        </div>
        {errors.consent && (
          <p className="text-sm text-red-600">{errors.consent.message}</p>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold rounded-xl transition-all hover:scale-105 active:scale-95 disabled:scale-100"
        >
          {isSubmitting ? 'Отправка...' : 'Отправить заявку'}
        </button>

        {/* Privacy notice */}
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          Нажимая кнопку, вы соглашаетесь с{' '}
          <a href="/documents/privacy" target="_blank" className="underline">
            политикой конфиденциальности
          </a>
          . Ваши данные защищены и не передаются третьим лицам.
        </p>
      </form>
    </div>
  );
}
