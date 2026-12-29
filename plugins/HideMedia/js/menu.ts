import * as React from 'react'

/**
 * Puts a group above the first button group of the message menu.
 *
 * The groups are often not in the sheet's own render result but inside a component it returns,
 * so when none is found, the function components in the tree are wrapped and searched as they
 * render.
 */
export interface MenuPatch {
	isGroup(element: any): boolean
	/** The element to put first. Called only once a group was found. */
	build(): any
	/** No group turned up anywhere in the menu. */
	miss?(): void
}

const MaxDepth = 8
// Long enough for the components inside the sheet to have rendered
const MissDelay = 500

export function createMenuInserter(patch: () => MenuPatch | undefined) {
	// Cached, so React sees the same component type on every render and keeps its state
	const wrappers = new WeakMap<object, any>()

	// The one component that gets the row, so siblings with groups do not each add it
	const Root = {}
	let owner: object | null = null
	// Whether the row has ever been placed, after which a miss is not reported
	let placed = false
	let missTimer: ReturnType<typeof setTimeout> | undefined

	function insert(tree: any, current: MenuPatch): { tree: any; done: boolean } {
		let done = false
		const visit = (node: any): any => {
			if (done || !node) return node
			if (Array.isArray(node)) {
				const at = node.findIndex(child => child && current.isGroup(child))
				if (at !== -1) {
					done = true
					return [...node.slice(0, at), current.build(), ...node.slice(at)]
				}
				const next = node.map(visit)
				return next.some((child, i) => child !== node[i]) ? next : node
			}
			if (current.isGroup(node)) {
				done = true
				return [current.build(), node]
			}
			const children = node.props?.children
			if (!children || typeof children === 'function') return node
			const next = visit(children)
			return next === children
				? node
				: { ...node, props: { ...node.props, children: next } }
		}
		const result = visit(tree)
		return { tree: result, done }
	}

	function wrapType(type: any, depth: number): any {
		const memo = typeof type === 'object' && typeof type?.type === 'function'
		if (
			!memo &&
			(typeof type !== 'function' || type.prototype?.isReactComponent)
		)
			return type

		let wrapper = wrappers.get(type)
		if (!wrapper) {
			const render = memo ? type.type : type
			const wrapped = function HideMediaMenu(this: unknown, ...args: any[]) {
				const self = React.useRef({}).current
				// Gives the row up if this component goes away
				React.useEffect(
					() => () => {
						if (owner === self) owner = null
					},
					[],
				)
				return process(render.apply(this, args), depth, self)
			}
			wrapper = memo ? { ...type, type: wrapped } : wrapped
			wrappers.set(type, wrapper)
			wrappers.set(wrapper, wrapper)
		}
		return wrapper
	}

	/** Wraps the outermost function components of a tree that had no group in it. */
	function descend(node: any, depth: number): any {
		if (!node) return node
		if (Array.isArray(node)) return node.map(child => descend(child, depth))
		if (!node.props) return node

		const type = wrapType(node.type, depth + 1)
		if (type !== node.type) return { ...node, type }
		const { children } = node.props
		if (!children || typeof children === 'function') return node
		return {
			...node,
			props: { ...node.props, children: descend(children, depth) },
		}
	}

	function process(tree: any, depth: number, self: object): any {
		const current = patch()
		if (!current) return tree

		const result = insert(tree, current)
		if (result.done) {
			if (owner !== null && owner !== self) return tree
			owner = self
			placed = true
			return result.tree
		}
		return depth < MaxDepth ? descend(tree, depth) : tree
	}

	return (tree: any) => {
		// A new render of the sheet starts the search over
		owner = null
		clearTimeout(missTimer)
		const current = patch()
		const next = process(tree, 0, Root)
		if (current && !placed)
			missTimer = setTimeout(() => {
				if (!placed) current.miss?.()
			}, MissDelay)
		return next
	}
}
