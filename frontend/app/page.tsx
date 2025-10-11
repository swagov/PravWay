import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Главная',
};

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold text-center mb-8">
          Правовой Выход
        </h1>
        <p className="text-xl text-center text-muted-foreground">
          Система управления делами о банкротстве
        </p>
        
        <div className="mt-16 text-center">
          <p className="text-lg">
            🚧 Сайт находится в разработке
          </p>
          <p className="mt-4 text-muted-foreground">
            Основная инфраструктура и backend готовы.
            <br />
            Frontend страницы будут добавлены в ближайшее время.
          </p>
        </div>
      </div>
    </main>
  );
}
