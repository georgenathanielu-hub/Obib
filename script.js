console.log("Qclay Agency UI Loaded.");

// --- QCLAY CUSTOM FLUID CURSOR ---
const cursor = document.querySelector('.cursor');
const follower = document.querySelector('.cursor-follower');
let mouseX = 0, mouseY = 0, followerX = 0, followerY = 0;

// Track the mouse
document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.style.left = mouseX + 'px';
    cursor.style.top = mouseY + 'px';
});

// Smoothly animate the trailing follower
function loop() {
    followerX += (mouseX - followerX) * 0.15; 
    followerY += (mouseY - followerY) * 0.15;
    follower.style.left = followerX + 'px';
    follower.style.top = followerY + 'px';
    requestAnimationFrame(loop);
}
loop();

// Morph cursor when hovering over clickable items
const interactables = document.querySelectorAll('a, button, .work-card, .gallery-item');
interactables.forEach(el => {
    el.addEventListener('mouseenter', () => {
        cursor.style.transform = 'translate(-50%, -50%) scale(0)';
        follower.style.transform = 'translate(-50%, -50%) scale(1.5)';
        follower.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
        follower.style.borderColor = 'transparent';
    });
    el.addEventListener('mouseleave', () => {
        cursor.style.transform = 'translate(-50%, -50%) scale(1)';
        follower.style.transform = 'translate(-50%, -50%) scale(1)';
        follower.style.backgroundColor = 'transparent';
        follower.style.borderColor = 'var(--text-muted)';
    });
});

// --- MAGNETIC BUTTONS ---
document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
    });
    
    btn.addEventListener('mouseleave', () => {
        btn.style.transform = `translate(0px, 0px)`;
    });
});

// --- SCROLL REVEAL ANIMATION ---
const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

const hiddenElements = document.querySelectorAll('.scroll-reveal');
hiddenElements.forEach((el) => observer.observe(el));

// --- TETRIS GAME LOGIC ---
const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
context.scale(20, 20); 

const colors = [
    null, '#FCFCFC', '#C2BBBD', '#888986', '#555555', '#3F383C', '#777777', '#AAAAAA'
];

function createMatrix(w, h) {
    const matrix = [];
    while (h--) { matrix.push(new Array(w).fill(0)); }
    return matrix;
}

function createPiece(type) {
    if (type === 'T') return [[0,0,0],[1,1,1],[0,1,0]];
    if (type === 'O') return [[2,2],[2,2]];
    if (type === 'L') return [[0,3,0],[0,3,0],[0,3,3]];
    if (type === 'J') return [[0,4,0],[0,4,0],[4,4,0]];
    if (type === 'I') return [[0,5,0,0],[0,5,0,0],[0,5,0,0],[0,5,0,0]];
    if (type === 'S') return [[0,6,6],[6,6,0],[0,0,0]];
    if (type === 'Z') return [[7,7,0],[0,7,7],[0,0,0]];
}

function drawMatrix(matrix, offset) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                context.fillStyle = colors[value];
                context.fillRect(x + offset.x, y + offset.y, 1, 1);
                context.fillStyle = '#151515';
                context.fillRect(x + offset.x + 0.1, y + offset.y + 0.1, 0.8, 0.8);
                context.fillStyle = colors[value];
                context.fillRect(x + offset.x + 0.2, y + offset.y + 0.2, 0.6, 0.6);
            }
        });
    });
}

function draw() {
    context.fillStyle = '#0D0D0D';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(arena, {x: 0, y: 0});
    drawMatrix(player.matrix, player.pos);
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                arena[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function playerDrop() {
    player.pos.y++;
    if (collide(arena, player)) {
        player.pos.y--;
        merge(arena, player);
        playerReset();
        arenaSweep();
        updateScore();
    }
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(arena, player)) { player.pos.x -= dir; }
}

function playerReset() {
    const pieces = 'ILJOTSZ';
    player.matrix = createPiece(pieces[pieces.length * Math.random() | 0]);
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
    if (collide(arena, player)) {
        arena.forEach(row => row.fill(0));
        player.score = 0;
        updateScore();
        isPlaying = false;
        document.getElementById('start-tetris').innerText = 'Game Over - Play Again';
    }
}

function playerRotate(matrix) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    matrix.forEach(row => row.reverse());
}

