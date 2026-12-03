import React, { useState } from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useQuery } from '@apollo/client';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { IconType } from 'react-icons';
import { LuArrowUpRight, LuCheck, LuCopy, LuMail, LuSend } from 'react-icons/lu';
import { SiGithub, SiInstagram, SiTelegram, SiX } from 'react-icons/si';
import { FaLinkedinIn } from 'react-icons/fa6';
import { GET_PROFILE } from '../../../apollo/user/query';
import { SocialPlatform } from '../../enums/profile.enum';
import { FALLBACK_CONTACT, withFallbackSocials } from '../../fallback';
import { Profile, SocialLink } from '../../types/profile/profile';
import ScrollRise from '../common/ScrollRise';
import ScrollRevealText from '../common/ScrollRevealText';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Each network's icon and brand look (texts in contact.info.<platform>). */
const NETWORKS: Partial<Record<SocialPlatform, { icon: IconType; className: string }>> = {
	[SocialPlatform.LINKEDIN]: { icon: FaLinkedinIn, className: 'linkedin' },
	[SocialPlatform.GITHUB]: { icon: SiGithub, className: 'github' },
	[SocialPlatform.INSTAGRAM]: { icon: SiInstagram, className: 'instagram' },
	[SocialPlatform.TELEGRAM]: { icon: SiTelegram, className: 'telegram' },
	[SocialPlatform.X]: { icon: SiX, className: 'x' },
};
/** The order the cards appear in. */
const ORDER = [
	SocialPlatform.LINKEDIN,
	SocialPlatform.GITHUB,
	SocialPlatform.INSTAGRAM,
	SocialPlatform.TELEGRAM,
	SocialPlatform.X,
];

/** "Let's Talk": the email card and one card per social network from the profile. */
const ContactInfo = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const [copied, setCopied] = useState<boolean>(false);

	/** APOLLO REQUESTS **/
	const { data } = useQuery<{ getProfile: Profile }>(GET_PROFILE, { fetchPolicy: 'cache-first' });
	const profile = data?.getProfile;
	const email = profile?.contactEmail || FALLBACK_CONTACT.email;
	// the profile's networks, plus the owner's own ones it doesn't list yet
	const socials: SocialLink[] = withFallbackSocials(profile?.socials)
		.filter((social) => NETWORKS[social.platform])
		.sort((a, b) => ORDER.indexOf(a.platform) - ORDER.indexOf(b.platform));

	/** HANDLERS **/
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(email);
			setCopied(true);
			setTimeout(() => setCopied(false), 1800);
		} catch {
			// clipboard blocked: the mail link still works
		}
	};

	return (
		<Box component={'section'} id={'contact-info'} className={'contact-info'}>
			<Box className={'info-peaks'} aria-hidden={'true'}>
				<Image src={peaks} alt={''} fill sizes={'100vw'} placeholder={'blur'} />
			</Box>

			<Box className={'info-main'}>
				{/* left: the invitation and the email card */}
				<Box className={'info-left'}>
					<ScrollRise className={'info-head'} order={0}>
						<span className={'info-eyebrow'}>
							<b>02</b>
							<span className={'line'} />
							{t('contact.info.eyebrow')}
						</span>
						<h2>
							{t('contact.info.title1')} <span className={'accent'}>{t('contact.info.title2')}</span>
						</h2>
						<svg className={'info-stroke'} viewBox={'0 0 400 24'} preserveAspectRatio={'none'} aria-hidden={'true'}>
							<motion.path
								d={'M 120 18 C 220 6, 320 4, 396 10'}
								initial={{ pathLength: reduceMotion ? 1 : 0 }}
								whileInView={{ pathLength: 1 }}
								viewport={{ once: true }}
								transition={{ duration: 1, ease: EASE, delay: 0.3 }}
							/>
						</svg>
						<ScrollRevealText className={'text'} text={t('contact.info.text')} dim={0.3} />
					</ScrollRise>

					<ScrollRise className={'email-card'} order={1}>
						<span className={'email-row'}>
							<span className={'email-icon'}>
								<LuMail />
							</span>
							<span className={'email-text'}>
								<small>
									{t('contact.info.email')}
									<button
										type={'button'}
										className={'email-copy'}
										onClick={copy}
										aria-label={t('contact.info.copy')}
										title={t('contact.info.copy')}
									>
										{copied ? <LuCheck /> : <LuCopy />}
									</button>
								</small>
								<strong>{email}</strong>
							</span>
						</span>
						<a href={`mailto:${email}`} className={'email-send'}>
							{t('contact.info.send')}
							<LuArrowUpRight />
						</a>
						{/* a paper plane gliding along its trail */}
						<span className={'email-plane'} aria-hidden={'true'}>
							<svg viewBox={'0 0 300 200'} className={'plane-trail'}>
								<path d={'M 0 190 C 90 180, 170 140, 250 40'} />
							</svg>
							<motion.span
								className={'plane-icon'}
								animate={reduceMotion ? undefined : { y: [0, -8, 0], rotate: [0, -4, 0] }}
								transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity }}
							>
								<LuSend />
							</motion.span>
						</span>
					</ScrollRise>
				</Box>

				{/* right: social networks */}
				<Box className={'info-right'}>
					<span className={'social-eyebrow'}>
						<b>{'//'}</b>
						{t('contact.info.socialTitle')}
					</span>
					<Box className={'social-grid'}>
						{socials.map((social, index) => {
							const network = NETWORKS[social.platform];
							if (!network) return null;
							const Icon = network.icon;
							const key = social.platform.toLowerCase();
							return (
								<motion.a
									key={social.url}
									href={social.url}
									target={'_blank'}
									rel={'noreferrer'}
									className={`social-card ${network.className}`}
									initial={{ opacity: 0, y: reduceMotion ? 0 : 40 }}
									whileInView={{ opacity: 1, y: 0 }}
									viewport={{ once: true, amount: 0.4 }}
									transition={{ duration: 0.8, ease: EASE, delay: index * 0.1 }}
								>
									<span className={'social-icon'}>
										<Icon />
									</span>
									<span className={'social-text'}>
										<strong>
											{t(`contact.info.${key}.name`)}
											<LuArrowUpRight />
										</strong>
										<small>{t(`contact.info.${key}.text`)}</small>
									</span>
								</motion.a>
							);
						})}
					</Box>
				</Box>
			</Box>
		</Box>
	);
};

export default ContactInfo;
