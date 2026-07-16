import type { Metadata, Viewport } from 'next';
import './globals.css';
import HeavyEffectsWrapper from './components/HeavyEffectsWrapper';
import AppLoaderWrapper from './components/AppLoaderWrapper';
import AntiCopyProtection from './components/AntiCopyProtection';
import ThemeInjector from './components/ThemeInjector';
import { loadTheme } from '@/lib/theme';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export async function generateMetadata(): Promise<Metadata> {
  const theme = await loadTheme();
  return {
    title: theme.siteTitle,
    description: theme.siteDescription,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await loadTheme();

  return (
    <html lang="pt-BR">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700;900&family=Noto+Sans+Runic&family=Rajdhani:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeInjector colors={theme.colors} />
        <div className="grain"></div>
        <div className="vignette"></div>
        <HeavyEffectsWrapper />
        <AntiCopyProtection />
        <AppLoaderWrapper />
        {children}
      </body>
    </html>
  );
}
