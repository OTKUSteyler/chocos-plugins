export interface Settings {
	/** Swap the Nitro custom typing indicator for the normal one. Off hides typing completely. */
	disableNitroIndicatorOnly: boolean
}

export const DefaultSettings: Settings = {
	disableNitroIndicatorOnly: false,
}
