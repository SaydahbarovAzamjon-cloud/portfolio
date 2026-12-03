import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation } from '@apollo/client';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { IconType } from 'react-icons';
import {
	LuArrowUpRight,
	LuAtSign,
	LuCircleAlert,
	LuCircleCheck,
	LuLoaderCircle,
	LuMail,
	LuMessageSquareText,
	LuSend,
	LuTag,
	LuUser,
} from 'react-icons/lu';
import { SEND_CONTACT_MESSAGE } from '../../../apollo/user/mutation';
import ScrollRise from '../common/ScrollRise';
import ScrollRevealText from '../common/ScrollRevealText';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
/** `website` is a hidden trap field: people leave it empty, spam bots fill it in. */
const EMPTY_FORM = { name: '', email: '', subject: '', message: '', website: '' };
type FormKey = 'name' | 'email' | 'subject';
const FIELDS: { key: FormKey; icon: IconType; type: string; max: number }[] = [
	{ key: 'name', icon: LuUser, type: 'text', max: 100 },
	{ key: 'email', icon: LuMail, type: 'email', max: 254 },
	{ key: 'subject', icon: LuTag, type: 'text', max: 150 },
];

/** "Send Me a Message": the contact form, delivered to the owner through the API. */
const ContactForm = () => {
	const { t } = useTranslation('common');
	const router = useRouter();
	const reduceMotion = useReducedMotion();
	const [form, setForm] = useState(EMPTY_FORM);
	const [status, setStatus] = useState<{ kind: 'idle' | 'sent' | 'error'; text: string }>({ kind: 'idle', text: '' });

	/** APOLLO REQUESTS **/
	const [sendMessage, { loading }] = useMutation(SEND_CONTACT_MESSAGE);

	/** HANDLERS **/
	const change = (key: keyof typeof EMPTY_FORM, value: string) => {
		setForm({ ...form, [key]: value });
		if (status.kind !== 'idle') setStatus({ kind: 'idle', text: '' });
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (form.message.trim().length < 10) {
			setStatus({ kind: 'error', text: t('contact.form.tooShort') });
			return;
		}
		try {
			await sendMessage({
				variables: {
					input: {
						name: form.name.trim(),
						email: form.email.trim(),
						subject: form.subject.trim(),
						message: form.message.trim(),
						locale: router.locale === 'ko' ? 'KO' : 'EN',
						website: form.website,
					},
				},
			});
			setStatus({ kind: 'sent', text: t('contact.form.sent') });
			setForm(EMPTY_FORM);
		} catch {
			setStatus({ kind: 'error', text: t('contact.form.failed') });
		}
	};

	return (
		<Box component={'section'} id={'contact-form'} className={'contact-form-section'}>
			<Box className={'form-peaks'} aria-hidden={'true'}>
				<Image src={peaks} alt={''} fill sizes={'100vw'} placeholder={'blur'} />
			</Box>

			<Box className={'form-main'}>
				{/* left: the invitation and a floating envelope */}
				<ScrollRise className={'form-intro'} order={0}>
					<span className={'info-eyebrow'}>
						<b>03</b>
						<span className={'line'} />
						{t('contact.form.eyebrow')}
					</span>
					<h2>
						{t('contact.form.title1')}
						<br />
						{t('contact.form.title2')} <span className={'accent'}>{t('contact.form.title3')}</span>
					</h2>
					<svg className={'info-stroke'} viewBox={'0 0 400 24'} preserveAspectRatio={'none'} aria-hidden={'true'}>
						<motion.path
							d={'M 150 18 C 240 8, 330 6, 396 8'}
							initial={{ pathLength: reduceMotion ? 1 : 0 }}
							whileInView={{ pathLength: 1 }}
							viewport={{ once: true }}
							transition={{ duration: 1, ease: EASE, delay: 0.3 }}
						/>
					</svg>
					<ScrollRevealText className={'text'} text={t('contact.form.text')} dim={0.3} />

					<span className={'form-envelope'} aria-hidden={'true'}>
						<svg className={'envelope-orbit'} viewBox={'0 0 400 200'} preserveAspectRatio={'none'}>
							<ellipse id={'envelope-orbit'} cx={200} cy={100} rx={196} ry={70} />
							{!reduceMotion && (
								<circle r={5} fill={'#fff4ea'}>
									<animateMotion dur={'8s'} repeatCount={'indefinite'}>
										<mpath href={'#envelope-orbit'} />
									</animateMotion>
								</circle>
							)}
						</svg>
						<motion.span
							className={'envelope'}
							animate={reduceMotion ? undefined : { y: [0, -12, 0], rotate: [-8, -4, -8] }}
							transition={{ duration: 5, ease: 'easeInOut', repeat: Infinity }}
						>
							<span className={'envelope-letter'}>
								<LuAtSign />
							</span>
							<span className={'envelope-front'} />
						</motion.span>
					</span>
				</ScrollRise>

				{/* right: the form */}
				<ScrollRise className={'form-card'} order={1}>
					<form onSubmit={submit} noValidate={false}>
						<span className={'form-grid'}>
							{FIELDS.map((field) => {
								const Icon = field.icon;
								return (
									<label key={field.key} className={`form-field ${field.key}`}>
										<span className={'field-label'}>
											{t(`contact.form.${field.key}`)} <b>*</b>
										</span>
										<span className={'field-box'}>
											<span className={'field-icon'}>
												<Icon />
											</span>
											<input
												type={field.type}
												required
												maxLength={field.max}
												value={form[field.key]}
												onChange={(event) => change(field.key, event.target.value)}
												placeholder={t(`contact.form.${field.key}Placeholder`)}
												autoComplete={field.key === 'subject' ? 'off' : field.key}
											/>
										</span>
									</label>
								);
							})}
							<label className={'form-field message'}>
								<span className={'field-label'}>
									<span className={'field-icon'}>
										<LuMessageSquareText />
									</span>
									{t('contact.form.message')} <b>*</b>
								</span>
								<textarea
									required
									minLength={10}
									maxLength={5000}
									rows={5}
									value={form.message}
									onChange={(event) => change('message', event.target.value)}
									placeholder={t('contact.form.messagePlaceholder')}
								/>
							</label>
							{/* hidden from people, filled in by bots */}
							<input
								className={'form-trap'}
								type={'text'}
								name={'website'}
								tabIndex={-1}
								autoComplete={'off'}
								value={form.website}
								onChange={(event) => change('website', event.target.value)}
								aria-hidden={'true'}
							/>
						</span>

						<button type={'submit'} className={'form-submit'} disabled={loading}>
							{loading ? <LuLoaderCircle className={'spin'} /> : <LuSend />}
							{t('contact.form.send')}
							<LuArrowUpRight />
						</button>

						{status.kind !== 'idle' && (
							<p className={`form-status ${status.kind}`} role={'status'}>
								{status.kind === 'sent' ? <LuCircleCheck /> : <LuCircleAlert />}
								{status.text}
							</p>
						)}
					</form>
				</ScrollRise>
			</Box>
		</Box>
	);
};

export default ContactForm;
