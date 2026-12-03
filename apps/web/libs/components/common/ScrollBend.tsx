import { useEffect } from 'react';
import { useRouter } from 'next/router';

/** Bend at full speed: a share of the image's own height (0.12 = 12%, the middle moves half of it). */
const MAX_BEND = 0.12;
/** How much a pixel of scroll per frame bends (before the cap). */
const GAIN = 0.0016;
/** Images smaller than this are left alone (avatars, icons, logos). */
const MIN_WIDTH = 200;
const MIN_HEIGHT = 120;

/**
 * Images bend with the scroll speed, as if the page ran over a curved surface:
 * the middle of each picture lags behind its edges, more the faster you scroll,
 * the other way when scrolling up, and it springs back flat when the scroll stops.
 *
 * One shared SVG displacement filter does the bending on the picture itself, so the
 * text, badges and buttons around and on top of it never move. One loop measures
 * the speed for the whole page and changes one number per frame; when the page is
 * still, the filter is taken off every image and the loop sleeps.
 * Off in the admin, on touch screens and for "reduce motion".
 */
const ScrollBend = () => {
	const router = useRouter();
	const admin = router.pathname.startsWith('/admin');

	useEffect(() => {
		if (admin) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (window.matchMedia('(hover: none)').matches) return;
		const main = document.getElementById('main');
		if (!main) return;

		// the displacement map: no shift at the left and right edges, the most in the middle (a bow)
		const map = document.createElement('canvas');
		map.width = 256;
		map.height = 2;
		const pen = map.getContext('2d');
		if (!pen) return;
		const pixels = pen.createImageData(256, 2);
		for (let x = 0; x < 256; x++) {
			const bow = Math.sin((x / 255) * Math.PI);
			for (let y = 0; y < 2; y++) {
				const i = (y * 256 + x) * 4;
				pixels.data[i] = 128; // no sideways shift
				pixels.data[i + 1] = Math.round(128 + bow * 127); // up / down shift
				pixels.data[i + 2] = 128;
				pixels.data[i + 3] = 255;
			}
		}
		pen.putImageData(pixels, 0, 0);

		// the shared filter, sized to each image (objectBoundingBox), so the bend scales with it
		const NS = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(NS, 'svg');
		svg.setAttribute('aria-hidden', 'true');
		svg.setAttribute('class', 'scroll-bend-defs');
		svg.innerHTML = `
			<filter id="scroll-bend" x="0" y="-0.1" width="1" height="1.2"
				filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
				<feImage href="${map.toDataURL()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
				<feDisplacementMap in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" />
			</filter>`;
		document.body.appendChild(svg);
		const displacement = svg.querySelector('feDisplacementMap');
		if (!displacement) return;

		// the pictures big enough to bend (looked up again when the page changes)
		let images: HTMLImageElement[] = [];
		const collect = () => {
			images.forEach((image) => image.classList.remove('bend-target'));
			images = Array.from(main.querySelectorAll('img')).filter((image) => {
				const box = image.getBoundingClientRect();
				return box.width >= MIN_WIDTH && box.height >= MIN_HEIGHT;
			});
			images.forEach((image) => image.classList.add('bend-target'));
		};

		let frame = 0;
		let last = window.scrollY;
		let bend = 0;
		let active = false;
		const loop = () => {
			const y = window.scrollY;
			const speed = y - last;
			last = y;
			// ease towards the speed's bend; it lags a little, so starts and stops feel soft
			const target = Math.max(-MAX_BEND, Math.min(MAX_BEND, speed * GAIN));
			bend += (target - bend) * 0.14;

			if (Math.abs(bend) < 0.0006 && Math.abs(speed) < 0.5) {
				// still: flat again, filter off, sleep until the next scroll
				bend = 0;
				displacement.setAttribute('scale', '0');
				document.documentElement.classList.remove('bending');
				active = false;
				frame = 0;
				return;
			}
			// scrolling down: the middle drags behind (bows up); scrolling up: the other way
			displacement.setAttribute('scale', (-bend).toFixed(4));
			frame = requestAnimationFrame(loop);
		};
		const wake = () => {
			if (active) return;
			active = true;
			last = window.scrollY;
			collect();
			document.documentElement.classList.add('bending');
			frame = requestAnimationFrame(loop);
		};

		window.addEventListener('scroll', wake, { passive: true });
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('scroll', wake);
			document.documentElement.classList.remove('bending');
			images.forEach((image) => image.classList.remove('bend-target'));
			svg.remove();
		};
	}, [admin, router.asPath]);

	return null;
};

export default ScrollBend;
