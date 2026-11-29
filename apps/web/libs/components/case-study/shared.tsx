import React from 'react';
import Image, { StaticImageData } from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { IconType } from 'react-icons';
import { LuArrowUpRight, LuCodeXml, LuMaximize2, LuNetwork } from 'react-icons/lu';
import ScrollRise from '../common/ScrollRise';

/** Building blocks shared by every case study. */

/** A small "view the code" link with the file name: the proof behind a claim. */
export const CodeLink = ({ href, label }: { href: string; label: string }) => (
	<a href={href} target={'_blank'} rel={'noreferrer'} className={'code-link'}>
		<LuCodeXml />
		{label}
		<LuArrowUpRight />
	</a>
);

/** A section title with an icon. */
export const Heading = ({ icon: Icon, text }: { icon: IconType; text: string }) => (
	<h2 className={'case-heading'}>
		<span className={'heading-icon'}>
			<Icon />
		</span>
		{text}
	</h2>
);

/** Reads list texts (arrays) from caseStudy.<project>.<key>. */
export const useCaseList = (prefix: string) => {
	const { t } = useTranslation('common');
	return (key: string): string[] => {
		const value = t(`${prefix}.${key}`, { returnObjects: true });
		return Array.isArray(value) ? (value as string[]) : [];
	};
};

/** The full entity-relationship diagram from the portfolio, with a link to open it at full size. */
export const ErDiagram = ({ image, caption }: { image: StaticImageData; caption: string }) => {
	const { t } = useTranslation('common');
	return (
		<ScrollRise className={'case-card case-er'} order={0}>
			<span className={'er-head'}>
				<Heading icon={LuNetwork} text={t('caseStudy.common.erTitle')} />
				<a href={image.src} target={'_blank'} rel={'noreferrer'} className={'code-link'}>
					<LuMaximize2 />
					{t('caseStudy.common.erOpen')}
				</a>
			</span>
			{/* shown small; on hover it zooms in around the cursor like a magnifier */}
			<a
				href={image.src}
				target={'_blank'}
				rel={'noreferrer'}
				className={'er-frame'}
				aria-label={t('caseStudy.common.erOpen')}
				onMouseMove={(event) => {
					const box = event.currentTarget.getBoundingClientRect();
					event.currentTarget.style.setProperty('--zoom-x', `${((event.clientX - box.left) / box.width) * 100}%`);
					event.currentTarget.style.setProperty('--zoom-y', `${((event.clientY - box.top) / box.height) * 100}%`);
				}}
			>
				{/* the original file, so the zoomed view stays sharp */}
				<Image src={image} alt={caption} unoptimized />
			</a>
			<small className={'er-hint'}>{t('caseStudy.common.erHint')}</small>
			<small className={'case-caption'}>{caption}</small>
		</ScrollRise>
	);
};
