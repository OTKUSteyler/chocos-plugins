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
// Opening and closing the page quicker than this never touches the player
const StartDelay = 500

// The track is prepared once and reused. Preparing again for every visit, with
// the last load still running, piles up native players under one id.
let loaded: { url: string; duration: Promise<number> } | undefined

function load(manager: SoundManager, url: string): Promise<number> {
	if (loaded?.url === url) return loaded.duration
	const duration = new Promise<number>((resolve, reject) => {
		manager.prepare(url, 'music', SOUND_ID, (error, sound) => {
			if (sound) return resolve(sound.duration)
			loaded = undefined // Tried again on the next visit
			reject(error)
		})
	})
	loaded = { url, duration }
	return duration
}

/** Plays `url` on repeat for as long as the component is on screen. */
export function useSettingsTrack(url: string) {
	useEffect(() => {
		const manager = getNativeModule<SoundManager>('DCDSoundManager')
		if (!url || !manager) return

		let closed = false
		let playing = false
		let timer: ReturnType<typeof setTimeout> | undefined

		const stop = () => {
			// Only what was started is stopped
			if (playing) manager.stop(SOUND_ID)
			playing = false
		}

		const play = (duration: number) => {
			playing = true
			manager.play(SOUND_ID)
			timer = setTimeout(() => {
				stop()
				play(duration)
			}, duration)
		}

		timer = setTimeout(() => {
			load(manager, url).then(
				duration => {
					if (!closed) play(duration)
				},
				error => console.log("choco's lib: could not load the song", error),
			)
		}, StartDelay)

		return () => {
			closed = true
			clearTimeout(timer)
			stop()
		}
	}, [url])
}
