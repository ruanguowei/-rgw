// 游戏配置
const CONFIG = {
    ROWS: 8,
    COLS: 8,
    TYPES: 6, // 方块类型数量
    MIN_MATCH: 3, // 最少匹配数量
    INITIAL_MOVES: 30, // 初始移动次数
    SCORE_PER_MATCH: 10, // 每个匹配的分数
    LEVEL_TARGET_MULTIPLIER: 1000 // 每关目标分数倍数
};

// 游戏状态
const gameState = {
    board: [],
    selectedCell: null,
    score: 0,
    level: 1,
    moves: CONFIG.INITIAL_MOVES,
    target: CONFIG.LEVEL_TARGET_MULTIPLIER,
    isProcessing: false,
    gameOver: false
};

// 方块表情符号
const CELL_EMOJIS = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍑'];

// 初始化游戏
function initGame() {
    gameState.board = createBoard();
    gameState.score = 0;
    gameState.level = 1;
    gameState.moves = CONFIG.INITIAL_MOVES;
    gameState.target = CONFIG.LEVEL_TARGET_MULTIPLIER;
    gameState.selectedCell = null;
    gameState.isProcessing = false;
    gameState.gameOver = false;
    
    // 确保初始棋盘没有匹配
    while (findMatches().length > 0) {
        gameState.board = createBoard();
    }
    
    renderBoard();
    updateUI();
    hideGameOverModal();
}

// 创建游戏棋盘
function createBoard() {
    const board = [];
    for (let row = 0; row < CONFIG.ROWS; row++) {
        board[row] = [];
        for (let col = 0; col < CONFIG.COLS; col++) {
            board[row][col] = getRandomType();
        }
    }
    return board;
}

// 获取随机类型（避免初始匹配）
function getRandomType() {
    return Math.floor(Math.random() * CONFIG.TYPES);
}

// 渲染棋盘
function renderBoard() {
    const boardElement = document.getElementById('gameBoard');
    boardElement.innerHTML = '';
    
    for (let row = 0; row < CONFIG.ROWS; row++) {
        for (let col = 0; col < CONFIG.COLS; col++) {
            const cell = document.createElement('div');
            cell.className = `cell type-${gameState.board[row][col]}`;
            cell.textContent = CELL_EMOJIS[gameState.board[row][col]];
            cell.dataset.row = row;
            cell.dataset.col = col;
            cell.addEventListener('click', () => handleCellClick(row, col));
            boardElement.appendChild(cell);
        }
    }
}

// 处理单元格点击
function handleCellClick(row, col) {
    if (gameState.isProcessing || gameState.gameOver) return;
    
    const cellKey = `${row}-${col}`;
    
    // 如果点击的是已选中的单元格，取消选择
    if (gameState.selectedCell && gameState.selectedCell === cellKey) {
        gameState.selectedCell = null;
        updateCellSelection();
        return;
    }
    
    // 如果已有选中的单元格，尝试交换
    if (gameState.selectedCell) {
        const [selectedRow, selectedCol] = gameState.selectedCell.split('-').map(Number);
        
        // 检查是否相邻
        if (isAdjacent(row, col, selectedRow, selectedCol)) {
            swapCells(selectedRow, selectedCol, row, col);
        } else {
            // 选择新的单元格
            gameState.selectedCell = cellKey;
            updateCellSelection();
        }
    } else {
        // 选择新单元格
        gameState.selectedCell = cellKey;
        updateCellSelection();
    }
}

// 更新单元格选择状态
function updateCellSelection() {
    const cells = document.querySelectorAll('.cell');
    cells.forEach(cell => {
        cell.classList.remove('selected');
        if (gameState.selectedCell) {
            const [row, col] = gameState.selectedCell.split('-').map(Number);
            if (cell.dataset.row == row && cell.dataset.col == col) {
                cell.classList.add('selected');
            }
        }
    });
}

// 检查两个单元格是否相邻
function isAdjacent(row1, col1, row2, col2) {
    const rowDiff = Math.abs(row1 - row2);
    const colDiff = Math.abs(col1 - col2);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}

// 交换两个单元格
function swapCells(row1, col1, row2, col2) {
    gameState.isProcessing = true;
    
    // 交换棋盘数据
    const temp = gameState.board[row1][col1];
    gameState.board[row1][col1] = gameState.board[row2][col2];
    gameState.board[row2][col2] = temp;
    
    // 重新渲染
    renderBoard();
    gameState.selectedCell = null;
    
    // 检查是否有匹配
    setTimeout(() => {
        processMatches();
    }, 300);
}

