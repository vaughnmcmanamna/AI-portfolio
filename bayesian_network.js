// Bayesian Network Implementation
const network = {
    nodes: {
        Asia: { parents: [], cpt: { '': 0.01 } },
        Smoker: { parents: [], cpt: { '': 0.5 } },
        Tuberculosis: { parents: ['Asia'], cpt: { 'true': 0.05, 'false': 0.01 } },
        LungCancer: { parents: ['Smoker'], cpt: { 'true': 0.1, 'false': 0.01 } },
        Bronchitis: { parents: ['Smoker'], cpt: { 'true': 0.6, 'false': 0.3 } },
        Either: { 
            parents: ['Tuberculosis', 'LungCancer'], 
            cpt: { 
                'true,true': 1.0, 
                'true,false': 1.0, 
                'false,true': 1.0, 
                'false,false': 0.0 
            } 
        },
        PositiveXRay: { parents: ['Either'], cpt: { 'true': 0.98, 'false': 0.05 } },
        Dyspnea: { 
            parents: ['Either', 'Bronchitis'], 
            cpt: { 
                'true,true': 0.9, 
                'true,false': 0.7, 
                'false,true': 0.8, 
                'false,false': 0.1 
            } 
        }
    }
};

function getP(node, value, evidence) {
    const nodeData = network.nodes[node];
    let key = '';
    
    if (nodeData.parents.length === 0) {
        key = '';
    } else if (nodeData.parents.length === 1) {
        key = evidence[nodeData.parents[0]].toString();
    } else {
        key = nodeData.parents.map(p => evidence[p].toString()).join(',');
    }
    
    const pTrue = nodeData.cpt[key] || 0;
    return value ? pTrue : 1 - pTrue;
}

function sampleNode(node, evidence) {
    const pTrue = getP(node, true, evidence);
    return Math.random() < pTrue;
}

function priorSample() {
    const sampleResult = {};
    const order = ['Asia', 'Smoker', 'Tuberculosis', 'LungCancer', 'Bronchitis', 'Either', 'PositiveXRay', 'Dyspnea'];
    
    for (const node of order) {
        sampleResult[node] = sampleNode(node, sampleResult);
    }
    
    return sampleResult;
}

function consistentWith(sample, evidence) {
    for (const [key, value] of Object.entries(evidence)) {
        if (sample[key] !== value) return false;
    }
    return true;
}

function rejectionSampling(queryVar, evidence, N) {
    const counts = { true: 0, false: 0 };
    
    for (let i = 0; i < N; i++) {
        const s = priorSample();
        if (consistentWith(s, evidence)) {
            counts[s[queryVar]] += 1;
        }
    }
    
    const total = counts.true + counts.false;
    if (total === 0) return { true: 0, false: 0 };
    
    return {
        true: counts.true / total,
        false: counts.false / total
    };
}

function weightedSample(evidence) {
    let weight = 1;
    const s = { ...evidence };
    const order = ['Asia', 'Smoker', 'Tuberculosis', 'LungCancer', 'Bronchitis', 'Either', 'PositiveXRay', 'Dyspnea'];
    
    for (const node of order) {
        if (node in evidence) {
            weight *= getP(node, evidence[node], s);
        } else {
            s[node] = sampleNode(node, s);
        }
    }
    
    return { sample: s, weight: weight };
}

function likelihoodWeighting(queryVar, evidence, N) {
    const weights = { true: 0, false: 0 };
    
    for (let i = 0; i < N; i++) {
        const { sample: s, weight: w } = weightedSample(evidence);
        weights[s[queryVar]] += w;
    }
    
    const total = weights.true + weights.false;
    if (total === 0) return { true: 0, false: 0 };
    
    return {
        true: weights.true / total,
        false: weights.false / total
    };
}

function enumerationAsk(queryVar, evidence) {
    const Q = { true: 0, false: 0 };
    const vars = ['Asia', 'Smoker', 'Tuberculosis', 'LungCancer', 'Bronchitis', 'Either', 'PositiveXRay', 'Dyspnea'];
    
    for (const value of [true, false]) {
        const extendedEvidence = { ...evidence, [queryVar]: value };
        Q[value] = enumerateAll(vars, extendedEvidence);
    }
    
    const total = Q.true + Q.false;
    return {
        true: Q.true / total,
        false: Q.false / total
    };
}

function enumerateAll(vars, evidence) {
    if (vars.length === 0) return 1.0;
    
    const Y = vars[0];
    const rest = vars.slice(1);
    
    if (Y in evidence) {
        return getP(Y, evidence[Y], evidence) * enumerateAll(rest, evidence);
    } else {
        let sum = 0;
        for (const y of [true, false]) {
            const extended = { ...evidence, [Y]: y };
            sum += getP(Y, y, evidence) * enumerateAll(rest, extended);
        }
        return sum;
    }
}

