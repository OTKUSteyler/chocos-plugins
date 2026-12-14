import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { before, instead } from '@valenced/patcher'
import * as React from 'react'
import { showToast } from '../../../shared/toast'
import Settings from './Settings'
import { type Kind, getSettingsStorage } from './storage'

const CHAT = 1
const BUILT_IN_TEXT = 1
const STRING_OPTION = 3
const NO_FAVORITE_STICKERS =
	"❌ You don't have any favorite stickers! Favorite some first, for example with the Expression Utils plugin."
const NO_FAVORITES =
	"❌ You don't have any favorite emojis! Favorite some in Discord's emoji picker first."
const NOTHING_FOUND =
	"❌ Couldn't find any stickers or emojis you can use. Join a server that has some first!"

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
		ctx: { channel?: { id?: string; guild_id?: string } },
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
	roles?: string[]
}

interface EmojiStore {
	// Record<guildId, { emojis: Emoji[] }> (shape differs a bit between versions)
	getGuilds(): Record<string, { emojis?: Emoji[] }> | undefined
}

interface FrecencyStore {
	// Unicode emojis are stored as characters, custom ones as ids or names.
	favoriteEmojis?: { emojis?: string[] }
	favoriteStickers?: { stickerIds?: string[] }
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

interface UserStore {
	getCurrentUser(): { premiumType?: number | null } | undefined
}

interface ChannelIds {
	getChannelId(): string | undefined
}

interface ChannelStore {
	getChannel(id: string): { guild_id?: string } | undefined
}

interface MessageActions {
	sendMessage(channelId: string, message: object, waitForChannel?: unknown, options?: object): unknown
	getSendMessageOptions?(options: object): object
}

/** Discord rejects with plain objects as well as Errors. */
function reason(error: any): string {
	return error?.body?.message ?? error?.message ?? (typeof error === 'string' ? error : JSON.stringify(error))
}

/** Discord rejects a nonce it cannot parse as a snowflake. */
function fakeSnowflake(): string {
	const timestamp = BigInt(Date.now() - 1420070400000) << 22n
	return (timestamp | BigInt(Math.floor(Math.random() * 4194304))).toString()
}

let commands: Command[] = []

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]!