// 查找所有匹配
function findMatches() {
    const matches = [];
    const visited = new Set();
    
    // 检查水平匹配
    for (let row = 0; row < CONFIG.ROWS; row++) {
        let count = 1;
        let type = gameState.board[row][0];
        
        for (let col = 1; col < CONFIG.COLS; col++) {
            const currentType = gameState.board[row][col];
            if (currentType === type && type !== -1) {
                count++;
            } else {
                if (count >= CONFIG.MIN_MATCH && type !== -1) {
                    for (let c = col - count; c < col; c++) {
                        const key = `${row}-${c}`;
                        if (!visited.has(key)) {
                            matches.push({ row, col: c });
                            visited.add(key);
                        }
                    }
                }
                count = 1;
                type = currentType;
            }
        }
        
        if (count >= CONFIG.MIN_MATCH && type !== -1) {
            for (let c = CONFIG.COLS - count; c < CONFIG.COLS; c++) {
                const key = `${row}-${c}`;
                if (!visited.has(key)) {
                    matches.push({ row, col: c });
                    visited.add(key);
                }
            }
        }
    }
    
    // 检查垂直匹配
    for (let col = 0; col < CONFIG.COLS; col++) {
        let count = 1;
        let type = gameState.board[0][col];
        
        for (let row = 1; row < CONFIG.ROWS; row++) {
            const currentType = gameState.board[row][col];
            if (currentType === type && type !== -1) {
                count++;
            } else {
                if (count >= CONFIG.MIN_MATCH && type !== -1) {
                    for (let r = row - count; r < row; r++) {
                        const key = `${r}-${col}`;
                        if (!visited.has(key)) {
                            matches.push({ row: r, col });
                            visited.add(key);
                        }
                    }
                }
                count = 1;
                type = currentType;
            }
        }
        
        if (count >= CONFIG.MIN_MATCH && type !== -1) {
            for (let r = CONFIG.ROWS - count; r < CONFIG.ROWS; r++) {
                const key = `${r}-${col}`;
                if (!visited.has(key)) {
                    matches.push({ row: r, col });
                    visited.add(key);
                }
            }
        }
    }
    
    return matches;
}

// 处理匹配
function processMatches() {
    const matches = findMatches();
    
    if (matches.length === 0) {
        gameState.isProcessing = false;
        gameState.moves--;
        updateUI();
        checkGameOver();
        return;
    }
    
    // 添加匹配动画
    matches.forEach(match => {
        const cell = document.querySelector(`[data-row="${match.row}"][data-col="${match.col}"]`);
        if (cell) {
            cell.classList.add('matched');
        }
    });
    
    // 计算分数
    const scoreGain = matches.length * CONFIG.SCORE_PER_MATCH;
    gameState.score += scoreGain;
    
    // 移除匹配的方块
    setTimeout(() => {
        matches.forEach(match => {
            gameState.board[match.row][match.col] = -1; // 标记为空
        });
        
        // 方块下落
        applyGravity();
        
        // 填充新方块
        fillEmptyCells();
        
        // 重新渲染
        renderBoard();
        
        // 递归检查新的匹配
        setTimeout(() => {
            processMatches();
        }, 500);
    }, 500);
}

// 应用重力（方块下落）
function applyGravity() {
    for (let col = 0; col < CONFIG.COLS; col++) {
        let writeIndex = CONFIG.ROWS - 1;
        
        for (let row = CONFIG.ROWS - 1; row >= 0; row--) {
            if (gameState.board[row][col] !== -1) {
                if (writeIndex !== row) {
                    gameState.board[writeIndex][col] = gameState.board[row][col];
                    gameState.board[row][col] = -1;
                }
                writeIndex--;
            }
        }
    }
}

// 填充空单元格
function fillEmptyCells() {
    for (let row = 0; row < CONFIG.ROWS; row++) {
        for (let col = 0; col < CONFIG.COLS; col++) {
            if (gameState.board[row][col] === -1) {
                gameState.board[row][col] = getRandomType();
            }
        }
    }
}

// 更新UI
function updateUI() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('level').textContent = gameState.level;
    document.getElementById('target').textContent = gameState.target;
    document.getElementById('moves').textContent = gameState.moves;
    
    // 检查是否达到目标分数
    if (gameState.score >= gameState.target) {
        gameState.level++;
        gameState.target = gameState.level * CONFIG.LEVEL_TARGET_MULTIPLIER;
        gameState.moves += 10; // 奖励移动次数
    }
}

