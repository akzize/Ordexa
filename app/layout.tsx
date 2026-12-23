import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { DocProvider } from '@/context/DocContext';
import { OrdexaProvider } from '@/context/OrdexaContext';
import { TaskProvider } from '@/context/TaskContext';
import { AuthProvider } from '@/context/AuthContext';
import { WorkspaceProvider } from '@/context/WorkspaceContext';
import { AuthGate } from '@/components/AuthGate';
import { RouteProgressBar, RouteTransitionProvider } from '@/components/RouteTransitionManager';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Ordexa — Team Workspace & Docs',
  description: 'Team workspace for projects, tasks, a calendar and documents.',
  openGraph: {
    title: 'Ordexa — Team Workspace & Docs',
    description: 'Team workspace for projects, tasks, a calendar and documents.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ordexa — Team Workspace & Docs',
    description: 'Team workspace for projects, tasks, a calendar and documents.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container"
        suppressHydrationWarning
      >
        <AuthProvider>
          <WorkspaceProvider>
            <OrdexaProvider>
              <TaskProvider>
                <DocProvider>
                  <RouteTransitionProvider>
                    <RouteProgressBar />
                    <AuthGate>{children}</AuthGate>
                  </RouteTransitionProvider>
                </DocProvider>
              </TaskProvider>
            </OrdexaProvider>
          </WorkspaceProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
