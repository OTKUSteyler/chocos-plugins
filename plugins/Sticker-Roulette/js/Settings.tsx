import { Design } from '@valenced/discord/design'
import { ScrollView } from 'react-native'
import { type Kind, getSettingsStorage } from './storage'

export default function Settings() {
	const storage = getSettingsStorage()
	const settings = storage.use()
	const { TableRadioGroup, TableRadioRow } = Design as any

	return (
		<ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
			<TableRadioGroup
				title="Holding the emoji button picks from"
				defaultValue={settings?.holdKind ?? 'any'}
				onChange={(value: Kind) => storage.set({ holdKind: value })}
			>
				<TableRadioRow label="Stickers and emojis" value="any" />
				<TableRadioRow label="Stickers only" value="sticker" />
				<TableRadioRow label="Emojis only" value="emoji" />
				<TableRadioRow label="Favorite emojis" value="favorite" />
				<TableRadioRow label="Favorite stickers" value="favoriteSticker" />
			</TableRadioGroup>
		</ScrollView>
	)
}
