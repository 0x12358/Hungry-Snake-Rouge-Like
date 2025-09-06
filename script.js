// 游戏变量
let canvas, ctx;
let snake = [];
let food = {};
let direction = 'right';
let newDirection = 'right';
let gameSpeed = 100; // 毫秒
let gameInterval;
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let isPaused = false;
let isGameOver = false;
let gridSize = 20; // 网格大小

// 墙壁障碍物系统
let walls = [];
let wallCount = 0;
let difficultyLevel = 1; // 难度级别，随分数增加

// 盲盒超能力系统
let powerBoxes = []; // 盲盒数组
let activePower = null; // 当前激活的超能力
let powerDuration = 0; // 超能力持续时间
let powerInterval; // 超能力计时器
let powerBlinkStart = 0; // 盲盒闪烁开始时间

// 超能力类型
const powerTypes = [
    { name: '无敌', color: '#FFD700', duration: 5000 }, // 无敌状态，不会碰撞死亡
    { name: '加速', color: '#00BFFF', duration: 7000 }, // 蛇移动速度加快
    { name: '减速', color: '#9932CC', duration: 10000 }, // 蛇移动速度减慢
    { name: '穿墙', color: '#FF4500', duration: 8000 }, // 可以穿过墙壁
    { name: '双倍分', color: '#32CD32', duration: 15000 } // 吃食物得双倍分数
];

// 皮肤系统
let gamePoints = parseInt(localStorage.getItem('snakeGamePoints')) || 0; // 将tokens改为gamePoints
let currentSkin = localStorage.getItem('currentSnakeSkin') || 'default';
let ownedSkins = JSON.parse(localStorage.getItem('ownedSnakeSkins')) || ['default'];
const skinPrices = {
    'default': 0,
    'rainbow': 0, // 将彩虹皮肤价格设为0，方便测试
    'gold': 100,
    'neon': 150,
    'pixel': 200
};
const skinColors = {
    'default': { head: '#388E3C', body: '#4CAF50' },
    'rainbow': { head: '#FF5722', body: 'rainbow' },
    'gold': { head: '#FFD700', body: '#FFC107' },
    'neon': { head: '#00FFFF', body: '#00FF00' },
    'pixel': { head: '#3F51B5', body: '#7986CB' }
};

// 初始化游戏
window.onload = function() {
    canvas = document.getElementById('game-board');
    ctx = canvas.getContext('2d');
    
    // 更新高分和游戏积分显示
    document.getElementById('high-score').textContent = highScore;
    document.getElementById('tokens').textContent = gamePoints;
    
    // 添加按钮事件监听
    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('pause-btn').addEventListener('click', togglePause);
    document.getElementById('restart-btn').addEventListener('click', restartGame);
    document.getElementById('shop-btn').addEventListener('click', openSkinShop);
    
    // 添加键盘事件监听
    document.addEventListener('keydown', changeDirection);
    
    // 初始化皮肤商店
    initSkinShop();
    
    // 显示初始画面
    drawInitialScreen();
};

// 绘制初始画面
function drawInitialScreen() {
    ctx.fillStyle = '#e8f5e9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#4CAF50';
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('按"开始游戏"按钮开始', canvas.width / 2, canvas.height / 2);
}

// 开始游戏
function startGame() {
    if (gameInterval) return; // 如果游戏已经开始，则不执行
    
    // 初始化蛇
    snake = [
        {x: 5 * gridSize, y: 10 * gridSize},
        {x: 4 * gridSize, y: 10 * gridSize},
        {x: 3 * gridSize, y: 10 * gridSize}
    ];
    
    // 重置游戏状态
    direction = 'right';
    newDirection = 'right';
    score = 0;
    document.getElementById('score').textContent = score;
    isPaused = false;
    isGameOver = false;
    difficultyLevel = 1;
    walls = [];
    powerBoxes = [];
    activePower = null;
    clearInterval(powerInterval);
    
    // 加载皮肤设置
    currentSkin = localStorage.getItem('currentSnakeSkin') || 'default';
    gamePoints = parseInt(localStorage.getItem('snakeGamePoints')) || 0;
    document.getElementById('tokens').textContent = gamePoints;
    
    // 初始化墙壁
    createWalls();
    
    // 生成食物
    createFood();
    
    // 生成初始盲盒
    createPowerBox();
    
    // 开始游戏循环
    gameInterval = setInterval(gameLoop, gameSpeed);
}

