HOW TO REPLACE A SOUND
======================

IN THE PROJECT (with the src and tools folders)

    node tools/add-sound.mjs new.wav combat/punch_new_1 --title "..." --creator "..." --source https://... --license "CC0 1.0"

    cuts, measures and registers the recording. Use its name in src/film/92_cues.js, then run: node tools/build.mjs


IN A FINISHED FOLDER (page and assets only)

1. Put your recording in the same folder with the same file name, for example impacts/boom_cinematic_1.wav.
   WAV or MP3, any length. The page measures its length and loudness when it loads and keeps the timing.
   A sharp sound should start close to the beginning of the file, as the old one does.

2. Opening the page from a web server or as an online artifact: done.

3. Opening the page with a double click: browsers do not let a page read files next to it, so the same sounds
   also exist as script packs in the pack folder. Rebuild them after a change (needs Node.js):

       node assets/audio/pack/build-packs.mjs


Keep LICENSES.txt up to date when you add recordings.
