import React, { useState } from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
	LuArrowDown,
	LuArrowUp,
	LuCircleAlert,
	LuDownload,
	LuExternalLink,
	LuImagePlus,
	LuLoaderCircle,
	LuPencil,
	LuPlus,
	LuSave,
	LuTrash2,
	LuX,
} from 'react-icons/lu';
import { GET_ALL_PROJECTS_BY_ADMIN } from '../../../../apollo/admin/query';
import { CREATE_PROJECT, REMOVE_PROJECT, UPDATE_PROJECT } from '../../../../apollo/admin/mutation';
import { GET_SKILLS } from '../../../../apollo/user/query';
import { ProjectCategory } from '../../../enums/project.enum';
import { FALLBACK_PROJECTS } from '../../../fallback';
import { PROJECT_EXTRAS } from '../../../projectExtras';
import { AdminProject } from '../../../types/admin/dashboard';
import { SkillCategory } from '../../../types/skill/skill';
import { mediaSrc, slugify, uploadFile } from '../../../utils';
import peaks from '../../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
type Lang = 'en' | 'ko';

interface ProjectForm {
	_id?: string;
	title: string;
	slug: string;
	subtitle: Record<Lang, string>;
	summary: Record<Lang, string>;
	category: string;
	status: 'COMPLETED' | 'IN_PROGRESS';
	live: string;
	github: string;
	skillIds: string[];
	accent: string;
	showOnHome: boolean;
	isPublished: boolean;
	cover: { url: string; width?: number | null; height?: number | null; blurDataUrl?: string | null } | null;
}

const EMPTY: ProjectForm = {
	title: '',
	slug: '',
	subtitle: { en: '', ko: '' },
	summary: { en: '', ko: '' },
	category: ProjectCategory.FULL_STACK,
	status: 'COMPLETED',
	live: '',
	github: '',
	skillIds: [],
	accent: '#ff3d00',
	showOnHome: true,
	isPublished: true,
	cover: null,
};

const toForm = (project: AdminProject): ProjectForm => ({
	_id: project._id,
	title: project.title,
	slug: project.slug,
	subtitle: { en: project.subtitle.en, ko: project.subtitle.ko ?? '' },
	summary: { en: project.summary.en, ko: project.summary.ko ?? '' },
	category: project.category,
	status: project.status,
	live: project.links?.live ?? '',
	github: project.links?.github ?? '',
	skillIds: project.skillIds,
	accent: project.theme?.accent ?? '#ff3d00',
	showOnHome: project.showOnHome,
	isPublished: project.isPublished,
	cover: project.media?.cover ?? null,
});

