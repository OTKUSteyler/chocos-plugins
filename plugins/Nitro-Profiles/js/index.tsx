import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { clearData, fetchBG, fetchPFP, getBGData, getCustomAvatar } from './data'
import Settings from './Settings'
import { getRuntimeSettings, loadRuntimeSettings } from './storage'
import { wrapMethod } from '../../../shared/wrapMethod'

interface BannerModule {
	getUserBannerURL(user: any): any
}

interface AvatarModule {
	getUserAvatarURL(user: any, animate?: boolean): any
	getUserAvatarSource(user: any, animate?: boolean): any
}

type Handler = (args: any[], original: (...args: any[]) => any) => any

/**
 * Patches `key` on `mod`, retrying on `mod.default` if the first attempt throws
 * (e.g. non-configurable property / proxy invariant errors).
 * Never throws; returns a no-op unpatch on failure.
 */
function safeInstead(mod: any, key: string, handler: Handler): () => void {
	const candidates = [mod, mod?.default].filter(
		(t, i, arr) => t && typeof t[key] === 'function' && arr.indexOf(t) === i,
	)

	for (const target of candidates) {
		try {
			return wrapMethod(target, key, (args: any[], original: (...a: any[]) => any) =>
				handler(args, (...a: any[]) => original.apply(target, a)),
			)
		} catch (e) {
			console.warn(`[userbg/pfp] failed to patch ${key}:`, e)
		}
	}

	return () => {}
}

export default plugin({
	SettingsComponent: Settings,

	async start({ cleanup }) {
		await loadRuntimeSettings()

		// Read live on every call, so toggles in the settings screen apply immediately.
		const isBGEnabled = () => getRuntimeSettings().userbgEnabled
		const isPFPEnabled = () => getRuntimeSettings().userpfpEnabled

		// Not awaited: the patches read the data live, and a slow host must not delay startup.
		void fetchBG()
		void fetchPFP()

		cleanup(
			getModules(withProps<BannerModule>('getUserBannerURL'), mod => {
				const unpatch = safeInstead(mod, 'getUserBannerURL', (args, original) => {
					const user = args[0]
					const bgData = getBGData()
					if (isBGEnabled() && bgData && user?.banner === undefined && user?.id) {
						const entry = bgData.users[user.id]
						if (entry) {
							return `${bgData.endpoint}/${bgData.bucket}/${bgData.prefix}${user.id}?${entry}`
						}
					}
					return original(...args)
				})
				cleanup(unpatch)
			}),
			getModules(withProps<AvatarModule>('getUserAvatarURL', 'getUserAvatarSource'), mod => {
				const unpatchURL = safeInstead(mod, 'getUserAvatarURL', (args, original) => {
					const [user, animate] = args
					if (isPFPEnabled() && user?.id) {
						const custom = getCustomAvatar(user.id, !animate)
						if (custom) return custom
					}
					return original(...args)
				})

				const unpatchSource = safeInstead(mod, 'getUserAvatarSource', (args, original) => {
					const [user, animate] = args
					const result = original(...args)
					if (!isPFPEnabled() || !user?.id) return result

					const custom = getCustomAvatar(user.id, !animate)
					if (!custom) return result
					if (result && typeof result === 'object' && typeof result.uri === 'string') {
						return { ...result, uri: custom }
					}
					if (typeof result === 'number') return { uri: custom }
					return result
				})

				cleanup(unpatchURL, unpatchSource)
			}),
			() => {
				clearData()
			},
		)
	},
})
