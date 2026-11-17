import Link from 'next/link';
import { SiFacebook } from '@icons-pack/react-simple-icons';
import { Card, CardContent } from '@/components/ui/card';
import { PanelHeader } from '@/components/shared/PanelHeader';

const FACEBOOK_URL = 'https://www.facebook.com/BsitPioneers';

/** External channels for the news desk — currently the official FB page. */
export function NewsDeskChannels() {
    return (
        <Card className="gap-0 py-0 press-shadow">
            <PanelHeader title="Follow the desk" subtitle="External channels" />
            <CardContent className="p-3">
                <p className="mb-3 font-press-serif text-xs italic leading-relaxed text-muted-foreground">
                    Official Facebook page of the CIT Pioneers.
                </p>
                <Link
                    href={FACEBOOK_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 border-2 border-foreground bg-foreground px-2.5 py-2 font-teletype text-micro font-bold uppercase tracking-label-wider text-background transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                >
                    <span>Pioneers on Facebook</span>
                    <SiFacebook size={16} />
                </Link>
            </CardContent>
        </Card>
    );
}
