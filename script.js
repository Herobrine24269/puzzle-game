// Game State
const state = {
    currentImage: null,
    gridSize: 3,
    pieces: [],
    timer: 0,
    timerInterval: null,
    moves: 0,
    isPlaying: false,
    selectedPiece: null,
    helperVisible: false
};

// DOM Elements
const elements = {
    uploadSection: document.getElementById('upload-section'),
    gameBoard: document.getElementById('game-board'),
    controlsPanel: document.getElementById('controls-panel'),
    puzzleContainer: document.getElementById('puzzle-container'),
    uploadBtn: document.getElementById('upload-btn'),
    imageUpload: document.getElementById('image-upload'),
    restartBtn: document.getElementById('restart-btn'),
    newImageBtn: document.getElementById('new-image-btn'),
    toggleHelperBtn: document.getElementById('toggle-helper-btn'),
    toggleReferenceBtn: document.getElementById('toggle-reference-btn'),
    referenceContainer: document.getElementById('reference-container'),
    referenceImage: document.getElementById('reference-image'),
    timer: document.getElementById('timer'),
    moveCounter: document.getElementById('move-counter'),
    toastContainer: document.getElementById('toast-container'),
    confettiCanvas: document.getElementById('confetti'),
    difficultyBtns: document.querySelectorAll('.btn-difficulty'),
    defaultThumbs: document.querySelectorAll('.default-thumb')
};

// Initialize
function init() {
    setupEventListeners();
    resizeConfettiCanvas();
    window.addEventListener('resize', resizeConfettiCanvas);
}

// Event Listeners
function setupEventListeners() {
    elements.uploadBtn.addEventListener('click', () => elements.imageUpload.click());
    elements.imageUpload.addEventListener('change', handleImageUpload);
    elements.restartBtn.addEventListener('click', restartGame);
    elements.newImageBtn.addEventListener('click', loadNewImage);
    elements.toggleHelperBtn.addEventListener('click', toggleHelper);
    elements.toggleReferenceBtn.addEventListener('click', toggleHelper);
    
    elements.difficultyBtns.forEach(btn => {
        btn.addEventListener('click', (e) => changeDifficulty(e.target));
    });
    
    elements.defaultThumbs.forEach(thumb => {
        thumb.addEventListener('click', (e) => loadDefaultImage(e.target.src));
    });
}

// Image Handling
function handleImageUpload(e) {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
            startGameWithImage(event.target.result);
        };
        reader.readAsDataURL(file);
    }
}

function loadDefaultImage(url) {
    startGameWithImage(url);
}

function startGameWithImage(imageUrl) {
    state.currentImage = imageUrl;
    elements.referenceImage.src = imageUrl;
    
    // Hide upload, show game
    elements.uploadSection.style.display = 'none';
    elements.gameBoard.style.display = 'flex';
    elements.controlsPanel.style.display = 'block';
    elements.referenceContainer.style.display = 'block';
    
    initializeGame();
}

// Game Logic
function initializeGame() {
    state.timer = 0;
    state.moves = 0;
    state.isPlaying = true;
    state.selectedPiece = null;
    
    updateTimer();
    updateMoveCounter();
    
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(() => {
        if (state.isPlaying) {
            state.timer++;
            updateTimer();
        }
    }, 1000);
    
    generatePuzzle();
}

function generatePuzzle() {
    const size = state.gridSize;
    const totalPieces = size * size;
    
    // Create piece positions
    state.pieces = [];
    for (let i = 0; i < totalPieces; i++) {
        state.pieces.push({
            currentIndex: i,
            correctIndex: i,
            row: Math.floor(i / size),
            col: i % size
        });
    }
    
    // Shuffle pieces
    shufflePieces();
    
    // Render puzzle
    renderPuzzle();
}

function shufflePieces() {
    // Fisher-Yates shuffle with solvability check
    const pieces = state.pieces;
    for (let i = pieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieces[i].currentIndex, pieces[j].currentIndex] = [pieces[j].currentIndex, pieces[i].currentIndex];
    }
    
    // Ensure puzzle is solvable (simplified approach)
    // In production, you'd want to check inversion count
    // For now, we do random valid swaps to guarantee solvability
    const swaps = Math.max(50, state.gridSize * state.gridSize * 5);
    for (let i = 0; i < swaps; i++) {
        const idx1 = Math.floor(Math.random() * pieces.length);
        const idx2 = Math.floor(Math.random() * pieces.length);
        [pieces[idx1].currentIndex, pieces[idx2].currentIndex] = [pieces[idx2].currentIndex, pieces[idx1].currentIndex];
    }
}

function renderPuzzle() {
    const size = state.gridSize;
    const containerSize = Math.min(600, window.innerWidth - 100);
    const pieceSize = Math.floor(containerSize / size);
    
    elements.puzzleContainer.innerHTML = '';
    elements.puzzleContainer.style.gridTemplateColumns = `repeat(${size}, ${pieceSize}px)`;
    elements.puzzleContainer.style.gridTemplateRows = `repeat(${size}, ${pieceSize}px)`;
    
    // Sort pieces by current index for display
    const sortedPieces = [...state.pieces].sort((a, b) => a.currentIndex - b.currentIndex);
    
    sortedPieces.forEach((piece, index) => {
        const div = document.createElement('div');
        div.className = 'puzzle-piece';
        div.draggable = true;
        div.dataset.currentIndex = piece.currentIndex;
        div.dataset.correctIndex = piece.correctIndex;
        div.setAttribute('data-testid', `puzzle-piece-${index}`);
        
        // Calculate background position
        const bgX = -(piece.col * pieceSize);
        const bgY = -(piece.row * pieceSize);
        
        div.style.width = `${pieceSize}px`;
        div.style.height = `${pieceSize}px`;
        div.style.backgroundImage = `url(${state.currentImage})`;
        div.style.backgroundSize = `${containerSize}px ${containerSize}px`;
        div.style.backgroundPosition = `${bgX}px ${bgY}px`;
        
        // Drag and Drop events
        div.addEventListener('dragstart', handleDragStart);
        div.addEventListener('dragover', handleDragOver);
        div.addEventListener('drop', handleDrop);
        div.addEventListener('dragend', handleDragEnd);
        
        // Click to swap
        div.addEventListener('click', handlePieceClick);
        
        elements.puzzleContainer.appendChild(div);
    });
}

