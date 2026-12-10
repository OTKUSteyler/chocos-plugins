import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'

const CHAT = 1
const BUILT_IN_TEXT = 1
const STRING_OPTION = 3
const NO_FAVORITES =
	"❌ You don't have any favorite emojis! Favorite some in Discord's emoji picker first."
const NOTHING_FOUND =
	"❌ Couldn't find any stickers or emojis you can use. Join a server that has some first!"

type Kind = 'any' | 'sticker' | 'emoji' | 'favorite'

interface Command {
	id?: string
	name: string
	displayName?: string
	untranslatedName?: string
	description: string
	displayDescription?: string
	untranslatedDescription?: string
	options: unknown[]
	execute(
		args: { name: string; value?: unknown }[],
		ctx: { channel?: { id?: string } },
	): unknown
	applicationId?: string
	inputType?: number
	type?: number
}

interface CommandsModule {
	getBuiltInCommands(type: number | number[], ...rest: unknown[]): Command[]
}

interface Sticker {
	id: string
	name?: string
	available?: boolean
}

interface StickersStore {
	// Map<guildId, Sticker[]>
	getAllGuildStickers(): Map<string, Sticker[]> | undefined
}

interface Emoji {
	id: string
	name: string
	animated?: boolean
	available?: boolean
}

interface EmojiStore {
	// Record<guildId, { emojis: Emoji[] }> (shape differs a bit between versions)
	getGuilds(): Record<string, { emojis?: Emoji[] }> | undefined
}

interface FrecencyStore {
	// Unicode emojis are stored as characters, custom ones as ids or names.
	favoriteEmojis?: { emojis?: string[] }
}

interface FrecencyModule {
	FrecencyUserSettingsActionCreators?: {
		getCurrentValue?: () => FrecencyStore | undefined
		loadIfNecessary?: () => Promise<unknown> | unknown
	}
}

interface ProtoStore {
	frecencyWithoutFetchingLatest?: FrecencyStore
	settings?: { frecency?: FrecencyStore }
}

interface MessageActions {
	sendStickers(channelId: string, stickerIds: string[], ...rest: unknown[]): unknown
}

let commands: Command[] = []

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]!

