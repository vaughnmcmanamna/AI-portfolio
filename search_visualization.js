// Romania map data with NEW connection Sibiu -> Bucharest
const romaniaMap = {
    locations: {
        'A': [76, 497], 'B': [400, 327], 'C': [246, 285], 'D': [160, 296],
        'E': [558, 294], 'F': [285, 460], 'G': [368, 257], 'H': [548, 355],
        'I': [488, 535], 'L': [162, 379], 'M': [160, 343], 'N': [407, 561],
        'O': [117, 580], 'P': [311, 372], 'R': [227, 412], 'S': [187, 463],
        'T': [83, 414], 'U': [471, 363], 'V': [535, 473], 'Z': [92, 539]
    },
    connections: {
        'O-Z': 71, 'O-S': 151, 'A-Z': 75, 'A-S': 140, 'A-T': 118,
        'L-T': 111, 'L-M': 70, 'D-M': 75, 'C-D': 120, 'C-R': 146,
        'C-P': 138, 'R-S': 80, 'F-S': 99, 'B-F': 211, 'B-P': 101,
        'B-G': 90, 'B-U': 85, 'H-U': 98, 'E-H': 86, 'U-V': 142,
        'I-V': 92, 'I-N': 87, 'P-R': 97, 'S-B': 280  // NEW CONNECTION
    }
};

// Build adjacency list
const neighbors = {};
const distances = {};

Object.keys(romaniaMap.locations).forEach(city => {
    neighbors[city] = [];
});

Object.entries(romaniaMap.connections).forEach(([edge, dist]) => {
    const [city1, city2] = edge.split('-');
    neighbors[city1].push(city2);
    neighbors[city2].push(city1);
    distances[`${city1}-${city2}`] = dist;
    distances[`${city2}-${city1}`] = dist;
});

// Canvas setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Scale coordinates to canvas with maximum spacing
function scalePoint(x, y) {
    const padding = 40;
    const scaleX = (canvas.width - 2 * padding) / 600;
    const scaleY = (canvas.height - 2 * padding) / 600;
    return [x * scaleX + padding, canvas.height - (y * scaleY + padding)];
}

// Search state
let searchState = {
    explored: [],
    frontier: [],
    current: null,
    path: [],
    isComplete: false,
    algorithm: 'bfs'
};

// BFS implementation
function* bfsGenerator(start, goal) {
    const queue = [{city: start, path: [start], cost: 0}];
    const visited = new Set([start]);
    
    while (queue.length > 0) {
        yield {
            frontier: queue.map(n => n.city),
            explored: Array.from(visited),
            current: queue[0].city
        };
        
        const node = queue.shift();
        
        if (node.city === goal) {
            return {
                path: node.path,
                cost: node.cost,
                success: true
            };
        }
        
        for (const neighbor of neighbors[node.city]) {
            if (!visited.has(neighbor)) {
                visited.add(neighbor);
                const edgeCost = distances[`${node.city}-${neighbor}`];
                queue.push({
                    city: neighbor,
                    path: [...node.path, neighbor],
                    cost: node.cost + edgeCost
                });
            }
        }
    }
    
    return { success: false };
}

// UCS implementation
function* ucsGenerator(start, goal) {
    const pq = [{city: start, path: [start], cost: 0}];
    const visited = new Map([[start, 0]]);
    
    while (pq.length > 0) {
        pq.sort((a, b) => a.cost - b.cost);
        
        yield {
            frontier: pq.map(n => n.city),
            explored: Array.from(visited.keys()),
            current: pq[0].city
        };
        
        const node = pq.shift();
        
        if (node.city === goal) {
            return {
                path: node.path,
                cost: node.cost,
                success: true
            };
        }
        
        for (const neighbor of neighbors[node.city]) {
            const edgeCost = distances[`${node.city}-${neighbor}`];
            const newCost = node.cost + edgeCost;
            
            if (!visited.has(neighbor) || newCost < visited.get(neighbor)) {
                visited.set(neighbor, newCost);
                pq.push({
                    city: neighbor,
                    path: [...node.path, neighbor],
                    cost: newCost
                });
            }
        }
    }
    
    return { success: false };
}

let searchGenerator = null;
let animationInterval = null;

