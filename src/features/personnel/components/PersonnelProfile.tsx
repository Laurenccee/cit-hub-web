'use client';

import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { Masthead } from '@/components/layouts/Masthead';
import { mastheadDateline } from '@/utils/formatters';
import { PersonnelProfileProps } from '../types';
import { DeskDispatchTicker } from '@/components/layouts/DeskDispatchTicker';
import PersonnelHero from './profile/PersonnelHero';
import PersonnelContactCard from './profile/PersonnelContactCard';
import PersonnelEducationCard from './profile/PersonnelEducationCard';
import PersonnelTeachingLoadCard from './profile/PersonnelTeachingLoadCard';
import PersonnelSidebar from './profile/PersonnelSidebar';

export default function PersonnelProfile({ personnel }: PersonnelProfileProps) {
    const rankName = personnel.ranks?.name ?? null;
    const designationName = personnel.designations?.name ?? null;
    const fullName = `${personnel.first_name} ${personnel.last_name}`.trim();
    const todayFormatted = mastheadDateline();

    return (
        <div className="flex flex-col">
            {/* SENATE DISPATCH WIRE */}
            <DeskDispatchTicker
                headline={`Faculty Dossier • ${fullName.toUpperCase()} • The Faculty Gazette`}
                transmission="Faculty-Roll/Reg-02"
                chips={[
                    { label: `Office: ${personnel.office || 'Not on file'}` },
                    {
                        label: `Employee ID ${personnel.employee_id || '—'}`,
                        strong: true,
                    },
                ]}
            />

            <Masthead
                title="The Faculty Records"
                tagline="Forging Technology & Innovation Since 1928"
                topLeft="Faculty, Chairs & Administrators"
                topCenter="Aklan State University - College of Industrial Technology"
                topRight="Personnel Archive"
                left="Vol. XXXVI • Faculty Folio 05"
                center="Official Faculty, and Administrative Records of the CIT"
                right={todayFormatted}
            />

            <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-8">
                <Link
                    href="/personnel"
                    className="inline-flex items-center gap-1.5 border-2 border-foreground bg-card px-2.5 py-1 font-teletype text-micro font-bold uppercase tracking-label-wider text-foreground transition-colors hover:bg-foreground hover:text-background"
                >
                    <ChevronLeft className="h-3 w-3" />
                    Back to the faculty desk
                </Link>

                <PersonnelHero
                    personnel={personnel}
                    rankName={rankName}
                    designationName={designationName}
                />

                <div className="grid gap-6 lg:grid-cols-sidebar">
                    {/* Main column */}
                    <div className="flex min-w-0 flex-col gap-6">
                        <PersonnelContactCard personnel={personnel} />
                        <PersonnelEducationCard education={personnel.education} />
                        <PersonnelTeachingLoadCard />
                    </div>

                    {/* Record rail */}
                    <div className="flex min-w-0 flex-col gap-6">
                        <PersonnelSidebar
                            personnel={personnel}
                            rankName={rankName}
                            designationName={designationName}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
