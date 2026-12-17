/*
 * HideMedia, a Valenced port of the Vencord plugin of the same name.
 * Copyright (c) 2022 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import * as assets from '@valenced/assets'
import {
	ActionSheetActionCreators,
	ToastActionCreators,
} from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { Stores } from '@valenced/discord/flux'
import { getModules, lookupModule } from '@valenced/modules/finders'
import { withName, withProps } from '@valenced/modules/finders/filters'
import { after, before } from '@valenced/patcher'
import * as React from 'react'
import { findMessageSheetGroupParent } from '../../../shared/messageSheet'
import { wrapMethod } from '../../../shared/wrapMethod'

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
			ToastActionCreators.open({
				key: 'hide-media',
				content: show ? 'Media shown' : 'Media hidden',
			})
		}

		function addRow(tree: any, message: any) {
			const { ActionSheet, ActionSheetRow } = Design as any
			const Group = ActionSheetRow?.Group
			const parent = findMessageSheetGroupParent(tree, ActionSheet, Group)
			if (!parent) return

			const isHidden = hidden.has(message.id)
			const icon = assets.getAssetIdByName(
				isHidden ? 'EyeIcon' : 'EyeSlashIcon',
			)
			const row = React.createElement(ActionSheetRow, {
				label: isHidden ? 'Show Media' : 'Hide Media',
				icon: icon
					? React.createElement(ActionSheetRow.Icon, { source: icon })
					: undefined,
				onPress: () => toggle(message.channel_id, message.id),
			})

			const children = [parent.props.children].flat()
			const at = children.findIndex((c: any) => c?.type === Group)
			children.splice(
				at,
				0,
				React.createElement(Group, { key: 'hide-media' }, row),
			)
			parent.props.children = children
		}

		// The sheet's module is loaded lazily, so it is patched the first time it opens
		const patched = new WeakSet<object>()
		let message: any
		let active = true
		cleanup(() => {
			active = false
			hidden.clear()
		})
		cleanup(
			before(ActionSheetActionCreators as any, 'openLazy', (args: any[]) => {
				const [sheet, key, props] = args
				if (key !== SheetKey || !props?.message) return args
				message = props.message
				sheet.then((mod: any) => {
					if (!active || patched.has(mod)) return
					patched.add(mod)
					// A memo component keeps its render function on `type`
					const plain = typeof mod.default === 'function'
					cleanup(
						after(
							plain ? mod : mod.default,
							plain ? 'default' : 'type',
							(tree: any) => {
								if (message && (hasMedia(message) || hidden.has(message.id)))
									addRow(tree, message)
								return tree
							},
						),
					)
				})
				return args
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
