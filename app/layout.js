import '../styles/globals.css';
import { AvatarProvider } from '../components/AvatarContext';

export const metadata = {
  title: 'Quita — Menos dívidas. Mais vida.',
  description: 'App de gestão de dívidas pessoais com plano inteligente de quitação',
  themeColor: '#0C2340',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="icon" href="/logo.png" type="image/png" />
      </head>
      <body>
        <div id="app-shell">
          <AvatarProvider>
            {children}
          </AvatarProvider>
        </div>
      </body>
    </html>
  );
}
