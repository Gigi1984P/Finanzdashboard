import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Finanzdashboard',
  description: 'Persönliches Finanzdashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
