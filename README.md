# 🎮 Wordle Plus (Wordle Deluxe)

A feature-rich, high-performance, and visually stunning frontend word puzzle application built with **Vanilla JavaScript (ES6 Modules)**, **CSS3**, and **HTML5**. This project is fully serverless, responsive, and features native sound synthesis via the **Web Audio API**.

👉 **Live Demo:** [Play Wordle Plus Live](https://amogh-agarwal.github.io/wordle-plus/)

---

## 🌟 Key Features

* **Two Focused Game Modes:**
  * **Classic Mode:** The traditional Wordle puzzle experience. Guess the word in 6 attempts with persistent streaks tracked locally.
  * **Time Attack Mode:** Arcade-style survival game. Starts at 180 seconds; solving a word adds a `+15s` time bonus and loads the next word immediately. Failing a word or running out of time ends the run.
* **Variable Word Lengths:** Choose between **4, 5, or 6-letter words**. The grid dynamically scales and maintains a perfect square aspect ratio on all viewports.
* **Native Sound Synthesis (Web Audio API):** Generates retro synthesizer sound effects in real-time directly from wave coordinates (clicks on typing, sliding pitches on flips, C-major arpeggio on win, descending glide on loss). No heavy audio assets to load!
* **Persistent Analytics (`localStorage`):** Tracks your games played, win rate percentage, current/max win streaks, and guess distribution charts. Persists data locally so stats are never lost.
* **Premium Design & Micro-interactions:** Glassmorphic modal cards, curated HSL color schemes supporting Dark and Light themes, 3D flip card animations, and CSS confetti particle explosions on a win.

---

## 📂 Project Structure

The project follows a clean, modular directory structure demonstrating separation of concerns:

```
wordle-plus/
│
├── index.html          # Semantic HTML5 layout, inline SVG icons, and SEO tags
├── style.css           # Custom HSL variables, adaptive CSS grids, and 3D flip keyframes
│
└── js/
    ├── app.js          # App orchestrator (event listeners & time attack loops)
    ├── state.js        # State engine, localStorage loading, and scoring analytics
    ├── ui.js           # DOM renderer, animations controller, and Web Audio synthesizer
    └── words.js        # Word database & vocabulary filters (4, 5, and 6 letters)
```

---

## 🛠️ Tech Stack & Concepts Demonstrated

* **HTML5 & CSS3:** Semantic markup, responsive design (desktop to mobile viewports), CSS custom variables (themes), and hardware-accelerated 3D transforms.
* **Modern JavaScript:** ES6 modules (`import`/`export`), asynchronous state scheduling, and event handling.
* **Web Audio API:** Real-time audio waveform synthesis (OscillatorNodes, GainNodes) for custom media soundscapes.
* **Client-Side Persistence:** LocalStorage serialization and JSON data parsing.
* **Phonetic Guess Validation:** Smart fallback algorithms analyzing vowel-consonant distribution and letter patterns to validate rare words not in the dictionary.

---

## 🚀 Running Locally

To run the project on your machine:

1. Clone or download the repository files.
2. Serve the directory using any local web server. For example, using Python:
   ```bash
   python -m http.server 8080
   ```
   Or using Node.js:
   ```bash
   npx http-server -p 8080
   ```
3. Open your browser and navigate to `http://localhost:8080`.

---

## 🔗 Deployment

This application runs 100% on the client-side. To deploy it to GitHub Pages:

1. Push this project folder to your public GitHub repository.
2. In your repository settings, navigate to **Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** and set the branch to `main` (folder `/root`), then click **Save**.
4. Your live link will be live at `https://<your-username>.github.io/wordle-plus/`.

---

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).
