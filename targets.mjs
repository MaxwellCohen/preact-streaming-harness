// sibling checkouts live next to this folder (override with PREACT_DIR)
const P = process.env.PREACT_DIR || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const preact = (core, rts) => ({ fw: 'preact', core, rts });

/** What each label builds against. Preact targets are built from source. */
export const targets = {
	react: { fw: 'react' },
	// upstream main after the revert: <preact-island> streaming
	main: preact(`${P}/wt/base-preact`, `${P}/wt/base-rts`),
	// the reverted DPU work with every fix upstream found (feature/dpu-streaming)
	feature: preact(`${P}/wt/feature-preact`, `${P}/wt/feature-rts`),
	// this work
	dpu: preact(`${P}/wt/preact`, `${P}/wt/rts`),
	// the same boundary ranges, streamed with <preact-island> instead of <template for>
	island: preact(`${P}/wt/preact`, `${P}/wt/rts-island`),
	// this Preact with older renderers, against stock Preact with the same ones
	newOnMain: preact(`${P}/wt/preact`, `${P}/wt/base-rts`),
	new683: preact(`${P}/wt/preact`, `${P}/wt/rts-683/package`),
	old683: preact(`${P}/wt/base-preact`, `${P}/wt/rts-683/package`),
	main2: preact(`${P}/wt/base-preact`, `${P}/wt/base-rts`),
	// the same, built to its own folder so two runs don't share a bundle
	dpu2: preact(`${P}/wt/preact`, `${P}/wt/rts`)
};
