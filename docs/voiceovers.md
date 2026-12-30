# Change Buddy’s voice

For playback, the repository includes the WAV files and [timing manifest](../deployment-assets/guide/manifest.json). To regenerate them, work locally from the repository root.

1. Run `npm ci` and `npm run build` to initialize the local folders. Create a Python virtual environment, activate it and run `python -m pip install kokoro-onnx numpy onnxruntime soundfile`.
2. Obtain the [Kokoro ONNX v1.0 model and voices](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) under their applicable terms. Place `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` together in a local folder outside Git.
3. Edit [dialogue](../review/dialogue.json) without renaming slot IDs. [Guide settings](../scripts/guide.json) link skills to slots and contain the employer lines and document cue. Join the three bio sentences and handoff with single spaces to produce the exact text of `N57152af1b425`.
4. In [the renderer](../scripts/render-guide.py), set the voice bank key (currently `af_heart`), speed (1.05) and pronunciation overrides in `names`. For a change in voice, speed or pronunciation, move the existing `private/guide` folder to a backup first. The renderer caches by text alone.
5. Replace the example model directory below with your own. The renderer writes mono 24 kHz WAVs and millisecond offsets for every word. To render only one changed line, append its slot ID to the Python command.

```sh
python scripts/render-guide.py "/path/to/models"
npm run stage:voice
npm run build:deploy
npm run preview:ashar
```

6. In a second terminal, run `npm run test:guide` with Google Chrome installed. Listen to the intro, project reactions and résumé handoff. Verify mute on mobile.
7. Review and commit the changed scripts, dialogue and `deployment-assets/guide/` files together. Remove obsolete WAVs from the deployment folder after confirming their filenames are absent from the new manifest. The staging command copies files, leaving Git staging to you. Keep the model and local cache private.

For studio recordings, replace each WAV referenced by the manifest with mono PCM 16-bit audio at 24 kHz. Update `ms` and `words` for that exact line. Start at zero and use one increasing offset per word, each below the duration. Skip generation and staging for manual replacements.
