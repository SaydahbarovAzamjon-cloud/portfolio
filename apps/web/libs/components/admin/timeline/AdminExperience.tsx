import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuBriefcaseBusiness,
	LuCircleAlert,
	LuDownload,
	LuLoaderCircle,
	LuPencil,
	LuPlus,
	LuSave,
	LuTrash2,
	LuX,
} from 'react-icons/lu';
import { GET_EXPERIENCES_BY_ADMIN } from '../../../../apollo/admin/query';
import { CREATE_EXPERIENCE, REMOVE_EXPERIENCE, UPDATE_EXPERIENCE } from '../../../../apollo/admin/mutation';
import { GET_EXPERIENCES, GET_SKILLS } from '../../../../apollo/user/query';
import { ImageField, MonthField, SkillPicker, UploadedMedia, mediaInput } from '../fields';
import { FALLBACK_EXPERIENCE } from '../../../fallback';
import { SkillCategory } from '../../../types/skill/skill';
import { formatMonth, localize } from '../../../utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE', 'INTERNSHIP'];

type Pair = { en: string; ko: string };
interface AdminExperienceItem {
	_id: string;
	company: string;
	role: { en: string; ko?: string | null };
	location?: { en: string; ko?: string | null } | null;
	employmentType: string;
	startDate: string;
	endDate?: string | null;
	summary?: { en: string; ko?: string | null } | null;
	responsibilities: { en: string; ko?: string | null }[];
	skillIds: string[];
	order: number;
	companyLogo?: UploadedMedia | null;
	companyImage?: UploadedMedia | null;
}
interface Form {
	_id?: string;
	company: string;
	role: Pair;
	location: Pair;
	employmentType: string;
	startDate: string;
	endDate: string;
	summary: Pair;
	responsibilities: Pair[];
	skillIds: string[];
	companyLogo: UploadedMedia | null;
	companyImage: UploadedMedia | null;
}

const pair = (value?: { en: string; ko?: string | null } | null): Pair => ({
	en: value?.en ?? '',
	ko: value?.ko ?? '',
});
const day = (value?: string | null): string => (value ? value.slice(0, 10) : '');
/** EN required, KO only when written. */
const text = (value: Pair) => ({ en: value.en.trim(), ko: value.ko.trim() || undefined });

