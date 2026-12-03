import React, { useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuCircleAlert,
	LuCircleCheck,
	LuExternalLink,
	LuFileText,
	LuImage,
	LuLink,
	LuLoaderCircle,
	LuMapPin,
	LuPlus,
	LuSave,
	LuUpload,
	LuUser,
	LuX,
} from 'react-icons/lu';
import { GET_PROFILE } from '../../../../apollo/user/query';
import { UPDATE_PROFILE } from '../../../../apollo/admin/mutation';
import { SocialPlatform } from '../../../enums/profile.enum';
import { FALLBACK_CONTACT, FALLBACK_SOCIALS } from '../../../fallback';
import { Profile } from '../../../types/profile/profile';
import { mediaSrc, uploadFile } from '../../../utils';
import { ImageField, UploadedMedia, mediaInput } from '../fields';

const EASE = [0.22, 1, 0.36, 1] as const;
const PLATFORMS = Object.values(SocialPlatform);
const TIMEZONES = ['Asia/Seoul', 'Asia/Tashkent', 'Asia/Tokyo', 'Europe/London', 'America/New_York', 'UTC'];

type Pair = { en: string; ko: string };
interface Form {
	name: string;
	fullName: Pair;
	headline: Pair;
	tagline: Pair;
	contactEmail: string;
	city: Pair;
	country: Pair;
	timezone: string;
	isAvailable: boolean;
	availabilityLabel: Pair;
	socials: { platform: string; url: string; handle: string }[];
	images: Record<PhotoKey, UploadedMedia | null>;
	resume: Record<'en' | 'ko', UploadedMedia | null>;
	portfolio: Record<'en' | 'ko', UploadedMedia | null>;
}

const pair = (value?: { en: string; ko?: string | null } | null): Pair => ({
	en: value?.en ?? '',
	ko: value?.ko ?? '',
});
const text = (value: Pair) => (value.en.trim() ? { en: value.en.trim(), ko: value.ko.trim() || undefined } : undefined);

type PhotoKey = 'heroPortrait' | 'aboutHeroPortrait' | 'aboutPortrait' | 'contactPortrait';

/** The shape each portrait has on the site (the current photos' width / height). */
const PORTRAIT_ASPECT: Record<PhotoKey, number> = {
	heroPortrait: 915 / 1600,
	aboutHeroPortrait: 978 / 1091,
	aboutPortrait: 638 / 575,
	contactPortrait: 602 / 1169,
};
/** The slots in order; the cut-outs (no background on the site) get their background taken off. */
const PHOTOS: { key: PhotoKey; cutout: boolean; fallback: { url: string; width: number; height: number } }[] = [
	{ key: 'heroPortrait', cutout: true, fallback: { url: '/img/home/hero-portrait.webp', width: 915, height: 1600 } },
	{
		key: 'aboutHeroPortrait',
		cutout: true,
		fallback: { url: '/img/about/about-hero-portrait.webp', width: 978, height: 1091 },
	},
	{
		key: 'aboutPortrait',
		cutout: false,
		fallback: { url: '/img/home/about-portrait.webp', width: 1200, height: 1081 },
	},
	{
		key: 'contactPortrait',
		cutout: true,
		fallback: { url: '/img/contact/contact-portrait.webp', width: 602, height: 1169 },
	},
];

/** The form, filled from the saved profile, or from the CV while none is saved yet. */
const toForm = (profile?: Profile | null): Form => ({
	name: profile?.name ?? 'Azamjon',
	// a first profile starts from the CV's name and title
	fullName: profile?.fullName ? pair(profile.fullName) : { en: 'Azamjon Saydahbarov', ko: '' },
	headline: profile?.headline ? pair(profile.headline) : { en: 'Full-Stack & AI Engineer', ko: '풀스택 & AI 엔지니어' },
	tagline: pair(profile?.tagline),
	contactEmail: profile?.contactEmail ?? FALLBACK_CONTACT.email,
	city: pair(profile?.location?.city),
	country: profile?.location ? pair(profile.location.country) : { en: 'South Korea', ko: '대한민국' },
	timezone: profile?.location?.timezone ?? 'Asia/Seoul',
	isAvailable: profile?.availability?.isAvailable ?? true,
	availabilityLabel: pair(profile?.availability?.label),
	socials: (profile?.socials?.length ? profile.socials : FALLBACK_SOCIALS).map((item) => ({
		platform: item.platform,
		url: item.url,
		handle: item.handle ?? '',
	})),
	images: {
		heroPortrait: profile?.images?.heroPortrait ?? null,
		aboutPortrait: profile?.images?.aboutPortrait ?? null,
		contactPortrait: profile?.images?.contactPortrait ?? null,
		aboutHeroPortrait: profile?.images?.aboutHeroPortrait ?? null,
	},
	resume: { en: profile?.resume?.en ?? null, ko: profile?.resume?.ko ?? null },
	portfolio: { en: profile?.portfolio?.en ?? null, ko: profile?.portfolio?.ko ?? null },
});

