import React, { useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { useRouter } from 'next/router';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuCircleAlert,
	LuDownload,
	LuLoaderCircle,
	LuPencil,
	LuPlus,
	LuSave,
	LuStar,
	LuTrash2,
	LuX,
} from 'react-icons/lu';
import { GET_SKILLS } from '../../../../apollo/user/query';
import {
	CREATE_SKILL,
	CREATE_SKILL_CATEGORY,
	REMOVE_SKILL,
	REMOVE_SKILL_CATEGORY,
	UPDATE_SKILL,
	UPDATE_SKILL_CATEGORY,
} from '../../../../apollo/admin/mutation';
import { getSkillBrand, skillKey } from '../../../skillIcons';
import { Skill, SkillCategory } from '../../../types/skill/skill';
import { localize } from '../../../utils';

const EASE = [0.22, 1, 0.36, 1] as const;

/** The skills listed in the CV, in its groups (used by "Import CV skills"). */
const CV_SKILLS: { key: string; title: { en: string; ko: string }; icon: string; skills: string[] }[] = [
	{
		key: 'frontend',
		title: { en: 'Frontend', ko: '프론트엔드' },
		icon: 'react',
		skills: [
			'Next.js',
			'React',
			'TypeScript',
			'Redux Toolkit',
			'Apollo Client',
			'Material UI',
			'Tailwind CSS',
			'Vite',
			'SCSS',
		],
	},
	{
		key: 'backend',
		title: { en: 'Backend', ko: '백엔드' },
		icon: 'nestjs',
		skills: [
			'NestJS',
			'Express.js',
			'GraphQL',
			'Socket.IO',
			'REST APIs',
			'WebSocket',
			'MongoDB',
			'Mongoose',
			'JWT',
			'OAuth',
			'2FA',
		],
	},
	{
		key: 'ai',
		title: { en: 'AI / ML', ko: 'AI / ML' },
		icon: 'pytorch',
		skills: [
			'Python',
			'FastAPI',
			'Gemini API',
			'RAG',
			'OpenCV',
			'Image Classification',
			'Transfer Learning',
			'PyTorch',
			'torchvision',
			'ConvNeXt-Tiny',
			'MobileNetV2',
			'Model Evaluation',
			'NumPy',
			'Pandas',
		],
	},
	{
		key: 'devops',
		title: { en: 'DevOps', ko: '데브옵스' },
		icon: 'docker',
		skills: ['Docker', 'Docker Compose', 'NGINX', 'Ubuntu', 'PM2', 'VPS Deployment', 'SSL'],
	},
	{
		key: 'tools',
		title: { en: 'Tools', ko: '도구' },
		icon: 'git',
		skills: ['Git', 'GitHub', 'Postman', 'Figma', 'VS Code', 'Cursor'],
	},
];
const CV_TOTAL = CV_SKILLS.reduce((sum, group) => sum + group.skills.length, 0);

interface CategoryForm {
	_id?: string;
	title: { en: string; ko: string };
	description: { en: string; ko: string };
	icon: string;
}

