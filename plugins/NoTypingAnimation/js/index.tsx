import { Design } from '@valenced/discord/design'
import { getModules, lookupModule } from '@valenced/modules/finders'
import { withProps } from '@valenced/modules/finders/filters'
import { after, instead } from '@valenced/patcher'
import { cloneElement, isValidElement } from 'react'
import { View } from 'react-native'
import SettingsComponent from './settings'
import { DefaultSettings } from './shared'
import type { FC, ReactElement, ReactNode } from 'react'
import type { Settings } from './shared'

type Renderer = (...args: any[]) => ReactElement<any>

interface CustomIndicatorProps {
	config: unknown
	username: string
}

const wrapped = new WeakMap<object, FC<any>>()
const patchedRenderers = new WeakMap<Renderer, Renderer>()

let EllipsisModule: { Ellipsis: FC<any> } | undefined

// Discord's own typing dots, the same ones the normal indicator uses.
function Dots() {
	EllipsisModule ??= lookupModule(
		withProps<{ Ellipsis: FC<any>; StatusWithTyping: unknown }>('Ellipsis', 'StatusWithTyping'),
	)[0]
	const Ellipsis = EllipsisModule?.Ellipsis
	return Ellipsis ? <Ellipsis /> : null
}

function findText(node: ReactNode): ReactElement<any> | undefined {
	if (Array.isArray(node)) {
		for (const child of node) {
			const found = findText(child)
			if (found) return found
		}
		return
	}
	if (!isValidElement<{ children?: ReactNode }>(node)) return
	if (node.type === Design.Text) return node
	return findText(node.props.children)
}

// The custom indicator renders <Glyph/> + <Text>, so keep the Text and put the plain "is typing..." back.
function toNormal(tree: ReactNode, { username }: CustomIndicatorProps) {
	const content = `${username} is typing...`
	const text = findText(tree)
	return (
		<View style={{ flexDirection: 'row', alignItems: 'center' }}>
			<Dots />
			{text ? (
				cloneElement(text, undefined, content)
			) : (
				<Design.Text variant="text-sm/medium" color="text-muted">
					{content}
				</Design.Text>
			)}
		</View>
	)
}

// Cached wrapper per component type, so React never remounts it.
function wrapCustom(Custom: FC<CustomIndicatorProps>, getSettings: () => Settings | undefined) {
	let Wrapped = wrapped.get(Custom)
	if (!Wrapped) {
		Wrapped = (props: CustomIndicatorProps) => {
			const tree = Custom(props) as ReactNode
			return getSettings()?.disableNitroIndicatorOnly ? toNormal(tree, props) : tree
		}
		wrapped.set(Custom, Wrapped)
	}
	return Wrapped as FC<CustomIndicatorProps>
}

// Finds the custom indicator inside what Discord rendered and swaps in the wrapper.
function replaceCustom(node: ReactNode, getSettings: () => Settings | undefined): ReactNode {
	if (Array.isArray(node)) return node.map(child => replaceCustom(child, getSettings))
	if (!isValidElement<any>(node)) return node
	if ('config' in node.props && 'username' in node.props && typeof node.type === 'function') {
		const Custom = wrapCustom(node.type as FC<CustomIndicatorProps>, getSettings)
		return <Custom key={node.key} {...node.props} />
	}
	const children = node.props.children
	if (children == null) return node
	const next = replaceCustom(children, getSettings)
	return Array.isArray(next) ? cloneElement(node, undefined, ...next) : cloneElement(node, undefined, next)
}

export default plugin<{ jsonStorage: Settings }>({
	jsonStorage: { load: true, default: DefaultSettings },
	SettingsComponent,

	start({ cleanup, jsonStorage, plugin }) {
		// Discord caches rendered components, so a late start needs a reload to patch them.
		if (plugin.startedLate) {
			plugin.requireReload()
			return
		}

		const getSettings = () => jsonStorage.cache

		cleanup(
			getModules(withProps('getTypingUsers'), TypingStore => {
				cleanup(
					// Switch off: typing hidden like before. Switch on: normal indicator shows.
					instead(TypingStore as any, 'getTypingUsers', (args: any[], original: (...a: any[]) => any) =>
						getSettings()?.disableNitroIndicatorOnly ? original(...args) : {},
					),
				)
			}),
			// modules/chat/native/TypingIndicator.tsx
			getModules(
				withProps<{ default: { type: FC<any> }; useTypingUserIdsForDisplay: unknown }>('useTypingUserIdsForDisplay'),
				mod => {
					cleanup(
						after(mod.default, 'type', (tree: any) => {
							const renderItem = tree?.props?.renderItem as Renderer | undefined
							if (typeof renderItem !== 'function') return tree

							let patched = patchedRenderers.get(renderItem)
							if (!patched) {
								patched = (...args) => {
									const element = renderItem(...args)
									if (!isValidElement(element) || typeof element.type !== 'function') return element
									const Inner = wrapInner(element.type as FC<any>, getSettings)
									return <Inner key={element.key} {...element.props} />
								}
								patchedRenderers.set(renderItem, patched)
							}
							// The element may be cached, so never mutate it.
							return cloneElement(tree, { renderItem: patched })
						}),
					)
				},
			),
		)
	},
	stop({ plugin }) {
		plugin.requireReload()
	},
})

function wrapInner(Inner: FC<any>, getSettings: () => Settings | undefined) {
	let Wrapped = wrapped.get(Inner)
	if (!Wrapped) {
		Wrapped = (props: any) => replaceCustom(Inner(props) as ReactNode, getSettings)
		wrapped.set(Inner, Wrapped)
	}
	return Wrapped
}
