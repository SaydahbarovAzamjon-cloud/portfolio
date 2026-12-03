import React, { useEffect, useRef } from 'react';

/**
 * Liquid hover for a big heading: the cursor drags the letters like a thick fluid,
 * with a thin colour split on the moving edges, then they settle back.
 *
 * The heading keeps its own letters (and their entry animation); once they have landed
 * they are drawn into a WebGL canvas laid over the heading, and the DOM letters turn
 * transparent (still there for layout, selection and screen readers).
 * A small "flow" texture remembers where the cursor moved and fades out frame by frame.
 * No WebGL2, touch screens or "reduce motion": nothing changes.
 */

const VERTEX = `#version 300 es
in vec2 position;
out vec2 vUv;
void main() {
	vUv = position * 0.5 + 0.5;
	gl_Position = vec4(position, 0.0, 1.0);
}`;

// the cursor's trail: the old flow fades, the new movement is splatted around the cursor
const FLOW = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D previous;
uniform vec2 mouse;
uniform vec2 velocity;
uniform float aspect;
uniform float radius;
out vec4 color;
void main() {
	vec2 flow = texture(previous, vUv).xy * 0.955;
	vec2 delta = (vUv - mouse) * vec2(aspect, 1.0);
	float falloff = smoothstep(radius, 0.0, length(delta));
	flow += velocity * falloff;
	color = vec4(clamp(flow, -1.0, 1.0), 0.0, 1.0);
}`;

// the text pulled along the flow; each colour channel a little further, so moving edges split
const RENDER = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D text;
uniform sampler2D flow;
out vec4 color;
void main() {
	vec2 f = texture(flow, vUv).xy;
	vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
	vec2 pull = vec2(f.x, -f.y) * 0.11;
	float r = texture(text, uv - pull * 0.9).a;
	float g = texture(text, uv - pull * 1.05).a;
	float b = texture(text, uv - pull * 1.2).a;
	float a = max(r, max(g, b));
	// black where the channels agree, a thin colour fringe where they part
	vec3 ink = vec3(1.0) - vec3(r, g, b);
	// a soft glint on fast moving parts
	ink += vec3(0.35) * smoothstep(0.15, 0.6, length(f)) * a;
	color = vec4(ink * a, a);
}`;

/** Extra room around the heading, so pulled letters can leave its box. */
const PAD = 0.12;

const compile = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
	const program = gl.createProgram();
	[
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment],
	].forEach(([type, source]) => {
		const shader = gl.createShader(type as number);
		if (!shader) return;
		gl.shaderSource(shader, source as string);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	});
	gl.bindAttribLocation(program, 0, 'position');
	gl.linkProgram(program);
	return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};

interface LiquidTextProps {
	/** the heading the effect covers */
	targetRef: React.RefObject<HTMLElement | null>;
	/** wait this long (ms) for the entry animation to finish */
	delay?: number;
}

