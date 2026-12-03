import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuCheck,
	LuClock,
	LuEye,
	LuEyeOff,
	LuKeyRound,
	LuLoaderCircle,
	LuMail,
	LuSend,
	LuShieldCheck,
	LuUserRound,
} from 'react-icons/lu';
import { CHANGE_PASSWORD, REQUEST_PASSWORD_CODE } from '../../../../apollo/admin/mutation';
import useAdmin from '../../../hooks/useAdmin';
import LinkedInConnectionCard, { LinkedInMark } from '../linkedin/LinkedInConnectionCard';
import PublishingHistory from '../linkedin/PublishingHistory';

const EASE = [0.22, 1, 0.36, 1] as const;
const MIN_LENGTH = 12;

/** 0–4: length, upper and lower case, a digit, a symbol. */
const strength = (password: string) => {
	if (password.length < MIN_LENGTH) return password ? 1 : 0;
	let score = 1;
	if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
	if (/\d/.test(password)) score += 1;
	if (/[^A-Za-z0-9]/.test(password) || password.length >= 18) score += 1;
	return score;
};

/** "admin@site.dev" → "a***n@site.dev" */
const maskEmail = (email: string) =>
	email.replace(
		/^(.)(.*)(.)@/,
		(_, first: string, middle: string, last: string) => `${first}${'*'.repeat(middle.length)}${last}@`,
	);

