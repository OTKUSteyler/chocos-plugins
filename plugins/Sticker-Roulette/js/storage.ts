import { getJsonStorage, pluginStoragePathFor } from '@valenced/json-storage'

export type Kind = 'any' | 'sticker' | 'emoji' | 'favorite' | 'favoriteSticker'

export interface StickerRouletteSettings {
	/** What holding the emoji button picks from. */
	holdKind?: Kind
}

export const PLUGIN_ID = 'com.otkusteyler.stickerroulette'

let storage: ReturnType<typeof getJsonStorage<StickerRouletteSettings>> | undefined

/** Created lazily so the storage path is only resolved once the plugin runs. */
export function getSettingsStorage() {
	return (storage ??= getJsonStorage<StickerRouletteSettings>(
		pluginStoragePathFor(PLUGIN_ID, 'settings.json'),
		{ default: {} },
	))
}
