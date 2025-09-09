# Typing Speed Test

A lightweight web app to measure typing speed (WPM), accuracy, and overall performance.

## Features
- Random quotes, pangrams, and code-like text
- 30s/60s/120s durations
- Live WPM, accuracy, errors
- Performance rating and progress bar
- Keyboard-first: timer starts on first keystroke

## Usage
Open `index.html` in a modern browser (Chrome, Edge, Firefox, Safari).

## How it works
- WPM is computed as `(characters / 5) / minutes`
- Accuracy is `correct / total * 100` with live feedback per character
- Backspace reduces the current input length but does not decrement total typed characters (reflecting actual keystrokes)

## Development
No build step required. Edit `styles.css` and `script.js` as needed.
