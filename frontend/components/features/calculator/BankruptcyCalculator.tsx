'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { LeadCaptureForm } from './LeadCaptureForm';

type Answer = 'yes' | 'no' | null;

interface Question {
  id: number;
  text: string;
  description?: string;
}

const questions: Question[] = [
  {
    id: 1,
    text: 'Сумма задолженности превышает 300 000 ₽?',
    description: 'Учитываются все долги: кредиты, займы, налоги, коммунальные платежи',
  },
  {
    id: 2,
    text: 'Есть просрочки по платежам более 3 месяцев?',
    description: 'Хотя бы по одному кредиту или займу',
  },
  {
    id: 3,
    text: 'Доход позволяет выплачивать менее 50% от ежемесячных платежей?',
    description: 'Или доход полностью отсутствует',
  },
];

interface ResultData {
  type: 'positive' | 'neutral' | 'negative';
  title: string;
  description: string;
  icon: React.ReactNode;
}

export function BankruptcyCalculator() {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([null, null, null]);
  const [showResult, setShowResult] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);

  const handleAnswer = (answer: 'yes' | 'no') => {
    const newAnswers = [...answers];
    newAnswers[currentStep] = answer;
    setAnswers(newAnswers);

    if (currentStep < questions.length - 1) {
      setTimeout(() => setCurrentStep(currentStep + 1), 300);
    } else {
      setTimeout(() => setShowResult(true), 300);
    }
  };

  const resetCalculator = () => {
    setCurrentStep(0);
    setAnswers([null, null, null]);
    setShowResult(false);
    setShowLeadForm(false);
  };

  const yesCount = answers.filter((a) => a === 'yes').length;

  const getResult = (): ResultData => {
    if (yesCount >= 2) {
      return {
        type: 'positive',
        title: 'Процедура банкротства вам подходит',
        description:
          'С высокой вероятностью банкротство поможет решить вашу ситуацию. Для точной оценки необходим анализ документов.',
        icon: <CheckCircle2 className="w-16 h-16 text-green-500" />,
      };
    } else if (yesCount === 1) {
      return {
        type: 'neutral',
        title: 'Требуется дополнительный анализ вашей ситуации',
        description:
          'Рекомендуем получить консультацию для выбора оптимального решения вашей проблемы.',
        icon: <AlertCircle className="w-16 h-16 text-yellow-500" />,
      };
    } else {
      return {
        type: 'negative',
        title: 'Рассмотрите альтернативные варианты',
        description:
          'Возможно, вам подойдут другие способы урегулирования долгов. Рекомендуем получить консультацию для выбора оптимального решения.',
        icon: <XCircle className="w-16 h-16 text-red-500" />,
      };
    }
  };

  const result = showResult ? getResult() : null;

  if (showLeadForm) {
    return (
      <div className="w-full max-w-2xl mx-auto" data-testid="lead-form">
        <LeadCaptureForm onSuccess={() => setShowLeadForm(false)} />
        <button
          onClick={resetCalculator}
          className="mt-4 text-sm text-gray-600 hover:text-gray-900 underline"
        >
          Вернуться к калькулятору
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
        {!showResult ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
            >
              {/* Progress bar */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Шаг {currentStep + 1} из {questions.length}
                  </span>
                  <span className="text-sm text-gray-500">
                    {Math.round(((currentStep + 1) / questions.length) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${((currentStep + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question */}
              <div className="mb-8">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
                  {questions[currentStep].text}
                </h3>
                {questions[currentStep].description && (
                  <p className="text-gray-600 dark:text-gray-400">
                    {questions[currentStep].description}
                  </p>
                )}
              </div>

              {/* Answers */}
              <div className="flex gap-4">
                <button
                  onClick={() => handleAnswer('yes')}
                  className="flex-1 py-4 px-6 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-all hover:scale-105 active:scale-95"
                  data-testid="answer-yes"
                >
                  Да
                </button>
                <button
                  onClick={() => handleAnswer('no')}
                  className="flex-1 py-4 px-6 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-all hover:scale-105 active:scale-95"
                  data-testid="answer-no"
                >
                  Нет
                </button>
              </div>

              {/* Previous answers */}
              {currentStep > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex gap-2">
                    {answers.slice(0, currentStep).map((answer, idx) => (
                      <div
                        key={idx}
                        className={`flex-1 text-center py-2 rounded-lg text-sm ${
                          answer === 'yes'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                        }`}
                      >
                        Вопрос {idx + 1}: {answer === 'yes' ? 'Да' : 'Нет'}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="text-center"
            data-testid="calculator-result"
          >
            {/* Result icon */}
            <div className="flex justify-center mb-6">{result?.icon}</div>

            {/* Result title */}
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              {result?.title}
            </h2>

            {/* Result description */}
            <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
              {result?.description}
            </p>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => setShowLeadForm(true)}
                className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all hover:scale-105 active:scale-95"
                data-testid="get-consultation"
              >
                Получить консультацию
              </button>
              <button
                onClick={resetCalculator}
                className="px-8 py-4 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold rounded-xl transition-all hover:scale-105 active:scale-95"
                data-testid="restart-calculator"
              >
                Пройти тест заново
              </button>
            </div>

            {/* Summary */}
            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Ваши ответы: {answers.map((a, i) => `${i + 1}. ${a === 'yes' ? 'Да' : 'Нет'}`).join(', ')}
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
