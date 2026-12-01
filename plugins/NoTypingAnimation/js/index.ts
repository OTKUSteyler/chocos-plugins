import { getModules } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'
import SettingsComponent from './settings'
import { DefaultSettings } from './shared'
import type { Settings } from './shared'

interface CustomTypingIndicatorModule {
	getViewableCustomTypingIndicatorConfig(...args: unknown[]): unknown
	useCurrentCustomTypingIndicatorConfig: unknown
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: { load: true, default: DefaultSettings },
	SettingsComponent,

	start({ cleanup, jsonStorage, plugin }) {
		// Rendered components are cached, so a late start needs a reload to patch them.
		if (plugin.startedLate) {
			plugin.requireReload()
			return
		}

		const only = () => jsonStorage.cache?.disableNitroIndicatorOnly

		cleanup(
			getModules(withProps('getTypingUsers'), TypingStore => {
				cleanup(
					// Switch off: typing hidden like before. Switch on: normal indicator shows.
					instead(TypingStore as any, 'getTypingUsers', (args: any[], original: (...a: any[]) => any) =>
						only() ? original(...args) : {},
					),
				)
			}),
			// Same approach as role-color-everywhere (VVispy): no config means Discord renders the regular message.
			getModules(
				withProps<CustomTypingIndicatorModule>(
					'getViewableCustomTypingIndicatorConfig',
					'useCurrentCustomTypingIndicatorConfig',
				),
				mod => {
					cleanup(
						instead(mod, 'getViewableCustomTypingIndicatorConfig', function (this: unknown, args, original) {
							return only() ? null : Reflect.apply(original, this, args)
						}),
					)
				},
				{ max: 1 },
			),
		)
	},
	stop({ plugin }) {
		plugin.requireReload()
	},
})
