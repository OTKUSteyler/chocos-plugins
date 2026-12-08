import { Design } from '@valenced/discord/design'
import { ScrollView } from 'react-native'
import { pickSound } from './pick'
import { getSettingsStorage } from './storage'

export default function Settings() {
	const storage = getSettingsStorage()
	const settings = storage.use()

	return (
		<ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
			<Design.TextInput
				label="Sound URL"
				description="Leave empty to use the default sound. Applies after a restart."
				placeholder="https://link.to/sound.mp3"
				value={settings?.customUrl ?? ''}
				onChange={(value: string) => {
					storage.set({ customUrl: value })
				}}
			/>
			<Design.TableRow
				label="Upload from device"
				subLabel="Uploads an audio file to catbox.moe. Anyone with the link can play it."
				onPress={async () => {
					const url = await pickSound()
					if (url) storage.set({ customUrl: url })
				}}
			/>
		</ScrollView>
	)
}
