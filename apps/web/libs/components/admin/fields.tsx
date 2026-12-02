import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { useMutation, useQuery } from '@apollo/client';
import { LuImagePlus, LuLoaderCircle, LuPlus, LuX } from 'react-icons/lu';
import { CREATE_SKILL } from '../../../apollo/admin/mutation';
import { GET_SKILLS } from '../../../apollo/user/query';
import { skillKey } from '../../skillIcons';
import { SkillCategory } from '../../types/skill/skill';
import { localize, mediaSrc, uploadFile } from '../../utils';
import { useImageCrop } from './ImageCropper';

/** Form fields the admin screens share. */

interface MonthFieldProps {
	label: string;
	/** "2025-03-01", or "" for none / present */
	value: string;
	onChange: (value: string) => void;
	required?: boolean;
	/** an end date: shows "Present" and stores "" when it is ticked */
	allowPresent?: boolean;
}

/**
 * Month + year in the site's language. A native date input follows the computer's language
 * (it showed "дд.мм.гггг"), and the timelines only need the month anyway.
 */
export const MonthField = ({ label, value, onChange, required, allowPresent }: MonthFieldProps) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const [year, month] = value ? value.split('-').map(Number) : [0, 0];
	const present = allowPresent && !value;
	const thisYear = new Date().getFullYear();
	const years = Array.from({ length: thisYear + 6 - 2000 }, (_, i) => thisYear + 5 - i);
	const monthName = (m: number) =>
		new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { month: 'long', timeZone: 'UTC' }).format(
			new Date(Date.UTC(2000, m - 1, 1)),
		);

	const set = (nextYear: number, nextMonth: number) => {
		if (!nextYear || !nextMonth) return;
		onChange(`${nextYear}-${String(nextMonth).padStart(2, '0')}-01`);
	};

	return (
		<span className={'admin-field month-field'}>
			<span>
				{label} {required && <b>*</b>}
			</span>
			<span className={'month-selects'}>
				<select
					value={month || ''}
					disabled={present}
					onChange={(event) => set(year || thisYear, Number(event.target.value))}
					aria-label={`${label}: ${t('admin.fields.month')}`}
				>
					<option value={''}>{t('admin.fields.month')}</option>
					{Array.from({ length: 12 }, (_, i) => (
						<option key={i + 1} value={i + 1}>
							{monthName(i + 1)}
						</option>
					))}
				</select>
				<select
					value={year || ''}
					disabled={present}
					onChange={(event) => set(Number(event.target.value), month || 1)}
					aria-label={`${label}: ${t('admin.fields.year')}`}
				>
					<option value={''}>{t('admin.fields.year')}</option>
					{years.map((item) => (
						<option key={item} value={item}>
							{item}
						</option>
					))}
				</select>
			</span>
			{allowPresent && (
				<label className={'present-check'}>
					<input
						type={'checkbox'}
						checked={!!present}
						onChange={(event) =>
							onChange(
								event.target.checked ? '' : `${thisYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`,
							)
						}
					/>
					{t('admin.fields.present')}
				</label>
			)}
		</span>
	);
};

interface SkillPickerProps {
	label: string;
	value: string[];
	onChange: (ids: string[]) => void;
}

/** Pick skills from the database, or add a missing one on the spot (it joins the chosen group). */
export const SkillPicker = ({ label, value, onChange }: SkillPickerProps) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const [name, setName] = useState<string>('');
	const [groupId, setGroupId] = useState<string>('');
	const [error, setError] = useState<string>('');

	/** APOLLO REQUESTS **/
	const { data } = useQuery<{ getSkills: SkillCategory[] }>(GET_SKILLS, { fetchPolicy: 'cache-and-network' });
	const [createSkill, { loading }] = useMutation<{ createSkillByAdmin: { data: { _id: string } } }>(CREATE_SKILL, {
		refetchQueries: [GET_SKILLS],
		awaitRefetchQueries: true,
	});
	const groups = data?.getSkills ?? [];
	const skills = groups.flatMap((group) => group.skills ?? []);
	const chosenGroup = groupId || groups[0]?._id || '';

	/** HANDLERS **/
	const toggle = (id: string) => onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);

	const add = async () => {
		const clean = name.trim();
		if (!clean || !chosenGroup) return;
		setError('');
		// already there: just select it
		const known = skills.find((item) => skillKey(item.name) === skillKey(clean));
		if (known) {
			if (!value.includes(known._id)) onChange([...value, known._id]);
			setName('');
			return;
		}
		try {
			const { data: created } = await createSkill({
				variables: { input: { categoryId: chosenGroup, name: clean, icon: skillKey(clean) } },
			});
			const id = created?.createSkillByAdmin.data._id;
			if (id) onChange([...value, id]);
			setName('');
		} catch (err) {
			setError(err instanceof Error ? err.message : t('admin.editor.saveFailed'));
		}
	};

	return (
		<span className={'admin-field'}>
			<span>{label}</span>
			{skills.length > 0 && (
				<span className={'skill-picker'}>
					{skills.map((item) => (
						<button
							key={item._id}
							type={'button'}
							className={value.includes(item._id) ? 'on' : ''}
							onClick={() => toggle(item._id)}
						>
							{item.name}
						</button>
					))}
				</span>
			)}
			{groups.length > 0 ? (
				<span className={'skill-new'}>
					<input
						value={name}
						maxLength={50}
						onChange={(event) => setName(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === 'Enter') {
								event.preventDefault();
								void add();
							}
						}}
						placeholder={t('admin.fields.newSkill')}
					/>
					<select
						value={chosenGroup}
						onChange={(event) => setGroupId(event.target.value)}
						aria-label={t('admin.fields.group')}
					>
						{groups.map((group) => (
							<option key={group._id} value={group._id}>
								{localize(group.title, locale)}
							</option>
						))}
					</select>
					<button type={'button'} onClick={add} disabled={loading || !name.trim()} aria-label={t('admin.skills.add')}>
						{loading ? <LuLoaderCircle className={'spin'} /> : <LuPlus />}
					</button>
				</span>
			) : (
				<small className={'field-hint'}>{t('admin.projects.noSkills')}</small>
			)}
			{error && <small className={'field-error'}>{error}</small>}
		</span>
	);
};

