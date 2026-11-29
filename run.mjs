// node run.mjs target=dpu [n=40] [seed=1] [only=a,b] [mode=stream|async|doc] [split=0.25]
//                [cut=0.1] [tag=name] [order=ab] [sched="W w2 H"] [trace=1] [raw=1] [show=3] [nobuild=1]
import fs from 'fs';
import { createRequire } from 'module';
import { buildTarget } from './build.mjs';
import { targets } from './targets.mjs';

const args = Object.fromEntries(
	process.argv.slice(2).map((a) => {
		const i = a.indexOf('=');
		return i < 0 ? [a, '1'] : [a.slice(0, i), a.slice(i + 1)];
	})
);
const label = args.target || 'dpu';
const N = +(args.n || 40);
const only = args.only && args.only.split(',');
const SPLIT = args.split == null ? 0.25 : +args.split;
const CUT = +(args.cut || 0);
const mode = args.mode || 'stream';
const isReact = targets[label].fw == 'react';
// React hydrates a streamed page as a whole document: streamed into a
// container, its chunks and scripts land inside the container it hydrates.
const ssrMode = isReact && mode == 'stream' ? 'doc' : mode;
const here = new URL('.', import.meta.url);

if (!args.nobuild) await buildTarget(label);
const { ssr, scenarios } = await import(
	new URL(`./out/${label}/ssr.mjs?${Date.now()}`, here)
);
const bundle = fs.readFileSync(new URL(`./out/${label}/client.js`, here), 'utf8');