/** A PDF slot (résumé / portfolio): upload, open, remove. */
const PdfField = ({
	label,
	value,
	onChange,
}: {
	label: string;
	value: UploadedMedia | null;
	onChange: (value: UploadedMedia | null) => void;
}) => {
	const { t } = useTranslation('common');
	const [uploading, setUploading] = useState<boolean>(false);
	const [error, setError] = useState<string>('');
	// the name of the file just picked (the server stores it under a random name)
	const [fileName, setFileName] = useState<string>('');
	const pick = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file) return;
		setError('');
		setUploading(true);
		try {
			onChange(await uploadFile(file, 'profile'));
			setFileName(file.name);
		} catch (err) {
			setError(
				`${t('admin.profile.pdfFailed')}${err instanceof Error && err.message !== 'Upload failed' ? ` (${err.message})` : ''}`,
			);
		} finally {
			setUploading(false);
		}
	};
	return (
		<span className={'pdf-field'}>
			<span className={'pdf-icon'}>
				<LuFileText />
			</span>
			<span className={'pdf-text'}>
				<strong>{label}</strong>
				<small className={value ? 'pdf-ok' : ''}>
					{value ? `✓ ${fileName || t('admin.profile.pdfReady')}` : t('admin.profile.noFile')}
				</small>
				{error && <small className={'field-error'}>{error}</small>}
			</span>
			{value && (
				<a
					href={mediaSrc(value.url)}
					target={'_blank'}
					rel={'noreferrer'}
					aria-label={t('admin.profile.open')}
					title={t('admin.profile.open')}
				>
					<LuExternalLink />
				</a>
			)}
			<label className={'pdf-upload'} title={t('admin.profile.upload')}>
				{uploading ? <LuLoaderCircle className={'spin'} /> : <LuUpload />}
				<input type={'file'} accept={'application/pdf'} onChange={pick} hidden />
			</label>
			{value && (
				<button
					type={'button'}
					onClick={() => {
						setFileName('');
						onChange(null);
					}}
					aria-label={t('admin.fields.removeImage')}
				>
					<LuX />
				</button>
			)}
		</span>
	);
};