export interface UploadedMedia {
	url: string;
	width?: number | null;
	height?: number | null;
	blurDataUrl?: string | null;
}

interface ImageFieldProps {
	label: string;
	value: UploadedMedia | null;
	onChange: (value: UploadedMedia | null) => void;
	/** the API's upload folder: experience, education, projects ... */
	folder: string;
	/** square for a logo, wide for a photo */
	shape?: 'square' | 'wide';
	/** the shape of the place on the site (width / height); the cropper starts with it */
	aspect?: number;
	/** a portrait: the cropper offers to take its background off */
	portrait?: boolean;
	/** the picture the site shows while nothing is uploaded */
	fallback?: { url: string; width: number; height: number };
	hint?: string;
}

/** Pick an image, see it at once, upload it to the API's media folder. */
export const ImageField = ({
	label,
	value,
	onChange,
	folder,
	shape = 'wide',
	aspect,
	portrait,
	fallback,
	hint,
}: ImageFieldProps) => {
	const { t } = useTranslation('common');
	const [preview, setPreview] = useState<string>('');
	const [uploading, setUploading] = useState<boolean>(false);
	const [error, setError] = useState<string>('');

	const send = async (file: File) => {
		setError('');
		setUploading(true);
		const local = URL.createObjectURL(file);
		setPreview(local);
		try {
			onChange(await uploadFile(file, folder));
		} catch (err) {
			setError(
				`${t('admin.editor.uploadFailed')}${err instanceof Error && err.message !== 'Upload failed' ? ` (${err.message})` : ''}`,
			);
		} finally {
			setUploading(false);
			setPreview('');
			URL.revokeObjectURL(local);
		}
	};
	// the cropper opens first, then the fitted image uploads
	const { pick, dialog } = useImageCrop(aspect ?? (shape === 'square' ? 1 : 16 / 10), send, portrait);

	return (
		<span className={'admin-field'}>
			{dialog}
			<span>{label}</span>
			<label
				className={`cover-drop ${shape} ${value || preview || fallback ? 'has-image' : ''} ${uploading ? 'uploading' : ''}`}
				style={{ aspectRatio: shownRatio(value ?? fallback, aspect) }}
			>
				{preview ? (
					// eslint-disable-next-line @next/next/no-img-element
					<img src={preview} alt={''} className={'cover-local'} />
				) : value ? (
					<Image src={mediaSrc(value.url)} alt={''} fill sizes={'360px'} unoptimized />
				) : fallback ? (
					<>
						<Image src={fallback.url} alt={''} fill sizes={'360px'} />
						<span className={'cover-default'}>{t('admin.fields.siteDefault')}</span>
					</>
				) : (
					<span className={'cover-empty'}>
						{uploading ? <LuLoaderCircle className={'spin'} /> : <LuImagePlus />}
						{t('admin.editor.coverPick')}
					</span>
				)}
				<input type={'file'} accept={'image/png,image/jpeg,image/webp'} onChange={pick} hidden />
			</label>
			{value && (
				<button type={'button'} className={'cover-remove'} onClick={() => onChange(null)}>
					<LuX />
					{t('admin.fields.removeImage')}
				</button>
			)}
			{hint && <small className={'field-hint'}>{hint}</small>}
			{error && <small className={'field-error'}>{error}</small>}
		</span>
	);
};

/** The preview box takes the uploaded image's own shape (otherwise the place's), so nothing is cut off. */
export const shownRatio = (value?: { width?: number | null; height?: number | null } | null, fallback?: number) =>
	value?.width && value.height ? `${value.width} / ${value.height}` : fallback ? `${fallback}` : undefined;

/** A stored image as the API takes it back (drops the fields it doesn't accept). */
export const mediaInput = (value: UploadedMedia | null) =>
	value
		? {
				url: value.url,
				width: value.width ?? undefined,
				height: value.height ?? undefined,
				blurDataUrl: value.blurDataUrl ?? undefined,
			}
		: undefined;