function arenaSweep() {
    let rowCount = 1;
    outer: for (let y = arena.length - 1; y >= 0; --y) {
        for (let x = 0; x < arena[y].length; ++x) {
            if (arena[y][x] === 0) { continue outer; }
        }
        const row = arena.splice(y, 1)[0].fill(0);
        arena.unshift(row);
        ++y;
        player.score += rowCount * 10;
        rowCount *= 2;
    }
}

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let isPlaying = false;
let animationId;

function update(time = 0) {
    if (!isPlaying) return;
    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) { playerDrop(); }
    draw();
    animationId = requestAnimationFrame(update);
}

function updateScore() {
    document.getElementById('tetris-score').innerText = player.score;
}

const arena = createMatrix(12, 20);
const player = { pos: {x: 0, y: 0}, matrix: null, score: 0 };

document.addEventListener('keydown', event => {
    if (!isPlaying) return;
    
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(event.code) > -1) {
        event.preventDefault();
    }

    if (event.keyCode === 37) { playerMove(-1); } 
    else if (event.keyCode === 39) { playerMove(1); } 
    else if (event.keyCode === 40) { playerDrop(); } 
    else if (event.keyCode === 38) { 
        const pos = player.pos.x;
        let offset = 1;
        playerRotate(player.matrix);
        while (collide(arena, player)) {
            player.pos.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1));
            if (offset > player.matrix[0].length) {
                playerRotate(player.matrix); 
                playerRotate(player.matrix);
                playerRotate(player.matrix);
                player.pos.x = pos;
                return;
            }
        }
    }
});

// --- MOBILE TETRIS TOUCH CONTROLS ---
function setupMobileControl(btnId, action) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (isPlaying) action();
    }, { passive: false });
    
    btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (isPlaying) action();
    });
}

setupMobileControl('btn-left', () => playerMove(-1));
setupMobileControl('btn-right', () => playerMove(1));
setupMobileControl('btn-drop', () => playerDrop());
setupMobileControl('btn-rotate', () => {
    const pos = player.pos.x;
    let offset = 1;
    playerRotate(player.matrix);
    while (collide(arena, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            playerRotate(player.matrix); 
            playerRotate(player.matrix);
            playerRotate(player.matrix);
            player.pos.x = pos;
            return;
        }
    }
});

document.getElementById('start-tetris').addEventListener('click', (e) => {
    if (!isPlaying) {
        arena.forEach(row => row.fill(0));
        player.score = 0;
        updateScore();
        playerReset();
        isPlaying = true;
        e.target.innerText = 'Playing...';
        update();
    }
});

draw();

// --- LIVE REVIEW SYSTEM LOGIC (WITH LOCAL STORAGE) ---
const reviewForm = document.getElementById('review-form');
const reviewsList = document.getElementById('reviews-list');

function loadSavedReviews() {
    const savedReviews = JSON.parse(localStorage.getItem('portfolioReviews')) || [];
    savedReviews.forEach(review => {
        const newReview = document.createElement('div');
        newReview.className = 'review-card';
        newReview.innerHTML = `
            <div class="review-header">
                <h5>${review.name}</h5>
                <span>${review.date}</span>
            </div>
            <p>${review.text}</p>
        `;
        reviewsList.insertBefore(newReview, reviewsList.firstChild);
    });
}

if (reviewsList) {
    loadSavedReviews();
}

if (reviewForm) {
    reviewForm.addEventListener('submit', function(e) {
        e.preventDefault(); 
        
        const name = document.getElementById('reviewer-name').value;
        const text = document.getElementById('reviewer-text').value;
        const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const newReview = document.createElement('div');
        newReview.className = 'review-card';
        newReview.innerHTML = `
            <div class="review-header">
                <h5>${name}</h5>
                <span>${date}</span>
            </div>
            <p>${text}</p>
        `;
        
        reviewsList.insertBefore(newReview, reviewsList.firstChild);
        
        const savedReviews = JSON.parse(localStorage.getItem('portfolioReviews')) || [];
        savedReviews.push({ name: name, date: date, text: text });
        localStorage.setItem('portfolioReviews', JSON.stringify(savedReviews));
        
        reviewForm.reset();
        const btn = reviewForm.querySelector('button');
        const originalText = btn.innerHTML;
        btn.innerHTML = 'Review Posted! <i class="fa-solid fa-check"></i>';
        
        setTimeout(() => { btn.innerHTML = originalText; }, 3000);
    });
}