/** Skill groups and the skills in them: add, feature, rename, remove, or import the CV list. */
const AdminSkills = () => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [newSkill, setNewSkill] = useState<Record<string, string>>({});
	const [form, setForm] = useState<CategoryForm | null>(null);
	const [importing, setImporting] = useState<boolean>(false);
	const [error, setError] = useState<string>('');

	/** APOLLO REQUESTS **/
	const { data, loading, refetch } = useQuery<{ getSkills: SkillCategory[] }>(GET_SKILLS, {
		fetchPolicy: 'cache-and-network',
	});
	const refetchQueries = [GET_SKILLS];
	const [createCategory] = useMutation(CREATE_SKILL_CATEGORY, { refetchQueries });
	const [updateCategory, { loading: savingCategory }] = useMutation(UPDATE_SKILL_CATEGORY, { refetchQueries });
	const [removeCategory] = useMutation(REMOVE_SKILL_CATEGORY, { refetchQueries });
	const [createSkill] = useMutation(CREATE_SKILL, { refetchQueries });
	const [updateSkill] = useMutation(UPDATE_SKILL, { refetchQueries });
	const [removeSkill] = useMutation(REMOVE_SKILL, { refetchQueries });

	const categories = [...(data?.getSkills ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
	const total = categories.reduce((sum, category) => sum + (category.skills?.length ?? 0), 0);

	/** HANDLERS **/
	const run = async (task: () => Promise<unknown>) => {
		setError('');
		try {
			await task();
		} catch (err) {
			const message = err instanceof Error ? err.message : '';
			setError(/exist|duplicate|slug/i.test(message) ? t('admin.skills.exists') : t('admin.editor.saveFailed'));
		}
	};

	const addSkill = (category: SkillCategory) => {
		const name = (newSkill[category._id] ?? '').trim();
		if (!name) return;
		void run(async () => {
			await createSkill({
				variables: {
					input: { categoryId: category._id, name, icon: skillKey(name), order: category.skills?.length ?? 0 },
				},
			});
			setNewSkill({ ...newSkill, [category._id]: '' });
		});
	};

	const importCv = () =>
		run(async () => {
			setImporting(true);
			try {
				for (const [order, group] of CV_SKILLS.entries()) {
					const { data: created } = await createCategory({
						variables: { input: { key: group.key, title: group.title, icon: group.icon, order } },
						// one reload at the end instead of one per item
						refetchQueries: [],
					});
					const categoryId = created?.createSkillCategoryByAdmin.data._id;
					if (!categoryId) continue;
					for (const [index, name] of group.skills.entries()) {
						await createSkill({
							variables: { input: { categoryId, name, icon: skillKey(name), order: index } },
							refetchQueries: [],
						});
					}
				}
			} finally {
				await refetch();
				setImporting(false);
			}
		});

	const saveCategory = () => {
		if (!form) return;
		if (!form.title.en.trim()) {
			setError(t('admin.skills.titleRequired'));
			return;
		}
		const input = {
			title: { en: form.title.en.trim(), ko: form.title.ko.trim() || undefined },
			description: form.description.en.trim()
				? { en: form.description.en.trim(), ko: form.description.ko.trim() || undefined }
				: undefined,
			icon: skillKey(form.icon) || 'code',
		};
		void run(async () => {
			if (form._id) await updateCategory({ variables: { input: { _id: form._id, ...input } } });
			else await createCategory({ variables: { input: { ...input, order: categories.length } } });
			setForm(null);
		});
	};

	const deleteCategory = (category: SkillCategory) => {
		if (!window.confirm(t('admin.skills.confirmCategory', { title: localize(category.title, locale) }))) return;
		void run(() => removeCategory({ variables: { categoryId: category._id } }));
	};

	const deleteSkill = (skill: Skill) => {
		if (!window.confirm(t('admin.skills.confirmSkill', { name: skill.name }))) return;
		void run(() => removeSkill({ variables: { skillId: skill._id } }));
	};

	return (
		<Box className={'admin-skills'}>
			<motion.div
				className={'admin-page-head'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE }}
			>
				<span>
					<h1>{t('admin.menu.skills')}</h1>
					<p>{t('admin.skills.subtitle', { count: total })}</p>
				</span>
				<button
					type={'button'}
					className={'admin-primary'}
					onClick={() => setForm({ title: { en: '', ko: '' }, description: { en: '', ko: '' }, icon: 'code' })}
				>
					<LuPlus />
					{t('admin.skills.newCategory')}
				</button>
			</motion.div>

			{error && (
				<p className={'admin-notice error'}>
					<LuCircleAlert />
					{error}
				</p>
			)}

			{!loading && categories.length === 0 && (
				<motion.section
					className={'admin-card import-card'}
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
				>
					<h2>
						<LuDownload />
						{t('admin.skills.importTitle')}
					</h2>
					<p>{t('admin.skills.importText', { count: CV_TOTAL, groups: CV_SKILLS.length })}</p>
					<button type={'button'} className={'admin-primary'} onClick={importCv} disabled={importing}>
						{importing ? <LuLoaderCircle className={'spin'} /> : <LuDownload />}
						{t('admin.skills.importButton', { count: CV_TOTAL })}
					</button>
				</motion.section>
			)}

			<Box className={'skill-admin-grid'}>
				{categories.map((category, index) => {
					const CategoryIcon = getSkillBrand(category.icon).icon;
					return (
						<motion.section
							key={category._id}
							className={'admin-card skill-admin-card'}
							layout={!reduceMotion}
							initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.6, ease: EASE, delay: index * 0.05 }}
						>
							<span className={'skill-admin-head'}>
								<span className={'kpi-icon'}>
									<CategoryIcon />
								</span>
								<span>
									<strong>{localize(category.title, locale)}</strong>
									<small>{t('admin.skills.count', { count: category.skills?.length ?? 0 })}</small>
								</span>
								<span className={'skill-admin-tools'}>
									<button
										type={'button'}
										onClick={() =>
											setForm({
												_id: category._id,
												title: { en: category.title.en, ko: category.title.ko ?? '' },
												description: { en: category.description?.en ?? '', ko: category.description?.ko ?? '' },
												icon: category.icon,
											})
										}
										aria-label={t('admin.journal.edit')}
									>
										<LuPencil />
									</button>
									<button
										type={'button'}
										className={'danger'}
										onClick={() => deleteCategory(category)}
										aria-label={t('admin.journal.delete')}
									>
										<LuTrash2 />
									</button>
								</span>
							</span>

							<ul className={'skill-chips'}>
								<AnimatePresence initial={false}>
									{(category.skills ?? []).map((skill) => {
										const brand = getSkillBrand(skill.icon, skill.slug);
										const Icon = brand.icon;
										return (
											<motion.li
												key={skill._id}
												className={`skill-chip ${skill.featured ? 'featured' : ''}`}
												layout={!reduceMotion}
												initial={{ opacity: 0, scale: 0.8 }}
												animate={{ opacity: 1, scale: 1 }}
												exit={{ opacity: 0, scale: 0.8 }}
												transition={{ duration: 0.25 }}
											>
												<Icon style={{ color: brand.color }} />
												{skill.name}
												<button
													type={'button'}
													className={'chip-star'}
													onClick={() =>
														run(() =>
															updateSkill({ variables: { input: { _id: skill._id, featured: !skill.featured } } }),
														)
													}
													aria-pressed={!!skill.featured}
													title={t('admin.skills.feature')}
													aria-label={t('admin.skills.feature')}
												>
													<LuStar />
												</button>
												<button
													type={'button'}
													className={'chip-remove'}
													onClick={() => deleteSkill(skill)}
													aria-label={t('admin.skills.removeSkill', { name: skill.name })}
												>
													<LuX />
												</button>
											</motion.li>
										);
									})}
								</AnimatePresence>
							</ul>

							<form
								className={'skill-add'}
								onSubmit={(event) => {
									event.preventDefault();
									addSkill(category);
								}}
							>
								<input
									value={newSkill[category._id] ?? ''}
									maxLength={40}
									onChange={(event) => setNewSkill({ ...newSkill, [category._id]: event.target.value })}
									placeholder={t('admin.skills.addPlaceholder')}
								/>
								<button type={'submit'} aria-label={t('admin.skills.add')}>
									<LuPlus />
								</button>
							</form>
						</motion.section>
					);
				})}
			</Box>

			{/* category drawer */}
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
							initial={{ x: reduceMotion ? 0 : '100%' }}
							animate={{ x: 0 }}
							exit={{ x: reduceMotion ? 0 : '100%' }}
							transition={{ duration: 0.45, ease: EASE }}
						>
							<span className={'drawer-head'}>
								<h2>{t(form._id ? 'admin.skills.editCategory' : 'admin.skills.newCategory')}</h2>
								<button type={'button'} onClick={() => setForm(null)} aria-label={t('admin.projects.close')}>
									<LuX />
								</button>
							</span>
							<label className={'admin-field'}>
								<span>
									{t('admin.editor.titleLabel')} (EN) <b>*</b>
								</span>
								<input
									value={form.title.en}
									maxLength={60}
									onChange={(event) => setForm({ ...form, title: { ...form.title, en: event.target.value } })}
								/>
							</label>
							<label className={'admin-field'}>
								<span>{t('admin.editor.titleLabel')} (KO)</span>
								<input
									value={form.title.ko}
									maxLength={60}
									onChange={(event) => setForm({ ...form, title: { ...form.title, ko: event.target.value } })}
								/>
							</label>
							<label className={'admin-field'}>
								<span>{t('admin.skills.description')} (EN)</span>
								<textarea
									rows={2}
									maxLength={300}
									value={form.description.en}
									onChange={(event) =>
										setForm({ ...form, description: { ...form.description, en: event.target.value } })
									}
								/>
							</label>
							<label className={'admin-field'}>
								<span>{t('admin.skills.description')} (KO)</span>
								<textarea
									rows={2}
									maxLength={300}
									value={form.description.ko}
									onChange={(event) =>
										setForm({ ...form, description: { ...form.description, ko: event.target.value } })
									}
								/>
							</label>
							<label className={'admin-field'}>
								<span>{t('admin.skills.icon')}</span>
								<span className={'icon-input'}>
									{React.createElement(getSkillBrand(form.icon).icon)}
									<input
										value={form.icon}
										maxLength={40}
										onChange={(event) => setForm({ ...form, icon: event.target.value })}
									/>
								</span>
								<small className={'field-hint'}>{t('admin.skills.iconHint')}</small>
							</label>
							<button
								type={'button'}
								className={'admin-primary drawer-save'}
								onClick={saveCategory}
								disabled={savingCategory}
							>
								{savingCategory ? <LuLoaderCircle className={'spin'} /> : <LuSave />}
								{t('admin.projects.save')}
							</button>
						</motion.aside>
					</>
				)}
			</AnimatePresence>
		</Box>
	);
};

export default AdminSkills;
