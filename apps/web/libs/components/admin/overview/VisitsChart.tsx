import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { DailyPoint } from '../../../types/admin/dashboard';

const WIDTH = 720;
const HEIGHT = 260;
const PAD = { top: 16, right: 12, bottom: 28, left: 40 };

/** "2026-11-22" → "Nov 22" / "11.22". */
const shortDate = (date: string, locale: string | undefined): string => {
	const [, month, day] = date.split('-').map(Number);
	if (locale === 'ko') return `${month}.${day}`;
	return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
		new Date(Date.UTC(2000, month - 1, day)),
	);
};

/** A round step for the y axis (1, 2, 5 × 10ⁿ), so the grid lines land on clean numbers. */
const niceStep = (max: number, lines: number): number => {
	const raw = Math.max(max, 1) / lines;
	const power = 10 ** Math.floor(Math.log10(raw));
	const step = [1, 2, 5, 10].find((f) => f * power >= raw) ?? 10;
	return step * power;
};

/** Visitors per day: one orange line with a soft fill, a crosshair and a tooltip on hover. */
const VisitsChart = ({ points }: { points: DailyPoint[] }) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [hover, setHover] = useState<number | null>(null);

	const geometry = useMemo(() => {
		const max = Math.max(...points.map((p) => p.visitors), 0);
		const step = niceStep(max, 4);
		const top = step * 4;
		const innerW = WIDTH - PAD.left - PAD.right;
		const innerH = HEIGHT - PAD.top - PAD.bottom;
		const x = (i: number) => PAD.left + (points.length > 1 ? (i / (points.length - 1)) * innerW : innerW / 2);
		const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
		const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.visitors).toFixed(1)}`).join(' ');
		const area = points.length
			? `${line} L${x(points.length - 1)} ${PAD.top + innerH} L${x(0)} ${PAD.top + innerH} Z`
			: '';
		const ticks = [0, 1, 2, 3, 4].map((n) => ({ value: n * step, y: y(n * step) }));
		// about six date labels, whatever the period
		const every = Math.max(1, Math.ceil(points.length / 6));
		return { x, y, line, area, ticks, every, innerW, innerH };
	}, [points]);

	/** HANDLERS **/
	const track = (event: React.PointerEvent<SVGRectElement>) => {
		if (!points.length) return;
		const box = event.currentTarget.getBoundingClientRect();
		const ratio = (event.clientX - box.left) / box.width;
		setHover(Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1)))));
	};

	const active = hover !== null ? points[hover] : null;

	return (
		<div className={'visits-chart'}>
			<svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role={'img'} aria-label={t('admin.overview.chartLabel')}>
				<defs>
					<linearGradient id={'visits-fill'} x1={'0'} y1={'0'} x2={'0'} y2={'1'}>
						<stop offset={'0%'} stopColor={'#ff6a1a'} stopOpacity={0.32} />
						<stop offset={'100%'} stopColor={'#ff6a1a'} stopOpacity={0} />
					</linearGradient>
				</defs>
				{/* recessive grid and y labels */}
				{geometry.ticks.map((tick) => (
					<g key={tick.value}>
						<line className={'grid'} x1={PAD.left} x2={WIDTH - PAD.right} y1={tick.y} y2={tick.y} />
						<text className={'axis'} x={PAD.left - 8} y={tick.y + 4} textAnchor={'end'}>
							{tick.value.toLocaleString('en-US')}
						</text>
					</g>
				))}
				{points.map((point, index) =>
					index % geometry.every === 0 ? (
						<text key={point.date} className={'axis'} x={geometry.x(index)} y={HEIGHT - 8} textAnchor={'middle'}>
							{shortDate(point.date, locale)}
						</text>
					) : null,
				)}

				<motion.path
					d={geometry.area}
					fill={'url(#visits-fill)'}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ duration: 0.8, delay: reduceMotion ? 0 : 0.6 }}
				/>
				<motion.path
					d={geometry.line}
					className={'line'}
					initial={{ pathLength: reduceMotion ? 1 : 0 }}
					animate={{ pathLength: 1 }}
					transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
				/>

				{active && hover !== null && (
					<g className={'crosshair'}>
						<line x1={geometry.x(hover)} x2={geometry.x(hover)} y1={PAD.top} y2={PAD.top + geometry.innerH} />
						<circle cx={geometry.x(hover)} cy={geometry.y(active.visitors)} r={6} />
					</g>
				)}
				{/* the hit area covers the whole plot, bigger than the line */}
				<rect
					x={PAD.left}
					y={PAD.top}
					width={geometry.innerW}
					height={geometry.innerH}
					fill={'transparent'}
					onPointerMove={track}
					onPointerLeave={() => setHover(null)}
				/>
			</svg>
			{active && hover !== null && (
				<span
					className={'chart-tooltip'}
					style={{
						left: `${(geometry.x(hover) / WIDTH) * 100}%`,
						top: `${(geometry.y(active.visitors) / HEIGHT) * 100}%`,
					}}
				>
					<small>{shortDate(active.date, locale)}</small>
					<strong>{t('admin.overview.visitorsCount', { count: active.visitors })}</strong>
					<small>{t('admin.overview.viewsCount', { count: active.pageViews })}</small>
				</span>
			)}
		</div>
	);
};

export default VisitsChart;
