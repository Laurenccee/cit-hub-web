import { ROUTES } from '@/utils/constants/routes';
import Link from 'next/link';

export default function FormActions() {
    return (
        <div className="flex justify-end flex-1">
            <Link
                href={ROUTES.FORGET_PASSWORD}
                className="font-teletype text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors"
            >
                Forgot password?
            </Link>
        </div>
    );
}
