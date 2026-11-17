'use client';

import { useTheme } from 'next-themes';
import { Toggle } from '@/components/ui/toggle';
import { HugeiconsIcon } from '@hugeicons/react';
import { Moon01Icon, Sun01Icon } from '@hugeicons/core-free-icons';

export function ThemeToggle() {
    const { setTheme, resolvedTheme } = useTheme();
    const isDark = resolvedTheme === 'dark';

    return (
        <Toggle
            variant="outline"
            size="lg"
            className="group relative size-8 min-w-8 p-0"
            pressed={isDark}
            onPressedChange={(pressed) => setTheme(pressed ? 'dark' : 'light')}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
            <HugeiconsIcon
                icon={Sun01Icon}
                size={16}
                className="rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
            />
            <HugeiconsIcon
                icon={Moon01Icon}
                size={16}
                className="absolute rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
            />
            <span className="sr-only">Toggle theme</span>
        </Toggle>
    );
}
