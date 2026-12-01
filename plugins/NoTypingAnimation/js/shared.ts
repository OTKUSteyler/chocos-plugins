export interface Settings {
	/** Swap the Nitro custom typing indicator for the normal one, and leave normal typing visible. */
	disableNitroIndicatorOnly: boolean
}

export const DefaultSettings: Settings = {
	disableNitroIndicatorOnly: false,
}
