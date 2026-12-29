/*
 * HideMedia, a Valenced port of the Vencord plugin of the same name.
 * Copyright (c) 2022 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as assets from '@valenced/assets'
import { ActionSheetActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { Stores } from '@valenced/discord/flux'
import { getModules, lookupModule } from '@valenced/modules/finders'
import { withName, withProps } from '@valenced/modules/finders/filters'
import { after, before } from '@valenced/patcher'
import * as React from 'react'
import { showToast } from '../../../shared/toast'
import { wrapMethod } from '../../../shared/wrapMethod'
import { createMenuInserter } from './menu'

interface Storage {
	hidden: string[]
}

const SheetKey = 'MessageLongPressActionSheet'
const RedrawKey = '__hidemedia_redraw'
// Every field of a message record that draws media below the text
const MediaKeys = [
	'attachments',
	'embeds',
	'stickers',
	'stickerItems',
	'components',
]

let hidden = new Set<string>()
let redrawCount = 0

function hasMedia(message: any): boolean {
	return (
		MediaKeys.some(key => message?.[key]?.length > 0) ||
		!!message?.messageSnapshots?.some((s: any) => hasMedia(s.message))
	)
}

/** A copy with the same prototype, as records built any other way crash the row builder. */
function copyWith<T extends object>(source: T, changes: object): T {
	const copy = Object.create(Object.getPrototypeOf(source))
	Object.defineProperties(copy, Object.getOwnPropertyDescriptors(source))
	for (const [key, value] of Object.entries(changes))
		Object.defineProperty(copy, key, {
			value,
			enumerable: true,
			writable: true,
			configurable: true,
		})
	return copy
}

function strip(message: any): any {
	const changes: Record<string, unknown> = {}
	for (const key of MediaKeys) if (message[key]?.length) changes[key] = []
	if (message.messageSnapshots?.length)
		changes.messageSnapshots = message.messageSnapshots.map((s: any) =>
			copyWith(s, { message: strip(s.message) }),
		)
	return copyWith(message, changes)
}

/** Only what gets drawn is changed. The stored message keeps its media. */
function hide(message: any): any {
	const copy = strip(message)
	const note = '-# Media Hidden'
	copy.content = message.content ? `${message.content}\n${note}` : note
	return copy
}

/** Swaps the stored record for an equal one with a new marker, so its row is rebuilt. */
function redraw(channelId: string, messageId: string) {
	const channels = lookupModule(withProps('getOrCreate', 'commit'))[0] as any
	const collection = channels?.getOrCreate(channelId)
	if (!collection?.has(messageId)) return
	channels.commit(
		collection.update(messageId, (message: object) =>
			copyWith(message, { [RedrawKey]: ++redrawCount }),
		),
	)
	;(Stores.MessageStore as any).emitChange?.()
}

export default plugin<{ jsonStorage: Storage }>({
	jsonStorage: { load: true, default: { hidden: [] } },
	start({ cleanup, jsonStorage: storage }) {
		const sync = () => {
			hidden = new Set((storage.cache as Storage | undefined)?.hidden ?? [])
		}
		cleanup(storage.subscribe(sync))
		storage.get().then(sync)

		function toggle(channelId: string, messageId: string) {
			const show = hidden.delete(messageId)
			if (!show) hidden.add(messageId)
			storage.set({ hidden: [...hidden] })
			redraw(channelId, messageId)
			ActionSheetActionCreators.hideActionSheet()
			showToast(show ? 'Media shown' : 'Media hidden', 'HideMedia')
		}

		let message: any
		let active = true
		let warned = false

		const addRow = createMenuInserter(() => {
			const target = message
			if (!active || !target) return
			if (!hasMedia(target) && !hidden.has(target.id)) return

			const { ActionSheetRow, TableRowGroup } = Design as any
			const Group = ActionSheetRow.Group
			return {
				isGroup: element =>
					element.type === Group || element.type === TableRowGroup,
				build() {
					const isHidden = hidden.has(target.id)
					const icon = assets.getAssetIdByName(
						isHidden ? 'EyeIcon' : 'EyeSlashIcon',
					)
					return React.createElement(
						Group,
						{ key: 'hide-media' },
						React.createElement(ActionSheetRow, {
							label: isHidden ? 'Show Media' : 'Hide Media',
							icon: icon
								? React.createElement(ActionSheetRow.Icon, { source: icon })
								: undefined,
							onPress: () => toggle(target.channel_id, target.id),
						}),
					)
				},
				miss() {
					if (warned) return
					warned = true
					// Out of the render it was found in
					setTimeout(() =>
						showToast(
							'HideMedia: no button group found in the menu',
							'HideMediaMiss',
						),
					)
				},
			}
		})

		// The sheet's module is loaded lazily, so it is patched the first time it opens
		const patched = new WeakSet<object>()
		cleanup(() => {
			active = false
			hidden.clear()
		})
		cleanup(
			// Waited for, as the module may not be loaded yet when the plugin starts
			getModules(withProps<any>('openLazy', 'hideActionSheet'), sheets => {
				try {
					cleanup(
						before(sheets, 'openLazy', (args: any[]) => {
							const [sheet, key, props] = args
							if (key !== SheetKey) return args
							message = props?.message
							sheet.then((mod: any) => {
								if (!active || patched.has(mod)) return
								patched.add(mod)
								// A memo component keeps its render function on `type`
								const plain = typeof mod.default === 'function'
								cleanup(
									after(
										plain ? mod : mod.default,
										plain ? 'default' : 'type',
										addRow,
									),
								)
							})
							return args
						}),
					)
				} catch (error) {
					// The patcher throws on some functions, before it changes anything.
					// Skip that match rather than crash the app.
					console.log('HideMedia: could not patch openLazy', error)
					showToast(`HideMedia: ${String(error)}`, 'HideMediaPatch')
				}
			}),
		)

		cleanup(
			// modules/messages/native/renderer/RowGenerator.tsx
			getModules(withName<any>('RowManager'), ({ prototype }: any) => {
				cleanup(
					// Not `instead`: two of those on `generate` can recurse forever
					wrapMethod(
						prototype,
						'generate',
						function (this: any, args, original) {
							const [row, ...rest] = args
							if (!row?.message || !hidden.has(row.message.id))
								return original.apply(this, args)
							return original.apply(this, [
								copyWith(row, { message: hide(row.message) }),
								...rest,
							])
						},
					),
				)
			}),
		)
	},
})