const LiquidText = ({ targetRef, delay = 0 }: LiquidTextProps) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const target = targetRef.current;
		const canvas = canvasRef.current;
		if (!target || !canvas) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (window.matchMedia('(hover: none)').matches) return;
		const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
		if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;

		const flowProgram = compile(gl, VERTEX, FLOW);
		const renderProgram = compile(gl, VERTEX, RENDER);
		if (!flowProgram || !renderProgram) return;

		// one triangle pair over the whole canvas
		const quad = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, quad);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

		const texture = (filter: number) => {
			const tex = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			return tex;
		};

		// the flow lives in two small float textures that take turns (read one, write the other)
		const FLOW_SIZE = 128;
		const flows = [0, 1].map(() => {
			const tex = texture(gl.LINEAR);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, FLOW_SIZE, FLOW_SIZE, 0, gl.RGBA, gl.HALF_FLOAT, null);
			const fbo = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
			return { tex, fbo };
		});
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		const textTex = texture(gl.LINEAR);

		let ready = false;
		let frame = 0;
		let idle = 0;
		let turn = 0;
		const mouse = { x: -1, y: -1, vx: 0, vy: 0, inside: false };

		/** Draws the heading's letters, where they sit on screen, into the text texture. */
		const capture = () => {
			const box = target.getBoundingClientRect();
			if (!box.width) return;
			const ratio = Math.min(window.devicePixelRatio || 1, 2);
			const padX = box.width * PAD;
			const padY = box.height * PAD * 2;
			const width = box.width + padX * 2;
			const height = box.height + padY * 2;
			canvas.style.left = `${-padX}px`;
			canvas.style.top = `${-padY}px`;
			canvas.style.width = `${width}px`;
			canvas.style.height = `${height}px`;
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);

			const paper = document.createElement('canvas');
			paper.width = canvas.width;
			paper.height = canvas.height;
			const pen = paper.getContext('2d');
			if (!pen) return;
			pen.scale(ratio, ratio);
			pen.fillStyle = '#000';
			const letters = target.querySelectorAll<HTMLElement>('[data-liquid-letter]');
			letters.forEach((letter) => {
				const style = getComputedStyle(letter);
				pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
				const rect = letter.getBoundingClientRect();
				const metrics = pen.measureText(letter.textContent ?? '');
				const ascent = metrics.fontBoundingBoxAscent;
				const descent = metrics.fontBoundingBoxDescent;
				// where CSS puts the baseline inside a line box of this height
				const baseline = rect.top - box.top + (rect.height - (ascent + descent)) / 2 + ascent;
				pen.fillText(letter.textContent ?? '', rect.left - box.left + padX, baseline + padY);
			});
			gl.bindTexture(gl.TEXTURE_2D, textTex);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
		};

		const draw = () => {
			const [read, write] = turn ? [flows[1], flows[0]] : [flows[0], flows[1]];
			turn = 1 - turn;

			// 1. move the flow on
			gl.useProgram(flowProgram);
			gl.bindFramebuffer(gl.FRAMEBUFFER, write.fbo);
			gl.viewport(0, 0, FLOW_SIZE, FLOW_SIZE);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, read.tex);
			gl.uniform1i(gl.getUniformLocation(flowProgram, 'previous'), 0);
			gl.uniform2f(gl.getUniformLocation(flowProgram, 'mouse'), mouse.x, mouse.y);
			gl.uniform2f(gl.getUniformLocation(flowProgram, 'velocity'), mouse.vx, mouse.vy);
			gl.uniform1f(gl.getUniformLocation(flowProgram, 'aspect'), canvas.width / canvas.height);
			gl.uniform1f(gl.getUniformLocation(flowProgram, 'radius'), 0.22);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			mouse.vx *= 0.5;
			mouse.vy *= 0.5;

			// 2. draw the text through it
			gl.useProgram(renderProgram);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, textTex);
			gl.uniform1i(gl.getUniformLocation(renderProgram, 'text'), 0);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, write.tex);
			gl.uniform1i(gl.getUniformLocation(renderProgram, 'flow'), 1);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		};

		// runs while something moves, then sleeps (about 3 s after the cursor stops)
		const loop = () => {
			draw();
			idle += 1;
			frame = idle < 200 ? requestAnimationFrame(loop) : 0;
		};
		const wake = () => {
			idle = 0;
			if (!frame) frame = requestAnimationFrame(loop);
		};

		const move = (event: PointerEvent) => {
			if (!ready) return;
			const rect = canvas.getBoundingClientRect();
			const x = (event.clientX - rect.left) / rect.width;
			const y = 1 - (event.clientY - rect.top) / rect.height;
			const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
			if (inside && mouse.inside) {
				mouse.vx += (x - mouse.x) * 6;
				mouse.vy += (y - mouse.y) * 6;
				wake();
			}
			mouse.x = x;
			mouse.y = y;
			mouse.inside = inside;
		};

		const start = () => {
			capture();
			ready = true;
			target.classList.add('liquid-on');
			canvas.classList.add('on');
			draw();
		};
		const timer = window.setTimeout(() => {
			void document.fonts.ready.then(start);
		}, delay);
		const resize = () => {
			if (!ready) return;
			capture();
			draw();
		};
		const observer = new ResizeObserver(resize);
		observer.observe(target);
		window.addEventListener('pointermove', move, { passive: true });

		return () => {
			window.clearTimeout(timer);
			cancelAnimationFrame(frame);
			observer.disconnect();
			window.removeEventListener('pointermove', move);
			target.classList.remove('liquid-on');
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		};
	}, [targetRef, delay]);

	return <canvas ref={canvasRef} className={'liquid-canvas'} aria-hidden={'true'} />;
};

export default LiquidText;