/** Work experience: a timeline of cards, an edit drawer, and a one-click import of the CV jobs. */
const AdminExperience = () => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [form, setForm] = useState<Form | null>(null);
	const [importing, setImporting] = useState<boolean>(false);
	const [error, setError] = useState<string>('');

	/** APOLLO REQUESTS **/
	const { data, loading, refetch } = useQuery<{ getExperiences: AdminExperienceItem[] }>(GET_EXPERIENCES_BY_ADMIN, {
		fetchPolicy: 'cache-and-network',
	});
	const { data: skillsData } = useQuery<{ getSkills: SkillCategory[] }>(GET_SKILLS, { fetchPolicy: 'cache-first' });
	const refetchQueries = [GET_EXPERIENCES_BY_ADMIN, GET_EXPERIENCES];
	const [create, { loading: creating }] = useMutation(CREATE_EXPERIENCE, { refetchQueries });
	const [update, { loading: updating }] = useMutation(UPDATE_EXPERIENCE, { refetchQueries });
	const [remove] = useMutation(REMOVE_EXPERIENCE, { refetchQueries });

	const items = [...(data?.getExperiences ?? [])].sort(
		(a, b) => a.order - b.order || b.startDate.localeCompare(a.startDate),
	);
	const skills = (skillsData?.getSkills ?? []).flatMap((category) => category.skills ?? []);

	/** HANDLERS **/
	const open = (item?: AdminExperienceItem) => {
		setError('');
		setForm(
			item
				? {
						_id: item._id,
						company: item.company,
						role: pair(item.role),
						location: pair(item.location),
						employmentType: item.employmentType,
						startDate: day(item.startDate),
						endDate: day(item.endDate),
						summary: pair(item.summary),
						responsibilities: item.responsibilities.map(pair),
						skillIds: item.skillIds,
						companyLogo: item.companyLogo ?? null,
						companyImage: item.companyImage ?? null,
					}
				: {
						company: '',
						role: { en: '', ko: '' },
						location: { en: '', ko: '' },
						employmentType: 'FULL_TIME',
						startDate: '',
						endDate: '',
						summary: { en: '', ko: '' },
						responsibilities: [{ en: '', ko: '' }],
						skillIds: [],
						companyLogo: null,
						companyImage: null,
					},
		);
	};

	const importCv = async () => {
		setImporting(true);
		setError('');
		try {
			for (const [order, job] of FALLBACK_EXPERIENCE.entries()) {
				await create({
					variables: {
						input: {
							company: job.company,
							role: text(pair(job.role)),
							startDate: job.startDate,
							endDate: job.endDate ?? undefined,
							responsibilities: job.responsibilities.map((item) => text(pair(item))),
							skillIds: (job.skills ?? [])
								.map((item) => skills.find((known) => known.slug === item.slug)?._id)
								.filter((id): id is string => !!id),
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
		if (!form.company.trim() || !form.role.en.trim() || !form.startDate) {
			setError(t('admin.timeline.experienceRequired'));
			return;
		}
		const input = {
			company: form.company.trim(),
			role: text(form.role),
			location: form.location.en.trim() ? text(form.location) : undefined,
			employmentType: form.employmentType,
			startDate: form.startDate,
			endDate: form.endDate || null,
			summary: form.summary.en.trim() ? text(form.summary) : undefined,
			responsibilities: form.responsibilities.filter((item) => item.en.trim()).map(text),
			skillIds: form.skillIds,
			// null clears a removed image
			companyLogo: mediaInput(form.companyLogo) ?? null,
			companyImage: mediaInput(form.companyImage) ?? null,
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

	const removeItem = async (item: AdminExperienceItem) => {
		if (!window.confirm(t('admin.timeline.confirmDelete', { name: item.company }))) return;
		await remove({ variables: { experienceId: item._id } });
	};

	const setLine = (index: number, lang: 'en' | 'ko', value: string) => {
		if (!form) return;
		const responsibilities = form.responsibilities.map((item, i) => (i === index ? { ...item, [lang]: value } : item));
		setForm({ ...form, responsibilities });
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
					<h1>{t('admin.menu.experience')}</h1>
					<p>{t('admin.timeline.experienceSubtitle')}</p>
				</span>
				<button type={'button'} className={'admin-primary'} onClick={() => open()}>
					<LuPlus />
					{t('admin.timeline.newExperience')}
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
					<p>{t('admin.timeline.importExperience', { count: FALLBACK_EXPERIENCE.length })}</p>
					<button type={'button'} className={'admin-primary'} onClick={importCv} disabled={importing}>
						{importing ? <LuLoaderCircle className={'spin'} /> : <LuDownload />}
						{t('admin.timeline.importButton', { count: FALLBACK_EXPERIENCE.length })}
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
							<LuBriefcaseBusiness />
						</span>
						<span className={'timeline-body'}>
							<strong>{item.company}</strong>
							<span>{localize(item.role, locale)}</span>
							<small>
								{formatMonth(item.startDate, locale)} –{' '}
								{item.endDate ? formatMonth(item.endDate, locale) : t('admin.timeline.present')} ·{' '}
								{t(`admin.timeline.types.${item.employmentType}`)}
							</small>
							<small>{t('admin.timeline.points', { count: item.responsibilities.length })}</small>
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
								<h2>{t(form._id ? 'admin.timeline.editExperience' : 'admin.timeline.newExperience')}</h2>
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

							<label className={'admin-field'}>
								<span>
									{t('admin.timeline.company')} <b>*</b>
								</span>
								<input
									value={form.company}
									maxLength={80}
									onChange={(event) => setForm({ ...form, company: event.target.value })}
								/>
							</label>
							<span className={'drawer-row'}>
								<label className={'admin-field'}>
									<span>
										{t('admin.timeline.role')} (EN) <b>*</b>
									</span>
									<input
										value={form.role.en}
										onChange={(event) => setForm({ ...form, role: { ...form.role, en: event.target.value } })}
									/>
								</label>
								<label className={'admin-field'}>
									<span>{t('admin.timeline.role')} (KO)</span>
									<input
										value={form.role.ko}
										onChange={(event) => setForm({ ...form, role: { ...form.role, ko: event.target.value } })}
									/>
								</label>
							</span>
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
							<span className={'drawer-row'}>
								<label className={'admin-field'}>
									<span>{t('admin.timeline.type')}</span>
									<select
										value={form.employmentType}
										onChange={(event) => setForm({ ...form, employmentType: event.target.value })}
									>
										{TYPES.map((value) => (
											<option key={value} value={value}>
												{t(`admin.timeline.types.${value}`)}
											</option>
										))}
									</select>
								</label>
								<label className={'admin-field'}>
									<span>{t('admin.timeline.location')} (EN)</span>
									<input
										value={form.location.en}
										onChange={(event) => setForm({ ...form, location: { ...form.location, en: event.target.value } })}
									/>
								</label>
							</span>

							<span className={'admin-field'}>
								<span>{t('admin.timeline.responsibilities')}</span>
								{form.responsibilities.map((item, index) => (
									<span key={index} className={'line-pair'}>
										<textarea
											rows={4}
											value={item.en}
											placeholder={'EN'}
											onChange={(event) => setLine(index, 'en', event.target.value)}
										/>
										<textarea
											rows={4}
											value={item.ko}
											placeholder={'KO'}
											onChange={(event) => setLine(index, 'ko', event.target.value)}
										/>
										<button
											type={'button'}
											onClick={() =>
												setForm({ ...form, responsibilities: form.responsibilities.filter((_, i) => i !== index) })
											}
											aria-label={t('admin.timeline.removeLine')}
										>
											<LuX />
										</button>
									</span>
								))}
								<button
									type={'button'}
									className={'admin-secondary add-line'}
									onClick={() => setForm({ ...form, responsibilities: [...form.responsibilities, { en: '', ko: '' }] })}
								>
									<LuPlus />
									{t('admin.timeline.addLine')}
								</button>
							</span>

							<span className={'drawer-row images'}>
								<ImageField
									label={t('admin.timeline.logo')}
									folder={'experience'}
									shape={'square'}
									value={form.companyLogo}
									onChange={(value) => setForm({ ...form, companyLogo: value })}
								/>
								<ImageField
									label={t('admin.timeline.photo')}
									folder={'experience'}
									value={form.companyImage}
									onChange={(value) => setForm({ ...form, companyImage: value })}
									hint={t('admin.timeline.photoHint')}
								/>
							</span>

							<SkillPicker
								label={t('admin.projects.skills')}
								value={form.skillIds}
								onChange={(skillIds) => setForm({ ...form, skillIds })}
							/>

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

export default AdminExperience;
