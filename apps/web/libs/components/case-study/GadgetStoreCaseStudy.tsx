import React from 'react';
import Image, { StaticImageData } from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Stack, Box } from '@mui/material';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { IconType } from 'react-icons';
import {
	LuArrowLeftRight,
	LuArrowRight,
	LuBookOpenCheck,
	LuCircleCheck,
	LuCircleUser,
	LuCirclePause,
	LuCookie,
	LuDatabase,
	LuEye,
	LuFlag,
	LuImagePlus,
	LuKeyRound,
	LuLayers,
	LuListChecks,
	LuLock,
	LuMonitor,
	LuPackage,
	LuPackageCheck,
	LuRadio,
	LuRefreshCw,
	LuRoute,
	LuServer,
	LuSettings,
	LuShieldCheck,
	LuShoppingCart,
	LuStar,
	LuTarget,
	LuTrash2,
	LuTruck,
	LuUser,
	LuUserCog,
	LuUsers,
} from 'react-icons/lu';
import ScrollRise from '../common/ScrollRise';
import RichText from '../common/RichText';
import { CodeLink, ErDiagram, Heading, useCaseList } from './shared';
import erDiagram from '../../../public/img/projects/gadget-store/er-diagram.webp';
import homeShot from '../../../public/img/projects/gadget-store/home.webp';
import adminShot from '../../../public/img/projects/gadget-store/admin-welcome.webp';
import adminProductsShot from '../../../public/img/projects/gadget-store/admin-products.webp';
import cartShot from '../../../public/img/projects/gadget-store/cart.webp';
import ordersShot from '../../../public/img/projects/gadget-store/orders.webp';
import signupShot from '../../../public/img/projects/gadget-store/signup.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const K = 'caseStudy.gadget-store';

/** Proof in the public repo. */
const REPO = 'https://github.com/SaydahbarovAzamjon-cloud/Gadjet-Store/blob/develop';
const CODE = {
	reserve: `${REPO}/src/models/Order.service.ts#L141`,
	release: `${REPO}/src/models/Order.service.ts#L178`,
	cancel: `${REPO}/src/models/Order.service.ts#L123`,
	ownership: `${REPO}/src/models/Order.service.ts#L103`,
	adminRouter: `${REPO}/src/routerAdmin.ts`,
	app: `${REPO}/src/app.ts#L17`,
	memberAuth: `${REPO}/src/controllers/member.controller.ts#L143`,
	adminGuard: `${REPO}/src/controllers/store.controller.ts#L164`,
	pm2: `${REPO}/process.config.js`,
	deploy: `${REPO}/deploy.sh`,
};

const TLDR_ICONS: IconType[] = [LuShoppingCart, LuCircleUser, LuLayers, LuTarget];
/** The five collections, with their real field names from src/schema. */
const ENTITIES: { key: string; icon: IconType; fields: string[] }[] = [
	{
		key: 'Member',
		icon: LuUser,
		fields: ['_id', 'memberNick', 'memberPhone', 'memberPassword', 'memberType', 'memberPoints'],
	},
	{ key: 'Order', icon: LuPackage, fields: ['_id', 'memberId (FK)', 'orderTotal', 'orderDelivery', 'orderStatus'] },
	{
		key: 'OrderItem',
		icon: LuListChecks,
		fields: ['_id', 'orderId (FK)', 'productId (FK)', 'itemQuantity', 'itemPrice'],
	},
	{
		key: 'Product',
		icon: LuPackageCheck,
		fields: ['_id', 'productName', 'productCategory', 'productPrice', 'productLeftCount', 'productImages'],
	},
	{ key: 'View', icon: LuEye, fields: ['_id', 'memberId (FK)', 'viewRefId (FK)', 'viewGroup'] },
];
const FLOW_ICONS: IconType[] = [LuShoppingCart, LuListChecks, LuTruck, LuCircleCheck];
const STATUS: { key: string; icon: IconType }[] = [
	{ key: 'pause', icon: LuCirclePause },
	{ key: 'process', icon: LuSettings },
	{ key: 'finish', icon: LuCircleCheck },
];
const AUTH_ICONS: IconType[] = [LuCookie, LuUserCog, LuRoute, LuShieldCheck, LuLock];
const AUTH_CODE = [CODE.memberAuth, CODE.app, CODE.adminGuard, CODE.ownership, ''];
const ADMIN_ICONS: IconType[] = [LuImagePlus, LuRefreshCw, LuUsers];
const DECISION_ICONS: IconType[] = [LuMonitor, LuKeyRound, LuDatabase, LuServer];
const DECISION_CODE = [CODE.adminRouter, CODE.app, CODE.reserve, CODE.cancel];