let seed = +(args.seed || 1);
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => {
	a = [...a];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(rnd() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
};
function mergeRandom(seqs) {
	seqs = seqs.map((s) => [...s]).filter((s) => s.length);
	const out = [];
	while (seqs.length) {
		const i = Math.floor(rnd() * seqs.length);
		out.push(seqs[i].shift());
		if (!seqs[i].length) seqs.splice(i, 1);
	}
	return out;
}

/**
 * W writes the next part of the response (Wa/Wb: in two halves, cut at a
 * random byte), H hydrates, C:x loads a lazy component, U re-renders the app,
 * A:x fires an action, K clicks every button that is hydrated by then, CUT
 * drops the connection. wN is how long to wait after.
 */
function genSchedule(sc, nWrites) {
	const ws = [];
	for (let i = 0; i < nWrites; i++) {
		if (rnd() < (sc.split ?? SPLIT)) ws.push('Wa:' + rnd().toFixed(3), 'Wb');
		else ws.push('W');
	}
	const hPos = Math.floor(rnd() * (ws.length + 1));
	const client = mergeRandom([
		shuffle(sc.clientGates)
			.filter(() => rnd() < 0.85)
			.map((c) => 'C:' + c),
		Array.from({ length: Math.floor(rnd() * 3) }, () => 'U'),
		rnd() < 0.35 ? ['K'] : [],
		(rnd() < 0.8 ? sc.seq || [] : []).map((a) => 'A:' + a)
	]);
	const tail = mergeRandom([ws.slice(hPos), client]);
	const ev = [...ws.slice(0, hPos), 'H', ...tail];
	const cut = sc.cut ?? CUT;
	if (cut && rnd() < cut)
		ev.splice(hPos + 1 + Math.floor(rnd() * (ev.length - hPos)), 0, 'CUT');
	const wmode = args.wait || pick(['mix', 'mix', 'macro', 'micro']);
	const out = [];
	for (const e of ev) {
		out.push(e);
		out.push(
			wmode == 'mix'
				? pick(['w0', 'w1', 'w2', 'w2'])
				: wmode == 'macro'
					? 'w2'
					: wmode == 'micro'
						? 'w1'
						: 'w0'
		);
	}
	return out;
}

const inPage = async ({ name, writes, schedule, bundle, cs, trace, settle, canonIds, noMount, expectErrors, dupOk, doc, ext, foreign, interactive }) => {
	const f = document.createElement('iframe');
	document.body.append(f);
	const w = f.contentWindow,
		d = w.document,
		errors = [],
		recoverable = [],
		glitches = [],
		log = [];
	d.open();
	w.onerror = (m) => {
		errors.push('onerror: ' + m);
	};
	w.addEventListener('unhandledrejection', (e) =>
		errors.push('unhandledrejection: ' + ((e.reason && e.reason.message) || e.reason))
	);
	w.console.error = (...a) => errors.push('console.error: ' + a.join(' '));
	// Nodes the client creates are tagged: whatever isn't was parsed from the response.
	for (const m of ['createElement', 'createElementNS']) {
		const orig = d[m];
		d[m] = function () {
			const el = orig.apply(this, arguments);
			el.__cli = true;
			return el;
		};
	}
	w.eval(bundle);
	// A browser extension: a node right after every chunk, as soon as it's parsed
	if (ext)
		new w.MutationObserver((rs) => {
			for (const r of rs)
				for (const n of r.addedNodes)
					if (/^(preact-island|template)$/.test(n.localName) && !n.__ext) {
						n.__ext = true;
						n.after(d.createElement('ext-node'));
					}
		}).observe(d, { childList: true, subtree: true });
	// Another script that takes the chunks first and drops them
	if (foreign)
		w.customElements.define(
			'preact-island',
			class extends w.HTMLElement {
				connectedCallback() {
					this.remove();
				}
			}
		);
	const H = w.__H,
		sleep = (ms) => new Promise((r) => setTimeout(r, ms));
	const wait = async (m) => {
		if (m == 'w1') for (let i = 0; i < 4; i++) await Promise.resolve();
		else if (m == 'w2') await sleep(45);
	};
	const canon = (x) => {
		if (noMount) x = x.replace(/ data-m="\d+"/g, '');
		if (!canonIds) return x;
		const ids = new Map();
		return x.replace(/(id|aria-labelledby)="([^"]*)"/g, (_, k, v) => {
			if (!ids.has(v)) ids.set(v, 'u' + ids.size);
			return `${k}="${ids.get(v)}"`;
		});
	};
	const root = () => d.getElementById('root');
	const dupIds = () => {
		const r = root();
		if (!r || dupOk) return;
		const seen = new Set();
		for (const el of r.querySelectorAll('[id]')) {
			if (el.closest('[hidden],template,preact-island')) continue;
			if (seen.has(el.id)) return el.id;
			seen.add(el.id);
		}
	};
	let wi = 0,
		half = '',
		ctl,
		events = [],
		step = 0;
	const write = (op) => {
		if (op[1] == 'a') {
			if (wi >= writes.length) return;
			// the last part only closes the document: cutting it tests the parser
			const s = writes[wi++];
			let at = wi == writes.length ? s.length : Math.floor(+op.slice(3) * s.length);
			// with an extension on the page, cut inside the chunk: it is still
			// streaming when the extension's node lands after it
			const open = ext ? s.search(/<(preact-island|template)[ >]/) : -1;
			if (open >= 0) {
				const from = s.indexOf('>', open) + 1,
					to = s.indexOf(s[open + 1] == 'p' ? '</preact-island>' : '</template>', from);
				if (to > from) at = from + Math.floor(+op.slice(3) * (to - from));
			}
			// a response that ends on `<` or `</` leaves that text in the page,
			// whatever rendered it
			while (at && (s[at - 1] == '<' || s.slice(at - 2, at) == '</')) at--;
			d.write(s.slice(0, at));
			half = s.slice(at);
		} else if (half) {
			d.write(half);
			half = '';
		} else if (wi < writes.length) d.write(writes[wi++]);
	};
	try {
		d.write(writes[wi++]);
		// after the shell's init script, so it replaces $PRS
		if (foreign)
			w.$PRS = () => {
				const s = d.currentScript;
				if (s.previousElementSibling && s.previousElementSibling.localName == 'template')
					s.previousElementSibling.remove();
				s.remove();
			};
		for (const e of schedule) {
			if (e[0] == 'w') {
				await wait(e);
				// a wait is when the user could see the page
				const dup = dupIds();
				if (dup != null) glitches.push(`duplicate #${dup} after step ${step}`);
				// the fresh render gets the same pauses between its actions: two
				// actions in one batch are not the same as one after the other
				if (events.length) events.push(['w', e]);
				continue;
			}
			step++;
			if (e == 'CUT') {
				wi = writes.length;
				half = '';
			} else if (e[0] == 'W') write(e);
			else if (e == 'H' && interactive) {
				// the rest of the response (unless it was cut), then hydrate where a
				// module script runs: parsed, before DOMContentLoaded
				if (half) d.write(half), (half = '');
				while (wi < writes.length) d.write(writes[wi++]);
				let state;
				d.addEventListener('readystatechange', () => {
					if (d.readyState == 'interactive' && !ctl) {
						state = d.readyState;
						ctl = H.mk(name, root(), true, (m) => recoverable.push(m), doc);
					}
				});
				d.close();
				if (state != 'interactive')
					throw { phase: 'interactive', got: 'hydrated at ' + d.readyState, want: 'interactive' };
			} else if (e == 'H')
				ctl = H.mk(name, root(), true, (m) => recoverable.push(m), doc);
			else if (e[0] == 'C') H.gate('c:' + e.slice(2)).open();
			else if (e == 'U') ctl.bump(), events.push(['U']);
			else if (e[0] == 'A') ctl.act(e.slice(2)), events.push(['A', e.slice(2)]);
			else if (e == 'K') {
				// data-m is set by an effect: the button is hydrated
				// (the nth button with that id: one scenario renders a button twice)
				const all = [...root().querySelectorAll('button')];
				const ids = all
					.filter((b) => b.hasAttribute('data-m'))
					.map((b) => (b.click(), [b.id, all.filter((o) => o.id == b.id).indexOf(b)]));
				if (ids.length) events.push(['K', ids]);
			}
			if (trace) {
				const r = root();
				log.push(
					e + ' => ' + (r ? r.innerHTML.replace(/<script>[^<]{200,}<\/script>/g, '<INIT>') : '-')
				);
			}
		}
		write('W');
		while (wi < writes.length) d.write(writes[wi++]);
		d.close();
		await sleep(45);
		for (const k of cs) H.gate('c:' + k).open();
		for (const [, g] of H.env.gates) g.open();
		await sleep(30);
		const ref = d.createElement('div');
		d.body.append(ref);
		const rctl = H.mk(name, ref, false);
		// the same actions and clicks, in the same order
		for (const [k, v] of events) {
			if (k == 'w') await wait(v);
			else if (k == 'U') rctl.bump();
			else if (k == 'A') rctl.act(v);
			else {
				await sleep(60);
				for (const [id, nth] of v) {
					const b = [...ref.querySelectorAll('button')].filter((b) => b.id == id)[nth];
					if (b) b.click();
				}
				await sleep(30);
			}
		}
		// Poll: React reveals and hydrates boundaries on its own schedule.
		const same = async (phase) => {
			let got, want;
			for (let t = 0; t < settle; t += 30) {
				await sleep(30);
				got = canon(H.ser(root()));
				want = canon(H.ser(ref));
				if (got == want) {
					// stable, not just passing through
					await sleep(40);
					got = canon(H.ser(root()));
					want = canon(H.ser(ref));
					if (got == want) return;
				}
			}
			throw { phase, got, want };
		};
		await same('settled');
		if (trace) log.push('settled => ' + root().innerHTML.replace(/<script>[^<]{200,}<\/script>/g, '<INIT>'));
		const btns = [...root().querySelectorAll('button')];
		const kept = btns.filter((b) => !b.__cli).length;
		const dup = dupIds();
		if (dup != null) throw { phase: 'duplicate', got: '#' + dup, want: '' };
		btns.forEach((b) => b.click());
		[...ref.querySelectorAll('button')].forEach((b) => b.click());
		await same('clicked');
		ctl.bump();
		rctl.bump();
		await same('bumped');
		if (d.documentElement.hasAttribute('data-noref'))
			throw { phase: 'noref', got: d.documentElement.getAttribute('data-noref'), want: '' };
		if (errors.length && !expectErrors)
			throw { phase: 'errors', got: errors.join(' | '), want: '' };
		// What the stream left behind once everything settled.
		let litter = d.querySelectorAll('template, preact-island').length;
		const it = d.createNodeIterator(root(), 128 | 64);
		for (let n; (n = it.nextNode()); )
			if (n.nodeType == 7 || /^\$s\?|^\?(start|end)/.test(n.data)) litter++;
		f.remove();
		return { ok: true, kept, total: btns.length, recoverable, glitches, litter, log, raw: litter ? root().innerHTML.replace(/<script>[^<]{200,}<\/script>/g, '<INIT>') : '' };
	} catch (e) {
		let raw = '';
		try {
			raw = root().innerHTML;
		} catch {}
		f.remove();
		return {
			ok: false,
			phase: e.phase || 'exception',
			got: e.got || String((e && e.stack) || e),
			want: e.want,
			errors,
			recoverable,
			glitches,
			raw,
			log
		};
	}
};

