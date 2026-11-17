'use client';

import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export interface SwitchToggleProps<TFieldValues extends FieldValues = FieldValues> {
    name: Path<TFieldValues>;
    control: Control<TFieldValues>;
    label: string;
    description?: string;
    disabled?: boolean;
}

export default function SwitchToggle<TFieldValues extends FieldValues>({
    name,
    control,
    label,
    description,
    disabled = false,
}: SwitchToggleProps<TFieldValues>) {
    return (
        <Controller
            name={name}
            control={control}
            render={({ field }) => (
                <div className="flex flex-row items-center justify-between gap-4 border-2 border-foreground bg-card p-3 press-shadow-sm">
                    <div className="space-y-1">
                        <Label>{label}</Label>
                        {description && (
                            <p className="max-w-[90%] font-press-serif text-xs italic text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>
                    <Switch checked={field.value} onCheckedChange={field.onChange} disabled={disabled} />
                </div>
            )}
        />
    );
}
