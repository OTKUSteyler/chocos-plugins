import type { ChangelogEntry } from '../../../shared/changelog'

/** Newest first. Every version users got gets an entry; see shared/changelog.tsx. */
export const CHANGELOG: ChangelogEntry[] = [
	{
		version: '2.0.5',
		date: '2026-12-29',
		title: 'Slider fixes',
		changes: ['The activity and Fun sliders work again on Discord 358.15.'],
	},
	{
		version: '2.0.4',
		date: '2026-12-20',
		title: 'Even animations',
		changes: ['Capri keeps time from when she starts, so her animations stay smooth however long the phone has been on.'],
	},
	{
		version: '2.0.3',
		date: '2026-12-20',
		title: 'Size slider fix',
		changes: ['The size slider works again on Discord 358.15.'],
	},
	{
		version: '2.0.2',
		date: '2026-12-20',
		title: 'Smoother animations',
		changes: ['Capri redraws every frame again, so her 24 fps animations no longer stutter.'],
	},
	{
		version: '2.0.0',
		date: '2026-11-19',
		title: 'Capri-Pet rewrite',
		changes: [
			'Capri is now a pixel-art pet that lives on top of Discord. Tap, pet, feed, shake and throw her.',
			'Replaces the old floating cyber-kitten completely.',
		],
	},
]
