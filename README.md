# AI Projects Portfolio

**An interactive showcase of fundamental AI algorithms and machine learning concepts.**

This portfolio demonstrates core artificial intelligence techniques through visual, interactive web applications. Each project implements algorithms from scratch in JavaScript, showing how AI systems search, learn, reason, and make decisions.

Perfect for understanding how AI works under the hood - from pathfinding algorithms that power GPS navigation to probabilistic models used in medical diagnosis.

---

## 🎨 Projects Overview

### 1. **Pathfinding Algorithms** (`search_visualization`)

Compare how BFS (Breadth-First Search) and UCS (Uniform Cost Search) explore a graph to find optimal routes. Watch the algorithms expand nodes in real-time on a map of Romania.

### 2. **Smart Navigation** (`grid_search`)

A\* search navigating through terrain with different costs. See how the algorithm balances actual distance traveled (g) with estimated distance remaining (h) using heuristics like Manhattan and Euclidean distance.

### 3. **Map Coloring Puzzle** (`csp_solver`)

Constraint Satisfaction Problem solver using backtracking. Color regions of Australia with 3 colors such that no adjacent regions share the same color. Watch the algorithm explore solutions and backtrack when stuck.

### 4. **Paradoxical Dice** (`dice_simulator`)

Monte Carlo simulation of non-transitive dice - a probability paradox where Red beats Green, Green beats Blue, but Blue beats Red! Run thousands of simulated rolls to verify the counter-intuitive win rates.

### 5. **Medical Diagnosis AI** (`bayesian_network`)

Bayesian Network for probabilistic reasoning. Compare three inference algorithms: exact enumeration, rejection sampling, and likelihood weighting. See how AI combines evidence with probability to make predictions.

### 6. **DNA Pattern Recognition** (`hmm_visualization`)

Hidden Markov Model learning to detect patterns in DNA sequences. Watch supervised learning (with labeled data) vs unsupervised learning (figuring it out alone) reconstruct transition and emission probability matrices.

---

## 📁 File Structure

Each project consists of **two files** that must be in the same directory:

---

### Project Files

| HTML File                   | JavaScript File           | Description                            |
| --------------------------- | ------------------------- | -------------------------------------- |
| `index.html`                | _(standalone)_            | Portfolio homepage                     |
| `search_visualization.html` | `search_visualization.js` | BFS vs UCS pathfinding                 |
| `grid_search.html`          | `grid_search.js`          | A\* search with terrain costs          |
| `csp_solver.html`           | `csp_solver.js`           | Constraint satisfaction / map coloring |
| `dice_simulator.html`       | `dice_simulator.js`       | Non-transitive dice paradox            |
| `bayesian_network.html`     | `bayesian_network.js`     | Probabilistic inference algorithms     |
| `hmm_visualization.html`    | `hmm_visualization.js`    | Hidden Markov Models                   |

## 📂 Directory Structure

portfolio/
├── index.html
├── search_visualization.html
├── search_visualization.js
├── grid_search.html
├── grid_search.js
├── csp_solver.html
├── csp_solver.js
├── dice_simulator.html
├── dice_simulator.js
├── bayesian_network.html
├── bayesian_network.js
├── hmm_visualization.html
├── hmm_visualization.js
└── README.md

```

## 💡 Technical Notes

- All projects are pure JavaScript (no frameworks)
- All algorithms implemented from scratch
- Mobile responsive design
- No backend required (static hosting)

## 🔗 Credits

Built as coursework demonstrations for AI algorithms.
```
