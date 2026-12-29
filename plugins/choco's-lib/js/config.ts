// Edit these to change what the lib's page shows. An empty string hides / skips an item.
export const AUTHOR = {
	// Shown under the description.
	handle: '@btmc727',
	// Your Discord user ID. Used to look up your USRBG banner and UserPFP avatar.
	discordId: '554071670143451176',
	// Backups, used when USRBG / UserPFP are down, have nothing for you, or the image fails to load.
	// Order: USRBG / UserPFP, then these, then the built-in images from assets.ts.
	bannerUrl: '',
	avatarUrl: '',
	sponsorUrl: 'https://throne.com/choccy-chan',
	githubUrl: 'https://github.com/OTKUSteyler',
	websiteUrl: '',
}

// Direct link to an audio file (.mp3 or .ogg) that plays while the lib's page is open.
// Leave empty for silence.
export const SETTINGS_TRACK = 'https://raw.githubusercontent.com/OTKUSteyler/chocos-plugins/main/plugins/choco%27s-lib/js/RiveR%20-%20Solo.mp3'

export const LIB_NAME = 'Choco’sLib'
export const LIB_DESCRIPTION =
	'A cozy home for my Valenced plugins, with links and a quick list of projects.'

// Repository the plugins live in. Each plugin below links to its folder here.
const REPO = 'https://github.com/OTKUSteyler/chocos-plugins/tree/main/plugins'

// Plugins in this repository that depend on the lib, shown on the lib's page.
// Update `version` by hand when you release a new version of a plugin.
export const PLUGINS_USING_LIB = [
	{
		name: 'Nitro Profiles',
		description: 'Shows community UserBG banners and UserPFP avatars.',
		version: '1.2.3',
		url: `${REPO}/Nitro-Profiles`,
	},
	{
		name: 'NoTypingAnimation',
		description: 'Disables the CPU-intensive typing dots animation.',
		version: '1.3.1',
		url: `${REPO}/NoTypingAnimation`,
	},
	{
		name: 'GIF Roulette',
		description: 'Sends a random GIF from your favorites.',
		version: '1.1.4',
		url: `${REPO}/GifRoulette`,
	},
	{
		name: 'LoginSound',
		description: 'Plays a custom sound when you log in to Discord.',
		version: '1.2.1',
		url: `${REPO}/login-sound`,
	},
	{
		name: 'HideMedia',
		description: 'Hides attachments, embeds and stickers on individual messages.',
		version: '1.0.3',
		url: `${REPO}/HideMedia`,
	},
	{
		name: 'Sticker Roulette',
		description: 'Sends a random sticker or emoji, or one of your favorite emojis.',
		version: '1.3.4',
		url: `${REPO}/Sticker-Roulette`,
	},
	{
		name: 'Capri Pet',
		description: 'A pixel pet that lives on top of Discord.',
		version: '2.0.5',
		url: `${REPO}/Capri-pet`,
	},
	{
		name: 'ShowBadgesInChat',
		description: 'Shows profile badges beside mentions and usernames in chat.',
		version: '2.6.5',
		url: `${REPO}/ShowBadgesInChat`,
	},
]
