import { SIZE, SIZE_STOPS, sizeLabel } from "../native"
import { FieldRow } from "./fieldGroup"
import { update } from "./state"
import { Design } from "@valenced/discord/design"
import * as React from "react"
import * as ReactNative from "react-native"

/**
 * A drag slider made only of React Native views. Discord's own Slider stopped honouring its range on
 * Discord 358.15 (the thumb sat at value/100 and drags came back as 0 to 100).
 */
export function Track({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
	const { View, PanResponder } = ReactNative
	const [width, setWidth] = React.useState(1)
	const live = React.useRef({ width, min, max, onChange })
	live.current = { width, min, max, onChange }
	const start = React.useRef(0)
	const set = (ratio: number) => {
		const p = live.current
		p.onChange(Math.round(p.min + Math.min(Math.max(ratio, 0), 1) * (p.max - p.min)))
	}
	const pan = React.useRef(
		PanResponder.create({
			onStartShouldSetPanResponder: () => true,
			onMoveShouldSetPanResponder: () => true,
			// The page scrolls vertically, so a drag that began on the slider stays with it.
			onPanResponderTerminationRequest: () => false,
			onPanResponderGrant: e => {
				start.current = Math.min(Math.max(e.nativeEvent.locationX / live.current.width, 0), 1)
				set(start.current)
			},
			onPanResponderMove: (_, g) => set(start.current + g.dx / live.current.width),
		}),
	).current
	const ratio = Math.min(Math.max((value - min) / (max - min), 0), 1)
	return (
		<View onLayout={e => setWidth(e.nativeEvent.layout.width || 1)} style={{ height: 32, justifyContent: "center" }} {...pan.panHandlers}>
			<View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: "#808080", opacity: 0.4 }} />
			<View pointerEvents="none" style={{ position: "absolute", height: 4, borderRadius: 2, width: `${ratio * 100}%`, backgroundColor: "#ff9a5c" }} />
			<View pointerEvents="none" style={{ position: "absolute", left: `${ratio * 100}%`, marginLeft: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: "#ffffff" }} />
		</View>
	)
}

/** Snaps to Small, Medium or Large when it's within [SIZE.snap] dp of one; anywhere else is fine. */
function snap(dp: number): number {
	const near = SIZE_STOPS.find(s => Math.abs(s.dp - dp) <= SIZE.snap)
	return near ? near.dp : Math.round(dp)
}

let pending: ReturnType<typeof setTimeout> | undefined

/**
 * The size slider. Moves freely, catching on the three stops (marked underneath). The pet only
 * resizes once the thumb rests for a moment, so it doesn't hop about while you drag.
 */
export function SizeSlider({ value }: { value: number }) {
	const { View } = ReactNative
	const { TableRowGroup, Text } = Design as any
	const [shown, setShown] = React.useState(value)
	React.useEffect(() => setShown(value), [value])
	const onChange = (raw: number) => {
		const dp = snap(raw)
		setShown(dp)
		if (pending) clearTimeout(pending)
		pending = setTimeout(() => update({ sizeDp: dp }), 250)
	}
	const span = SIZE.max - SIZE.min
	return (
		<TableRowGroup title="Size">
			{/* In a real row, so it sits on the row's surface under any theme (design doc §3.6). */}
			<FieldRow label={sizeLabel(shown)}>
				<Track value={shown} min={SIZE.min} max={SIZE.max} onChange={onChange} />
				<View style={{ height: 16 }}>
					{SIZE_STOPS.map(stop => (
						<Text
							key={stop.label}
							variant="body-xs/normal"
							color={stop.dp === shown ? "text-default" : "text-muted"}
							style={{ position: "absolute", left: `${((stop.dp - SIZE.min) / span) * 100}%`, transform: [{ translateX: -24 }], width: 48, textAlign: "center" }}
						>
							{stop.label}
						</Text>
					))}
				</View>
			</FieldRow>
		</TableRowGroup>
	)
}