// 游戏循环
function gameLoop() {
    if (isPaused || isGameOver) return;
    
    // 更新方向
    direction = newDirection;
    
    // 移动蛇
    moveSnake();
    
    // 检查碰撞（如果有无敌或穿墙超能力，则忽略某些碰撞）
    if (checkCollision()) {
        gameOver();
        return;
    }
    
    // 检查是否吃到食物
    checkFood();
    
    // 检查是否吃到盲盒
    checkPowerBox();
    
    // 更新盲盒状态（闪烁等）
    updatePowerBoxes();
    
    // 绘制游戏
    drawGame();
}

// 移动蛇
function moveSnake() {
    // 获取蛇头位置
    const head = {x: snake[0].x, y: snake[0].y};
    
    // 根据方向移动蛇头
    switch(direction) {
        case 'up':
            head.y -= gridSize;
            break;
        case 'down':
            head.y += gridSize;
            break;
        case 'left':
            head.x -= gridSize;
            break;
        case 'right':
            head.x += gridSize;
            break;
    }
    
    // 实现环绕边界（穿过边界从另一侧出现）
    if (head.x < 0) {
        head.x = canvas.width - gridSize;
    } else if (head.x >= canvas.width) {
        head.x = 0;
    }
    
    if (head.y < 0) {
        head.y = canvas.height - gridSize;
    } else if (head.y >= canvas.height) {
        head.y = 0;
    }
    
    // 将新头部添加到蛇身体的前面
    snake.unshift(head);
    
    // 如果没有吃到食物，则移除尾部
    if (head.x !== food.x || head.y !== food.y) {
        snake.pop();
    }
}

// 检查碰撞
function checkCollision() {
    const head = snake[0];
    
    // 不再检查边界碰撞，因为已经实现环绕边界
    
    // 如果有无敌超能力，则不检查碰撞
    if (activePower && activePower.name === '无敌') {
        return false;
    }
    
    // 检查是否撞到自己的身体
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    
    // 检查是否撞到墙壁障碍物（如果有穿墙超能力，则忽略墙壁碰撞）
    if (!(activePower && activePower.name === '穿墙')) {
        for (let i = 0; i < walls.length; i++) {
            if (head.x === walls[i].x && head.y === walls[i].y) {
                return true;
            }
        }
    }
    
    return false;
}

