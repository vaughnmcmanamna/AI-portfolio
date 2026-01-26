// HMM parameters
const originalModel = {
    transition: [[0.7, 0.3], [0.2, 0.8]],
    emission: [[0.1, 0.1, 0.4, 0.4], [0.4, 0.4, 0.1, 0.1]]
};

let currentStates = [];
let currentObs = [];

function sampleDiscrete(probs) {
    const r = Math.random();
    let cumsum = 0;
    for (let i = 0; i < probs.length; i++) {
        cumsum += probs[i];
        if (r < cumsum) return i;
    }
    return probs.length - 1;
}

function generateSequence() {
    const length = parseInt(document.getElementById('seqLength').value);
    currentStates = [];
    currentObs = [];
    
    // Start with random state
    let state = Math.random() < 0.5 ? 0 : 1;
    
    for (let i = 0; i < length; i++) {
        currentStates.push(state);
        
        // Emit observation
        const obs = sampleDiscrete(originalModel.emission[state]);
        currentObs.push(obs);
        
        // Transition to next state
        state = sampleDiscrete(originalModel.transition[state]);
    }
    
    displaySequence();
}

function displaySequence() {
    const statesDiv = document.getElementById('statesDisplay');
    const obsDiv = document.getElementById('obsDisplay');
    
    statesDiv.innerHTML = '';
    obsDiv.innerHTML = '';
    
    const displayLength = Math.min(currentStates.length, 200);
    
    for (let i = 0; i < displayLength; i++) {
        const stateBox = document.createElement('div');
        stateBox.className = 'sequence-item ' + (currentStates[i] === 0 ? 'state-cgd' : 'state-cgs');
        statesDiv.appendChild(stateBox);
        
        const obsBox = document.createElement('div');
        const obsColors = ['obs-red', 'obs-green', 'obs-blue', 'obs-yellow'];
        obsBox.className = 'sequence-item ' + obsColors[currentObs[i]];
        obsDiv.appendChild(obsBox);
    }
}

function trainSupervised(states, obs) {
    const transCount = [[0, 0], [0, 0]];
    const emitCount = [[0, 0, 0, 0], [0, 0, 0, 0]];
    
    // Count transitions
    for (let i = 0; i < states.length - 1; i++) {
        transCount[states[i]][states[i + 1]]++;
    }
    
    // Count emissions
    for (let i = 0; i < states.length; i++) {
        emitCount[states[i]][obs[i]]++;
    }
    
    // Normalize
    const transition = transCount.map(row => {
        const sum = row.reduce((a, b) => a + b, 0);
        return row.map(v => sum > 0 ? v / sum : 0);
    });
    
    const emission = emitCount.map(row => {
        const sum = row.reduce((a, b) => a + b, 0);
        return row.map(v => sum > 0 ? v / sum : 0);
    });
    
    return { transition, emission };
}

function viterbi(obs, transition, emission) {
    const T = obs.length;
    const N = 2;
    const delta = Array(T).fill().map(() => Array(N).fill(0));
    const psi = Array(T).fill().map(() => Array(N).fill(0));
    
    // Initialize
    for (let s = 0; s < N; s++) {
        delta[0][s] = 0.5 * emission[s][obs[0]];
    }
    
    // Forward pass
    for (let t = 1; t < T; t++) {
        for (let s = 0; s < N; s++) {
            let maxProb = -1;
            let maxState = 0;
            for (let prevS = 0; prevS < N; prevS++) {
                const prob = delta[t - 1][prevS] * transition[prevS][s];
                if (prob > maxProb) {
                    maxProb = prob;
                    maxState = prevS;
                }
            }
            delta[t][s] = maxProb * emission[s][obs[t]];
            psi[t][s] = maxState;
        }
    }
    
    // Backtrack
    const path = Array(T);
    path[T - 1] = delta[T - 1][0] > delta[T - 1][1] ? 0 : 1;
    for (let t = T - 2; t >= 0; t--) {
        path[t] = psi[t + 1][path[t + 1]];
    }
    
    return path;
}

