import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'next-i18next/pages';
import Cropper, { Area } from 'react-easy-crop';
import { AnimatePresence, motion } from 'motion/react';
import { LuCrop, LuImage, LuLoaderCircle, LuUndo2, LuUserRound, LuX, LuZoomIn, LuZoomOut } from 'react-icons/lu';

/** Ratio buttons besides the slot's own one. */
const RATIOS = [
	{ label: '1:1', value: 1 },
	{ label: '4:5', value: 4 / 5 },
	{ label: '16:9', value: 16 / 9 },
];

/**
 * Takes the background off a portrait in the browser (the photo never leaves this computer).
 * MODNet (Apache-2.0) is a portrait matting model; it downloads once, then the browser caches it.
 */
type Segmenter = (image: string) => Promise<{ toBlob: (type?: string, quality?: number) => Promise<Blob> }>;
let segmenter: Promise<Segmenter> | null = null;
const removeBackground = async (source: string): Promise<string> => {
	segmenter ??= import('@huggingface/transformers').then(
		({ pipeline }) =>
			pipeline('background-removal', 'Xenova/modnet', { dtype: 'fp32' }) as unknown as Promise<Segmenter>,
	);
	try {
		const result = await (await segmenter)(source);
		return URL.createObjectURL(await result.toBlob('image/png'));
	} catch (error) {
		segmenter = null;
		throw error;
	}
};

/** Cuts the chosen area out of the picked image at full size (transparent photos stay transparent). */
const cutOut = async (source: string, area: Area, original: File, transparent: boolean): Promise<File> => {
	const image = await new Promise<HTMLImageElement>((resolve, reject) => {
		const element = new window.Image();
		element.onload = () => resolve(element);
		element.onerror = reject;
		element.src = source;
	});
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(area.width);
	canvas.height = Math.round(area.height);
	canvas.getContext('2d')?.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, area.width, area.height);
	const jpeg = original.type === 'image/jpeg' && !transparent;
	const type = jpeg ? 'image/jpeg' : 'image/webp';
	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.95));
	if (!blob) return original;
	const name = original.name.replace(/\.[^.]+$/, '') + (jpeg ? '.jpg' : '.webp');
	return new File([blob], name, { type });
};

interface ImageCropperProps {
	file: File;
	/** a blob URL of the file */
	source: string;
	/** the shape of the place the image goes (width / height) */
	aspect: number;
	/** a portrait: offer to take its background off */
	portrait?: boolean;
	onDone: (file: File) => void;
	onCancel: () => void;
}