/** Projects: cards in site order, a side drawer to edit one, and a one-click import of the CV projects. */
const AdminProjects = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const [form, setForm] = useState<ProjectForm | null>(null);
	const [lang, setLang] = useState<Lang>('en');
	const [uploading, setUploading] = useState<boolean>(false);
	const [importing, setImporting] = useState<boolean>(false);
	const [error, setError] = useState<string>('');

	/** APOLLO REQUESTS **/
	const { data, loading } = useQuery<{ getAllProjectsByAdmin: AdminProject[] }>(GET_ALL_PROJECTS_BY_ADMIN, {
		fetchPolicy: 'cache-and-network',
	});
	const { data: skillsData } = useQuery<{ getSkills: SkillCategory[] }>(GET_SKILLS, { fetchPolicy: 'cache-first' });
	const refetchQueries = [GET_ALL_PROJECTS_BY_ADMIN];
	const [createProject, { loading: creating }] = useMutation(CREATE_PROJECT, { refetchQueries });
	const [updateProject, { loading: updating }] = useMutation(UPDATE_PROJECT, { refetchQueries });
	const [removeProject] = useMutation(REMOVE_PROJECT, { refetchQueries });

	const projects = [...(data?.getAllProjectsByAdmin ?? [])].sort((a, b) => a.order - b.order);
	const skills = (skillsData?.getSkills ?? []).flatMap((category) => category.skills ?? []);

	/** HANDLERS **/
	const coverOf = (project: AdminProject) =>
		project.media?.cover?.url ? mediaSrc(project.media.cover.url) : (PROJECT_EXTRAS[project.slug]?.cover ?? peaks);

	const toggle = (project: AdminProject, field: 'showOnHome' | 'isPublished') =>
		updateProject({ variables: { input: { _id: project._id, [field]: !project[field] } } });

	// swap the order numbers of two neighbours
	const move = async (index: number, step: -1 | 1) => {
		const a = projects[index];
		const b = projects[index + step];
		if (!a || !b) return;
		const orderA = a.order === b.order ? index : a.order;
		const orderB = a.order === b.order ? index + step : b.order;
		await updateProject({ variables: { input: { _id: a._id, order: orderB } } });
		await updateProject({ variables: { input: { _id: b._id, order: orderA } } });
	};

	const remove = async (project: AdminProject) => {
		if (!window.confirm(t('admin.projects.confirmDelete', { title: project.title }))) return;
		await removeProject({ variables: { projectId: project._id } });
	};

	// the five CV projects the site shows while the database is empty
	const importCv = async () => {
		setImporting(true);
		setError('');
		try {
			for (const [index, project] of FALLBACK_PROJECTS.entries()) {
				const skillIds = (project.skills ?? [])
					.map((item) => skills.find((known) => known.slug === item.slug)?._id)
					.filter((id): id is string => !!id);
				await createProject({
					variables: {
						input: {
							title: project.title,
							slug: project.slug,
							subtitle: { en: project.subtitle.en, ko: project.subtitle.ko || undefined },
							summary: { en: project.summary?.en ?? project.subtitle.en, ko: project.summary?.ko || undefined },
							category: project.category,
							status: project.status,
							showOnHome: project.showOnHome,
							isPublished: true,
							order: index,
							links: { live: project.links?.live || undefined, github: project.links?.github || undefined },
							skillIds,
							...(project.theme?.accent ? { theme: { accent: project.theme.accent } } : {}),
						},
					},
				});
			}
		} catch {
			setError(t('admin.projects.importFailed'));
		} finally {
			setImporting(false);
		}
	};

	const pickCover = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file || !form) return;
		setUploading(true);
		try {
			const uploaded = await uploadFile(file, 'projects');
			setForm({ ...form, cover: uploaded });
		} catch {
			setError(t('admin.editor.uploadFailed'));
		} finally {
			setUploading(false);
		}
	};

	const save = async () => {
		if (!form) return;
		setError('');
		if (!form.title.trim() || !form.subtitle.en.trim() || !form.summary.en.trim()) {
			setLang('en');
			setError(t('admin.projects.required'));
			return;
		}
		const ko = (value: string) => value.trim() || undefined;
		const input = {
			title: form.title.trim(),
			slug: form.slug || slugify(form.title),
			subtitle: { en: form.subtitle.en.trim(), ko: ko(form.subtitle.ko) },
			summary: { en: form.summary.en.trim(), ko: ko(form.summary.ko) },
			category: form.category,
			status: form.status,
			showOnHome: form.showOnHome,
			isPublished: form.isPublished,
			links: { live: form.live.trim() || undefined, github: form.github.trim() || undefined },
			skillIds: form.skillIds,
			theme: { accent: form.accent },
			...(form.cover
				? {
						media: {
							cover: {
								url: form.cover.url,
								width: form.cover.width ?? undefined,
								height: form.cover.height ?? undefined,
								blurDataUrl: form.cover.blurDataUrl ?? undefined,
							},
						},
					}
				: {}),
		};
		try {
			if (form._id) await updateProject({ variables: { input: { _id: form._id, ...input } } });
			else await createProject({ variables: { input: { ...input, order: projects.length } } });
			setForm(null);
		} catch (err) {
			const message = err instanceof Error ? err.message : '';
			setError(/slug|duplicate|exist/i.test(message) ? t('admin.editor.slugTaken') : t('admin.editor.saveFailed'));
		}
	};

	return (
		<Box className={'admin-projects'}>
			<motion.div
				className={'admin-page-head'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE }}
			>
				<span>
					<h1>{t('admin.menu.projects')}</h1>
					<p>{t('admin.projects.subtitle')}</p>
				</span>
				<button
					type={'button'}
					className={'admin-primary'}
					onClick={() => {
						setError('');
						setLang('en');
						setForm({ ...EMPTY });
					}}
				>
					<LuPlus />
					{t('admin.projects.new')}
				</button>
			</motion.div>

			{error && !form && (
				<p className={'admin-notice error'}>
					<LuCircleAlert />
					{error}
				</p>
			)}

			{/* empty database: the site still shows the CV projects, offer to bring them in */}
			{!loading && projects.length === 0 && (
				<motion.section
					className={'admin-card import-card'}
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
				>
					<h2>
						<LuDownload />
						{t('admin.projects.importTitle')}
					</h2>
					<p>{t('admin.projects.importText', { count: FALLBACK_PROJECTS.length })}</p>
					<button type={'button'} className={'admin-primary'} onClick={importCv} disabled={importing}>
						{importing ? <LuLoaderCircle className={'spin'} /> : <LuDownload />}
						{t('admin.projects.importButton', { count: FALLBACK_PROJECTS.length })}
					</button>
				</motion.section>
			)}

			<Box className={'project-admin-grid'}>
				{projects.map((project, index) => (
					<motion.article
						key={project._id}
						className={`admin-card project-admin-card ${project.isPublished ? '' : 'unpublished'}`}
						layout={!reduceMotion}
						initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.6, ease: EASE, delay: index * 0.05 }}
					>
						<span className={'project-admin-cover'}>
							<Image src={coverOf(project)} alt={''} fill sizes={'360px'} unoptimized={!!project.media?.cover?.url} />
							<span className={'order-badge'}>{index + 1}</span>
						</span>
						<span className={'project-admin-body'}>
							<strong>{project.title}</strong>
							<small>{project.subtitle.en}</small>
							<span className={'project-admin-pills'}>
								<span className={'row-pill'}>{t(`projects.filter.${project.category}`, project.category)}</span>
								<span className={`row-status ${project.status === 'COMPLETED' ? 'published' : 'draft'}`}>
									{t(`admin.projects.status.${project.status}`)}
								</span>
							</span>
							<label className={'admin-switch small'}>
								<span>{t('admin.projects.showOnHome')}</span>
								<input type={'checkbox'} checked={project.showOnHome} onChange={() => toggle(project, 'showOnHome')} />
								<i />
							</label>
							<label className={'admin-switch small'}>
								<span>{t('admin.projects.published')}</span>
								<input
									type={'checkbox'}
									checked={project.isPublished}
									onChange={() => toggle(project, 'isPublished')}
								/>
								<i />
							</label>
						</span>
						<span className={'project-admin-actions'}>
							<button
								type={'button'}
								onClick={() => move(index, -1)}
								disabled={index === 0}
								aria-label={t('admin.projects.up')}
							>
								<LuArrowUp />
							</button>
							<button
								type={'button'}
								onClick={() => move(index, 1)}
								disabled={index === projects.length - 1}
								aria-label={t('admin.projects.down')}
							>
								<LuArrowDown />
							</button>
							<a
								href={`/projects/${project.slug}`}
								target={'_blank'}
								rel={'noreferrer'}
								aria-label={t('admin.journal.view')}
							>
								<LuExternalLink />
							</a>
							<button
								type={'button'}
								onClick={() => {
									setError('');
									setLang('en');
									setForm(toForm(project));
								}}
								aria-label={t('admin.journal.edit')}
							>
								<LuPencil />
							</button>
							<button
								type={'button'}
								className={'danger'}
								onClick={() => remove(project)}
								aria-label={t('admin.journal.delete')}
							>
								<LuTrash2 />
							</button>
						</span>
					</motion.article>
				))}
			</Box>

			{/* the edit drawer */}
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
							className={'admin-drawer'}
							initial={{ x: reduceMotion ? 0 : '100%', opacity: reduceMotion ? 0 : 1 }}
							animate={{ x: 0, opacity: 1 }}
							exit={{ x: reduceMotion ? 0 : '100%', opacity: reduceMotion ? 0 : 1 }}
							transition={{ duration: 0.45, ease: EASE }}
						>
							<span className={'drawer-head'}>
								<h2>{t(form._id ? 'admin.projects.edit' : 'admin.projects.new')}</h2>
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

							<span className={'admin-tabs lang-tabs'}>
								{(['en', 'ko'] as Lang[]).map((value) => (
									<button
										key={value}
										type={'button'}
										className={lang === value ? 'active' : ''}
										onClick={() => setLang(value)}
									>
										{value === 'en' ? 'EN English' : 'KO 한국어'}
									</button>
								))}
							</span>

							<label className={'admin-field'}>
								<span>
									{t('admin.editor.titleLabel')} <b>*</b>
								</span>
								<input
									value={form.title}
									maxLength={80}
									onChange={(event) =>
										setForm({
											...form,
											title: event.target.value,
											slug: form._id ? form.slug : slugify(event.target.value),
										})
									}
								/>
							</label>
							<label className={'admin-field'}>
								<span>{t('admin.editor.slug')}</span>
								<input
									value={form.slug}
									maxLength={80}
									onChange={(event) => setForm({ ...form, slug: slugify(event.target.value) })}
								/>
							</label>
							<label className={'admin-field'}>
								<span>
									{t('admin.projects.subtitleLabel')} {lang === 'en' && <b>*</b>}
								</span>
								<input
									value={form.subtitle[lang]}
									maxLength={160}
									onChange={(event) => setForm({ ...form, subtitle: { ...form.subtitle, [lang]: event.target.value } })}
								/>
							</label>
							<label className={'admin-field'}>
								<span>
									{t('admin.projects.summary')} {lang === 'en' && <b>*</b>}
								</span>
								<textarea
									rows={4}
									maxLength={1000}
									value={form.summary[lang]}
									onChange={(event) => setForm({ ...form, summary: { ...form.summary, [lang]: event.target.value } })}
								/>
							</label>

							<span className={'drawer-row'}>
								<label className={'admin-field'}>
									<span>{t('admin.journal.category')}</span>
									<select
										value={form.category}
										onChange={(event) => setForm({ ...form, category: event.target.value })}
									>
										{Object.values(ProjectCategory).map((value) => (
											<option key={value} value={value}>
												{t(`projects.filter.${value}`, value)}
											</option>
										))}
									</select>
								</label>
								<label className={'admin-field'}>
									<span>{t('admin.editor.status')}</span>
									<select
										value={form.status}
										onChange={(event) => setForm({ ...form, status: event.target.value as ProjectForm['status'] })}
									>
										<option value={'COMPLETED'}>{t('admin.projects.status.COMPLETED')}</option>
										<option value={'IN_PROGRESS'}>{t('admin.projects.status.IN_PROGRESS')}</option>
									</select>
								</label>
							</span>

							<label className={'admin-field'}>
								<span>{t('admin.projects.live')}</span>
								<input
									type={'url'}
									value={form.live}
									onChange={(event) => setForm({ ...form, live: event.target.value })}
									placeholder={'https://'}
								/>
							</label>
							<label className={'admin-field'}>
								<span>GitHub</span>
								<input
									type={'url'}
									value={form.github}
									onChange={(event) => setForm({ ...form, github: event.target.value })}
									placeholder={'https://github.com/'}
								/>
							</label>

							<span className={'admin-field'}>
								<span>{t('admin.projects.skills')}</span>
								{skills.length === 0 ? (
									<small className={'field-hint'}>{t('admin.projects.noSkills')}</small>
								) : (
									<span className={'skill-picker'}>
										{skills.map((item) => {
											const on = form.skillIds.includes(item._id);
											return (
												<button
													key={item._id}
													type={'button'}
													className={on ? 'on' : ''}
													onClick={() =>
														setForm({
															...form,
															skillIds: on
																? form.skillIds.filter((id) => id !== item._id)
																: [...form.skillIds, item._id],
														})
													}
												>
													{item.name}
												</button>
											);
										})}
									</span>
								)}
							</span>

							<span className={'admin-field'}>
								<span>{t('admin.editor.cover')}</span>
								<label className={`cover-drop ${form.cover ? 'has-image' : ''} ${uploading ? 'uploading' : ''}`}>
									{form.cover ? (
										<Image src={mediaSrc(form.cover.url)} alt={''} fill sizes={'420px'} unoptimized />
									) : (
										<span className={'cover-empty'}>
											{uploading ? <LuLoaderCircle className={'spin'} /> : <LuImagePlus />}
											{t('admin.editor.coverPick')}
										</span>
									)}
									<input type={'file'} accept={'image/png,image/jpeg,image/webp'} onChange={pickCover} hidden />
								</label>
								{form.cover && (
									<button type={'button'} className={'cover-remove'} onClick={() => setForm({ ...form, cover: null })}>
										<LuX />
										{t('admin.editor.coverRemove')}
									</button>
								)}
								<small className={'field-hint'}>{t('admin.projects.coverHint')}</small>
							</span>

							<label className={'admin-field color-field'}>
								<span>{t('admin.projects.accent')}</span>
								<span>
									<input
										type={'color'}
										value={form.accent}
										onChange={(event) => setForm({ ...form, accent: event.target.value })}
									/>
									<code>{form.accent}</code>
								</span>
							</label>

							<label className={'admin-switch'}>
								<span>{t('admin.projects.showOnHome')}</span>
								<input
									type={'checkbox'}
									checked={form.showOnHome}
									onChange={(event) => setForm({ ...form, showOnHome: event.target.checked })}
								/>
								<i />
							</label>
							<label className={'admin-switch'}>
								<span>{t('admin.projects.published')}</span>
								<input
									type={'checkbox'}
									checked={form.isPublished}
									onChange={(event) => setForm({ ...form, isPublished: event.target.checked })}
								/>
								<i />
							</label>

							<button
								type={'button'}
								className={'admin-primary drawer-save'}
								onClick={save}
								disabled={creating || updating || uploading}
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

export default AdminProjects;
