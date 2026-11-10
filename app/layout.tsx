import type { Metadata } from 'next';
import {
    Instrument_Sans,
    Instrument_Serif,
    Oswald,
    Chivo_Mono,
    Baskervville,
    Newsreader,
} from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { AuthWrapper } from '@/components/providers/auth-wrapper';
import { TooltipProvider } from '@/components/ui/tooltip';

const instrumentSerif = Instrument_Serif({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-instrument',
});
const instrumentSans = Instrument_Sans({
    subsets: ['latin'],
    variable: '--font-instrument-sans',
});

/** Headline / grotesque — used for press banners, section headers, dispatch slugs. */
const oswald = Oswald({
    subsets: ['latin'],
    weight: ['500', '600', '700'],
    variable: '--font-grotesque',
});

/** Teletype / monospace — used for category labels, timestamps, wire slugs. */
const chivoMono = Chivo_Mono({
    subsets: ['latin'],
    weight: ['400', '600', '700'],
    variable: '--font-teletype',
});

/** Serif body — used for editorial copy and display headings on the bulletin. */
const baskervville = Baskervville({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-baskervville',
});

/** Serif body fallback / running text. */
const newsreader = Newsreader({
    subsets: ['latin'],
    weight: ['400', '600'],
    variable: '--font-newsreader',
});

export const metadata: Metadata = {
    title: 'CIT Hub',
    description: 'Student information portal for CIT students and faculty.',
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            data-scroll-behavior="smooth"
            className={cn(
                'h-full',
                'antialiased',
                instrumentSans.variable,
                instrumentSerif.variable,
                oswald.variable,
                chivoMono.variable,
                baskervville.variable,
                newsreader.variable,
            )}
        >
            <body className="min-h-full flex flex-col">
                <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
                    <TooltipProvider>
                        <AuthWrapper>{children}</AuthWrapper>
                    </TooltipProvider>
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    );
}
