/* Typing Speed Test Logic */
(function() {
	"use strict";

	/** DOM Elements */
	const elements = {
		quote: document.getElementById("quote"),
		input: document.getElementById("input"),
		startBtn: document.getElementById("startBtn"),
		resetBtn: document.getElementById("resetBtn"),
		textSet: document.getElementById("textSet"),
		duration: document.getElementById("duration"),
		time: document.getElementById("time"),
		wpm: document.getElementById("wpm"),
		cpm: document.getElementById("cpm"),
		accuracy: document.getElementById("accuracy"),
		errors: document.getElementById("errors"),
		rating: document.getElementById("rating"),
		progressBar: document.getElementById("progressBar"),
		wordsOnly: document.getElementById("wordsOnly"),
		historyList: document.getElementById("historyList"),
		clearHistory: document.getElementById("clearHistory")
	};

	/** State */
	let targetText = "";
	let startedAtMs = null;
	let remainingSeconds = 60;
	let timerIntervalId = null;
	let totalTypedChars = 0;
	let incorrectChars = 0;
	let lastInputLength = 0;

	/** Data Sets */
	const data = {
		random: [
			"Success is not final; failure is not fatal: It is the courage to continue that counts.",
			"The only limit to our realization of tomorrow is our doubts of today.",
			"In the middle of difficulty lies opportunity.",
			"Do not wait to strike till the iron is hot; but make it hot by striking.",
			"The future belongs to those who believe in the beauty of their dreams."
		],
		pangram: [
			"The quick brown fox jumps over the lazy dog.",
			"Pack my box with five dozen liquor jugs.",
			"Sphinx of black quartz, judge my vow.",
			"How vexingly quick daft zebras jump!",
			"Crazy Fredrick bought many very exquisite opal jewelry."
		],
		code: [
			"const add = (a, b) => a + b;",
			"for (let i = 0; i < 10; i++) { console.log(i); }",
			"function debounce(fn, ms) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }; }",
			"if (!Array.isArray(list)) throw new TypeError('Expected array');",
			"class Queue { constructor() { this.items = []; } enqueue(x) { this.items.push(x); } dequeue() { return this.items.shift(); } }"
		]
	};

	/** Utility */
	function getRandomItem(list) { return list[Math.floor(Math.random() * list.length)]; }

	function setDuration(seconds) {
		remainingSeconds = seconds;
		elements.time.textContent = String(remainingSeconds);
	}

	function chooseTargetText() {
		const mode = elements.textSet.value;
		if (elements.wordsOnly.checked) {
			return generateWordsOnlyText(30);
		}
		if (mode === "pangram") return getRandomItem(data.pangram);
		if (mode === "code") return getRandomItem(data.code);
		return getRandomItem(data.random);
	}

	function generateWordsOnlyText(wordCount) {
		const words = [
			"time","world","year","people","day","man","thing","woman","life","child",
			"student","group","country","problem","hand","place","case","week","company","system",
			"number","night","point","home","water","room","mother","area","money","story",
			"fact","month","lot","right","study","book","eye","job","word","business",
			"issue","side","kind","head","house","service","friend","father","power","hour"
		];
		const parts = [];
		for (let i = 0; i < wordCount; i++) parts.push(getRandomItem(words));
		return parts.join(" ");
	}

	function renderQuote() {
		elements.quote.innerHTML = "";
		const frag = document.createDocumentFragment();
		for (let i = 0; i < targetText.length; i++) {
			const span = document.createElement("span");
			span.textContent = targetText[i];
			span.dataset.index = String(i);
			frag.appendChild(span);
		}
		elements.quote.appendChild(frag);
	}

	function updateHighlights(userInput) {
		const spans = elements.quote.children;
		let localErrors = 0;
		for (let i = 0; i < spans.length; i++) {
			const expectedChar = targetText[i] || "";
			const typedChar = userInput[i] || null;
			const span = spans[i];
			span.classList.remove("correct", "incorrect", "current");
			if (typedChar === null) {
				continue;
			}
			if (typedChar === expectedChar) {
				span.classList.add("correct");
			} else {
				span.classList.add("incorrect");
				localErrors++;
			}
		}
		const cursorIndex = Math.min(userInput.length, spans.length - 1);
		if (spans[cursorIndex]) spans[cursorIndex].classList.add("current");
		return localErrors;
	}

	function computeWpm(totalChars, elapsedSeconds) {
		if (elapsedSeconds <= 0) return 0;
		const words = totalChars / 5;
		return Math.round((words / elapsedSeconds) * 60);
	}

	function computeCpm(totalChars, elapsedSeconds) {
		if (elapsedSeconds <= 0) return 0;
		return Math.round(totalChars / elapsedSeconds * 60);
	}

	function computeAccuracy(totalChars, wrongChars) {
		if (totalChars === 0) return 100;
		const correct = Math.max(0, totalChars - wrongChars);
		return Math.max(0, Math.min(100, Math.round((correct / totalChars) * 100)));
	}

	function ratePerformance(wpm, accuracy) {
		if (wpm >= 80 && accuracy >= 98) return { label: "Excellent", pct: 100 };
		if (wpm >= 60 && accuracy >= 96) return { label: "Great", pct: 85 };
		if (wpm >= 40 && accuracy >= 94) return { label: "Good", pct: 70 };
		if (wpm >= 30 && accuracy >= 90) return { label: "Average", pct: 50 };
		return { label: "Keep practicing", pct: 30 };
	}

	function resetState() {
		startedAtMs = null;
		totalTypedChars = 0;
		incorrectChars = 0;
		lastInputLength = 0;
		clearInterval(timerIntervalId);
		timerIntervalId = null;
		setDuration(Number(elements.duration.value));
		elements.input.value = "";
		elements.input.setAttribute("disabled", "true");
		elements.startBtn.removeAttribute("disabled");
		elements.resetBtn.setAttribute("disabled", "true");
		elements.wpm.textContent = "0";
		elements.cpm.textContent = "0";
		elements.errors.textContent = "0";
		elements.accuracy.textContent = "100%";
		elements.rating.textContent = "Press Start to begin";
		elements.progressBar.style.width = "0%";
		targetText = chooseTargetText();
		renderQuote();
	}

	function tick() {
		if (remainingSeconds <= 0) {
			finish();
			return;
		}
		remainingSeconds -= 1;
		elements.time.textContent = String(remainingSeconds);
		const elapsed = (Number(elements.duration.value) - remainingSeconds);
		const wpm = computeWpm(totalTypedChars, elapsed);
		const cpm = computeCpm(totalTypedChars, elapsed);
		const acc = computeAccuracy(totalTypedChars, incorrectChars);
		const { label, pct } = ratePerformance(wpm, acc);
		elements.wpm.textContent = String(wpm);
		elements.cpm.textContent = String(cpm);
		elements.accuracy.textContent = `${acc}%`;
		elements.rating.textContent = `${label} • ${wpm} WPM • ${acc}%`;
		elements.progressBar.style.width = `${pct}%`;
	}

	function startTimerIfNeeded() {
		if (startedAtMs !== null) return;
		startedAtMs = Date.now();
		timerIntervalId = setInterval(tick, 1000);
	}

	function finish() {
		clearInterval(timerIntervalId);
		timerIntervalId = null;
		elements.input.setAttribute("disabled", "true");
		elements.startBtn.removeAttribute("disabled");
		elements.resetBtn.removeAttribute("disabled");
		persistResult();
		renderHistory();
	}

	function persistResult() {
		const elapsedSeconds = startedAtMs ? Math.max(1, Math.floor((Date.now() - startedAtMs) / 1000)) : Number(elements.duration.value);
		const wpm = computeWpm(totalTypedChars, elapsedSeconds);
		const cpm = computeCpm(totalTypedChars, elapsedSeconds);
		const acc = computeAccuracy(totalTypedChars, incorrectChars);
		const record = {
			wpm,
			cpm,
			accuracy: acc,
			errors: incorrectChars,
			duration: Number(elements.duration.value),
			date: new Date().toISOString(),
			mode: elements.wordsOnly.checked ? "words" : elements.textSet.value
		};
		try {
			const key = "typing_history_v1";
			const existing = JSON.parse(localStorage.getItem(key) || "[]");
			existing.unshift(record);
			const trimmed = existing.slice(0, 20);
			localStorage.setItem(key, JSON.stringify(trimmed));
		} catch (e) {
			// ignore persistence errors
		}
	}

	function loadHistory() {
		try {
			const key = "typing_history_v1";
			return JSON.parse(localStorage.getItem(key) || "[]");
		} catch (e) {
			return [];
		}
	}

	function clearHistory() {
		try { localStorage.removeItem("typing_history_v1"); } catch (e) {}
		renderHistory();
	}

	function renderHistory() {
		const list = loadHistory();
		elements.historyList.innerHTML = "";
		if (!list.length) {
			const empty = document.createElement("li");
			empty.className = "history-item";
			empty.textContent = "No history yet";
			elements.historyList.appendChild(empty);
			return;
		}
		for (const rec of list) {
			const li = document.createElement("li");
			li.className = "history-item";
			const left = document.createElement("div");
			left.textContent = `${rec.wpm} WPM • ${rec.accuracy}% • ${rec.duration}s`;
			const right = document.createElement("div");
			right.className = "history-meta";
			right.textContent = `${new Date(rec.date).toLocaleString()} • ${rec.mode}`;
			li.appendChild(left);
			li.appendChild(right);
			elements.historyList.appendChild(li);
		}
	}

	/** Event Handlers */
	elements.startBtn.addEventListener("click", () => {
		resetState();
		elements.input.removeAttribute("disabled");
		elements.input.focus();
		elements.startBtn.setAttribute("disabled", "true");
		elements.resetBtn.removeAttribute("disabled");
	});

	elements.resetBtn.addEventListener("click", () => {
		resetState();
	});

	elements.duration.addEventListener("change", () => {
		setDuration(Number(elements.duration.value));
	});

	elements.textSet.addEventListener("change", () => {
		targetText = chooseTargetText();
		renderQuote();
		const localErrors = updateHighlights(elements.input.value);
		elements.errors.textContent = String(localErrors);
	});

	elements.wordsOnly.addEventListener("change", () => {
		targetText = chooseTargetText();
		renderQuote();
		const localErrors = updateHighlights(elements.input.value);
		elements.errors.textContent = String(localErrors);
	});

	elements.input.addEventListener("input", (e) => {
		startTimerIfNeeded();
		const value = e.target.value;
		const isBackspace = value.length < lastInputLength;
		lastInputLength = value.length;

		const localErrors = updateHighlights(value);
		elements.errors.textContent = String(localErrors);

		if (!isBackspace) {
			totalTypedChars += 1;
		}
		incorrectChars = localErrors;

		const elapsedSeconds = startedAtMs ? Math.max(1, Math.floor((Date.now() - startedAtMs) / 1000)) : 0;
		const wpm = computeWpm(totalTypedChars, elapsedSeconds);
		const cpm = computeCpm(totalTypedChars, elapsedSeconds);
		const acc = computeAccuracy(totalTypedChars, incorrectChars);
		const { label, pct } = ratePerformance(wpm, acc);
		elements.wpm.textContent = String(wpm);
		elements.cpm.textContent = String(cpm);
		elements.accuracy.textContent = `${acc}%`;
		elements.rating.textContent = `${label} • ${wpm} WPM • ${acc}%`;
		elements.progressBar.style.width = `${pct}%`;

		if (value.length >= targetText.length && remainingSeconds > 0) {
			finish();
		}
	});

	// Initialize
	resetState();
	renderHistory();
	elements.clearHistory.addEventListener("click", clearHistory);
})();