/** Account details and the password change (a code by email, then the new password). */
const AdminSettings = () => {
	const { t } = useTranslation('common');
	const { locale, query } = useRouter();
	// back from LinkedIn: /admin/settings?linkedin=connected | denied | invalid-state | ...
	const linkedinResult = typeof query.linkedin === 'string' ? query.linkedin : '';
	const reduceMotion = useReducedMotion();
	const { admin } = useAdmin();
	const [codeSent, setCodeSent] = useState<boolean>(false);
	const [show, setShow] = useState<boolean>(false);
	const [form, setForm] = useState({ code: '', current: '', next: '', repeat: '' });
	const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

	/** APOLLO REQUESTS **/
	const [requestCode, { loading: sending }] = useMutation(REQUEST_PASSWORD_CODE);
	const [changePassword, { loading: saving }] = useMutation(CHANGE_PASSWORD);

	const score = strength(form.next);
	const problem =
		form.next && form.next.length < MIN_LENGTH
			? t('admin.settings.tooShort', { count: MIN_LENGTH })
			: form.repeat && form.repeat !== form.next
				? t('admin.settings.noMatch')
				: '';
	const ready =
		/^\d{6}$/.test(form.code) && !!form.current && form.next.length >= MIN_LENGTH && form.next === form.repeat;

	/** HANDLERS **/
	const sendCode = async () => {
		setNotice(null);
		try {
			await requestCode();
			setCodeSent(true);
			setNotice({ kind: 'ok', text: t('admin.settings.codeSent') });
		} catch (err) {
			setNotice({ kind: 'error', text: err instanceof Error ? err.message : t('admin.settings.failed') });
		}
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!ready) return;
		setNotice(null);
		try {
			await changePassword({
				variables: { input: { code: form.code, currentPassword: form.current, newPassword: form.next } },
			});
			setForm({ code: '', current: '', next: '', repeat: '' });
			setCodeSent(false);
			setNotice({ kind: 'ok', text: t('admin.settings.changed') });
		} catch (err) {
			setNotice({ kind: 'error', text: err instanceof Error ? err.message : t('admin.settings.failed') });
		}
	};

	const field = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
		<label className={'admin-field'}>
			<span>{label}</span>
			<input
				value={form[key]}
				onChange={(event) => setForm({ ...form, [key]: event.target.value })}
				disabled={!codeSent}
				{...props}
			/>
		</label>
	);

	const rise = (delay: number) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : 24 },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.7, ease: EASE, delay },
	});

	return (
		<Box className={'admin-settings'}>
			<motion.div className={'admin-page-head'} {...rise(0)}>
				<span>
					<h1>{t('admin.menu.settings')}</h1>
					<p>{t('admin.settings.subtitle')}</p>
				</span>
			</motion.div>

			<Box className={'settings-grid'}>
				<motion.section className={'admin-card settings-account'} {...rise(0.1)}>
					<h2>
						<LuUserRound />
						{t('admin.settings.account')}
					</h2>
					<span className={'account-row'}>
						<LuMail />
						<span>
							<small>{t('admin.settings.email')}</small>
							<strong>{admin?.email ?? '—'}</strong>
						</span>
					</span>
					<span className={'account-row'}>
						<LuShieldCheck />
						<span>
							<small>{t('admin.settings.role')}</small>
							<strong>{admin?.role ?? '—'}</strong>
						</span>
					</span>
					<span className={'account-row'}>
						<LuClock />
						<span>
							<small>{t('admin.settings.lastLogin')}</small>
							<strong>
								{admin?.lastLoginAt
									? new Date(admin.lastLoginAt).toLocaleString(locale === 'ko' ? 'ko-KR' : 'en-GB', {
											dateStyle: 'medium',
											timeStyle: 'short',
										})
									: '—'}
							</strong>
						</span>
					</span>
					<p className={'settings-note'}>{t('admin.settings.accountNote')}</p>
				</motion.section>

				<motion.form className={'admin-card settings-password'} onSubmit={submit} {...rise(0.18)}>
					<h2>
						<LuKeyRound />
						{t('admin.settings.password')}
					</h2>

					{/* step 1: a code to the owner's email */}
					<span className={`settings-step ${codeSent ? 'done' : ''}`}>
						<b>{codeSent ? <LuCheck /> : 1}</b>
						<span>
							<strong>{t('admin.settings.step1')}</strong>
							<small>{t('admin.settings.step1Text', { email: admin?.email ? maskEmail(admin.email) : '' })}</small>
						</span>
						<button type={'button'} className={'admin-secondary'} onClick={sendCode} disabled={sending}>
							{sending ? <LuLoaderCircle className={'spin'} /> : <LuSend />}
							{codeSent ? t('admin.settings.resend') : t('admin.settings.sendCode')}
						</button>
					</span>

					{/* step 2: the code, the current password and the new one */}
					<span className={`settings-step ${codeSent ? '' : 'locked'}`}>
						<b>2</b>
						<span>
							<strong>{t('admin.settings.step2')}</strong>
							<small>{t('admin.settings.step2Text', { count: MIN_LENGTH })}</small>
						</span>
					</span>

					<Box className={'settings-fields'}>
						{field('code', t('admin.settings.code'), {
							inputMode: 'numeric',
							autoComplete: 'one-time-code',
							maxLength: 6,
							placeholder: '000000',
							className: 'code-input',
						})}
						{field('current', t('admin.settings.current'), {
							type: show ? 'text' : 'password',
							autoComplete: 'current-password',
						})}
						{field('next', t('admin.settings.new'), {
							type: show ? 'text' : 'password',
							autoComplete: 'new-password',
						})}
						{field('repeat', t('admin.settings.repeat'), {
							type: show ? 'text' : 'password',
							autoComplete: 'new-password',
						})}
					</Box>

					<span className={'strength'} data-score={score}>
						{[1, 2, 3, 4].map((step) => (
							<i key={step} className={score >= step ? 'on' : ''} />
						))}
						<small>{form.next ? t(`admin.settings.strength${score}`) : ''}</small>
					</span>

					<span className={'settings-actions'}>
						<button type={'button'} className={'show-toggle'} onClick={() => setShow(!show)} disabled={!codeSent}>
							{show ? <LuEyeOff /> : <LuEye />}
							{show ? t('admin.settings.hide') : t('admin.settings.show')}
						</button>
						<button type={'submit'} className={'admin-primary'} disabled={!ready || saving}>
							{saving ? <LuLoaderCircle className={'spin'} /> : <LuKeyRound />}
							{t('admin.settings.change')}
						</button>
					</span>

					<AnimatePresence>
						{(notice || problem) && (
							<motion.p
								key={problem || notice?.text}
								className={`admin-notice ${problem ? 'error' : notice?.kind}`}
								initial={{ opacity: 0, y: -6 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0 }}
							>
								{problem || notice?.text}
							</motion.p>
						)}
					</AnimatePresence>
				</motion.form>

				{/* LinkedIn: the account articles are posted with, and every publishing attempt */}
				<motion.section className={'admin-card settings-linkedin'} {...rise(0.26)}>
					<h2>
						<LinkedInMark />
						{t('admin.publish.account')}
					</h2>
					{linkedinResult && (
						<p className={`admin-notice ${linkedinResult === 'connected' ? 'ok' : 'error'}`}>
							{t(`admin.publish.callback.${linkedinResult}`, { defaultValue: t('admin.publish.callback.failed') })}
						</p>
					)}
					<LinkedInConnectionCard />
					<h3>{t('admin.publish.history')}</h3>
					<PublishingHistory limit={20} />
				</motion.section>
			</Box>
		</Box>
	);
};

export default AdminSettings;
