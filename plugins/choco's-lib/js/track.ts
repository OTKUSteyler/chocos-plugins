import { getNativeModule } from '@valenced/modules/native'
import { useEffect } from 'react'

interface SoundManager {
	prepare(
		url: string,
		category: string,
		id: number,
		callback: (error: unknown, sound?: { duration: number }) => void,
	): void
	play(id: number): Promise<unknown> | unknown
	stop(id: number): void
}

// Not the one LoginSound uses, so neither stops the other
const SOUND_ID = 6971

/** Plays `url` on repeat for as long as the component is on screen. */
export function useSettingsTrack(url: string) {
	useEffect(() => {
		const manager = getNativeModule<SoundManager>('DCDSoundManager')
		if (!url || !manager) return

		let closed = false
		let timer: ReturnType<typeof setTimeout> | undefined

		manager.prepare(url, 'music', SOUND_ID, (_error, sound) => {
			// The page can close while the track is still loading
			if (closed || !sound) return
			// Not awaiting `play`, as it may only settle once the track has ended
			const start = () => {
				manager.play(SOUND_ID)
				timer = setTimeout(() => {
					manager.stop(SOUND_ID)
					start()
				}, sound.duration)
			}
			start()
		})

		return () => {
			closed = true
			clearTimeout(timer)
			manager.stop(SOUND_ID)
		}
	}, [url])
}
