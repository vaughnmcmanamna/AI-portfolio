const dice = {
    red: {
        name: 'Red',
        values: [2, 2, 4, 4, 9, 9],
        color: '#ef4444'
    },
    green: {
        name: 'Green',
        values: [3, 3, 5, 5, 7, 7],
        color: '#10b981'
    },
    blue: {
        name: 'Blue',
        values: [1, 1, 6, 6, 8, 8],
        color: '#3b82f6'
    }
};

function rollDie(die) {
    return die.values[Math.floor(Math.random() * 6)];
}

function simulateBattle(die1Key, die2Key, numSamples) {
    const die1 = dice[die1Key];
    const die2 = dice[die2Key];
    
    let die1Wins = 0;
    let die2Wins = 0;
    let ties = 0;
    
    const die1Rolls = [];
    const die2Rolls = [];
    
    for (let i = 0; i < numSamples; i++) {
        const roll1 = rollDie(die1);
        const roll2 = rollDie(die2);
        
        die1Rolls.push(roll1);
        die2Rolls.push(roll2);
        
        if (roll1 > roll2) {
            die1Wins++;
        } else if (roll2 > roll1) {
            die2Wins++;
        } else {
            ties++;
        }
    }
    
    return {
        die1: die1,
        die2: die2,
        die1Wins: die1Wins,
        die2Wins: die2Wins,
        ties: ties,
        total: numSamples,
        die1WinProb: (die1Wins / numSamples * 100).toFixed(2),
        die2WinProb: (die2Wins / numSamples * 100).toFixed(2),
        tieProb: (ties / numSamples * 100).toFixed(2),
        die1Rolls: die1Rolls,
        die2Rolls: die2Rolls
    };
}

function runBattle() {
    const die1Key = document.getElementById('die1').value;
    const die2Key = document.getElementById('die2').value;
    const numSamples = parseInt(document.getElementById('numSamples').value);
    
    if (die1Key === die2Key) {
        alert('Please select two different dice!');
        return;
    }
    
    const result = simulateBattle(die1Key, die2Key, numSamples);
    displayResults([result]);
}

function runAllBattles() {
    const numSamples = parseInt(document.getElementById('numSamples').value);
    const results = [];
    
    results.push(simulateBattle('red', 'green', numSamples));
    results.push(simulateBattle('green', 'blue', numSamples));
    results.push(simulateBattle('blue', 'red', numSamples));
    
    displayResults(results);
}

function displayResults(results) {
    const resultsDiv = document.getElementById('results');
    let html = '';
    
    results.forEach(result => {
        const winner = result.die1Wins > result.die2Wins ? result.die1 : result.die2;
        const winnerProb = result.die1Wins > result.die2Wins ? result.die1WinProb : result.die2WinProb;
        
        html += `
            <div class="result-card">
                <h4>${result.die1.name} vs ${result.die2.name}</h4>
                <div class="winner" style="background: ${winner.color}20; color: ${winner.color};">
                    ${winner.name} Wins!<br>
                    <span style="font-size: 0.6em;">${winnerProb}% Win Rate</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">${result.die1.name} Wins:</span>
                    <span class="stat-value">${result.die1Wins} (${result.die1WinProb}%)</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">${result.die2.name} Wins:</span>
                    <span class="stat-value">${result.die2Wins} (${result.die2WinProb}%)</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Ties:</span>
                    <span class="stat-value">${result.ties} (${result.tieProb}%)</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Total Rolls:</span>
                    <span class="stat-value">${result.total.toLocaleString()}</span>
                </div>
            </div>
        `;
    });
    
    resultsDiv.innerHTML = html;
}

// Run all battles on page load to demonstrate the paradox
window.addEventListener('load', () => {
    setTimeout(() => runAllBattles(), 500);
});