/** The site owner's profile: photos, name, contact, availability, social links, résumé and portfolio. */
const AdminProfile = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const [form, setForm] = useState<Form | null>(null);
	const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
	// red marks on empty required fields only after a first save attempt
	const [checked, setChecked] = useState<boolean>(false);

	/** APOLLO REQUESTS **/
	// a missing profile answers with an error: the form then starts from the CV
	const { loading } = useQuery<{ getProfile: Profile }>(GET_PROFILE, {
		fetchPolicy: 'network-only',
		onCompleted: (data) => setForm((current) => current ?? toForm(data.getProfile)),
		onError: () => setForm((current) => current ?? toForm(null)),
	});
	const [updateProfile, { loading: saving }] = useMutation(UPDATE_PROFILE, { refetchQueries: [GET_PROFILE] });

	if (loading && !form) return <span className={'admin-spinner centered'} />;
	if (!form) return null;

	/** HANDLERS **/
	const set = (patch: Partial<Form>) => {
		setNotice(null);
		setForm({ ...form, ...patch });
	};
	const setPair = (
		key: 'fullName' | 'headline' | 'tagline' | 'city' | 'country' | 'availabilityLabel',
		lang: 'en' | 'ko',
		value: string,
	) => set({ [key]: { ...form[key], [lang]: value } } as Partial<Form>);

	// the fields the API needs (the first save creates the profile)
	const missing = [
		!form.name.trim() && 'name',
		!form.fullName.en.trim() && 'fullName',
		!form.headline.en.trim() && 'headline',
		!form.contactEmail.trim() && 'email',
		!form.country.en.trim() && 'country',
	].filter((key): key is string => !!key);

	const save = async () => {
		setChecked(true);
		if (missing.length) {
			setNotice({
				kind: 'error',
				text: t('admin.profile.missing', { fields: missing.map((key) => t(`admin.profile.${key}`)).join(', ') }),
			});
			document.querySelector('.admin-field.invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			return;
		}
		const pdfs = (value: Record<'en' | 'ko', UploadedMedia | null>) => ({
			en: mediaInput(value.en) ?? null,
			ko: mediaInput(value.ko) ?? null,
		});
		try {
			await updateProfile({
				variables: {
					input: {
						name: form.name.trim(),
						fullName: text(form.fullName),
						headline: text(form.headline),
						tagline: text(form.tagline),
						contactEmail: form.contactEmail.trim(),
						location: {
							city: form.city.en.trim() ? text(form.city) : null,
							country: text(form.country),
							timezone: form.timezone,
						},
						availability: { isAvailable: form.isAvailable, label: text(form.availabilityLabel) },
						socials: form.socials
							.filter((item) => item.url.trim())
							.map((item) => ({
								platform: item.platform,
								url: item.url.trim(),
								handle: item.handle.trim() || undefined,
							})),
						images: {
							heroPortrait: mediaInput(form.images.heroPortrait) ?? null,
							aboutPortrait: mediaInput(form.images.aboutPortrait) ?? null,
							contactPortrait: mediaInput(form.images.contactPortrait) ?? null,
							aboutHeroPortrait: mediaInput(form.images.aboutHeroPortrait) ?? null,
						},
						resume: pdfs(form.resume),
						portfolio: pdfs(form.portfolio),
					},
				},
			});
			setNotice({ kind: 'ok', text: t('admin.profile.saved') });
		} catch (err) {
			const reason = err instanceof Error && err.message ? `: ${err.message}` : '';
			setNotice({ kind: 'error', text: `${t('admin.editor.saveFailed')}${reason}` });
		}
	};

	const card = (index: number) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : 24 },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.6, ease: EASE, delay: 0.05 + index * 0.06 },
	});
	const pairRow = (
		key: 'fullName' | 'headline' | 'tagline' | 'city' | 'country' | 'availabilityLabel',
		label: string,
		required = false,
	) => (
		<span className={'drawer-row'}>
			<label className={`admin-field ${checked && required && !form[key].en.trim() ? 'invalid' : ''}`}>
				<span>
					{label} (EN) {required && <b>*</b>}
				</span>
				<input value={form[key].en} onChange={(event) => setPair(key, 'en', event.target.value)} />
			</label>
			<label className={'admin-field'}>
				<span>{label} (KO)</span>
				<input value={form[key].ko} onChange={(event) => setPair(key, 'ko', event.target.value)} />
			</label>
		</span>
	);

	return (
		<Box className={'admin-profile'}>
			<motion.div className={'admin-page-head'} {...card(0)}>
				<span>
					<h1>{t('admin.menu.profile')}</h1>
					<p>{t('admin.profile.subtitle')}</p>
				</span>
			</motion.div>

			<Box className={'profile-grid'}>
				<motion.section className={'admin-card profile-card wide'} {...card(1)}>
					<h2>
						<LuImage />
						{t('admin.profile.images')}
					</h2>
					<span className={'profile-images'}>
						{PHOTOS.map(({ key, cutout, fallback }) => (
							<ImageField
								key={key}
								label={t(`admin.profile.${key}`)}
								hint={t(`admin.profile.${key}Hint`)}
								folder={'profile'}
								aspect={PORTRAIT_ASPECT[key]}
								portrait={cutout}
								fallback={fallback}
								value={form.images[key]}
								onChange={(value) => set({ images: { ...form.images, [key]: value } })}
							/>
						))}
					</span>
					<small className={'field-hint'}>{t('admin.profile.imagesHint')}</small>
				</motion.section>

				<motion.section className={'admin-card profile-card'} {...card(2)}>
					<h2>
						<LuUser />
						{t('admin.profile.basics')}
					</h2>
					<label className={`admin-field ${checked && !form.name.trim() ? 'invalid' : ''}`}>
						<span>
							{t('admin.profile.name')} <b>*</b>
						</span>
						<input value={form.name} maxLength={60} onChange={(event) => set({ name: event.target.value })} />
					</label>
					{pairRow('fullName', t('admin.profile.fullName'), true)}
					{pairRow('headline', t('admin.profile.headline'), true)}
					{pairRow('tagline', t('admin.profile.tagline'))}
				</motion.section>

				<motion.section className={'admin-card profile-card'} {...card(3)}>
					<h2>
						<LuMapPin />
						{t('admin.profile.contact')}
					</h2>
					<label className={`admin-field ${checked && !form.contactEmail.trim() ? 'invalid' : ''}`}>
						<span>
							{t('admin.profile.email')} <b>*</b>
						</span>
						<input
							type={'email'}
							value={form.contactEmail}
							onChange={(event) => set({ contactEmail: event.target.value })}
						/>
					</label>
					{pairRow('city', t('admin.profile.city'))}
					{pairRow('country', t('admin.profile.country'), true)}
					<label className={'admin-field'}>
						<span>{t('admin.profile.timezone')}</span>
						<select value={form.timezone} onChange={(event) => set({ timezone: event.target.value })}>
							{TIMEZONES.map((zone) => (
								<option key={zone} value={zone}>
									{zone}
								</option>
							))}
						</select>
					</label>
					<label className={'admin-switch'}>
						<span>{t('admin.profile.available')}</span>
						<input
							type={'checkbox'}
							checked={form.isAvailable}
							onChange={(event) => set({ isAvailable: event.target.checked })}
						/>
						<i />
					</label>
					{pairRow('availabilityLabel', t('admin.profile.availableLabel'))}
				</motion.section>

				<motion.section className={'admin-card profile-card'} {...card(4)}>
					<h2>
						<LuLink />
						{t('admin.profile.socials')}
					</h2>
					<AnimatePresence initial={false}>
						{form.socials.map((item, index) => (
							<motion.span
								key={index}
								className={'social-row'}
								initial={{ opacity: 0, height: 0 }}
								animate={{ opacity: 1, height: 'auto' }}
								exit={{ opacity: 0, height: 0 }}
							>
								<select
									value={item.platform}
									onChange={(event) =>
										set({
											socials: form.socials.map((row, i) =>
												i === index ? { ...row, platform: event.target.value } : row,
											),
										})
									}
									aria-label={t('admin.profile.platform')}
								>
									{PLATFORMS.map((platform) => (
										<option key={platform} value={platform}>
											{platform}
										</option>
									))}
								</select>
								<input
									type={'url'}
									value={item.url}
									placeholder={'https://'}
									onChange={(event) =>
										set({
											socials: form.socials.map((row, i) => (i === index ? { ...row, url: event.target.value } : row)),
										})
									}
								/>
								<input
									value={item.handle}
									placeholder={t('admin.profile.handle')}
									onChange={(event) =>
										set({
											socials: form.socials.map((row, i) =>
												i === index ? { ...row, handle: event.target.value } : row,
											),
										})
									}
								/>
								<button
									type={'button'}
									onClick={() => set({ socials: form.socials.filter((_, i) => i !== index) })}
									aria-label={t('admin.timeline.removeLine')}
								>
									<LuX />
								</button>
							</motion.span>
						))}
					</AnimatePresence>
					<button
						type={'button'}
						className={'admin-secondary add-line'}
						onClick={() => set({ socials: [...form.socials, { platform: 'OTHER', url: '', handle: '' }] })}
					>
						<LuPlus />
						{t('admin.profile.addSocial')}
					</button>
				</motion.section>

				<motion.section className={'admin-card profile-card'} {...card(5)}>
					<h2>
						<LuFileText />
						{t('admin.profile.documents')}
					</h2>
					<PdfField
						label={t('admin.profile.resumeEn')}
						value={form.resume.en}
						onChange={(value) => set({ resume: { ...form.resume, en: value } })}
					/>
					<PdfField
						label={t('admin.profile.resumeKo')}
						value={form.resume.ko}
						onChange={(value) => set({ resume: { ...form.resume, ko: value } })}
					/>
					<PdfField
						label={t('admin.profile.portfolioEn')}
						value={form.portfolio.en}
						onChange={(value) => set({ portfolio: { ...form.portfolio, en: value } })}
					/>
					<PdfField
						label={t('admin.profile.portfolioKo')}
						value={form.portfolio.ko}
						onChange={(value) => set({ portfolio: { ...form.portfolio, ko: value } })}
					/>
				</motion.section>
			</Box>

			{/* the save bar stays in view */}
			<Box className={'profile-savebar'}>
				<AnimatePresence>
					{notice && (
						<motion.p
							className={`admin-notice ${notice.kind}`}
							role={'status'}
							initial={{ opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0 }}
						>
							{notice.kind === 'ok' ? <LuCircleCheck /> : <LuCircleAlert />}
							{notice.text}
						</motion.p>
					)}
				</AnimatePresence>
				<button type={'button'} className={'admin-primary'} onClick={save} disabled={saving}>
					{saving ? <LuLoaderCircle className={'spin'} /> : <LuSave />}
					{t('admin.projects.save')}
				</button>
			</Box>
		</Box>
	);
};

export default AdminProfile;
