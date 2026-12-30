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

// Opening and closing the page quicker than this never touches the player
const StartDelay = 500

interface Track {
	id: number
	duration: Promise<number>
}

// Preparing an ID a second time crashes the app, and native players outlive the
// plugin. So the tracks are kept on `globalThis`, which survives an update or a
// re-enable, and an ID is never reused.
const cache = globalThis as { __chocoLibTracks?: Map<string, Track> }

function load(manager: SoundManager, url: string): Track {
	const tracks = (cache.__chocoLibTracks ??= new Map())
	const known = tracks.get(url)
	if (known) return known

	// Random, so it cannot match one an earlier JS session left behind
	const id = 100_000 + Math.floor(Math.random() * 900_000_000)
	const duration = new Promise<number>((resolve, reject) => {
		manager.prepare(url, 'music', id, (error, sound) => {
			if (sound) return resolve(sound.duration)
			tracks.delete(url) // Tried again on the next visit, under a new ID
			reject(error)
		})
	})
	const track = { id, duration }
	tracks.set(url, track)
	return track
}

/** Plays `url` on repeat for as long as the component is on screen. */
export function useSettingsTrack(url: string) {
	useEffect(() => {
		const manager = getNativeModule<SoundManager>('DCDSoundManager')
		if (!url || !manager) return

		let closed = false
		let playing: number | undefined
		let timer: ReturnType<typeof setTimeout> | undefined

		const stop = () => {
			// Only what was started is stopped
			if (playing !== undefined) manager.stop(playing)
			playing = undefined
		}

		const play = (id: number, duration: number) => {
			playing = id
			manager.play(id)
			timer = setTimeout(() => {
				stop()
				play(id, duration)
			}, duration)
		}

		timer = setTimeout(() => {
			const track = load(manager, url)
			track.duration.then(
				duration => {
					if (!closed) play(track.id, duration)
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