/** Fit a picked image to its place before it uploads: drag, zoom, pick a ratio, or keep the original. */
const ImageCropper = ({ file, source, aspect, portrait, onDone, onCancel }: ImageCropperProps) => {
	const { t } = useTranslation('common');
	const [crop, setCrop] = useState({ x: 0, y: 0 });
	const [zoom, setZoom] = useState<number>(1);
	const [ratio, setRatio] = useState<number>(aspect);
	const [area, setArea] = useState<Area | null>(null);
	const [busy, setBusy] = useState<boolean>(false);
	// the picture without its background (a blob URL), while it is made, and if it failed
	const [cutout, setCutout] = useState<string>('');
	// a portrait starts without its background at once (the site's portraits are cut-outs)
	const [removing, setRemoving] = useState<boolean>(!!portrait);
	const [failed, setFailed] = useState<boolean>(false);
	const image = cutout || source;

	/** LIFECYCLES **/
	useEffect(() => () => (cutout ? URL.revokeObjectURL(cutout) : undefined), [cutout]);
	useEffect(() => {
		if (!portrait) return;
		let live = true;
		removeBackground(source)
			.then((url) => (live ? setCutout(url) : URL.revokeObjectURL(url)))
			.catch(() => live && setFailed(true))
			.finally(() => live && setRemoving(false));
		return () => {
			live = false;
		};
	}, [portrait, source]);
	useEffect(() => {
		const close = (event: KeyboardEvent) => event.key === 'Escape' && onCancel();
		window.addEventListener('keydown', close);
		return () => window.removeEventListener('keydown', close);
	}, [onCancel]);

	/** HANDLERS **/
	const apply = async () => {
		if (!area) return;
		setBusy(true);
		onDone(await cutOut(image, area, file, !!cutout));
	};
	const toggleBackground = async () => {
		if (cutout) {
			setCutout('');
			return;
		}
		setFailed(false);
		setRemoving(true);
		try {
			setCutout(await removeBackground(source));
		} catch {
			setFailed(true);
		} finally {
			setRemoving(false);
		}
	};
	// "keep original" sends the picked file, or the whole cut-out picture once the background is off
	const keepOriginal = async () => {
		if (!cutout) return onDone(file);
		setBusy(true);
		const blob = await (await fetch(cutout)).blob();
		onDone(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.png', { type: 'image/png' }));
	};

	return (
		<motion.div
			className={'cropper-backdrop'}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			onClick={onCancel}
		>
			<motion.div
				className={'cropper-dialog'}
				role={'dialog'}
				aria-modal={'true'}
				initial={{ opacity: 0, y: 24, scale: 0.97 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
				onClick={(event) => event.stopPropagation()}
			>
				<header>
					<strong>
						<LuCrop /> {t('admin.cropper.title')}
					</strong>
					<button type={'button'} className={'cropper-close'} onClick={onCancel} aria-label={t('admin.cropper.cancel')}>
						<LuX />
					</button>
				</header>

				<div className={'cropper-stage'}>
					<Cropper
						image={image}
						crop={crop}
						zoom={zoom}
						aspect={ratio}
						minZoom={1}
						maxZoom={4}
						onCropChange={setCrop}
						onZoomChange={setZoom}
						onCropComplete={(_, pixels) => setArea(pixels)}
					/>
				</div>

				<div className={'cropper-tools'}>
					{portrait && (
						<button
							type={'button'}
							className={`cropper-bg ${cutout ? 'done' : ''}`}
							onClick={toggleBackground}
							disabled={removing || busy}
						>
							{removing ? <LuLoaderCircle className={'spin'} /> : cutout ? <LuUndo2 /> : <LuUserRound />}
							{removing
								? t('admin.cropper.removing')
								: cutout
									? t('admin.cropper.restoreBg')
									: t('admin.cropper.removeBg')}
						</button>
					)}
					<span className={'cropper-ratios'}>
						{/* a portrait always takes its place's shape */}
						<button type={'button'} className={ratio === aspect ? 'active' : ''} onClick={() => setRatio(aspect)}>
							{t('admin.cropper.fit')}
						</button>
						{RATIOS.filter((item) => !portrait && Math.abs(item.value - aspect) > 0.01).map((item) => (
							<button
								key={item.label}
								type={'button'}
								className={ratio === item.value ? 'active' : ''}
								onClick={() => setRatio(item.value)}
							>
								{item.label}
							</button>
						))}
					</span>
					<label className={'cropper-zoom'}>
						<LuZoomOut />
						<input
							type={'range'}
							min={1}
							max={4}
							step={0.01}
							value={zoom}
							onChange={(event) => setZoom(Number(event.target.value))}
							aria-label={t('admin.cropper.zoom')}
						/>
						<LuZoomIn />
					</label>
				</div>

				<footer>
					<small className={failed ? 'field-error' : ''}>
						{failed ? t('admin.cropper.removeFailed') : t('admin.cropper.hint')}
					</small>
					{!portrait && (
						<button type={'button'} className={'admin-secondary'} onClick={keepOriginal} disabled={busy || removing}>
							<LuImage />
							{t('admin.cropper.original')}
						</button>
					)}
					<button type={'button'} className={'admin-primary'} onClick={apply} disabled={busy || removing || !area}>
						<LuCrop />
						{t('admin.cropper.apply')}
					</button>
				</footer>
			</motion.div>
		</motion.div>
	);
};

/**
 * A file input handler that opens the cropper first and hands the fitted file to `upload`.
 * Render `dialog` anywhere in the component.
 */
export const useImageCrop = (aspect: number, upload: (file: File) => void, portrait = false) => {
	const [pending, setPending] = useState<{ file: File; source: string } | null>(null);

	const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (file) setPending({ file, source: URL.createObjectURL(file) });
	};
	const close = () => {
		if (pending) URL.revokeObjectURL(pending.source);
		setPending(null);
	};

	// on <body>, so a drawer's transform can't trap it
	if (typeof document === 'undefined') return { pick, dialog: null };
	const dialog = createPortal(
		<AnimatePresence>
			{pending && (
				<ImageCropper
					key={pending.source}
					file={pending.file}
					source={pending.source}
					aspect={aspect}
					portrait={portrait}
					onCancel={close}
					onDone={(file) => {
						close();
						upload(file);
					}}
				/>
			)}
		</AnimatePresence>,
		document.body,
	);

	return { pick, dialog };
};

export default ImageCropper;