// Drag and Drop Handlers
let draggedElement = null;

function handleDragStart(e) {
    draggedElement = e.target;
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e) {
    e.preventDefault();
    if (draggedElement !== e.target) {
        swapPieces(draggedElement, e.target);
    }
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    draggedElement = null;
}

// Click to Swap Handler
function handlePieceClick(e) {
    const clickedPiece = e.target;
    
    if (!state.selectedPiece) {
        // First piece selected
        state.selectedPiece = clickedPiece;
        clickedPiece.classList.add('selected');
    } else if (state.selectedPiece === clickedPiece) {
        // Deselect same piece
        clickedPiece.classList.remove('selected');
        state.selectedPiece = null;
    } else {
        // Second piece selected - swap
        swapPieces(state.selectedPiece, clickedPiece);
        state.selectedPiece.classList.remove('selected');
        state.selectedPiece = null;
    }
}

// Swap Pieces Logic
function swapPieces(piece1, piece2) {
    const idx1 = parseInt(piece1.dataset.currentIndex);
    const idx2 = parseInt(piece2.dataset.currentIndex);
    
    // Find pieces in state
    const statePiece1 = state.pieces.find(p => p.currentIndex === idx1);
    const statePiece2 = state.pieces.find(p => p.currentIndex === idx2);
    
    // Swap current indices
    [statePiece1.currentIndex, statePiece2.currentIndex] = [statePiece2.currentIndex, statePiece1.currentIndex];
    
    // Increment moves
    state.moves++;
    updateMoveCounter();
    
    // Re-render
    renderPuzzle();
    
    // Check if puzzle is complete
    if (checkPuzzleComplete()) {
        completePuzzle();
    }
}

// Check Puzzle Complete
function checkPuzzleComplete() {
    return state.pieces.every(piece => piece.currentIndex === piece.correctIndex);
}

// Complete Puzzle
function completePuzzle() {
    state.isPlaying = false;
    clearInterval(state.timerInterval);
    
    // Show toast
    showToast('PUZZLE COMPLETED!');
    
    // Trigger confetti
    setTimeout(() => {
        triggerConfetti();
    }, 300);
}

// UI Updates
function updateTimer() {
    const minutes = Math.floor(state.timer / 60);
    const seconds = state.timer % 60;
    elements.timer.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function updateMoveCounter() {
    elements.moveCounter.textContent = state.moves;
}

// Controls
function restartGame() {
    state.moves = 0;
    state.timer = 0;
    state.isPlaying = true;
    state.selectedPiece = null;
    updateTimer();
    updateMoveCounter();
    generatePuzzle();
}

function loadNewImage() {
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.currentImage = null;
    state.isPlaying = false;
    
    elements.uploadSection.style.display = 'flex';
    elements.gameBoard.style.display = 'none';
    elements.controlsPanel.style.display = 'none';
    elements.referenceContainer.style.display = 'none';
    
    elements.imageUpload.value = '';
}

function changeDifficulty(btn) {
    const newSize = parseInt(btn.dataset.size);
    if (newSize === state.gridSize) return;
    
    state.gridSize = newSize;
    
    // Update active button
    elements.difficultyBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    // Restart with new difficulty
    restartGame();
}

function toggleHelper() {
    state.helperVisible = !state.helperVisible;
    
    if (state.helperVisible) {
        elements.referenceContainer.style.opacity = '1';
        elements.toggleHelperBtn.style.borderColor = 'var(--color-accent)';
        elements.toggleHelperBtn.style.color = 'var(--color-accent)';
    } else {
        elements.referenceContainer.style.opacity = '0.3';
        elements.toggleHelperBtn.style.borderColor = 'var(--border-color)';
        elements.toggleHelperBtn.style.color = 'var(--text-primary)';
    }
}

// Toast Notification
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.setAttribute('data-testid', 'puzzle-complete-toast');
    
    elements.toastContainer.innerHTML = '';
    elements.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Confetti Effect
function resizeConfettiCanvas() {
    elements.confettiCanvas.width = window.innerWidth;
    elements.confettiCanvas.height = window.innerHeight;
}

function triggerConfetti() {
    const canvas = elements.confettiCanvas;
    const ctx = canvas.getContext('2d');
    const particles = [];
    const colors = ['#00FF9D', '#FF0055', '#FFFFFF', '#FFFF00'];
    const particleCount = 150;
    
    // Create particles
    for (let i = 0; i < particleCount; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: -20,
            vx: (Math.random() - 0.5) * 4,
            vy: Math.random() * 3 + 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 8 + 4,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10
        });
    }
    
    // Animate
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        let activeParticles = 0;
        particles.forEach(p => {
            if (p.y < canvas.height + 20) {
                activeParticles++;
                
                // Update position
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.1; // Gravity
                p.rotation += p.rotationSpeed;
                
                // Draw particle
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation * Math.PI / 180);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                ctx.restore();
            }
        });
        
        if (activeParticles > 0) {
            requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }
    
    animate();
}

// Start the app
init();