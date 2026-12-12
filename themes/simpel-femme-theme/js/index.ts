/**
 * Simple Femme theme
 * Made with the Valenced theme studio. Goes in the plugin template's `themes/` folder next to manifest.json.
 * Every base is themed.
 */

/// <reference types="@valenced/themes-api" />

import type { ThemeColors } from '@valenced/themes-api/types'

// @studio-appearance {"background":{"path":"assets/background.jpg","opacity":1,"blur":1,"dimming":0.7}}


const colors: ThemeColors = {
	semantic: {
		dark: {
			BACKGROUND_BASE_LOWER: '#3d0e3f', // colours the fades behind the server profile bar and...
			BACKGROUND_BASE_LOWEST: '#3b084a6b', // colours the outer app canvas behind the server rail and...
			BACKGROUND_FEEDBACK_NOTIFICATION: '#dc4247', // fills direct-mention count pills and the notification...
			BACKGROUND_SURFACE_HIGH: '#3b084a', // fills raised cards and the ring around the unread Pinned...
			CHANNEL_BACKGROUND_DEFAULT: '#26011d', // colours the message-list background
			CONTROL_PRIMARY_BACKGROUND_DEFAULT: '#3b084a', // colours the fill of primary buttons
			ICON_FEEDBACK_CRITICAL: '#ad5388', // colours the feedback icon of a critical toast
			ICON_VOICE_CONNECTED: '#ad5388', // listening icon at the top right of activity cards
			MOBILE_ACTIONSHEET_BACKGROUND: '#2a043c', // colours the Settings hub, Password page header, channel...
			MOBILE_ACTIONSHEET_GRADIENT_BACKGROUND_DEFAULT: '#1e0125', // colours the native message action sheet background
			MOBILE_CHATINPUT_BACKGROUND_DEFAULT: '#180622', // colours the message-composer surface
			MOBILE_FLOATINGBAR_BACKGROUND_NAMEPLATE: '#2c0937', // colours the profile bar backing when a nameplate is active
			MOBILE_KEYBOARD_GAP_BACKGROUND: '#3c0c35', // colours the channel bottom inset behind the keyboard area
			PANEL_BG: '#3b084a', // colours the server channel-list panel
			STANDALONE_CHANNEL_CONTENT_BACKGROUND: '#26011d', // colours the channel header and status-bar backdrop
			TAB_BAR_BACKGROUND: '#430341',
			USER_PROFILE_GRADIENT_BACKGROUND: '#3b084a', // your profile (the You page) background when you have no...
			WHITE: '#ad5388', // colours selected server initials and the digits on...
		},
		darker: {
			BACKGROUND_BASE_LOWER: '#3d0e3f', // colours the fades behind the server profile bar and...
			BACKGROUND_BASE_LOWEST: '#3b084a', // colours the outer app canvas behind the server rail and...
			BACKGROUND_FEEDBACK_NOTIFICATION: '#dc4247', // fills direct-mention count pills and the notification...
			BACKGROUND_SURFACE_HIGH: '#3b084a', // fills raised cards and the ring around the unread Pinned...
			BORDER_MUTED: '#9f979d0a', // outlines the floating profile bar
			CHANNEL_BACKGROUND_DEFAULT: '#26011d', // colours the message-list background
			CONTROL_PRIMARY_BACKGROUND_DEFAULT: '#3b084a', // colours the fill of primary buttons
			CONTROL_SECONDARY_TEXT_DEFAULT: '#e380d4', // colours the label text of secondary and tertiary buttons
			ICON_FEEDBACK_CRITICAL: '#ad5388', // colours the feedback icon of a critical toast
			ICON_VOICE_CONNECTED: '#ad5388', // listening icon at the top right of activity cards
			MOBILE_ACTIONSHEET_BACKGROUND: '#2a043c', // colours the Settings hub, Password page header, channel...
			MOBILE_ACTIONSHEET_GRADIENT_BACKGROUND_DEFAULT: '#220327', // colours the native message action sheet background
			MOBILE_CHATINPUT_BACKGROUND_DEFAULT: '#180622', // colours the message-composer surface
			MOBILE_FLOATINGBAR_BACKGROUND_NAMEPLATE: '#2c0937', // colours the profile bar backing when a nameplate is active
			MOBILE_KEYBOARD_GAP_BACKGROUND: '#3c0c35', // colours the channel bottom inset behind the keyboard area
			PANEL_BG: '#3b084a', // colours the server channel-list panel
			STANDALONE_CHANNEL_CONTENT_BACKGROUND: '#26011d', // colours the channel header and status-bar backdrop
			TAB_BAR_BACKGROUND: '#590553',
			USER_PROFILE_ABOUT_ME_HEADING_TEXT: '#ffffff', // section headings on profiles, like "Bio"
			USER_PROFILE_GRADIENT_BACKGROUND: '#3b084a', // your profile (the You page) background when you have no...
			WHITE: '#ad5388', // colours selected server initials and the digits on...
		},
		light: {
			BACKGROUND_BASE_LOWER: '#3d0e3f', // colours the fades behind the server profile bar and...
			BACKGROUND_BASE_LOWEST: '#570f6c', // colours the outer app canvas behind the server rail and...
			BACKGROUND_SURFACE_HIGH: '#c20ff5', // fills raised cards and the ring around the unread Pinned...
			CHANNEL_BACKGROUND_DEFAULT: '#7a2a67', // colours the message-list background
			CONTROL_PRIMARY_BACKGROUND_DEFAULT: '#c458f2', // colours the fill of primary buttons
			ICON_FEEDBACK_CRITICAL: '#ad5388', // colours the feedback icon of a critical toast
			ICON_VOICE_CONNECTED: '#ad5388', // listening icon at the top right of activity cards
			MOBILE_ACTIONSHEET_BACKGROUND: '#ffffff', // colours the Settings hub, Password page header, channel...
			MOBILE_ACTIONSHEET_GRADIENT_BACKGROUND_DEFAULT: '#d18ce0', // colours the native message action sheet background
			MOBILE_CHATINPUT_BACKGROUND_DEFAULT: '#7a2a67', // colours the message-composer surface
			MOBILE_FLOATINGBAR_BACKGROUND_NAMEPLATE: '#b526e2', // colours the profile bar backing when a nameplate is active
			MOBILE_KEYBOARD_GAP_BACKGROUND: '#3c0c35', // colours the channel bottom inset behind the keyboard area
			PANEL_BG: '#390b46', // colours the server channel-list panel
			STANDALONE_CHANNEL_CONTENT_BACKGROUND: '#7d2568', // colours the channel header and status-bar backdrop
			TAB_BAR_BACKGROUND: '#e530ded3',
			TEXT_STRONG: '#000000', // colours primary Settings row labels
			USER_PROFILE_ABOUT_ME_HEADING_TEXT: '#420074', // section headings on profiles, like "Bio"
			USER_PROFILE_GRADIENT_BACKGROUND: '#a137bf', // your profile (the You page) background when you have no...
		},
		midnight: {
			BACKGROUND_BASE_LOWER: '#3d0e3f', // colours the fades behind the server profile bar and...
			BACKGROUND_BASE_LOWEST: '#3b084a', // colours the outer app canvas behind the server rail and...
			BACKGROUND_FEEDBACK_NOTIFICATION: '#dc4247', // fills direct-mention count pills and the notification...
			BACKGROUND_SURFACE_HIGH: '#3b084a', // fills raised cards and the ring around the unread Pinned...
			CHANNEL_BACKGROUND_DEFAULT: '#26011d', // colours the message-list background
			CONTROL_PRIMARY_BACKGROUND_DEFAULT: '#3b084a', // colours the fill of primary buttons
			ICON_FEEDBACK_CRITICAL: '#ad5388', // colours the feedback icon of a critical toast
			ICON_VOICE_CONNECTED: '#ad5388', // listening icon at the top right of activity cards
			MOBILE_ACTIONSHEET_BACKGROUND: '#2a043c', // colours the Settings hub, Password page header, channel...
			MOBILE_ACTIONSHEET_GRADIENT_BACKGROUND_DEFAULT: '#0b0231', // colours the native message action sheet background
			MOBILE_CHATINPUT_BACKGROUND_DEFAULT: '#180622', // colours the message-composer surface
			MOBILE_FLOATINGBAR_BACKGROUND_NAMEPLATE: '#2c0937', // colours the profile bar backing when a nameplate is active
			MOBILE_KEYBOARD_GAP_BACKGROUND: '#4f1046', // colours the channel bottom inset behind the keyboard area
			PANEL_BG: '#3b084a', // colours the server channel-list panel
			STANDALONE_CHANNEL_CONTENT_BACKGROUND: '#26011d', // colours the channel header and status-bar backdrop
			TAB_BAR_BACKGROUND: '#4d0043',
			USER_PROFILE_GRADIENT_BACKGROUND: '#3b084a', // your profile (the You page) background when you have no...
			WHITE: '#ad5388', // colours selected server initials and the digits on...
		},
	},
}

export default plugin({
	// Registering in preInit means a picked theme is ready before Discord draws anything
	preInit({ themes }) {
		themes.registerGroup('my-themes', {
			name: 'My Themes',
		})

		themes.registerTheme('my-themes', 'simpel-femme-theme', {
			name: 'Simple Femme-Theme',
			description: '',
			getColors: () => colors,
			background: {"path":"assets/Background.jpg","opacity":1,"blur":1,"dimming":0.7},
		})
	},
})
