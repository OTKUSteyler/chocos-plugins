import { getNativeModule } from '@valenced/modules/native'
import { Alert } from 'react-native'
import { showToast } from '../../../shared/toast'

interface DocumentPicker {
	pick(options: object): Promise<{ uri: string; name?: string | null; type?: string | null }[]>
}

/** Lets the user pick an audio file, uploads it to catbox.moe and returns the link. */
export async function pickSound(): Promise<string | undefined> {
	try {
		// The image picker can't select audio, so this uses the native module behind the file picker.
		const picker = getNativeModule<DocumentPicker>('RNDocumentPicker')!
		const [file] = await picker.pick({ type: ['audio/*'], mode: 'import', allowMultiSelection: false })
		if (!file?.uri) return

		showToast('Uploading...', 'LoginSoundToast')
		// catbox sometimes answers with an empty reply (HTTP 200, no link), so try a few times before giving up.
		let text = ''
		for (let attempt = 0; attempt < 3 && !/^https?:\/\//.test(text); attempt++) {
			if (attempt) await new Promise(done => setTimeout(done, 1500))
			const form = new FormData()
			form.append('reqtype', 'fileupload')
			form.append('fileToUpload', { uri: file.uri, name: file.name ?? 'sound.mp3', type: file.type ?? 'audio/mpeg' } as any)
			const response = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form })
			text = (await response.text()).trim()
		}
		if (!/^https?:\/\//.test(text)) throw new Error(text || 'catbox.moe sent an empty reply three times. Try again in a minute.')
		return text
	} catch (e: any) {
		// Closing the picker rejects: the first code is the old library's, the second the new one's.
		if (e?.code === 'DOCUMENT_PICKER_CANCELED' || e?.code === 'OPERATION_CANCELED') return
		Alert.alert('Upload failed', String(e?.message ?? e))
	}
}