const GadgetStoreCaseStudy = () => {
	const { t } = useTranslation('common');
	const list = useCaseList(K);
	const reduceMotion = useReducedMotion();

	/** one side of the user ecosystem */
	const side = (key: 'member' | 'admin', image: StaticImageData) => (
		<Box className={`eco-side ${key}`}>
			<span className={'case-shot framed dark'}>
				<Image src={image} alt={t(`${K}.${key}Alt`)} sizes={'(max-width: 1024px) 90vw, 22vw'} />
			</span>
			<Box className={'eco-text'}>
				<strong>
					{t(`${K}.${key}Title`)} <small>{t(`${K}.${key}Url`)}</small>
				</strong>
				<ul className={'check-list'}>
					{list(`${key}Points`).map((point) => (
						<li key={point}>
							<LuCircleCheck />
							{point}
						</li>
					))}
				</ul>
			</Box>
		</Box>
	);

	return (
		<Stack className={'case-body'}>
			{/* TL;DR */}
			<ScrollRise className={'case-card case-tldr'} order={0}>
				{list('tldr').map((item, index) => {
					const Icon = TLDR_ICONS[index];
					const [title, text] = item.split('|');
					return (
						<span key={title} className={'tldr-item'}>
							<Icon />
							<strong>{title}</strong>
							<RichText as={'span'} text={text} />
						</span>
					);
				})}
			</ScrollRise>

			{/* one backend, two interfaces */}
			<ScrollRise className={'case-card'} order={0}>
				<Heading icon={LuUsers} text={t(`${K}.ecoTitle`)} />
				<Box className={'eco-grid'}>
					{side('member', homeShot)}
					<span className={'eco-link'}>
						<LuArrowLeftRight />
						<small>{t(`${K}.ecoLink`)}</small>
					</span>
					{side('admin', adminShot)}
				</Box>
			</ScrollRise>

			{/* data model + shopping flow */}
			<Box className={'case-row two'}>
				<ScrollRise className={'case-card'} order={0}>
					<Heading icon={LuDatabase} text={t(`${K}.modelTitle`)} />
					<Box className={'er-grid'}>
						{ENTITIES.map((entity, index) => {
							const Icon = entity.icon;
							return (
								<motion.span
									key={entity.key}
									className={`er-entity ${entity.key === 'View' ? 'wide' : ''}`}
									initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
									whileInView={{ opacity: 1, y: 0 }}
									viewport={{ once: true, amount: 0.6 }}
									transition={{ duration: 0.5, ease: EASE, delay: index * 0.08 }}
								>
									<strong>
										<Icon />
										{entity.key}
									</strong>
									{entity.fields.map((field) => (
										<code key={field}>{field}</code>
									))}
								</motion.span>
							);
						})}
					</Box>
					<span className={'er-relations'}>{t(`${K}.modelRelations`)}</span>
					<small className={'case-caption'}>{t(`${K}.modelCaption`)}</small>
				</ScrollRise>
				<ScrollRise className={'case-card'} order={1}>
					<Heading icon={LuShoppingCart} text={t(`${K}.flowTitle`)} />
					<Box className={'flow-grid'}>
						<span className={'flow-steps'}>
							{list('flow').map((step, index) => {
								const Icon = FLOW_ICONS[index];
								return (
									<React.Fragment key={step}>
										{index > 0 && <LuArrowRight className={'flow-arrow'} />}
										<span className={`flow-step ${index === 3 ? 'done' : ''}`}>
											<Icon />
											{step}
										</span>
									</React.Fragment>
								);
							})}
						</span>
						<span className={'case-shot framed dark cart-shot'}>
							<Image src={cartShot} alt={t(`${K}.cartAlt`)} sizes={'260px'} />
						</span>
					</Box>
					<RichText text={t(`${K}.flowText`)} />
				</ScrollRise>
			</Box>

			<ErDiagram image={erDiagram} caption={t(`${K}.erCaption`)} />

			{/* order pipeline & inventory: the key section */}
			<ScrollRise className={'case-card case-orders'} order={0}>
				<Heading icon={LuPackage} text={t(`${K}.ordersTitle`)} />
				<Box className={'orders-grid'}>
					<Box>
						<span className={'status-row'}>
							{STATUS.map((status, index) => {
								const Icon = status.icon;
								return (
									<React.Fragment key={status.key}>
										{index > 0 && <LuArrowRight className={'flow-arrow'} />}
										<span className={`order-status ${status.key}`}>
											<b>
												<Icon />
												{t(`${K}.status_${status.key}`)}
											</b>
											<small>{t(`${K}.status_${status.key}Text`)}</small>
										</span>
									</React.Fragment>
								);
							})}
						</span>
						<span className={'order-status delete'}>
							<b>
								<LuTrash2 />
								{t(`${K}.status_delete`)}
							</b>
							<small>{t(`${K}.status_deleteText`)}</small>
						</span>

						<Box className={'stock-cards'}>
							{['reserve', 'rollback', 'cancel'].map((key, index) => (
								<span key={key} className={'stock-card'}>
									<strong>{t(`${K}.${key}Title`)}</strong>
									<RichText as={'span'} text={t(`${K}.${key}Text`)} />
									<CodeLink
										href={[CODE.reserve, CODE.release, CODE.cancel][index]}
										label={['validateAndReserveStock', 'releaseStock', 'DELETE → restock'][index]}
									/>
								</span>
							))}
						</Box>
						{/* what the reservation looks like in the code */}
						<pre className={'code-snippet'}>
							<code>
								{'productModel.findOneAndUpdate(\n'}
								{'  { _id, productLeftCount: { $gte: qty } },\n'}
								{'  { $inc: { productLeftCount: -qty } }\n'}
								{')'}
							</code>
						</pre>
						<span className={'loyalty-note'}>
							<LuStar />
							<RichText as={'span'} text={t(`${K}.loyalty`)} />
						</span>
					</Box>
					<span className={'case-shot framed dark orders-shot'}>
						<Image src={ordersShot} alt={t(`${K}.ordersAlt`)} sizes={'(max-width: 1024px) 90vw, 30vw'} />
					</span>
				</Box>
			</ScrollRise>

			{/* auth & security */}
			<ScrollRise className={'case-card'} order={0}>
				<Heading icon={LuShieldCheck} text={t(`${K}.authTitle`)} />
				<Box className={'gs-auth-grid'}>
					<Box className={'gs-auth-list'}>
						{list('auth').map((item, index) => {
							const Icon = AUTH_ICONS[index];
							const [title, text] = item.split('|');
							return (
								<span key={title} className={'gs-auth-item'}>
									<Icon />
									<span>
										<strong>{title}</strong>
										<small>{text}</small>
									</span>
									{AUTH_CODE[index] && <CodeLink href={AUTH_CODE[index]} label={t('caseStudy.fixora.viewCode')} />}
								</span>
							);
						})}
					</Box>
					<span className={'case-shot framed dark signup-shot'}>
						<Image src={signupShot} alt={t(`${K}.signupAlt`)} sizes={'320px'} />
					</span>
				</Box>
			</ScrollRise>

			{/* SSR admin console + real-time */}
			<Box className={'case-row admin-row'}>
				<ScrollRise className={'case-card'} order={0}>
					<Heading icon={LuMonitor} text={t(`${K}.adminTitle2`)} />
					<Box className={'admin-grid'}>
						<span className={'case-shot framed dark'}>
							<Image src={adminProductsShot} alt={t(`${K}.adminAlt`)} sizes={'(max-width: 1024px) 90vw, 40vw'} />
						</span>
						<Box className={'admin-chips'}>
							{list('adminFeatures').map((feature, index) => {
								const Icon = ADMIN_ICONS[index];
								return (
									<span key={feature} className={'admin-chip'}>
										<Icon />
										{feature}
									</span>
								);
							})}
							<CodeLink href={CODE.adminRouter} label={'routerAdmin.ts'} />
						</Box>
					</Box>
				</ScrollRise>
				<ScrollRise className={'case-card case-live'} order={1}>
					<Heading icon={LuRadio} text={t(`${K}.liveTitle`)} />
					<strong className={'live-lead'}>{t(`${K}.liveLead`)}</strong>
					<span className={'live-meter'}>
						<i />
						{t(`${K}.liveMeter`)}
					</span>
					<RichText text={t(`${K}.liveText`)} />
					<CodeLink href={CODE.app} label={'app.ts'} />
				</ScrollRise>
			</Box>

			{/* architecture + decisions */}
			<ScrollRise className={'case-card case-architecture'} order={0}>
				<Heading icon={LuServer} text={t(`${K}.archTitle`)} />
				<Box className={'arch-flow'}>
					{list('arch').map((item, index) => {
						const [title, text] = item.split('|');
						return (
							<React.Fragment key={title}>
								{index > 0 && <LuArrowRight className={'flow-arrow'} />}
								<span className={`arch-node ${index === 1 ? 'primary' : ''}`}>
									<strong>{title}</strong>
									<small>{text}</small>
								</span>
							</React.Fragment>
						);
					})}
				</Box>
				<span className={'arch-infra'}>{t(`${K}.archInfra`)}</span>
				<span className={'gate-links'}>
					<CodeLink href={CODE.pm2} label={'process.config.js'} />
					<CodeLink href={CODE.deploy} label={'deploy.sh'} />
				</span>
			</ScrollRise>

			<ScrollRise className={'case-card'} order={0}>
				<Heading icon={LuBookOpenCheck} text={t(`${K}.decisionsTitle`)} />
				<Box className={'decision-grid'}>
					{list('decisions').map((item, index) => {
						const Icon = DECISION_ICONS[index];
						const [title, text] = item.split('|');
						return (
							<span key={title} className={'decision-card'}>
								<Icon />
								<strong>{title}</strong>
								<RichText as={'span'} text={text} />
								<CodeLink href={DECISION_CODE[index]} label={t('caseStudy.fixora.viewCode')} />
							</span>
						);
					})}
				</Box>
			</ScrollRise>

			{/* quality */}
			<ScrollRise className={'case-card case-quality'} order={0}>
				<Heading icon={LuShieldCheck} text={t(`${K}.qualityTitle`)} />
				{list('quality').map((item) => (
					<span key={item} className={'quality-item'}>
						<LuCircleCheck />
						{item}
					</span>
				))}
			</ScrollRise>

			{/* challenges & future */}
			<Box className={'case-row two'}>
				<ScrollRise className={'case-card'} order={0}>
					<Heading icon={LuFlag} text={t(`${K}.challengesTitle`)} />
					<ul className={'dot-list'}>
						{list('challenges').map((item) => (
							<li key={item}>
								<RichText as={'span'} text={item} />
							</li>
						))}
					</ul>
				</ScrollRise>
				<ScrollRise className={'case-card'} order={1}>
					<Heading icon={LuTarget} text={t(`${K}.futureTitle`)} />
					<ul className={'dot-list'}>
						{list('future').map((item) => (
							<li key={item}>
								<RichText as={'span'} text={item} />
							</li>
						))}
					</ul>
				</ScrollRise>
			</Box>
		</Stack>
	);
};

export default GadgetStoreCaseStudy;