// 检查游戏结束
function checkGameOver() {
    if (gameState.moves <= 0) {
        if (gameState.score >= gameState.target) {
            showGameOverModal('恭喜过关！', `你成功达到了目标分数！`);
        } else {
            showGameOverModal('游戏结束', `很遗憾，你没有达到目标分数。`);
        }
        gameState.gameOver = true;
    } else if (!hasPossibleMoves()) {
        // 检查是否还有可能的移动
        if (gameState.score >= gameState.target) {
            showGameOverModal('恭喜过关！', `你成功达到了目标分数！`);
        } else {
            // 自动洗牌
            shuffleBoard();
        }
    }
}

// 检查是否还有可能的移动（不实际交换）
function hasPossibleMoves() {
    // 检查所有相邻的交换是否可能产生匹配
    for (let row = 0; row < CONFIG.ROWS; row++) {
        for (let col = 0; col < CONFIG.COLS; col++) {
            // 检查右侧
            if (col < CONFIG.COLS - 1) {
                if (checkSwapForMatch(row, col, row, col + 1)) {
                    return true;
                }
            }
            
            // 检查下方
            if (row < CONFIG.ROWS - 1) {
                if (checkSwapForMatch(row, col, row + 1, col)) {
                    return true;
                }
            }
        }
    }
    return false;
}

// 检查交换后是否会产生匹配（不实际交换）
function checkSwapForMatch(row1, col1, row2, col2) {
    // 临时交换
    const temp = gameState.board[row1][col1];
    gameState.board[row1][col1] = gameState.board[row2][col2];
    gameState.board[row2][col2] = temp;
    
    // 检查匹配
    const hasMatch = findMatches().length > 0;
    
    // 换回来
    gameState.board[row2][col2] = gameState.board[row1][col1];
    gameState.board[row1][col1] = temp;
    
    return hasMatch;
}

// 洗牌
function shuffleBoard() {
    // 将棋盘展平并打乱
    const flat = [];
    for (let row = 0; row < CONFIG.ROWS; row++) {
        for (let col = 0; col < CONFIG.COLS; col++) {
            flat.push(gameState.board[row][col]);
        }
    }
    
    // Fisher-Yates 洗牌算法
    for (let i = flat.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [flat[i], flat[j]] = [flat[j], flat[i]];
    }
    
    // 重新填充棋盘
    let index = 0;
    for (let row = 0; row < CONFIG.ROWS; row++) {
        for (let col = 0; col < CONFIG.COLS; col++) {
            gameState.board[row][col] = flat[index++];
        }
    }
    
    // 确保洗牌后没有匹配
    while (findMatches().length > 0) {
        shuffleBoard();
        return;
    }
    
    renderBoard();
}

// 提示功能
function showHint() {
    if (gameState.isProcessing || gameState.gameOver) return;
    
    // 查找第一个可能的移动
    for (let row = 0; row < CONFIG.ROWS; row++) {
        for (let col = 0; col < CONFIG.COLS; col++) {
            // 检查右侧
            if (col < CONFIG.COLS - 1) {
                if (checkSwapForMatch(row, col, row, col + 1)) {
                    highlightHint(row, col, row, col + 1);
                    return;
                }
            }
            
            // 检查下方
            if (row < CONFIG.ROWS - 1) {
                if (checkSwapForMatch(row, col, row + 1, col)) {
                    highlightHint(row, col, row + 1, col);
                    return;
                }
            }
        }
    }
}

// 高亮提示
function highlightHint(row1, col1, row2, col2) {
    const cell1 = document.querySelector(`[data-row="${row1}"][data-col="${col1}"]`);
    const cell2 = document.querySelector(`[data-row="${row2}"][data-col="${col2}"]`);
    
    if (cell1 && cell2) {
        cell1.classList.add('selected');
        cell2.classList.add('selected');
        
        setTimeout(() => {
            cell1.classList.remove('selected');
            cell2.classList.remove('selected');
        }, 2000);
    }
}

// 显示游戏结束模态框
function showGameOverModal(title, message) {
    document.getElementById('gameOverTitle').textContent = title;
    document.getElementById('gameOverMessage').textContent = message;
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('gameOverModal').classList.add('show');
}

// 隐藏游戏结束模态框
function hideGameOverModal() {
    document.getElementById('gameOverModal').classList.remove('show');
}

// 事件监听
document.getElementById('newGameBtn').addEventListener('click', initGame);
document.getElementById('restartBtn').addEventListener('click', () => {
    hideGameOverModal();
    initGame();
});
document.getElementById('hintBtn').addEventListener('click', showHint);
document.getElementById('shuffleBtn').addEventListener('click', () => {
    if (!gameState.isProcessing && !gameState.gameOver) {
        shuffleBoard();
        gameState.moves--; // 洗牌消耗一次移动
        updateUI();
        checkGameOver();
    }
});

// 初始化游戏
initGame();

