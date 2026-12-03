import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuCircleAlert,
	LuDownload,
	LuGraduationCap,
	LuLoaderCircle,
	LuPencil,
	LuPlus,
	LuSave,
	LuTrash2,
	LuX,
} from 'react-icons/lu';
import { CREATE_EDUCATION, REMOVE_EDUCATION, UPDATE_EDUCATION } from '../../../../apollo/admin/mutation';
import { GET_EDUCATIONS } from '../../../../apollo/user/query';
import { ImageField, MonthField, UploadedMedia, mediaInput } from '../fields';
import { FALLBACK_EDUCATION } from '../../../fallback';
import { Education } from '../../../types/education/education';
import { formatMonth, localize } from '../../../utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const DEGREES = ['BACHELOR', 'MASTER', 'OTHER'];
const TEXT_FIELDS = ['institution', 'program', 'major', 'qualification', 'location'] as const;
type TextField = (typeof TEXT_FIELDS)[number];
type Pair = { en: string; ko: string };

interface Form {
	_id?: string;
	degree: string;
	status: string;
	institutionNative: string;
	startDate: string;
	endDate: string;
	texts: Record<TextField, Pair>;
	image: UploadedMedia | null;
}

const pair = (value?: { en: string; ko?: string | null } | null): Pair => ({
	en: value?.en ?? '',
	ko: value?.ko ?? '',
});
const day = (value?: string | null): string => (value ? value.slice(0, 10) : '');
const text = (value: Pair) => (value.en.trim() ? { en: value.en.trim(), ko: value.ko.trim() || undefined } : undefined);

