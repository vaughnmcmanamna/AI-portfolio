// Australia map regions and their positions
const regions = {
    'WA': { x: 150, y: 250, name: 'Western Australia' },
    'NT': { x: 300, y: 180, name: 'Northern Territory' },
    'SA': { x: 320, y: 300, name: 'South Australia' },
    'Q': { x: 420, y: 200, name: 'Queensland' },
    'NSW': { x: 460, y: 320, name: 'New South Wales' },
    'V': { x: 420, y: 380, name: 'Victoria' },
    'T': { x: 480, y: 450, name: 'Tasmania' }
};

// Adjacencies
const adjacencies = [
    ['WA', 'NT'], ['WA', 'SA'],
    ['NT', 'SA'], ['NT', 'Q'],
    ['SA', 'Q'], ['SA', 'NSW'],
    ['SA', 'V'], ['Q', 'NSW'],
    ['V', 'NSW']
];

const colors = {
    'red': '#ef4444',
    'green': '#10b981',
    'blue': '#3b82f6',
    'unassigned': '#d1d5db'
};

// Canvas setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// CSP state
let assignment = {};
let assignmentCount = 0;
let backtrackCount = 0;
let solving = false;
let solutionSteps = [];
let currentStep = 0;

function initAssignment() {
    const mode = document.getElementById('constraintMode').value;
    assignment = {};
    for (let region in regions) {
        assignment[region] = null;
    }
    
    if (mode === 'wa-blue') {
        assignment['WA'] = 'blue';
    } else if (mode === 'wa-t-blue') {
        assignment['WA'] = 'blue';
        assignment['T'] = 'blue';
    }
    
    assignmentCount = 0;
    backtrackCount = 0;
}

function isComplete() {
    return Object.values(assignment).every(v => v !== null);
}

function isConsistent(region, color) {
    const mode = document.getElementById('constraintMode').value;
    
    // Check unary constraints
    if (mode === 'wa-blue' && region === 'WA' && color !== 'blue') return false;
    if (mode === 'wa-t-blue') {
        if (region === 'WA' && color !== 'blue') return false;
        if (region === 'T' && color !== 'blue') return false;
    }
    
    // Check binary constraints (adjacency)
    for (let [r1, r2] of adjacencies) {
        if (r1 === region && assignment[r2] === color) return false;
        if (r2 === region && assignment[r1] === color) return false;
    }
    
    return true;
}

function* backtrackingGenerator() {
    function* solve() {
        if (isComplete()) {
            yield { type: 'solution', assignment: {...assignment} };
            return true;
        }
        
        // Select unassigned variable
        let region = null;
        for (let r in assignment) {
            if (assignment[r] === null) {
                region = r;
                break;
            }
        }
        
        yield { type: 'select', region, assignment: {...assignment} };
        
        // Try each color
        for (let color of ['red', 'green', 'blue']) {
            if (isConsistent(region, color)) {
                assignment[region] = color;
                assignmentCount++;
                yield { type: 'assign', region, color, assignment: {...assignment} };
                
                const result = yield* solve();
                if (result) return true;
                
                // Backtrack
                assignment[region] = null;
                backtrackCount++;
                yield { type: 'backtrack', region, assignment: {...assignment} };
            }
        }
        
        return false;
    }
    
    yield* solve();
}

function drawMap() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const scaleX = canvas.width / 600;
    const scaleY = canvas.height / 500;
    
    // Draw edges
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 2;
    for (let [r1, r2] of adjacencies) {
        const pos1 = regions[r1];
        const pos2 = regions[r2];
        ctx.beginPath();
        ctx.moveTo(pos1.x * scaleX, pos1.y * scaleY);
        ctx.lineTo(pos2.x * scaleX, pos2.y * scaleY);
        ctx.stroke();
    }
    
    // Draw regions
    for (let region in regions) {
        const pos = regions[region];
        const color = assignment[region] ? colors[assignment[region]] : colors['unassigned'];
        
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pos.x * scaleX, pos.y * scaleY, 40 * Math.min(scaleX, scaleY), 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        // Region label
        ctx.fillStyle = assignment[region] === 'green' ? '#1f2937' : '#1f2937';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(region, pos.x * scaleX, pos.y * scaleY);
    }
}

function updateDisplay() {
    document.getElementById('assignments').textContent = assignmentCount;
    document.getElementById('backtracks').textContent = backtrackCount;
    
    let assignmentText = '';
    for (let region in assignment) {
        const color = assignment[region] || 'unassigned';
        assignmentText += `${region}: ${color}<br>`;
    }
    document.getElementById('currentAssignment').innerHTML = assignmentText;
}

let solver = null;
let animationInterval = null;

function getAnimationDelay() {
    const speed = parseInt(document.getElementById('speedControl').value);
    return 2200 - (speed * 200);
}

function runCSP() {
    resetCSP();
    initAssignment();
    solver = backtrackingGenerator();
    
    document.getElementById('status').textContent = 'Solving...';
    
    const speed = getAnimationDelay();
    animationInterval = setInterval(() => {
        const result = solver.next();
        
        if (result.done) {
            clearInterval(animationInterval);
            document.getElementById('status').textContent = 'Complete!';
        } else {
            const step = result.value;
            
            if (step.type === 'solution') {
                document.getElementById('status').textContent = 'Solution Found!';
                assignment = step.assignment;
            } else if (step.type === 'assign') {
                document.getElementById('status').textContent = `Assigned ${step.region} = ${step.color}`;
            } else if (step.type === 'backtrack') {
                document.getElementById('status').textContent = `Backtracking from ${step.region}`;
            }
            
            drawMap();
            updateDisplay();
        }
    }, speed);
}

function stepCSP() {
    if (!solver) {
        initAssignment();
        solver = backtrackingGenerator();
        document.getElementById('status').textContent = 'Stepping...';
    }
    
    const result = solver.next();
    
    if (result.done) {
        document.getElementById('status').textContent = 'Complete!';
    } else {
        const step = result.value;
        
        if (step.type === 'solution') {
            document.getElementById('status').textContent = 'Solution Found!';
            assignment = step.assignment;
        } else if (step.type === 'assign') {
            document.getElementById('status').textContent = `Assigned ${step.region} = ${step.color}`;
        } else if (step.type === 'backtrack') {
            document.getElementById('status').textContent = `Backtracking from ${step.region}`;
        }
        
        drawMap();
        updateDisplay();
    }
}

function resetCSP() {
    if (animationInterval) {
        clearInterval(animationInterval);
    }
    solver = null;
    initAssignment();
    drawMap();
    updateDisplay();
    document.getElementById('status').textContent = 'Reset';
}

// Speed control
document.getElementById('speedControl').addEventListener('input', function(e) {
    document.getElementById('speedValue').textContent = e.target.value;
});

// Initialize
initAssignment();
drawMap();
updateDisplay();
