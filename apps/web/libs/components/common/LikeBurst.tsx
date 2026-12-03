import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const SPARKS = 8;

/**
 * The little celebration when a like lands: a ring, eight sparks and a "+1" floating up.
 * Put it inside the (position: relative) like button; each new `play` number plays it once.
 */
const LikeBurst = ({ play }: { play: number }) => {
	const reduceMotion = useReducedMotion();
	if (reduceMotion) return null;

	return (
		<span className={'like-burst'} aria-hidden={'true'}>
			<AnimatePresence>
				{play > 0 && (
					<motion.span
						key={play}
						className={'burst-layer'}
						initial={{ opacity: 1 }}
						animate={{ opacity: 0 }}
						transition={{ delay: 0.7, duration: 0.2 }}
					>
						<motion.i
							className={'burst-ring'}
							initial={{ scale: 0.2, opacity: 0.9 }}
							animate={{ scale: 3.2, opacity: 0 }}
							transition={{ duration: 0.6, ease: 'easeOut' }}
						/>
						{Array.from({ length: SPARKS }, (_, index) => {
							const angle = (index / SPARKS) * Math.PI * 2;
							return (
								<motion.i
									key={index}
									className={'burst-spark'}
									initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
									animate={{ x: Math.cos(angle) * 40, y: Math.sin(angle) * 40, scale: 0.2, opacity: 0 }}
									transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
								/>
							);
						})}
						<motion.b
							className={'burst-plus'}
							initial={{ y: 0, opacity: 0 }}
							animate={{ y: -30, opacity: [0, 1, 0] }}
							transition={{ duration: 0.8, ease: 'easeOut' }}
						>
							+1
						</motion.b>
					</motion.span>
				)}
			</AnimatePresence>
		</span>
	);
};

export default LikeBurst;
