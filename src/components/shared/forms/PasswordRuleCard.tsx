interface PasswordRulesProps {
    password: string;
}

export default function PasswordRulesCard({ password }: PasswordRulesProps) {
    const rules = {
        minLen: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
    };

    return (
        <div className="flex flex-col gap-2 border-2 border-foreground/30 bg-secondary/40 px-3 py-2.5">
            <span className="font-teletype text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Password must contain:
            </span>
            <div className="flex flex-col gap-1">
                <RuleItem label="At least 8 characters" isMet={rules.minLen} />
                <RuleItem label="At least one uppercase letter" isMet={rules.uppercase} />
                <RuleItem label="At least one lowercase letter" isMet={rules.lowercase} />
                <RuleItem label="At least one number" isMet={rules.number} />
            </div>
        </div>
    );
}

function RuleItem({ label, isMet }: { label: string; isMet: boolean }) {
    return (
        <span className="flex items-center gap-2 font-press-serif text-xs italic select-none">
            <span
                aria-hidden
                className={`inline-block h-1.5 w-1.5 shrink-0 rounded-none border border-foreground/50 ${isMet ? 'bg-primary border-primary' : 'bg-transparent'}`}
            />
            <span className={isMet ? 'text-foreground' : 'text-muted-foreground'}>{label}</span>
        </span>
    );
}