export default plugin({
	SettingsComponent: Settings,

	start({ cleanup }) {
		let stickers: StickersStore | undefined
		let emojis: EmojiStore | undefined
		let messages: MessageActions | undefined
		let users: UserStore | undefined
		let selected: ChannelIds | undefined
		let channelStore: ChannelStore | undefined
		let frecency: FrecencyModule | undefined
		let protoStore: ProtoStore | undefined

		// Errors go to a toast, not into the reply: a command's reply is posted to the channel for everyone.
		const notify = (text: string) => showToast(text, 'StickerRoulette')

		// Without Nitro only this server's stickers and still emojis work; with it, every server's.
		// One broken Discord module must not take the whole command down: report it and carry on without it.
		const problems = new Set<string>()
		const safe = <T>(label: string, fallback: T, run: () => T): T => {
			try {
				return run()
			} catch (error) {
				problems.add(`${label}: ${reason(error)}`)
				return fallback
			}
		}

		const hasNitro = () =>
			safe('nitro', false, () => Number(users?.getCurrentUser?.()?.premiumType) > 0)

		function allStickers(guildId?: string): Sticker[] {
			const map = stickers?.getAllGuildStickers?.()
			if (!map) return []
			const nitro = hasNitro()
			// Normally a Map, but some builds hand back a plain object.
			return (map instanceof Map ? [...map] : Object.entries(map))
				.filter(([id]) => nitro || id === guildId)
				.flatMap(([, list]) => list)
				.filter(s => s?.id && s.available !== false)
		}

		function allEmojis(guildId?: string): Emoji[] {
			const guilds = emojis?.getGuilds?.() ?? {}
			const nitro = hasNitro()
			return Object.entries(guilds)
				.filter(([id]) => nitro || id === guildId)
				.flatMap(([, g]) => g?.emojis ?? [])
				.filter(e => e?.id && e.available !== false && !e.roles?.length && (nitro || !e.animated))
		}

		async function frecencyStore(): Promise<FrecencyStore | undefined> {
			const creators = frecency?.FrecencyUserSettingsActionCreators
			try {
				await creators?.loadIfNecessary?.()
			} catch (error) {
				console.error('[stickerroulette] Failed to load favorite emojis:', error)
			}

			return safe<FrecencyStore | undefined>(
				'favorites',
				undefined,
				() =>
					creators?.getCurrentValue?.() ??
					protoStore?.frecencyWithoutFetchingLatest ??
					protoStore?.settings?.frecency,
			)
		}

		async function favoriteEmojis(): Promise<string[]> {
			return ((await frecencyStore())?.favoriteEmojis?.emojis ?? []).filter(Boolean)
		}

		// Turns a stored favorite into something sendable.
		function renderFavorite(entry: string, guildId?: string): string {
			const custom = safe('emojis', [] as Emoji[], () => allEmojis(guildId)).find(e => e.id === entry || e.name === entry)
			if (custom) return `<${custom.animated ? 'a' : ''}:${custom.name}:${custom.id}>`
			return entry // unicode emoji
		}

		// Like Discord's own send path: it needs the send options and a nonce, or it throws
		// "Cannot read property 'apply' of undefined".
		function send(channelId: string, content: string, extra: object = {}) {
			const options: Record<string, unknown> = { ...messages?.getSendMessageOptions?.({}) }
			options.nonce ??= fakeSnowflake()
			return messages?.sendMessage(
				channelId,
				{ content, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] },
				undefined,
				{ ...options, ...extra },
			)
		}

		// Holding the emoji button in the chat box: pick like the command and send it here.
		async function holdRoulette() {
			try {
				const channelId = selected?.getChannelId?.()
				if (!channelId) return
				const kind = (await getSettingsStorage().get()).holdKind ?? 'any'
				const result: any = await roulette(kind, channelId, channelStore?.getChannel?.(channelId)?.guild_id)
				if (result?.content) await send(channelId, result.content)
			} catch (error) {
				notify(`❌ Sticker Roulette failed: ${reason(error)}`)
			}
		}

		// Discord's component names are minified, so the button is found by its accessibility label.
		// An element that already handles long presses (reactions, picker items) is left alone.
		const isEmojiButton = (props: any) =>
			typeof props?.onPress === 'function' &&
			!props.onLongPress &&
			/emoji|expression/i.test(`${props.accessibilityLabel ?? ''} ${props.testID ?? ''} ${props.nativeID ?? ''}`)

		const addLongPress = (args: any[]) => {
			const [type, props, ...rest] = args
			return typeof type !== 'string' && isEmojiButton(props)
				? [type, { ...props, onLongPress: holdRoulette }, ...rest]
				: args // a before-hook must return the args
		}

		const patchEmojiButton = (): (() => void) => {
			const undo: Array<() => void> = []
			const patch = (obj: any, key: string) => {
				try {
					undo.push(before(obj, key, addLongPress))
				} catch {}
			}
			patch(React, 'createElement')
			undo.push(
				getModules(withProps('jsx', 'jsxs'), (mod: any) => {
					const jsx = mod?.jsx ? mod : mod?.default
					for (const key of ['jsx', 'jsxs', 'jsxDEV']) if (typeof jsx?.[key] === 'function') patch(jsx, key)
				}),
			)
			return () => undo.forEach(fn => fn())
		}

		async function roulette(kind: Kind, channelId?: string, guildId?: string): Promise<unknown> {
			problems.clear()

			if (kind === 'favorite') {
				const favorites = await favoriteEmojis()
				if (favorites.length === 0) return notify(NO_FAVORITES)
				return { content: renderFavorite(pick(favorites), guildId) }
			}

			type Choice = { t: 'sticker'; v: Pick<Sticker, 'id'> } | { t: 'emoji'; v: Emoji }
			let choice: Choice

			if (kind === 'favoriteSticker') {
				const ids = ((await frecencyStore())?.favoriteStickers?.stickerIds ?? []).filter(Boolean)
				if (ids.length === 0) return notify(NO_FAVORITE_STICKERS)
				choice = { t: 'sticker', v: { id: pick(ids) } }
			} else {
				const pool: Choice[] = []

				if (kind !== 'emoji') {
					for (const v of safe('stickers', [] as Sticker[], () => allStickers(guildId))) pool.push({ t: 'sticker', v })
				}
				if (kind !== 'sticker') {
					for (const v of safe('emojis', [] as Emoji[], () => allEmojis(guildId))) pool.push({ t: 'emoji', v })
				}
				if (pool.length === 0) return notify(problems.size ? `❌ ${[...problems].join('; ')}` : NOTHING_FOUND)

				choice = pick(pool)
			}

			if (choice.t === 'emoji') {
				const { id, name, animated } = choice.v
				return { content: `<${animated ? 'a' : ''}:${name}:${id}>` }
			}

			// Stickers are not plain message content, so send them directly.
			if (!channelId || !messages?.sendMessage) {
				return notify('❌ Sticker Roulette could not send a sticker here.')
			}
			try {
				// Without Nitro Discord refuses another server's sticker, so share its image link instead.
				const usable = hasNitro() || allStickers(guildId).some(s => s.id === choice.v.id)
				await (usable
					? send(channelId, '', { stickerIds: [choice.v.id] })
					: send(channelId, `https://media.discordapp.net/stickers/${choice.v.id}.png?size=160`))
			} catch (error) {
				return notify(`❌ Could not send the sticker: ${reason(error)}`)
			}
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
			getModules(withProps<UserStore>('getCurrentUser', 'getUser'), mod => {
				users = mod
			}),
			getModules(withProps<ChannelIds>('getChannelId', 'getLastSelectedChannelId'), mod => {
				selected = mod
			}),
			getModules(withProps<ChannelStore>('getChannel', 'getDMFromUserId'), mod => {
				channelStore = mod
			}),
			patchEmojiButton(),
			getModules(withProps<MessageActions>('receiveMessage', 'sendMessage'), mod => {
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
									choiceOf('favoriteSticker', 'Favorite stickers'),
								],
							},
						],
						execute: async (args, ctx) => {
							try {
								const raw = args?.find(a => a.name === 'type')?.value
								const kind: Kind =
									raw === 'sticker' || raw === 'emoji' || raw === 'favorite' || raw === 'favoriteSticker'
										? raw
										: 'any'
								return await roulette(kind, ctx?.channel?.id, ctx?.channel?.guild_id)
							} catch (error) {
								console.error('[stickerroulette] Command failed:', error)
								return notify(`❌ Sticker Roulette failed: ${reason(error)}`)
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
				users = undefined
				selected = undefined
				channelStore = undefined
				frecency = undefined
				protoStore = undefined
			},
		)
	},
})