/** Education: one card per degree, an edit drawer, and a one-click import of the CV degrees. */
const AdminEducation = () => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [form, setForm] = useState<Form | null>(null);
	const [importing, setImporting] = useState<boolean>(false);
	const [error, setError] = useState<string>('');

	/** APOLLO REQUESTS **/
	const { data, loading, refetch } = useQuery<{ getEducations: Education[] }>(GET_EDUCATIONS, {
		fetchPolicy: 'cache-and-network',
	});
	const refetchQueries = [GET_EDUCATIONS];
	const [create, { loading: creating }] = useMutation(CREATE_EDUCATION, { refetchQueries });
	const [update, { loading: updating }] = useMutation(UPDATE_EDUCATION, { refetchQueries });
	const [remove] = useMutation(REMOVE_EDUCATION, { refetchQueries });

	const items = [...(data?.getEducations ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

	/** HANDLERS **/
	const toInput = (item: Education | Form) => {
		const source = 'texts' in item ? item.texts : Object.fromEntries(TEXT_FIELDS.map((key) => [key, pair(item[key])]));
		return Object.fromEntries(TEXT_FIELDS.map((key) => [key, text(source[key] as Pair)]));
	};

	const open = (item?: Education) => {
		setError('');
		setForm(
			item
				? {
						_id: item._id,
						degree: item.degree,
						status: item.status,
						institutionNative: item.institutionNative ?? '',
						startDate: day(item.startDate),
						endDate: day(item.endDate),
						image: item.image ?? null,
						texts: Object.fromEntries(TEXT_FIELDS.map((key) => [key, pair(item[key])])) as Record<TextField, Pair>,
					}
				: {
						degree: 'BACHELOR',
						status: 'IN_PROGRESS',
						institutionNative: '',
						startDate: '',
						endDate: '',
						image: null,
						texts: Object.fromEntries(TEXT_FIELDS.map((key) => [key, { en: '', ko: '' }])) as Record<TextField, Pair>,
					},
		);
	};

	const importCv = async () => {
		setImporting(true);
		setError('');
		try {
			for (const [order, item] of FALLBACK_EDUCATION.entries()) {
				await create({
					variables: {
						input: {
							...toInput(item),
							degree: item.degree,
							status: item.status,
							institutionNative: item.institutionNative ?? undefined,
							startDate: item.startDate,
							endDate: item.endDate ?? undefined,
							order,
						},
					},
					refetchQueries: [],
				});
			}
		} catch {
			setError(t('admin.projects.importFailed'));
		} finally {
			await refetch();
			setImporting(false);
		}
	};

	const save = async () => {
		if (!form) return;
		setError('');
		if (!form.texts.institution.en.trim() || !form.startDate) {
			setError(t('admin.timeline.educationRequired'));
			return;
		}
		const input = {
			...toInput(form),
			degree: form.degree,
			status: form.status,
			institutionNative: form.institutionNative.trim() || undefined,
			startDate: form.startDate,
			endDate: form.endDate || null,
			image: mediaInput(form.image) ?? null,
		};
		try {
			if (form._id) await update({ variables: { input: { _id: form._id, ...input } } });
			else await create({ variables: { input: { ...input, order: items.length } } });
			setForm(null);
		} catch (err) {
			// the API's own reason helps more than a generic line
			const reason = err instanceof Error && err.message ? `: ${err.message}` : '';
			setError(`${t('admin.editor.saveFailed')}${reason}`);
		}
	};

	const removeItem = async (item: Education) => {
		if (!window.confirm(t('admin.timeline.confirmDelete', { name: localize(item.institution, locale) }))) return;
		await remove({ variables: { educationId: item._id } });
	};

	return (
		<Box className={'admin-timeline'}>
			<motion.div
				className={'admin-page-head'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE }}
			>
				<span>
					<h1>{t('admin.menu.education')}</h1>
					<p>{t('admin.timeline.educationSubtitle')}</p>
				</span>
				<button type={'button'} className={'admin-primary'} onClick={() => open()}>
					<LuPlus />
					{t('admin.timeline.newEducation')}
				</button>
			</motion.div>

			{error && !form && (
				<p className={'admin-notice error'}>
					<LuCircleAlert />
					{error}
				</p>
			)}

			{!loading && items.length === 0 && (
				<motion.section
					className={'admin-card import-card'}
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
				>
					<h2>
						<LuDownload />
						{t('admin.timeline.importTitle')}
					</h2>
					<p>{t('admin.timeline.importEducation', { count: FALLBACK_EDUCATION.length })}</p>
					<button type={'button'} className={'admin-primary'} onClick={importCv} disabled={importing}>
						{importing ? <LuLoaderCircle className={'spin'} /> : <LuDownload />}
						{t('admin.timeline.importButton', { count: FALLBACK_EDUCATION.length })}
					</button>
				</motion.section>
			)}

			<ul className={'timeline-list'}>
				{items.map((item, index) => (
					<motion.li
						key={item._id}
						className={'admin-card timeline-card'}
						initial={{ opacity: 0, x: reduceMotion ? 0 : -24 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 0.6, ease: EASE, delay: index * 0.06 }}
					>
						<span className={'timeline-dot'}>
							<LuGraduationCap />
						</span>
						<span className={'timeline-body'}>
							<strong>{localize(item.institution, locale)}</strong>
							<span>{localize(item.major ?? item.program, locale)}</span>
							<small>
								{formatMonth(item.startDate, locale)} –{' '}
								{item.endDate ? formatMonth(item.endDate, locale) : t('admin.timeline.present')} ·{' '}
								{t(`admin.timeline.degrees.${item.degree}`)}
							</small>
						</span>
						<span className={`row-status ${item.status === 'COMPLETED' ? 'published' : 'draft'}`}>
							{t(`admin.projects.status.${item.status}`)}
						</span>
						<span className={'skill-admin-tools'}>
							<button type={'button'} onClick={() => open(item)} aria-label={t('admin.journal.edit')}>
								<LuPencil />
							</button>
							<button
								type={'button'}
								className={'danger'}
								onClick={() => removeItem(item)}
								aria-label={t('admin.journal.delete')}
							>
								<LuTrash2 />
							</button>
						</span>
					</motion.li>
				))}
			</ul>

			<AnimatePresence>
				{form && (
					<>
						<motion.div
							className={'drawer-shade'}
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							onClick={() => setForm(null)}
						/>
						<motion.aside
							className={'admin-drawer wide'}
							initial={{ x: reduceMotion ? 0 : '100%' }}
							animate={{ x: 0 }}
							exit={{ x: reduceMotion ? 0 : '100%' }}
							transition={{ duration: 0.45, ease: EASE }}
						>
							<span className={'drawer-head'}>
								<h2>{t(form._id ? 'admin.timeline.editEducation' : 'admin.timeline.newEducation')}</h2>
								<button type={'button'} onClick={() => setForm(null)} aria-label={t('admin.projects.close')}>
									<LuX />
								</button>
							</span>
							{error && (
								<p className={'admin-notice error'}>
									<LuCircleAlert />
									{error}
								</p>
							)}

							<span className={'drawer-row'}>
								<label className={'admin-field'}>
									<span>{t('admin.timeline.degree')}</span>
									<select value={form.degree} onChange={(event) => setForm({ ...form, degree: event.target.value })}>
										{DEGREES.map((value) => (
											<option key={value} value={value}>
												{t(`admin.timeline.degrees.${value}`)}
											</option>
										))}
									</select>
								</label>
								<label className={'admin-field'}>
									<span>{t('admin.editor.status')}</span>
									<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
										<option value={'IN_PROGRESS'}>{t('admin.projects.status.IN_PROGRESS')}</option>
										<option value={'COMPLETED'}>{t('admin.projects.status.COMPLETED')}</option>
									</select>
								</label>
							</span>

							{TEXT_FIELDS.map((key) => (
								<span key={key} className={'drawer-row'}>
									<label className={'admin-field'}>
										<span>
											{t(`admin.timeline.fields.${key}`)} (EN) {key === 'institution' && <b>*</b>}
										</span>
										<input
											value={form.texts[key].en}
											onChange={(event) =>
												setForm({
													...form,
													texts: { ...form.texts, [key]: { ...form.texts[key], en: event.target.value } },
												})
											}
										/>
									</label>
									<label className={'admin-field'}>
										<span>{t(`admin.timeline.fields.${key}`)} (KO)</span>
										<input
											value={form.texts[key].ko}
											onChange={(event) =>
												setForm({
													...form,
													texts: { ...form.texts, [key]: { ...form.texts[key], ko: event.target.value } },
												})
											}
										/>
									</label>
								</span>
							))}

							<ImageField
								label={t('admin.timeline.schoolPhoto')}
								folder={'education'}
								value={form.image}
								onChange={(value) => setForm({ ...form, image: value })}
								hint={t('admin.timeline.schoolPhotoHint')}
							/>
							<label className={'admin-field'}>
								<span>{t('admin.timeline.native')}</span>
								<input
									value={form.institutionNative}
									onChange={(event) => setForm({ ...form, institutionNative: event.target.value })}
								/>
							</label>
							<span className={'drawer-row'}>
								<MonthField
									label={t('admin.timeline.start')}
									required
									value={form.startDate}
									onChange={(value) => setForm({ ...form, startDate: value })}
								/>
								<MonthField
									label={t('admin.timeline.end')}
									allowPresent
									value={form.endDate}
									onChange={(value) => setForm({ ...form, endDate: value })}
								/>
							</span>

							{error && (
								<p className={'admin-notice error drawer-error'} role={'alert'}>
									<LuCircleAlert />
									{error}
								</p>
							)}
							<button
								type={'button'}
								className={'admin-primary drawer-save'}
								onClick={save}
								disabled={creating || updating}
							>
								{creating || updating ? <LuLoaderCircle className={'spin'} /> : <LuSave />}
								{t('admin.projects.save')}
							</button>
						</motion.aside>
					</>
				)}
			</AnimatePresence>
		</Box>
	);
};

export default AdminEducation;
