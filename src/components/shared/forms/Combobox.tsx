'use client';

import { useState } from 'react';
import { ChevronsUpDown } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export interface ComboboxOption {
    value: string;
    label: string;
    /** Secondary line shown under the label inside the list. */
    hint?: string;
}

interface ComboboxProps {
    id?: string;
    value: string;
    onValueChange: (value: string) => void;
    options: ComboboxOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    emptyMessage?: string;
    disabled?: boolean;
    /** Trigger height: `sm` matches the compact slot rows, `default` the form fields. */
    size?: 'sm' | 'default' | 'lg';
    className?: string;
    'aria-label'?: string;
}

const triggerSize = {
    sm: 'h-8 px-2 text-[11px]',
    default: 'h-9 px-2.5 text-xs',
    lg: 'h-10 px-3 text-xs',
} as const;

/**
 * Controlled single-select combobox: the same Popover + Command surface as
 * `ComboboxField`, but driven by plain `value` / `onValueChange` state so it
 * can be dropped into any form, filter bar, or table row.
 */
export default function Combobox({
    id,
    value,
    onValueChange,
    options,
    placeholder = 'Select option…',
    searchPlaceholder = 'Search…',
    emptyMessage = 'No results found.',
    disabled = false,
    size = 'default',
    className,
    'aria-label': ariaLabel,
}: ComboboxProps) {
    const [open, setOpen] = useState(false);
    const selected = options.find((option) => option.value === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-haspopup="listbox"
                    aria-label={ariaLabel}
                    disabled={disabled}
                    className={cn(
                        'min-w-0 w-full justify-between gap-2 border-2 border-foreground',
                        triggerSize[size],
                        !selected && 'text-muted-foreground',
                        className,
                    )}
                >
                    <span className="min-w-0 flex-1 truncate">
                        {selected ? selected.label : placeholder}
                    </span>
                    <ChevronsUpDown className="size-3.5 shrink-0 opacity-60" />
                </Button>
            </PopoverTrigger>

            <PopoverContent
                className="w-(--radix-popover-trigger-width) min-w-56 p-0"
                align="start"
            >
                <Command
                    filter={(itemValue, search) =>
                        itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0
                    }
                >
                    <CommandInput placeholder={searchPlaceholder} />
                    <CommandList>
                        <CommandEmpty>{emptyMessage}</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => {
                                const isSelected = option.value === value;
                                return (
                                    <CommandItem
                                        key={option.value || '__all__'}
                                        value={`${option.label} ${option.hint ?? ''}`}
                                        data-checked={isSelected}
                                        onSelect={() => {
                                            onValueChange(option.value);
                                            setOpen(false);
                                        }}
                                    >
                                        <span className="min-w-0">
                                            <span className="block truncate">{option.label}</span>
                                            {option.hint ? (
                                                <span className="block truncate text-[10px] tracking-wide text-muted-foreground">
                                                    {option.hint}
                                                </span>
                                            ) : null}
                                        </span>
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