// browser=firefox|webkit (pw=<path to a playwright that has them installed>)
// runs the browsers that don't patch <template for> themselves.
const pw = createRequire(import.meta.url)(args.pw || 'playwright-core');
const browser = await (args.browser && args.browser != 'chrome'
	? pw[args.browser].launch()
	: pw.chromium.launch({
			channel: 'chrome',
			args: args.flags ? args.flags.split(' ') : []
		}));
const page = await browser.newPage();
await page.goto('about:blank');
const summary = {};
const tot = { runs: 0, fails: 0, glitchRuns: 0, kept: 0, total: 0, recov: 0, litter: 0 };
for (const name of Object.keys(scenarios)) {
	if (only && !only.includes(name)) continue;
	const sc = scenarios[name];
	const jobs = [],
		seen = new Set(),
		orders = new Map();
	let ssrFail, rejected;
	for (let i = 0; i < N; i++) {
		const order = args.order != null ? args.order.split('').filter(Boolean) : shuffle(sc.serverGates);
		const ok = order.join('');
		if (!orders.has(ok)) orders.set(ok, await ssr(name, order, ssrMode));
		const res = orders.get(ok);
		// A tree that throws on the server makes renderToStringAsync reject, as
		// it should: there's no page to hydrate, and no failure either.
		if (mode == 'async' && sc.asyncRejects) {
			if (res.writes) ssrFail = 'expected renderToStringAsync to reject';
			else rejected = res.errors.join(' | ');
			continue;
		}
		if (!res.writes) {
			ssrFail = res.errors.join(' | ');
			continue;
		}
		const schedule = args.sched ? args.sched.split(' ') : genSchedule(sc, res.writes.length - 1);
		const key = ok + '|' + schedule.join(' ');
		if (seen.has(key)) continue;
		seen.add(key);
		jobs.push({ name, order, writes: res.writes, schedule });
	}
	const fails = [],
		passes = [];
	const CONC = isReact ? 8 : 12;
	for (let i = 0; i < jobs.length; i += CONC) {
		const rs = await Promise.all(
			jobs.slice(i, i + CONC).map((j) =>
				page.evaluate(inPage, {
					name: j.name,
					writes: j.writes,
					schedule: j.schedule,
					bundle,
					cs: sc.clientGates,
					trace: !!args.trace,
					settle: isReact ? 4000 : 700,
					canonIds: name == 'useId',
					noMount: /^later/.test(name),
					expectErrors: !!sc.expectErrors,
					dupOk: !!sc.dupOk,
					doc: ssrMode == 'doc',
					ext: !!sc.ext,
					foreign: !!sc.foreign,
					interactive: !!sc.interactive
				})
			)
		);
		rs.forEach((r, k) => (r.ok ? passes : fails).push({ ...jobs[i + k], ...r }));
	}
	fails.sort((a, b) => a.schedule.length - b.schedule.length);
	const all = [...passes, ...fails];
	const glitchRuns = all.filter((r) => r.glitches.length).length;
	const kept = passes.reduce((n, r) => n + r.kept, 0),
		total = passes.reduce((n, r) => n + r.total, 0),
		recov = all.filter((r) => r.recoverable.length).length,
		litter = passes.filter((r) => r.litter).length;
	summary[name] = { runs: jobs.length, fails: fails.length, glitchRuns, kept, total, recov, litter, ssrFail, rejected };
	tot.runs += jobs.length;
	tot.fails += fails.length;
	tot.glitchRuns += glitchRuns;
	tot.kept += kept;
	tot.total += total;
	tot.recov += recov;
	tot.litter += litter;
	const bad = fails.length || ssrFail || glitchRuns;
	console.log(
		`${bad ? 'FAIL' : 'ok  '} ${name.padEnd(18)} ${String(fails.length).padStart(3)}/${String(jobs.length).padEnd(3)}` +
			` kept ${total ? Math.round((100 * kept) / total) : '-'}%` +
			(glitchRuns ? ` glitch ${glitchRuns}` : '') +
			(recov ? ` recov ${recov}` : '') +
			(litter ? ` litter ${litter}` : '') +
			(ssrFail ? ` SSR: ${ssrFail}` : '') +
			(rejected ? ` renderToStringAsync rejected, as expected: ${rejected}` : '')
	);
	const groups = {};
	for (const f of fails) (groups[f.phase + '|' + f.got + '|' + f.want] ||= []).push(f);
	// up to three kinds of failure, and the first glitch, for the browser page
	const glitch = all.find((r) => r.glitches.length);
	summary[name].examples = Object.values(groups)
		.slice(0, 3)
		.map((g) => ({ phase: g[0].phase, count: g.length, order: g[0].order.join(''), schedule: g[0].schedule.join(' '), got: g[0].got, want: g[0].want }));
	if (glitch) summary[name].glitch = { text: glitch.glitches[0], order: glitch.order.join(''), schedule: glitch.schedule.join(' ') };
	for (const g of Object.values(groups).slice(0, +(args.show || 2))) {
		const f = g[0];
		console.log(`   [${f.phase}] x${g.length} order=${f.order.join('')} sched: ${f.schedule.join(' ')}`);
		console.log('     got : ' + f.got);
		if (f.want != null) console.log('     want: ' + f.want);
		if (f.errors.length) console.log('     errs: ' + [...new Set(f.errors)].join(' | ').slice(0, 400));
		if (args.trace) console.log(f.log.join('\n'));
		if (args.raw) {
			console.log('     raw : ' + f.raw);
			console.log('     writes: ' + JSON.stringify(f.writes.map((w) => w.replace(/<script>[^<]{200,}<\/script>/g, '<INIT>'))));
		}
	}
	if (glitchRuns && +(args.show || 2)) {
		const g = all.find((r) => r.glitches.length);
		console.log(`   [glitch] ${g.glitches[0]} order=${g.order.join('')} sched: ${g.schedule.join(' ')}`);
	}
	if (args.trace && !fails.length && passes[0]) console.log(passes[0].log.join('\n'));
	if (args.litter) for (const r of passes.filter((r) => r.litter).slice(0, 2)) console.log(`   [litter] order=${r.order.join('')} sched: ${r.schedule.join(' ')}\n     ${r.raw}`);
	if (args.writes && passes[0]) console.log(JSON.stringify(passes[0].writes.map((w) => w.replace(/<script>[^<]{200,}<\/script>/g, '<INIT>')), null, 1));
}
const shapes = Object.values(summary);
console.log(
	`\n${label} (${mode}): ${shapes.filter((s) => !s.fails && !s.ssrFail).length}/${shapes.length} scenarios pass, ` +
		`${tot.fails}/${tot.runs} runs fail, ${tot.glitchRuns} runs glitch, ` +
		`server DOM kept ${tot.total ? Math.round((100 * tot.kept) / tot.total) : '-'}%, ` +
		`${tot.recov} runs with recoverable errors, ${tot.litter} runs leave litter`
);
fs.writeFileSync(
	new URL(`./out/${label}/summary.${mode}${args.browser ? '.' + args.browser : ''}${args.tag ? '.' + args.tag : ''}.json`, here),
	JSON.stringify({ label, mode, n: N, seed: +(args.seed || 1), totals: tot, scenarios: summary }, null, 1)
);
await browser.close();
