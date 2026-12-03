import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { motion, MotionValue, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Streak colours: the site's oranges and reds, with a little cream. */
const COLORS = ['#ff6a1a', '#ff3d00', '#ff8a4c', '#ffb27a', '#ffd9b8', '#e8341c'];
const STREAKS = 650;

/** A pinned stretch of the home page: scrolling flies through a tunnel of light while statements pass by. */
const WarpTunnel = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const sectionRef = useRef<HTMLElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const progressRef = useRef<number>(0);
	const boostRef = useRef<number>(0);

	/** SCROLL MOTION: the section is 5 screens tall, its stage stays pinned while this runs 0 → 1 **/
	const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
	useMotionValueEvent(scrollYProgress, 'change', (value) => {
		// scrolling pushes the speed up; it eases back by itself
		boostRef.current = Math.min(boostRef.current + Math.abs(value - progressRef.current) * 60, 3);
		progressRef.current = value;
	});

	/** LIFECYCLES: the streaks, drawn only while the stage is on screen **/
	useEffect(() => {
		const canvas = canvasRef.current;
		const pen = canvas?.getContext('2d');
		if (!canvas || !pen) return;

		const streaks = Array.from({ length: STREAKS }, () => ({
			x: (Math.random() * 2 - 1) * 1.2,
			y: (Math.random() * 2 - 1) * 1.2,
			z: Math.random(),
			color: COLORS[Math.floor(Math.random() * COLORS.length)],
			width: 0.6 + Math.random() * 1.6,
		}));
		let width = 0;
		let height = 0;
		const resize = () => {
			const ratio = Math.min(window.devicePixelRatio || 1, 2);
			width = canvas.clientWidth;
			height = canvas.clientHeight;
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);
			pen.setTransform(ratio, 0, 0, ratio, 0, 0);
		};
		resize();

		let frame = 0;
		let speed = 0.004;
		let spin = 0;
		const draw = () => {
			const progress = progressRef.current;
			const target = reduceMotion ? 0 : 0.003 + boostRef.current * 0.012;
			speed += (target - speed) * 0.08;
			boostRef.current *= 0.94;
			spin += speed * 0.6;

			const cx = width / 2;
			const cy = height / 2;
			const focal = Math.max(width, height) * 0.5;
			pen.clearRect(0, 0, width, height);
			pen.lineCap = 'round';

			// 1. light streaks flying out of the middle
			streaks.forEach((streak) => {
				streak.z -= speed;
				if (streak.z <= 0.02) {
					streak.z = 1;
					streak.x = (Math.random() * 2 - 1) * 1.2;
					streak.y = (Math.random() * 2 - 1) * 1.2;
				}
				const tail = Math.min(streak.z + 0.02 + speed * 9, 1.2);
				const x1 = cx + (streak.x / streak.z) * focal * 0.18;
				const y1 = cy + (streak.y / streak.z) * focal * 0.18;
				const x2 = cx + (streak.x / tail) * focal * 0.18;
				const y2 = cy + (streak.y / tail) * focal * 0.18;
				pen.globalAlpha = Math.min(1, (1 - streak.z) * 1.6);
				pen.strokeStyle = streak.color;
				pen.lineWidth = streak.width * (1.4 - streak.z);
				pen.beginPath();
				pen.moveTo(x2, y2);
				pen.lineTo(x1, y1);
				pen.stroke();
			});

			// 2. a stack of turning rings in the middle part of the ride
			const rings = Math.max(0, 1 - Math.abs(progress - 0.7) / 0.13);
			if (rings > 0) {
				pen.lineWidth = 1.4;
				for (let ring = 0; ring < 6; ring++) {
					const offset = ring - 2.5;
					const grow = 1 - Math.abs(offset) / 3.4;
					const radius = Math.min(width, height) * (0.08 + 0.12 * grow) * (0.7 + rings * 0.3);
					pen.globalAlpha = rings * (0.35 + grow * 0.6);
					pen.strokeStyle = ring % 2 ? '#ffd9b8' : '#ff8a4c';
					pen.beginPath();
					pen.ellipse(
						cx,
						cy + offset * radius * 0.42,
						radius,
						radius * 0.18,
						Math.sin(spin + ring) * 0.04,
						0,
						Math.PI * 2,
					);
					pen.stroke();
				}
			}
			pen.globalAlpha = 1;
			frame = requestAnimationFrame(draw);
		};

		// run only while on screen
		const observer = new IntersectionObserver(([entry]) => {
			cancelAnimationFrame(frame);
			frame = entry.isIntersecting ? requestAnimationFrame(draw) : 0;
		});
		observer.observe(canvas);
		window.addEventListener('resize', resize);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			window.removeEventListener('resize', resize);
		};
	}, [reduceMotion]);

	return (
		<section ref={sectionRef} className={'warp-tunnel'}>
			<Box className={'warp-stage'}>
				<canvas ref={canvasRef} className={'warp-canvas'} aria-hidden={'true'} />
				<span className={'warp-core'} aria-hidden={'true'} />

				<Statement progress={scrollYProgress} range={[0.04, 0.12, 0.28, 0.36]}>
					{t('about.who.title1')}
				</Statement>
				<Statement progress={scrollYProgress} range={[0.36, 0.44, 0.52, 0.58]}>
					{t('about.who.title2')}
				</Statement>

				{/* short lines floating around the rings */}
				{(['orbit1', 'orbit2', 'orbit3'] as const).map((key, index) => (
					<Floating key={key} progress={scrollYProgress} index={index}>
						{t(`home.hero.${key}`)}
					</Floating>
				))}

				<Statement progress={scrollYProgress} range={[0.84, 0.9, 0.985, 1]} small>
					{t('home.hero.tagline')}
				</Statement>
			</Box>
		</section>
	);
};

/** A big line that flies in from the middle, holds, then passes the viewer. */
const Statement = ({
	progress,
	range,
	small,
	children,
}: {
	progress: MotionValue<number>;
	range: [number, number, number, number];
	small?: boolean;
	children: React.ReactNode;
}) => {
	const opacity = useTransform(progress, range, [0, 1, 1, 0]);
	const scale = useTransform(progress, range, [0.6, 1, 1.08, 1.6]);
	const blur = useTransform(progress, range, ['blur(12px)', 'blur(0px)', 'blur(0px)', 'blur(14px)']);
	return (
		<motion.h2 className={`warp-statement ${small ? 'small' : ''}`} style={{ opacity, scale, filter: blur }}>
			{children}
		</motion.h2>
	);
};

/** One of the short lines beside the rings; each takes its own corner and drifts outwards. */
const SPOTS = [
	{ x: '-30vw', y: '-22vh' },
	{ x: '22vw', y: '-10vh' },
	{ x: '-24vw', y: '16vh' },
];
const Floating = ({
	progress,
	index,
	children,
}: {
	progress: MotionValue<number>;
	index: number;
	children: React.ReactNode;
}) => {
	const start = 0.6 + index * 0.025;
	const opacity = useTransform(progress, [start, start + 0.05, 0.78, 0.83], [0, 1, 1, 0]);
	const drift = useTransform(progress, [start, 0.83], [0.85, 1.15]);
	const spot = SPOTS[index];
	return (
		<motion.span
			className={'warp-float'}
			style={{ opacity, scale: drift, x: `calc(${spot.x} - 50%)`, y: `calc(${spot.y} - 50%)` }}
		>
			{children}
		</motion.span>
	);
};

export default WarpTunnel;