function drawMap() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw edges FIRST (so they appear behind nodes)
    ctx.strokeStyle = '#4a5568';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    
    Object.entries(romaniaMap.connections).forEach(([edge, dist]) => {
        const [city1, city2] = edge.split('-');
        const [x1, y1] = scalePoint(...romaniaMap.locations[city1]);
        const [x2, y2] = scalePoint(...romaniaMap.locations[city2]);
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    });
    
    // Draw solution path on top of regular edges
    if (searchState.path.length > 0) {
        ctx.strokeStyle = '#5a67d8';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (let i = 0; i < searchState.path.length - 1; i++) {
            const [x1, y1] = scalePoint(...romaniaMap.locations[searchState.path[i]]);
            const [x2, y2] = scalePoint(...romaniaMap.locations[searchState.path[i + 1]]);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
    }
    
    // Only draw distance labels if search has started (if explored, frontier, or path exists)
    const searchStarted = searchState.explored.length > 0 || 
                          searchState.frontier.length > 0 || 
                          searchState.path.length > 0;
    
    if (searchStarted) {
        // Draw distance labels on top of edges
        Object.entries(romaniaMap.connections).forEach(([edge, dist]) => {
            const [city1, city2] = edge.split('-');
            const [x1, y1] = scalePoint(...romaniaMap.locations[city1]);
            const [x2, y2] = scalePoint(...romaniaMap.locations[city2]);
            
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            
            // Draw text with white stroke for visibility
            ctx.font = 'bold 13px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // White outline
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4;
            ctx.strokeText(dist, midX, midY);
            
            // Black text
            ctx.fillStyle = '#1a202c';
            ctx.fillText(dist, midX, midY);
        });
    }
    
    // Draw city nodes on top of everything
    Object.entries(romaniaMap.locations).forEach(([city, [x, y]]) => {
        const [sx, sy] = scalePoint(x, y);
        
        // Determine node color based on state
        let color = '#cbd5e0';
        let textColor = '#1a202c';
        
        if (city === 'A') {
            color = '#48bb78';
            textColor = '#ffffff';
        } else if (city === 'B') {
            color = '#f56565';
            textColor = '#ffffff';
        } else if (searchState.path.includes(city)) {
            color = '#5a67d8';
            textColor = '#ffffff';
        } else if (searchState.current === city) {
            color = '#fbbf24';
            textColor = '#1a202c';
        } else if (searchState.frontier.includes(city)) {
            color = '#f87171';
            textColor = '#ffffff';
        } else if (searchState.explored.includes(city)) {
            color = '#60a5fa';
            textColor = '#ffffff';
        }
        
        // Draw circle
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx, sy, 22, 0, 2 * Math.PI);
        ctx.fill();
        
        // Draw border
        ctx.strokeStyle = '#1a202c';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        
        // Draw city letter
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = textColor;
        ctx.fillText(city, sx, sy);
    });
}

function updateStats() {
    document.getElementById('nodesExplored').textContent = searchState.explored.length;
    document.getElementById('frontierSize').textContent = searchState.frontier.length;
    document.getElementById('pathLength').textContent = 
        searchState.path.length > 0 ? searchState.path.length : '-';
}

function updateAlgorithmInfo() {
    const algo = document.getElementById('algorithmSelect').value;
    const info = algo === 'bfs' 
        ? '<p><strong>Breadth-First Search</strong> explores nodes level by level, guaranteeing the shortest path in terms of number of steps.</p>'
        : '<p><strong>Uniform Cost Search</strong> always expands the node with lowest path cost, guaranteeing the optimal solution.</p>';
    document.getElementById('algorithmInfo').innerHTML = info;
}

function runSearch() {
    resetVisualization();
    const algo = document.getElementById('algorithmSelect').value;
    searchState.algorithm = algo;
    
    searchGenerator = algo === 'bfs' 
        ? bfsGenerator('A', 'B')
        : ucsGenerator('A', 'B');
    
    const speed = getAnimationDelay();
    
    animationInterval = setInterval(() => {
        const result = searchGenerator.next();
        
        if (result.done) {
            clearInterval(animationInterval);
            if (result.value.success) {
                searchState.path = result.value.path;
                searchState.isComplete = true;
                document.getElementById('pathDisplay').textContent = 
                    result.value.path.join(' → ');
                document.getElementById('totalCost').textContent = result.value.cost;
                document.getElementById('statusDisplay').textContent = 
                    `✓ Solution found! Path: ${result.value.path.join(' → ')}`;
            } else {
                document.getElementById('statusDisplay').textContent = '✗ No solution found';
            }
        } else {
            searchState.explored = result.value.explored;
            searchState.frontier = result.value.frontier;
            searchState.current = result.value.current;
            document.getElementById('statusDisplay').textContent = 
                `Exploring: ${result.value.current}`;
        }
        
        updateStats();
        drawMap();
    }, speed);
}

function stepSearch() {
    if (!searchGenerator) {
        const algo = document.getElementById('algorithmSelect').value;
        searchGenerator = algo === 'bfs' 
            ? bfsGenerator('A', 'B')
            : ucsGenerator('A', 'B');
    }
    
    const result = searchGenerator.next();
    
    if (result.done) {
        if (result.value.success) {
            searchState.path = result.value.path;
            searchState.isComplete = true;
            document.getElementById('pathDisplay').textContent = 
                result.value.path.join(' → ');
            document.getElementById('totalCost').textContent = result.value.cost;
            document.getElementById('statusDisplay').textContent = 
                `✓ Solution found! Path: ${result.value.path.join(' → ')}`;
        }
    } else {
        searchState.explored = result.value.explored;
        searchState.frontier = result.value.frontier;
        searchState.current = result.value.current;
        document.getElementById('statusDisplay').textContent = 
            `Exploring: ${result.value.current}`;
    }
    
    updateStats();
    drawMap();
}

function resetVisualization() {
    if (animationInterval) {
        clearInterval(animationInterval);
    }
    searchGenerator = null;
    searchState = {
        explored: [],
        frontier: [],
        current: null,
        path: [],
        isComplete: false
    };
    document.getElementById('pathDisplay').textContent = 'Run search to see the solution path...';
    document.getElementById('statusDisplay').textContent = 'Ready to start search';
    document.getElementById('totalCost').textContent = '-';
    updateStats();
    drawMap();
}

// Speed control - convert slider value (1-10) to delay (higher = faster = lower delay)
document.getElementById('speedControl').addEventListener('input', function(e) {
    const speed = parseInt(e.target.value);
    document.getElementById('speedValue').textContent = speed;
});

// Helper function to convert speed slider to milliseconds delay
function getAnimationDelay() {
    const speed = parseInt(document.getElementById('speedControl').value);
    // Speed 1 = 2000ms, Speed 10 = 200ms (inverted)
    return 2200 - (speed * 200);
}

document.getElementById('algorithmSelect').addEventListener('change', updateAlgorithmInfo);

// Initialize - draw initial map
updateAlgorithmInfo();
drawMap(); // Draw map immediately on page load
