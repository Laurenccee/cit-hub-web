import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPersonnelById } from '@/features/personnel/action/queries';
import PersonnelProfile from '@/features/personnel/components/PersonnelProfile';
import { unwrapQueryResult } from '@/types/action';

interface PersonnelPageProps {
    params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PersonnelPageProps): Promise<Metadata> {
    const { id } = await params;
    const data = unwrapQueryResult(await getPersonnelById(id));

    if (!data) {
        return { title: 'Personnel Not Found' };
    }

    return {
        title: `${data.first_name} ${data.last_name} | CIT Personnel Directory`,
        description: `${data.ranks?.name || 'Staff'} - ${data.office}`,
    };
}

export default async function PersonnelPage({ params }: PersonnelPageProps) {
    const { id } = await params;
    const personnel = unwrapQueryResult(await getPersonnelById(id));

    if (!personnel) notFound();

    return <PersonnelProfile personnel={personnel} />;
}