function trainUnsupervised(obs, iterations = 20) {
    const N = 2;
    const M = 4;
    
    // Initialize with random starting point
    let transition = [
        [0.6 + Math.random() * 0.2, 0.4 - Math.random() * 0.2],
        [0.3 + Math.random() * 0.2, 0.7 - Math.random() * 0.2]
    ];
    
    transition = transition.map(row => {
        const sum = row.reduce((a, b) => a + b, 0);
        return row.map(v => v / sum);
    });
    
    let emission = [
        [0.2, 0.2, 0.3, 0.3],
        [0.3, 0.3, 0.2, 0.2]
    ];
    
    emission = emission.map(row => {
        const sum = row.reduce((a, b) => a + b, 0);
        return row.map(v => v / sum);
    });
    
    // Simple EM using Viterbi (hard EM)
    for (let iter = 0; iter < iterations; iter++) {
        // E-step: Find most likely state sequence
        const states = viterbi(obs, transition, emission);
        
        // M-step: Re-estimate parameters
        const transCount = [[1, 1], [1, 1]]; // Pseudocounts
        const emitCount = [[1, 1, 1, 1], [1, 1, 1, 1]]; // Pseudocounts
        
        // Count transitions
        for (let t = 0; t < obs.length - 1; t++) {
            transCount[states[t]][states[t + 1]]++;
        }
        
        // Count emissions
        for (let t = 0; t < obs.length; t++) {
            emitCount[states[t]][obs[t]]++;
        }
        
        // Update transition
        for (let i = 0; i < N; i++) {
            const sum = transCount[i].reduce((a, b) => a + b, 0);
            for (let j = 0; j < N; j++) {
                transition[i][j] = transCount[i][j] / sum;
            }
        }
        
        // Update emission
        for (let i = 0; i < N; i++) {
            const sum = emitCount[i].reduce((a, b) => a + b, 0);
            for (let k = 0; k < M; k++) {
                emission[i][k] = emitCount[i][k] / sum;
            }
        }
    }
    
    return { transition, emission };
}

function displayMatrix(tableId, matrix, rowLabels, colLabels) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    let html = '<tr><th></th>';
    colLabels.forEach(label => html += `<th>${label}</th>`);
    html += '</tr>';
    
    matrix.forEach((row, i) => {
        html += `<tr><th>${rowLabels[i]}</th>`;
        row.forEach(val => {
            const displayVal = isNaN(val) || !isFinite(val) ? '0.00' : val.toFixed(2);
            html += `<td>${displayVal}</td>`;
        });
        html += '</tr>';
    });
    
    table.innerHTML = html;
}

function trainModels() {
    // Original model
    displayMatrix('originalTrans', originalModel.transition, ['CGD', 'CGS'], ['CGD', 'CGS']);
    displayMatrix('originalEmit', originalModel.emission, ['CGD', 'CGS'], ['A', 'C', 'G', 'T']);
    
    // Supervised learning
    const supervised = trainSupervised(currentStates, currentObs);
    displayMatrix('supervisedTrans', supervised.transition, ['CGD', 'CGS'], ['CGD', 'CGS']);
    displayMatrix('supervisedEmit', supervised.emission, ['CGD', 'CGS'], ['A', 'C', 'G', 'T']);
    
    // Unsupervised learning
    const unsupervised = trainUnsupervised(currentObs);
    displayMatrix('unsupervisedTrans', unsupervised.transition, ['S0', 'S1'], ['S0', 'S1']);
    displayMatrix('unsupervisedEmit', unsupervised.emission, ['S0', 'S1'], ['A', 'C', 'G', 'T']);
}

// Initialize on page load
window.addEventListener('load', function() {
    generateSequence();
    trainModels();
});