function runAllInference() {
    const queryVar = document.getElementById('queryVar').value;
    const evidence = {};
    
    if (document.getElementById('evidenceAsia').checked) {
        evidence.Asia = document.getElementById('asiaValue').value === 'true';
    }
    if (document.getElementById('evidenceXRay').checked) {
        evidence.PositiveXRay = document.getElementById('xrayValue').value === 'true';
    }
    if (document.getElementById('evidenceSmoker').checked) {
        evidence.Smoker = document.getElementById('smokerValue').value === 'true';
    }
    
    const N = parseInt(document.getElementById('numSamples').value);
    
    // Run algorithms
    const ea = enumerationAsk(queryVar, evidence);
    const rs = rejectionSampling(queryVar, evidence, N);
    const lw = likelihoodWeighting(queryVar, evidence, N);
    
    displayResults(queryVar, evidence, ea, rs, lw, N);
}

function displayResults(queryVar, evidence, ea, rs, lw, N) {
    const evidenceStr = Object.entries(evidence)
        .map(([k, v]) => `${k}=${v}`)
        .join(', ');
    
    const html = `
        <div class="result-header">P(${queryVar} | ${evidenceStr})</div>
        
        <div class="algorithm-result">
            <div class="algorithm-name">Enumeration Ask (Exact)</div>
            <div>P(True) = ${(ea.true * 100).toFixed(2)}%</div>
            <div>P(False) = ${(ea.false * 100).toFixed(2)}%</div>
            <div class="prob-bar">
                <div class="prob-fill" style="width: ${ea.true * 100}%">
                    ${(ea.true * 100).toFixed(1)}%
                </div>
            </div>
        </div>
        
        <div class="algorithm-result">
            <div class="algorithm-name">Rejection Sampling (${N.toLocaleString()} samples)</div>
            <div>P(True) = ${(rs.true * 100).toFixed(2)}%</div>
            <div>P(False) = ${(rs.false * 100).toFixed(2)}%</div>
            <div class="prob-bar">
                <div class="prob-fill" style="width: ${rs.true * 100}%">
                    ${(rs.true * 100).toFixed(1)}%
                </div>
            </div>
        </div>
        
        <div class="algorithm-result">
            <div class="algorithm-name">Likelihood Weighting (${N.toLocaleString()} samples)</div>
            <div>P(True) = ${(lw.true * 100).toFixed(2)}%</div>
            <div>P(False) = ${(lw.false * 100).toFixed(2)}%</div>
            <div class="prob-bar">
                <div class="prob-fill" style="width: ${lw.true * 100}%">
                    ${(lw.true * 100).toFixed(1)}%
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('results').innerHTML = html;
}

// Draw network
function drawNetwork() {
    const canvas = document.getElementById('networkCanvas');
    const ctx = canvas.getContext('2d');
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const nodes = {
        Asia: { x: 150, y: 50 },
        Smoker: { x: 450, y: 50 },
        Tuberculosis: { x: 150, y: 150 },
        LungCancer: { x: 350, y: 150 },
        Bronchitis: { x: 550, y: 150 },
        Either: { x: 250, y: 270 },
        PositiveXRay: { x: 150, y: 390 },
        Dyspnea: { x: 400, y: 390 }
    };
    
    const edges = [
        ['Asia', 'Tuberculosis'],
        ['Smoker', 'LungCancer'],
        ['Smoker', 'Bronchitis'],
        ['Tuberculosis', 'Either'],
        ['LungCancer', 'Either'],
        ['Either', 'PositiveXRay'],
        ['Either', 'Dyspnea'],
        ['Bronchitis', 'Dyspnea']
    ];
    
    // Draw edges
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;
    edges.forEach(([from, to]) => {
        ctx.beginPath();
        ctx.moveTo(nodes[from].x, nodes[from].y);
        ctx.lineTo(nodes[to].x, nodes[to].y);
        ctx.stroke();
        
        // Arrow
        const angle = Math.atan2(nodes[to].y - nodes[from].y, nodes[to].x - nodes[from].x);
        const arrowLen = 10;
        ctx.beginPath();
        ctx.moveTo(nodes[to].x, nodes[to].y);
        ctx.lineTo(
            nodes[to].x - arrowLen * Math.cos(angle - Math.PI / 6),
            nodes[to].y - arrowLen * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(nodes[to].x, nodes[to].y);
        ctx.lineTo(
            nodes[to].x - arrowLen * Math.cos(angle + Math.PI / 6),
            nodes[to].y - arrowLen * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
    });
    
    // Draw nodes
    Object.entries(nodes).forEach(([name, pos]) => {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 25, 0, 2 * Math.PI);
        ctx.fill();
        
        ctx.strokeStyle = '#1e40af';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        ctx.fillStyle = 'white';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(name[0], pos.x, pos.y);
    });
}

window.addEventListener('load', () => {
    drawNetwork();
    runAllInference();
});