// 检查是否吃到食物
function checkFood() {
    const head = snake[0];
    
    if (head.x === food.x && head.y === food.y) {
        // 增加分数（如果有双倍分超能力，则得分加倍）
        let pointsToAdd = 10;
        if (activePower && activePower.name === '双倍分') {
            pointsToAdd = 20;
        }
        
        score += pointsToAdd;
        document.getElementById('score').textContent = score;
        
        // 更新最高分
        if (score > highScore) {
            highScore = score;
            document.getElementById('high-score').textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }
        
        // 生成新的食物
        createFood();
        
        // 增加游戏速度（可选）
        if (score % 50 === 0 && gameSpeed > 50) {
            gameSpeed -= 5;
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
        
        // 根据分数增加难度
        if (score % 30 === 0) {
            difficultyLevel++;
            createWalls(); // 增加新的墙壁
            
            // 每提高难度时增加一个盲盒
            createPowerBox();
        }
        
        // 随机概率生成新的盲盒（10%几率）
        if (Math.random() < 0.1) {
            createPowerBox();
        }
    }
}

// 创建食物
function createFood() {
    // 计算可能的位置数量
    const gridWidth = canvas.width / gridSize;
    const gridHeight = canvas.height / gridSize;
    
    let foodPosition;
    let isValidPosition;
    
    // 循环直到找到一个不在蛇身上和墙壁上的位置
    do {
        isValidPosition = true;
        foodPosition = {
            x: Math.floor(Math.random() * gridWidth) * gridSize,
            y: Math.floor(Math.random() * gridHeight) * gridSize
        };
        
        // 检查食物是否在蛇身上
        for (let i = 0; i < snake.length; i++) {
            if (foodPosition.x === snake[i].x && foodPosition.y === snake[i].y) {
                isValidPosition = false;
                break;
            }
        }
        
        // 检查食物是否在墙壁上
        if (isValidPosition) {
            for (let i = 0; i < walls.length; i++) {
                if (foodPosition.x === walls[i].x && foodPosition.y === walls[i].y) {
                    isValidPosition = false;
                    break;
                }
            }
        }
    } while (!isValidPosition);
    
    food = foodPosition;
}

// 创建墙壁
function createWalls() {
    // 根据难度级别确定墙壁数量
    const newWallCount = difficultyLevel * 2;
    
    // 计算可能的位置数量
    const gridWidth = canvas.width / gridSize;
    const gridHeight = canvas.height / gridSize;
    
    // 清除旧的墙壁并创建新的
    walls = [];
    
    for (let i = 0; i < newWallCount; i++) {
        let wallPosition;
        let isValidPosition;
        
        // 循环直到找到一个有效的墙壁位置
        do {
            isValidPosition = true;
            wallPosition = {
                x: Math.floor(Math.random() * gridWidth) * gridSize,
                y: Math.floor(Math.random() * gridHeight) * gridSize
            };
            
            // 检查墙壁是否与蛇重叠
            for (let j = 0; j < snake.length; j++) {
                if (wallPosition.x === snake[j].x && wallPosition.y === snake[j].y) {
                    isValidPosition = false;
                    break;
                }
            }
            
            // 检查墙壁是否与食物重叠
            if (isValidPosition && food.x === wallPosition.x && food.y === wallPosition.y) {
                isValidPosition = false;
            }
            
            // 检查墙壁是否与其他墙壁重叠
            if (isValidPosition) {
                for (let j = 0; j < walls.length; j++) {
                    if (wallPosition.x === walls[j].x && wallPosition.y === walls[j].y) {
                        isValidPosition = false;
                        break;
                    }
                }
            }
            
            // 确保墙壁不会阻挡蛇的路径（留出一些空间）
            if (isValidPosition) {
                // 检查蛇头前方的位置，避免在蛇头前方直接放置墙壁
                const head = snake[0];
                if ((direction === 'right' && wallPosition.x === head.x + gridSize && wallPosition.y === head.y) ||
                    (direction === 'left' && wallPosition.x === head.x - gridSize && wallPosition.y === head.y) ||
                    (direction === 'up' && wallPosition.y === head.y - gridSize && wallPosition.x === head.x) ||
                    (direction === 'down' && wallPosition.y === head.y + gridSize && wallPosition.x === head.x)) {
                    isValidPosition = false;
                }
            }
            
        } while (!isValidPosition);
        
        walls.push(wallPosition);
    }
}

// 绘制游戏
function drawGame() {
    // 清空画布
    ctx.fillStyle = '#e8f5e9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制墙壁
    ctx.fillStyle = '#795548'; // 棕色墙壁
    for (let i = 0; i < walls.length; i++) {
        ctx.fillRect(walls[i].x, walls[i].y, gridSize, gridSize);
        ctx.strokeStyle = '#5D4037';
        ctx.strokeRect(walls[i].x, walls[i].y, gridSize, gridSize);
    }
    
    // 绘制盲盒
    for (let i = 0; i < powerBoxes.length; i++) {
        const box = powerBoxes[i];
        // 如果盲盒即将消失，则闪烁显示
        if (box.blinking) {
            // 计算闪烁间隔（每200毫秒闪烁一次）
            const blinkInterval = 200;
            const timeSinceBlinkStart = Date.now() - box.blinkStart;
            const shouldShow = Math.floor(timeSinceBlinkStart / blinkInterval) % 2 === 0;
            
            if (shouldShow) {
                ctx.fillStyle = box.color;
                ctx.fillRect(box.x, box.y, gridSize, gridSize);
                ctx.strokeStyle = '#000';
                ctx.strokeRect(box.x, box.y, gridSize, gridSize);
                
                // 绘制问号
                ctx.fillStyle = '#FFF';
                ctx.font = '16px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('?', box.x + gridSize/2, box.y + gridSize/2);
            }
        } else {
            ctx.fillStyle = box.color;
            ctx.fillRect(box.x, box.y, gridSize, gridSize);
            ctx.strokeStyle = '#000';
            ctx.strokeRect(box.x, box.y, gridSize, gridSize);
            
            // 绘制问号
            ctx.fillStyle = '#FFF';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', box.x + gridSize/2, box.y + gridSize/2);
        }
    }
    
    // 绘制蛇
    for (let i = 0; i < snake.length; i++) {
        // 根据当前皮肤设置颜色
        let headColor, bodyColor;
        
        // 处理不同的皮肤类型
        if (currentSkin === 'default') {
            headColor = '#388E3C';
            bodyColor = '#4CAF50';
        } else if (currentSkin === 'rainbow') {
            const hue = (Date.now() / 20 + i * 10) % 360;
            bodyColor = `hsl(${hue}, 100%, 50%)`;
            headColor = `hsl(${(hue + 180) % 360}, 100%, 40%)`;
        } else if (currentSkin === 'gold') {
            headColor = '#FFA000';
            bodyColor = '#FFC107';
        } else if (currentSkin === 'neon') {
            headColor = '#00CC00';
            bodyColor = '#00FF00';
            // 添加霓虹光效
            ctx.shadowColor = '#00FFFF';
            ctx.shadowBlur = 10;
        } else if (currentSkin === 'pixel') {
            headColor = '#3F51B5';
            bodyColor = '#7986CB';
        } else {
            // 默认颜色
            headColor = '#388E3C';
            bodyColor = '#4CAF50';
        }
        
        // 如果有超能力，给蛇添加特效
        if (activePower) {
            // 无敌或穿墙时蛇身闪烁
            if (activePower.name === '无敌' || activePower.name === '穿墙') {
                const blinkInterval = 200;
                const shouldBlink = Math.floor(Date.now() / blinkInterval) % 2 === 0;
                if (shouldBlink) {
                    bodyColor = activePower.color;
                    headColor = activePower.color;
                }
            }
            // 加速时蛇身为蓝色
            else if (activePower.name === '加速') {
                bodyColor = '#00BFFF';
                headColor = '#0000FF';
            }
            // 减速时蛇身为紫色
            else if (activePower.name === '减速') {
                bodyColor = '#9932CC';
                headColor = '#800080';
            }
            // 双倍分时蛇身为绿色
            else if (activePower.name === '双倍分') {
                bodyColor = '#32CD32';
                headColor = '#006400';
            }
        }
        
        // 蛇头为深色，身体为浅色
        if (i === 0) {
            ctx.fillStyle = headColor;
        } else {
            ctx.fillStyle = bodyColor;
        }
        
        ctx.fillRect(snake[i].x, snake[i].y, gridSize, gridSize);
        
        // 添加边框
        ctx.strokeStyle = '#e8f5e9';
        ctx.strokeRect(snake[i].x, snake[i].y, gridSize, gridSize);
        
        // 重置阴影效果
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
    }
    
    // 绘制食物
    ctx.fillStyle = '#FF5722';
    ctx.fillRect(food.x, food.y, gridSize, gridSize);
    
    // 如果有激活的超能力，显示剩余时间
    if (activePower) {
        ctx.fillStyle = '#003366'; // 藏青色
        ctx.font = '28px Arial'; // 字号加大一倍
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const timeLeft = Math.ceil(powerDuration / 1000);
        ctx.fillText(`${activePower.name}: ${timeLeft}秒`, 10, 10);
    }
    
    // 绘制网格（可选，性能考虑可以注释掉）
    // drawGrid();
}

// 绘制网格（可选）
function drawGrid() {
    ctx.strokeStyle = '#E0E0E0';
    ctx.lineWidth = 0.5;
    
    for (let x = 0; x <= canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    for (let y = 0; y <= canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// 改变方向
function changeDirection(event) {
    // 防止在暂停或游戏结束时改变方向
    if (isPaused || isGameOver) return;
    
    const keyPressed = event.keyCode;
    
    // 防止180度转向（蛇不能直接掉头）
    switch(keyPressed) {
        // 上箭头
        case 38:
            if (direction !== 'down') {
                newDirection = 'up';
            }
            break;
        // 下箭头
        case 40:
            if (direction !== 'up') {
                newDirection = 'down';
            }
            break;
        // 左箭头
        case 37:
            if (direction !== 'right') {
                newDirection = 'left';
            }
            break;
        // 右箭头
        case 39:
            if (direction !== 'left') {
                newDirection = 'right';
            }
            break;
    }
}

// 暂停/继续游戏
function togglePause() {
    if (!gameInterval) return; // 如果游戏还没开始，则不执行
    
    isPaused = !isPaused;
    
    const pauseBtn = document.getElementById('pause-btn');
    if (isPaused) {
        pauseBtn.textContent = '继续';
        // 绘制暂停文字
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏已暂停', canvas.width / 2, canvas.height / 2);
    } else {
        pauseBtn.textContent = '暂停';
        // 继续游戏时重新绘制
        drawGame();
    }
}

// 游戏结束
function gameOver() {
    isGameOver = true;
    clearInterval(gameInterval);
    gameInterval = null;
    
    // 清除超能力计时器
    clearInterval(powerInterval);
    activePower = null;
    
    // 计算并保存token
    const pointsEarned = Math.floor(score / 10); // 每10分获得1个游戏积分
    gamePoints += pointsEarned;
    localStorage.setItem('snakeGamePoints', gamePoints);
    document.getElementById('tokens').textContent = gamePoints;
    
    // 绘制游戏结束画面
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'white';
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束!', canvas.width / 2, canvas.height / 2 - 50);
    
    ctx.font = '20px Arial';
    ctx.fillText(`最终得分: ${score}`, canvas.width / 2, canvas.height / 2 - 10);
    ctx.fillText(`获得游戏积分: ${pointsEarned}`, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText(`总游戏积分: ${gamePoints}`, canvas.width / 2, canvas.height / 2 + 50);
    
    ctx.font = '16px Arial';
    ctx.fillText('按"重新开始"按钮再玩一次', canvas.width / 2, canvas.height / 2 + 90);
}

// 重新开始游戏
function restartGame() {
    // 清除当前游戏循环
    clearInterval(gameInterval);
    gameInterval = null;
    
    // 重置暂停按钮
    document.getElementById('pause-btn').textContent = '暂停';
    
    // 开始新游戏
    startGame();
}

// 皮肤商店功能
function initSkinShop() {
    console.log('初始化皮肤商店');
    // 关闭按钮事件
    document.querySelector('.close').addEventListener('click', function() {
        document.getElementById('skin-shop').style.display = 'none';
    });
    
    // 点击窗口外部关闭
    window.addEventListener('click', function(event) {
        if (event.target == document.getElementById('skin-shop')) {
            document.getElementById('skin-shop').style.display = 'none';
        }
    });
    
    // 初始化皮肤状态 - 不在这里绑定事件，而是通过updateSkinShop统一处理
    updateSkinShop();
}

function openSkinShop() {
    // 更新商店内容
    updateSkinShop();
    // 显示商店
    document.getElementById('skin-shop').style.display = 'block';
}

function updateSkinShop() {
    console.log('更新皮肤商店');
    // 更新游戏积分显示
    const shopTokensElement = document.getElementById('shop-tokens');
    const tokensElement = document.getElementById('tokens');
    
    if (shopTokensElement) shopTokensElement.textContent = gamePoints;
    if (tokensElement) tokensElement.textContent = gamePoints;
    
    // 获取已拥有的皮肤
    ownedSkins = JSON.parse(localStorage.getItem('ownedSnakeSkins')) || ['default'];
    
    // 更新每个皮肤的状态
    const skinItems = document.querySelectorAll('.skin-item');
    skinItems.forEach(item => {
        const skinId = item.getAttribute('data-skin');
        const price = parseInt(item.getAttribute('data-price') || '0');
        const buyBtn = item.querySelector('.skin-buy-btn');
        const selectBtn = item.querySelector('.skin-select-btn');
        
        // 如果按钮不存在，跳过此项
        if (!buyBtn || !selectBtn) {
            console.log('警告: 皮肤项缺少按钮元素', skinId);
            return;
        }
        
        // 检查是否拥有
        if (ownedSkins.includes(skinId)) {
            item.classList.add('owned');
            buyBtn.style.display = 'none';
            selectBtn.style.display = 'block';
            
            // 检查是否是当前选中的皮肤
            if (skinId === currentSkin) {
                selectBtn.textContent = '已选择';
                selectBtn.disabled = true;
            } else {
                selectBtn.textContent = '选择';
                selectBtn.disabled = false;
                
                // 安全地移除之前的事件监听器并重新添加
                try {
                    if (selectBtn.clickHandler) {
                        selectBtn.removeEventListener('click', selectBtn.clickHandler);
                    }
                    selectBtn.clickHandler = function() {
                        console.log('选择皮肤:', skinId);
                        selectSkin(skinId);
                    };
                    selectBtn.addEventListener('click', selectBtn.clickHandler);
                } catch (e) {
                    console.error('添加选择按钮事件失败:', e);
                }
            }
        } else {
            item.classList.remove('owned');
            buyBtn.style.display = 'block';
            selectBtn.style.display = 'none';
            
            // 检查是否有足够的游戏积分购买
            if (gamePoints >= price) {
                buyBtn.disabled = false;
            } else {
                buyBtn.disabled = true;
            }
            
            // 安全地移除之前的事件监听器并重新添加
            try {
                if (buyBtn.clickHandler) {
                    buyBtn.removeEventListener('click', buyBtn.clickHandler);
                }
                buyBtn.clickHandler = function() {
                    console.log('点击购买按钮:', skinId, price);
                    buySkin(skinId, price);
                };
                buyBtn.addEventListener('click', buyBtn.clickHandler);
            } catch (e) {
                console.error('添加购买按钮事件失败:', e);
            }
        }
    });
}

function buySkin(skinId, price) {
    console.log('执行购买皮肤函数:', skinId, '价格:', price, '当前游戏积分:', gamePoints);
    
    // 显示购买信息到界面
    const messageElement = document.createElement('div');
    messageElement.style.position = 'fixed';
    messageElement.style.top = '10px';
    messageElement.style.left = '50%';
    messageElement.style.transform = 'translateX(-50%)';
    messageElement.style.backgroundColor = 'rgba(0,0,0,0.7)';
    messageElement.style.color = 'white';
    messageElement.style.padding = '10px';
    messageElement.style.borderRadius = '5px';
    messageElement.style.zIndex = '1000';
    
    // 检查是否有足够的游戏积分
    if (gamePoints >= price) {
        // 扣除游戏积分
        gamePoints -= price;
        localStorage.setItem('snakeGamePoints', gamePoints);
        console.log('扣除游戏积分后剩余:', gamePoints);
        
        // 添加到已拥有皮肤列表
        if (!ownedSkins.includes(skinId)) {
            ownedSkins.push(skinId);
            localStorage.setItem('ownedSnakeSkins', JSON.stringify(ownedSkins));
            console.log('已添加皮肤到拥有列表:', ownedSkins);
        }
        
        // 自动选择新购买的皮肤
        selectSkin(skinId);
        
        // 更新商店显示
        updateSkinShop();
        
        messageElement.textContent = '购买成功! 剩余游戏积分: ' + gamePoints;
        console.log('购买成功! 剩余游戏积分:', gamePoints);
    } else {
        messageElement.textContent = '游戏积分不足，无法购买';
        console.log('游戏积分不足，无法购买');
    }
    
    // 添加消息到页面并设置自动消失
    document.body.appendChild(messageElement);
    setTimeout(() => {
        document.body.removeChild(messageElement);
    }, 3000);
}

function selectSkin(skinId) {
    // 设置当前皮肤
    currentSkin = skinId;
    localStorage.setItem('currentSnakeSkin', skinId);
    
    // 更新商店显示
    updateSkinShop();
    
    // 如果游戏正在进行，更新蛇的外观
    if (gameRunning && !isPaused) {
        drawGame();
    }
}

// 创建盲盒
function createPowerBox() {
    // 计算可能的位置数量
    const gridWidth = canvas.width / gridSize;
    const gridHeight = canvas.height / gridSize;
    
    // 限制盲盒数量最多为3个
    if (powerBoxes.length >= 3) return;
    
    let boxPosition;
    let isValidPosition;
    
    // 循环直到找到一个不在蛇身上、墙壁上和食物上的位置
    do {
        isValidPosition = true;
        boxPosition = {
            x: Math.floor(Math.random() * gridWidth) * gridSize,
            y: Math.floor(Math.random() * gridHeight) * gridSize
        };
        
        // 检查盲盒是否在蛇身上
        for (let i = 0; i < snake.length; i++) {
            if (boxPosition.x === snake[i].x && boxPosition.y === snake[i].y) {
                isValidPosition = false;
                break;
            }
        }
        
        // 检查盲盒是否在墙壁上
        if (isValidPosition) {
            for (let i = 0; i < walls.length; i++) {
                if (boxPosition.x === walls[i].x && boxPosition.y === walls[i].y) {
                    isValidPosition = false;
                    break;
                }
            }
        }
        
        // 检查盲盒是否在食物上
        if (isValidPosition && boxPosition.x === food.x && boxPosition.y === food.y) {
            isValidPosition = false;
        }
        
        // 检查盲盒是否在其他盲盒上
        if (isValidPosition) {
            for (let i = 0; i < powerBoxes.length; i++) {
                if (boxPosition.x === powerBoxes[i].x && boxPosition.y === powerBoxes[i].y) {
                    isValidPosition = false;
                    break;
                }
            }
        }
    } while (!isValidPosition);
    
    // 随机选择一种超能力类型
    const powerType = powerTypes[Math.floor(Math.random() * powerTypes.length)];
    
    // 创建盲盒对象
    const powerBox = {
        x: boxPosition.x,
        y: boxPosition.y,
        color: powerType.color,
        type: powerType.name,
        duration: powerType.duration,
        createdAt: Date.now(),
        lifespan: 15000, // 盲盒存在15秒
        blinking: false,
        blinkStart: 0
    };
    
    powerBoxes.push(powerBox);
}

// 检查是否吃到盲盒
function checkPowerBox() {
    const head = snake[0];
    
    // 检查是否吃到盲盒
    for (let i = 0; i < powerBoxes.length; i++) {
        if (head.x === powerBoxes[i].x && head.y === powerBoxes[i].y) {
            // 激活超能力
            activatePower(powerBoxes[i]);
            
            // 移除盲盒
            powerBoxes.splice(i, 1);
            return;
        }
    }
}

// 激活超能力
function activatePower(powerBox) {
    // 清除之前的超能力计时器
    clearInterval(powerInterval);
    
    // 设置当前超能力
    activePower = {
        name: powerBox.type,
        color: powerBox.color
    };
    
    // 设置超能力持续时间
    powerDuration = powerBox.duration;
    
    // 应用超能力效果
    applyPowerEffect(activePower.name);
    
    // 开始超能力计时器
    powerInterval = setInterval(function() {
        // 减少持续时间
        powerDuration -= 100;
        
        // 如果超能力结束
        if (powerDuration <= 0) {
            // 移除超能力效果
            removePowerEffect(activePower.name);
            
            // 清除超能力
            activePower = null;
            clearInterval(powerInterval);
        }
    }, 100);
}

// 应用超能力效果
function applyPowerEffect(powerName) {
    switch(powerName) {
        case '加速':
            // 加快游戏速度
            const originalSpeed = gameSpeed;
            gameSpeed = Math.max(50, gameSpeed - 30);
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
            break;
        case '减速':
            // 减慢游戏速度
            gameSpeed += 30;
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
            break;
        // 其他超能力效果在碰撞检测和得分计算中处理
    }
}

// 移除超能力效果
function removePowerEffect(powerName) {
    switch(powerName) {
        case '加速':
        case '减速':
            // 恢复原始游戏速度
            gameSpeed = 100;
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
            break;
        // 其他超能力效果会自动结束
    }
}

// 更新盲盒状态
function updatePowerBoxes() {
    const currentTime = Date.now();
    
    // 更新每个盲盒的状态
    for (let i = powerBoxes.length - 1; i >= 0; i--) {
        const box = powerBoxes[i];
        const elapsedTime = currentTime - box.createdAt;
        
        // 如果盲盒存在时间超过生命周期，则移除
        if (elapsedTime >= box.lifespan) {
            powerBoxes.splice(i, 1);
            continue;
        }
        
        // 如果盲盒即将消失（最后3秒），开始闪烁
        if (elapsedTime >= box.lifespan - 3000 && !box.blinking) {
            box.blinking = true;
            box.blinkStart = currentTime;
        }
    }
}