export default plugin({
	start({ cleanup }) {
		let stickers: StickersStore | undefined
		let emojis: EmojiStore | undefined
		let messages: MessageActions | undefined
		let frecency: FrecencyModule | undefined
		let protoStore: ProtoStore | undefined

		function allStickers(): Sticker[] {
			const map = stickers?.getAllGuildStickers?.()
			if (!map) return []
			return [...map.values()].flat().filter(s => s?.id && s.available !== false)
		}

		function allEmojis(): Emoji[] {
			const guilds = emojis?.getGuilds?.() ?? {}
			return Object.values(guilds)
				.flatMap(g => g?.emojis ?? [])
				.filter(e => e?.id && e.available !== false)
		}

		async function favoriteEmojis(): Promise<string[]> {
			const creators = frecency?.FrecencyUserSettingsActionCreators
			try {
				await creators?.loadIfNecessary?.()
			} catch (error) {
				console.error('[stickerroulette] Failed to load favorite emojis:', error)
			}

			const store =
				creators?.getCurrentValue?.() ??
				protoStore?.frecencyWithoutFetchingLatest ??
				protoStore?.settings?.frecency
			return (store?.favoriteEmojis?.emojis ?? []).filter(Boolean)
		}

		// Turns a stored favorite into something sendable.
		function renderFavorite(entry: string): string {
			const custom = allEmojis().find(e => e.id === entry || e.name === entry)
			if (custom) return `<${custom.animated ? 'a' : ''}:${custom.name}:${custom.id}>`
			return entry // unicode emoji
		}

		async function roulette(kind: Kind, channelId?: string): Promise<unknown> {
			if (kind === 'favorite') {
				const favorites = await favoriteEmojis()
				if (favorites.length === 0) return { content: NO_FAVORITES }
				return { content: renderFavorite(pick(favorites)) }
			}

			const pool: ({ t: 'sticker'; v: Sticker } | { t: 'emoji'; v: Emoji })[] = []

			if (kind !== 'emoji') {
				for (const v of allStickers()) pool.push({ t: 'sticker', v })
			}
			if (kind !== 'sticker') {
				for (const v of allEmojis()) pool.push({ t: 'emoji', v })
			}
			if (pool.length === 0) return { content: NOTHING_FOUND }

			const choice = pick(pool)

			if (choice.t === 'emoji') {
				const { id, name, animated } = choice.v
				return { content: `<${animated ? 'a' : ''}:${name}:${id}>` }
			}

			// Stickers are not plain message content, so send them directly.
			if (!channelId || !messages?.sendStickers) {
				return { content: '❌ Sticker Roulette could not send a sticker here.' }
			}
			await messages.sendStickers(channelId, [choice.v.id])
			return undefined
		}

		function registerCommand(
			readBuiltIns: CommandsModule['getBuiltInCommands'],
			command: Command,
		): () => void {
			// Give the command an id just below the lowest built-in one.
			const ids = (readBuiltIns([CHAT], true, false) ?? [])
				.map(c => parseInt(c.id ?? '', 10))
				.filter(Number.isFinite)
			command.id = ids.length ? (Math.min(...ids) - 1).toString() : '-1'

			command.applicationId ??= '-1'
			command.type ??= CHAT
			command.inputType = BUILT_IN_TEXT
			command.displayName ??= command.name
			command.untranslatedName ??= command.name
			command.displayDescription ??= command.description
			command.untranslatedDescription ??= command.description

			commands.push(command)
			return () => {
				commands = commands.filter(c => c !== command)
			}
		}

		function patchBuiltIns(module: CommandsModule): () => void {
			let reentrant = false
			let last: Command[] = []

			return instead(
				module as any,
				'getBuiltInCommands',
				(args: any[], original: (...a: any[]) => any) => {
					if (reentrant) return last

					reentrant = true
					try {
						const result: Command[] = original.apply(module, args) ?? []
						const wanted: number[] = Array.isArray(args[0]) ? args[0] : [args[0]]
						const ours = commands.filter(
							c => wanted.includes(c.type ?? CHAT) && !result.includes(c),
						)
						last = [...result, ...ours]
						return last
					} finally {
						reentrant = false
					}
				},
			)
		}

		const choiceOf = (value: Kind, label: string) => ({
			name: value,
			displayName: label,
			value,
		})

		cleanup(
			getModules(
				withProps<StickersStore>('getAllGuildStickers'),
				mod => {
					stickers = mod
				},
			),
			getModules(withProps<EmojiStore>('getGuilds', 'getCustomEmojiById'), mod => {
				emojis = mod
			}),
			getModules(
				withProps<FrecencyModule>('FrecencyUserSettingsActionCreators'),
				mod => {
					frecency = mod
				},
			),
			getModules(
				withProps<ProtoStore>('frecencyWithoutFetchingLatest'),
				mod => {
					protoStore = mod
				},
			),
			getModules(withProps<MessageActions>('sendStickers'), mod => {
				messages = mod
			}),
			getModules(withProps<CommandsModule>('getBuiltInCommands'), module => {
				const readBuiltIns = module.getBuiltInCommands.bind(module)

				cleanup(
					registerCommand(readBuiltIns, {
						name: 'stickerroulette',
						displayName: 'Sticker Roulette',
						description: 'Sends a random sticker or emoji (or one of your favorite emojis)',
						options: [
							{
								name: 'type',
								displayName: 'type',
								description: 'What to pick from (default: both)',
								displayDescription: 'What to pick from (default: both)',
								type: STRING_OPTION,
								required: false,
								choices: [
									choiceOf('any', 'Stickers and emojis'),
									choiceOf('sticker', 'Stickers only'),
									choiceOf('emoji', 'Emojis only'),
									choiceOf('favorite', 'Favorite emojis'),
								],
							},
						],
						execute: async (args, ctx) => {
							try {
								const raw = args?.find(a => a.name === 'type')?.value
								const kind: Kind =
									raw === 'sticker' || raw === 'emoji' || raw === 'favorite'
										? raw
										: 'any'
								return await roulette(kind, ctx?.channel?.id)
							} catch (error) {
								console.error('[stickerroulette] Command failed:', error)
								return { content: '❌ Sticker Roulette failed.' }
							}
						},
					}),
					patchBuiltIns(module),
				)
			}),
			() => {
				commands = []
				stickers = undefined
				emojis = undefined
				messages = undefined
				frecency = undefined
				protoStore = undefined
			},
		)
	},
})
