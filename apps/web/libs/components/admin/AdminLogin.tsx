import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box, Stack } from '@mui/material';
import { useMutation } from '@apollo/client';
import { AnimatePresence, motion, useAnimationControls, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { LuCheck, LuCircleAlert, LuEye, LuEyeOff, LuLoaderCircle, LuLock, LuLogIn, LuMail } from 'react-icons/lu';
import { LOGIN } from '../../../apollo/admin/mutation';
import { adminVar } from '../../../apollo/store';
import { Admin } from '../../types/auth/auth';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { stiffness: 90, damping: 16, mass: 0.6 };
/** Embers rising behind the card: left (%), size (px), duration and delay (s). Fixed, so server and browser agree. */
const EMBERS = [
	[8, 6, 10, 0],
	[19, 4, 12, 4],
	[31, 7, 9, 2],
	[44, 5, 13, 6],
	[57, 4, 10, 1],
	[69, 7, 11, 5],
	[81, 5, 9, 3],
	[92, 6, 12, 7],
];

interface LoginResult {
	login: { admin: Admin };
}

/** The admin sign-in card: email + password; the API answers with httpOnly cookies. */
const AdminLogin = () => {
	const { t } = useTranslation('common');
	const router = useRouter();
	const reduceMotion = useReducedMotion();
	const card = useAnimationControls();
	const [form, setForm] = useState({ email: '', password: '' });
	const [showPassword, setShowPassword] = useState<boolean>(false);
	const [error, setError] = useState<string>('');
	const [success, setSuccess] = useState<boolean>(false);

	/** APOLLO REQUESTS **/
	const [login, { loading }] = useMutation<LoginResult>(LOGIN);

	// the card leans toward the cursor
	const pointerX = useMotionValue(0);
	const pointerY = useMotionValue(0);
	const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5, -5]), SPRING);
	const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-7, 7]), SPRING);

	/** LIFECYCLES **/
	useEffect(() => {
		// the card's entrance (the same controls later shake it or lift it away)
		void card.start({ opacity: 1, y: 0, scale: 1, transition: { duration: 0.9, ease: EASE } });
	}, [card]);

	/** HANDLERS **/
	const followPointer = (event: React.PointerEvent<HTMLElement>) => {
		if (reduceMotion || event.pointerType !== 'mouse') return;
		pointerX.set(event.clientX / window.innerWidth - 0.5);
		pointerY.set(event.clientY / window.innerHeight - 0.5);
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		setError('');
		try {
			const { data } = await login({ variables: { input: { email: form.email.trim(), password: form.password } } });
			if (data?.login.admin) adminVar(data.login.admin);
			setSuccess(true);
			// a short "welcome" moment, then the card lifts away
			if (!reduceMotion) {
				await new Promise((resolve) => setTimeout(resolve, 550));
				await card.start({ opacity: 0, y: -30, scale: 0.94, transition: { duration: 0.45, ease: EASE } });
			}
			// back to the page that sent us here, or the overview
			const next =
				typeof router.query.next === 'string' && router.query.next.startsWith('/admin') ? router.query.next : '/admin';
			await router.replace(next);
		} catch (err) {
			const message = err instanceof Error ? err.message : '';
			setError(/too many|throttl/i.test(message) ? t('admin.login.tooMany') : t('admin.login.wrong'));
			// a "no" shake
			if (!reduceMotion) void card.start({ x: [0, -14, 12, -8, 6, -3, 0], transition: { duration: 0.5 } });
		}
	};

	// each piece of the card arrives a moment after the previous one
	const piece = {
		hidden: { opacity: 0, y: reduceMotion ? 0 : 22, filter: reduceMotion ? 'none' : 'blur(6px)' },
		show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: EASE } },
	};

	return (
		<Stack className={'admin-login'} onPointerMove={followPointer}>
			<motion.span
				className={'login-sun'}
				aria-hidden={'true'}
				animate={reduceMotion ? undefined : { scale: [1, 1.08, 1], opacity: [0.75, 1, 0.75] }}
				transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity }}
			/>
			<motion.span
				className={'login-peaks'}
				aria-hidden={'true'}
				initial={{ y: reduceMotion ? 0 : 60, opacity: 0 }}
				animate={{ y: 0, opacity: 1 }}
				transition={{ duration: 1.6, ease: EASE }}
			>
				<Image src={peaks} alt={''} fill priority sizes={'100vw'} placeholder={'blur'} />
			</motion.span>
			{!reduceMotion && (
				<span className={'login-embers'} aria-hidden={'true'}>
					{EMBERS.map(([left, size, duration, delay]) => (
						<i
							key={left}
							style={{
								left: `${left}%`,
								width: size,
								height: size,
								animationDuration: `${duration}s`,
								animationDelay: `${-delay}s`,
							}}
						/>
					))}
				</span>
			)}

			<Box className={'login-stage'}>
				<motion.div style={{ rotateX, rotateY }} className={'login-tilt'}>
					<motion.form
						className={'login-card'}
						onSubmit={submit}
						initial={{ opacity: 0, y: reduceMotion ? 0 : 40, scale: reduceMotion ? 1 : 0.95 }}
						animate={card}
					>
						<motion.div
							className={'login-pieces'}
							initial={'hidden'}
							animate={'show'}
							transition={{ staggerChildren: 0.09, delayChildren: 0.25 }}
						>
							<motion.span className={'login-brand'} variants={piece}>
								<strong>
									AZAMJON<b>.</b>
								</strong>
								<small>{t('admin.brand')}</small>
							</motion.span>
							<motion.h1 variants={piece}>
								{t('admin.login.title1')} <span className={'accent'}>{t('admin.login.title2')}</span>
							</motion.h1>
							<motion.p className={'login-text'} variants={piece}>
								{t('admin.login.text')}
							</motion.p>

							<motion.label className={'login-field'} variants={piece}>
								<LuMail />
								<input
									type={'email'}
									required
									autoComplete={'username'}
									value={form.email}
									onChange={(event) => setForm({ ...form, email: event.target.value })}
									placeholder={t('admin.login.email')}
									aria-label={t('admin.login.email')}
								/>
							</motion.label>
							<motion.label className={'login-field'} variants={piece}>
								<LuLock />
								<input
									type={showPassword ? 'text' : 'password'}
									required
									autoComplete={'current-password'}
									value={form.password}
									onChange={(event) => setForm({ ...form, password: event.target.value })}
									placeholder={t('admin.login.password')}
									aria-label={t('admin.login.password')}
								/>
								<button
									type={'button'}
									className={'login-eye'}
									onClick={() => setShowPassword((value) => !value)}
									aria-label={t(showPassword ? 'admin.login.hide' : 'admin.login.show')}
								>
									<AnimatePresence mode={'wait'} initial={false}>
										<motion.span
											key={showPassword ? 'off' : 'on'}
											initial={{ opacity: 0, rotate: -40, scale: 0.6 }}
											animate={{ opacity: 1, rotate: 0, scale: 1 }}
											exit={{ opacity: 0, rotate: 40, scale: 0.6 }}
											transition={{ duration: 0.2 }}
										>
											{showPassword ? <LuEyeOff /> : <LuEye />}
										</motion.span>
									</AnimatePresence>
								</button>
							</motion.label>

							<AnimatePresence>
								{error && (
									<motion.p
										className={'login-error'}
										role={'alert'}
										initial={{ opacity: 0, height: 0, marginTop: -8 }}
										animate={{ opacity: 1, height: 'auto', marginTop: 0 }}
										exit={{ opacity: 0, height: 0, marginTop: -8 }}
										transition={{ duration: 0.3, ease: EASE }}
									>
										<LuCircleAlert />
										{error}
									</motion.p>
								)}
							</AnimatePresence>

							<motion.button
								type={'submit'}
								className={`login-submit ${success ? 'done' : ''}`}
								disabled={loading || success}
								variants={piece}
								whileHover={reduceMotion || success ? undefined : { scale: 1.02 }}
								whileTap={reduceMotion ? undefined : { scale: 0.97 }}
							>
								<span className={'button-shine'} aria-hidden={'true'} />
								<AnimatePresence mode={'wait'} initial={false}>
									<motion.span
										key={success ? 'done' : loading ? 'loading' : 'idle'}
										className={'submit-content'}
										initial={{ opacity: 0, y: 10 }}
										animate={{ opacity: 1, y: 0 }}
										exit={{ opacity: 0, y: -10 }}
										transition={{ duration: 0.2 }}
									>
										{success ? (
											<>
												<LuCheck />
												{t('admin.login.welcome')}
											</>
										) : (
											<>
												{loading ? <LuLoaderCircle className={'spin'} /> : <LuLogIn />}
												{t('admin.login.submit')}
											</>
										)}
									</motion.span>
								</AnimatePresence>
							</motion.button>
						</motion.div>
					</motion.form>
				</motion.div>
			</Box>
		</Stack>
	);
};

export default AdminLogin;
