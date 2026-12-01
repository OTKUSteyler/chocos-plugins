import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import { ScrollView } from 'react-native'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { Settings } from './shared'

const { Stack, TableRowGroup, TableSwitchRow } = Design

type Props = ComponentProps<PluginSettingsComponent<{ jsonStorage: Settings }>>

export default function SettingsComponent({ api: { jsonStorage: storage } }: Props) {
	const { disableNitroIndicatorOnly } = storage.use()!

	return (
		<Page>
			<ScrollView>
				<Stack spacing={24}>
					<TableRowGroup title="Typing indicator">
						<TableSwitchRow
							label="Disable Nitro Custom Typing Indicator Only"
							subLabel="Show the normal typing indicator instead of the Nitro custom one. Normal typing is no longer hidden. Reload the app after changing."
							value={disableNitroIndicatorOnly}
							onValueChange={value => void storage.set({ disableNitroIndicatorOnly: value })}
						/>
					</TableRowGroup>
				</Stack>
			</ScrollView>
		</Page>
	)
}
