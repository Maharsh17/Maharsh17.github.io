/* The theme track, continued across pages.
 *
 * nav.js normally keeps the <audio> element alive across a link, so nothing
 * here runs on that path. This is the fallback for the loads that are real:
 * a typed URL, a shared link, a refresh, or nav.js giving up on a fetch. Two
 * values in localStorage carry it: whether it is on, and how far in it got.
 *
 * Controls stay available on every page. The flag is written from the click
 * handler rather than from the audio element's own play/pause events: those
 * also fire when a document is torn down, and clearing the flag there would
 * stop the music at the first link the visitor clicked.
 *
 * Nothing here starts the track on a first visit. The stored flag only ever
 * becomes "1" inside a real click on the player.
 */
(function () {
	var KEY_ON = "gtasa.theme.on";
	var KEY_AT = "gtasa.theme.at";

	var audio = document.getElementById("theme");
	if (!audio) return;

	function read(k) {
		try { return localStorage.getItem(k); } catch (e) { return null; }
	}

	function store(k, v) {
		try { localStorage.setItem(k, v); } catch (e) { /* private mode */ }
	}

	// The persistent shell keeps these controls alive across navigation.
	var root = document.getElementById("player");
	var playBtn = root && root.querySelector(".site-player-play");
	var bar = root && root.querySelector(".site-player-bar");
	var label = root && root.querySelector(".site-player-label");
	// Upgrade the persistent control once, including when arriving from another page.
	if (playBtn && label && !playBtn.querySelector('.site-player-copy')) {
		var copy = document.createElement('span');
		copy.className = 'site-player-copy';
		var track = document.createElement('span');
		track.className = 'site-player-track';
		track.textContent = 'San Andreas';
		copy.append(track, label);
		var existingGlyph = playBtn.querySelector('.site-player-glyph');
		playBtn.append(copy);
		if (existingGlyph) playBtn.append(existingGlyph);
		var progress = document.createElement('span');
		progress.className = 'site-player-progress';
		progress.setAttribute('aria-hidden', 'true');
		progress.append(document.createElement('span'));
		playBtn.append(progress);
	}

	function paint() {
		if (!root || !playBtn) return;
		var playing = !audio.paused && !audio.ended;
		var glyph = root.querySelector(".site-player-glyph");
		if (glyph) glyph.innerHTML = playing
			? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>'
			: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 12 8-12 8z"/></svg>';
		playBtn.setAttribute("aria-label", playing ? "Pause theme" : "Play theme");
		playBtn.setAttribute("aria-pressed", String(playing));
		playBtn.title = playing ? "Pause theme" : "Play theme";
		if (label) label.textContent = playing ? "Pause theme" : "Play theme";
		root.classList.toggle("is-playing", playing);
	}

	function whenReady(fn) {
		// readyState 1 is HAVE_METADATA: duration is known, so currentTime can
		// be set. Seeking before that throws.
		if (audio.readyState >= 1) fn();
		else audio.addEventListener("loadedmetadata", fn, { once: true });
	}

	whenReady(function () {
		if (bar) bar.disabled = !isFinite(audio.duration) || !audio.duration;
		var at = parseFloat(read(KEY_AT));
		if (isFinite(at) && at > 0 && at < audio.duration) audio.currentTime = at;

		if (read(KEY_ON) !== "1") return;

		// Not the autoplay that was turned down: the visitor pressed play on
		// the main menu and this is the same track carrying across a link.
		// Browsers judge that per document and can still refuse, so a refusal
		// clears the flag rather than leaving the main menu claiming to play
		// something silent.
		audio.play().catch(function () {
			store(KEY_ON, "0");
			paint();
		});
	});

	// Remember the position about once a second, and once more on the way out,
	// so the next page picks up where this one stopped.
	var lastSaved = 0;
	audio.addEventListener("timeupdate", function () {
		var d = audio.duration;
		if (bar && isFinite(d) && d) {
			root.style.setProperty('--play-progress', String(audio.currentTime / d));
			bar.value = ((audio.currentTime / d) * 100).toFixed(2);
			bar.setAttribute("aria-valuetext", Math.floor(audio.currentTime) + " of " + Math.floor(d) + " seconds");
		}
		if (Math.abs(audio.currentTime - lastSaved) >= 1) {
			lastSaved = audio.currentTime;
			store(KEY_AT, String(audio.currentTime));
		}
	});

	window.addEventListener("pagehide", function () {
		store(KEY_AT, String(audio.currentTime));
	});

	audio.addEventListener("play", paint);
	audio.addEventListener("pause", paint);
	audio.addEventListener("ended", paint);

	if (!root || !playBtn || !bar) {
		paint();
		return;
	}

	playBtn.addEventListener("click", function () {
		if (audio.paused) {
			store(KEY_ON, "1");
			// Only ever reached from a real click, so autoplay policy is met.
			audio.play().catch(function () { store(KEY_ON, "0"); paint(); });
		} else {
			store(KEY_ON, "0");
			audio.pause();
		}
		paint();
	});

	// Native range input supports pointer, touch, and keyboard seeking.
	bar.addEventListener("input", function () {
		var d = audio.duration;
		if (!isFinite(d) || !d) return;
		audio.currentTime = (Number(bar.value) / 100) * d;
		store(KEY_AT, String(audio.currentTime));
	});
	audio.addEventListener("error", function () {
		playBtn.disabled = true;
		bar.disabled = true;
		playBtn.setAttribute("aria-label", "Theme audio unavailable");
		if (label) label.textContent = "Audio unavailable";
	});

	paint();
})();
