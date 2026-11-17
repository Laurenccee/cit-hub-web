'use client';

import { useState } from 'react';
import { Controller, useWatch, type FieldValues } from 'react-hook-form';
import ImageDropzone from '@/components/shared/media/ImageDropzone';
import {
    EditRecordShell,
    RecordActionBar,
    RecordIdentityPlate,
    RecordSection,
    recordDeleteTrigger,
} from '@/components/shared/edit-record';
import PersonnelCard from './PersonnelCard';
import DeletePersonnelButton from './DeletePersonnelButton';
import { PersonnelStepContent } from './setup-steps/PersonnelStepContent';
import { PERSONNEL_STEPS } from './setup-steps/steps';
import type { EditPersonnelButtonProps, PersonnelPreviewData } from '../types';
import { usePersonnelForm } from '../hooks/usePersonnelForm';
import { updatePersonnelAction } from '../action';
import { uploadAvatarAction } from '@/actions/image';

const FORM_ID = 'edit-personnel-form';

/** The photo lives in the record plate, so it is not a form section. */
const EDIT_SECTIONS = PERSONNEL_STEPS.filter((step) => step.id !== 'profile').map(
    (step, index) => ({
        ...step,
        index: String(index + 1).padStart(2, '0'),
    }),
);

function trimmedOrEmpty(value?: string) {
    return value?.trim() || '';
}

function buildPreviewData(watched: FieldValues | undefined, profilePreviewUrl: string): PersonnelPreviewData {
    const values = watched ?? {};
    return {
        profile_picture_url: profilePreviewUrl || values.profilePictureUrl || '',
        employee_id: trimmedOrEmpty(values.employeeId),
        first_name: trimmedOrEmpty(values.firstName),
        last_name: trimmedOrEmpty(values.lastName),
        office: trimmedOrEmpty(values.office),
        rank_id: values.rankId || null,
        designation_id: values.designationId ?? null,
        contact_number: trimmedOrEmpty(values.contactNumber),
        education: values.education?.length ? values.education : [],
    };
}

interface EditPersonnelBodyProps extends EditPersonnelButtonProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export default function EditPersonnelBody({
    personnel,
    ranks,
    designations,
    onSuccess,
    onCancel,
}: EditPersonnelBodyProps) {
    const [profilePreviewUrl, setProfilePreviewUrl] = useState(personnel.profile_picture_url || '');

    const { control, isPending, pendingBlobRef, onSubmit } = usePersonnelForm({
        personnel,
        mode: 'edit',
        submitAction: updatePersonnelAction,
        uploadAvatarAction,
        onSuccess,
    });

    // Derived during render from the live form values — no effect needed to
    // mirror the form state into the preview panel.
    const watched = useWatch({ control });
    const previewData = buildPreviewData(watched, profilePreviewUrl);

    const firstName = previewData.first_name || personnel.first_name;
    const lastName = previewData.last_name || personnel.last_name;
    const employeeId = previewData.employee_id || personnel.employee_id || null;
    const rankName =
        ranks.find((rank) => rank.id === previewData.rank_id)?.name ??
        personnel.ranks?.name ??
        null;
    const designationName =
        designations.find((item) => item.id === previewData.designation_id)?.name ??
        personnel.designations?.name ??
        null;
    const placement = [
        employeeId ? `Employee ID ${employeeId}` : 'No employee ID',
        rankName,
        designationName,
    ].filter(Boolean);

    return (
        <EditRecordShell
            eyebrow="Personnel record"
            title="Edit Personnel"
            description={`Update ${firstName} ${lastName}'s record, placement, credentials, and channels.`}
            identity={
                <RecordIdentityPlate
                    photo={
                        <Controller
                            name="profilePictureUrl"
                            control={control}
                            render={({ field }) => (
                                <ImageDropzone
                                    variant="avatar"
                                    inputId="edit-personnel-photo"
                                    initialUrl={profilePreviewUrl || field.value}
                                    onFile={(blob) => {
                                        if (!blob) return;
                                        pendingBlobRef.current = blob;
                                        const url = URL.createObjectURL(blob);
                                        setProfilePreviewUrl(url);
                                        field.onChange(url);
                                    }}
                                />
                            )}
                        />
                    }
                    name={`${firstName} ${lastName}`}
                    meta={placement.join(' • ')}
                    note={previewData.office || 'No office on file'}
                />
            }
            aside={{
                label: 'Proof sheet',
                badge: 'Live',
                description: 'Draft of the directory card. Updates as you type.',
                children: (
                    <PersonnelCard
                        data={previewData}
                        ranks={ranks}
                        designations={designations}
                    />
                ),
                footer: 'Saving publishes this card to the faculty directory.',
            }}
            footer={
                <RecordActionBar
                    formId={FORM_ID}
                    isPending={isPending}
                    onCancel={onCancel}
                    deleteControl={
                        <DeletePersonnelButton
                            id={personnel.id || ''}
                            name={`${personnel.first_name} ${personnel.last_name}`}
                            onDeleted={onCancel}
                            trigger={recordDeleteTrigger('Delete personnel')}
                        />
                    }
                />
            }
        >
            <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-3">
                {EDIT_SECTIONS.map((section) => (
                    <RecordSection
                        key={section.id}
                        index={section.index}
                        title={section.title}
                        description={section.description}
                    >
                        <PersonnelStepContent
                            stepId={section.id}
                            control={control}
                            isPending={isPending}
                            ranks={ranks}
                            designations={designations}
                            profilePreviewUrl={profilePreviewUrl}
                            onProfilePreviewChange={setProfilePreviewUrl}
                            pendingBlobRef={pendingBlobRef}
                        />
                    </RecordSection>
                ))}
            </form>
        </EditRecordShell>
    );
}
