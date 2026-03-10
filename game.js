// 游戏核心逻辑
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 游戏状态
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    ACCEPT: 'accept',
    ENDING: 'ending'
};

let currentState = GameState.MENU;
let painValue = 0;
const MAX_PAIN = 100;
let selectedTool = 0;
let gameLoopId;
let combo = 0;
let lastHitTime = 0;
let totalHits = 0;
let gameStartTime = 0;
let rejectCount = 0;
let toolUsage = [0, 0, 0, 0, 0, 0];

// 工具定义（基础伤害降低60%）
const tools = [
    { name: '巴掌', icon: '👋', damage: 2, color: '#ff9999', desc: '扇向脸颊' },
    { name: '锤子', icon: '🔨', damage: 4, color: '#999999', desc: '重击头部' },
    { name: '钢针', icon: '🪡', damage: 3, color: '#cccccc', desc: '刺向身体' },
    { name: '痒痒挠', icon: '🪶', damage: 1, color: '#ffcc99', desc: '挠痒痒' },
    { name: '电击棒', icon: '⚡', damage: 6, color: '#ffff00', desc: '电击' },
    { name: '臭鸡蛋', icon: '🥚', damage: 2, color: '#99cc66', desc: '投掷' }
];

// 基础伤害值（用于重置）
const baseToolDamages = [2, 4, 3, 1, 6, 2];

// 多轮回配置
let maxPainConfig = {
    base: 100,
    multiplier: 1  // 每轮回翻倍
};

// 审稿人状态
const reviewer = {
    x: 450,
    y: 350,
    headRotation: 0,
    bodyShake: 0,
    tears: [],
    sweat: [],
    stars: [],
    isCrying: false,
    isLaughing: false,
    isElectrocuted: false,
    eggOnFace: false,
    deflateLevel: 0,
    bagDamage: 0
};

// 粒子系统
let particles = [];
let floatingTexts = [];

// 工具按钮位置
const toolButtons = [];
const TOOL_BUTTON_SIZE = 70;
const TOOL_BUTTON_MARGIN = 20;

// 初始化工具按钮位置
function initToolButtons() {
    toolButtons.length = 0;
    const totalWidth = tools.length * TOOL_BUTTON_SIZE + (tools.length - 1) * TOOL_BUTTON_MARGIN;
    const startX = (canvas.width - totalWidth) / 2;
    const y = canvas.height - 100;
    
    for (let i = 0; i < tools.length; i++) {
        toolButtons.push({
            x: startX + i * (TOOL_BUTTON_SIZE + TOOL_BUTTON_MARGIN),
            y: y,
            width: TOOL_BUTTON_SIZE,
            height: TOOL_BUTTON_SIZE,
            toolIndex: i
        });
    }
}

// 开始游戏
function startGame() {
    document.getElementById('startScreen').classList.add('hidden');
    currentState = GameState.PLAYING;
    painValue = 0;
    combo = 0;
    totalHits = 0;
    gameStartTime = Date.now();
    rejectCount = 0;
    toolUsage = [0, 0, 0, 0, 0, 0];
    // 重置痛苦值上限
    maxPainConfig.multiplier = 1;
    // 重置工具伤害
    tools.forEach((tool, i) => {
        tool.damage = baseToolDamages[i];
    });
    resetReviewer();
    initToolButtons();
    gameLoop();
}

// 重置审稿人状态
function resetReviewer() {
    reviewer.headRotation = 0;
    reviewer.bodyShake = 0;
    reviewer.tears = [];
    reviewer.sweat = [];
    reviewer.stars = [];
    reviewer.isCrying = false;
    reviewer.isLaughing = false;
    reviewer.isElectrocuted = false;
    reviewer.eggOnFace = false;
    reviewer.deflateLevel = rejectCount * 0.1;
    reviewer.bagDamage = rejectCount * 0.3;
}

// 游戏主循环
function gameLoop() {
    if (currentState !== GameState.PLAYING) return;
    
    update();
    render();
    gameLoopId = requestAnimationFrame(gameLoop);
}

// 更新游戏逻辑
function update() {
    // 更新审稿人动画
    if (reviewer.headRotation > 0) reviewer.headRotation -= 2;
    if (reviewer.headRotation < 0) reviewer.headRotation += 2;
    if (reviewer.bodyShake > 0) reviewer.bodyShake -= 1;
    
    // 更新粒子
    particles = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.3;
        p.life -= 0.02;
        return p.life > 0;
    });
    
    // 更新浮动文字
    floatingTexts = floatingTexts.filter(t => {
        t.y -= 1;
        t.life -= 0.02;
        return t.life > 0;
    });
    
    // 更新眼泪
    reviewer.tears = reviewer.tears.filter(t => {
        t.y += t.speed;
        t.life -= 0.01;
        return t.life > 0 && t.y < reviewer.y + 80;
    });
    
    // 连击衰减
    if (Date.now() - lastHitTime > 2000) {
        combo = 0;
    }
}

// 渲染游戏画面
function render() {
    // 清空画布
    ctx.fillStyle = '#2d2d44';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制背景效果
    drawBackground();
    
    // 绘制痛苦值进度条
    drawPainBar();
    
    // 绘制审稿人
    drawReviewer();
    
    // 绘制粒子效果
    drawParticles();
    
    // 绘制浮动文字
    drawFloatingTexts();
    
    // 绘制工具栏
    drawToolBar();
    
    // 绘制连击数
    if (combo > 1) {
        drawCombo();
    }
}

// 绘制背景
function drawBackground() {
    // 痛苦值影响背景颜色
    const painRatio = painValue / MAX_PAIN;
    const r = Math.floor(45 + painRatio * 50);
    const g = Math.floor(45 - painRatio * 20);
    const b = Math.floor(68 - painRatio * 30);
    
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, `rgb(${r}, ${g}, ${b})`);
    gradient.addColorStop(1, '#1a1a2e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制"PEER REVIEW"霓虹灯牌
    ctx.save();
    ctx.font = 'bold 24px Microsoft YaHei';
    ctx.textAlign = 'center';
    const flicker = Math.random() > 0.95 ? 0.5 : 1;
    ctx.fillStyle = `rgba(255, 100, 100, ${flicker})`;
    ctx.shadowColor = '#ff4444';
    ctx.shadowBlur = 20;
    ctx.fillText('PEER REVIEW', canvas.width / 2, 50);
    ctx.restore();
}

// 绘制痛苦值进度条
// 获取当前回合的痛苦值上限
function getCurrentMaxPain() {
    return maxPainConfig.base * maxPainConfig.multiplier;
}

function drawPainBar() {
    const barWidth = 400;
    const barHeight = 30;
    const x = (canvas.width - barWidth) / 2;
    const y = 80;
    const currentMaxPain = getCurrentMaxPain();
    
    // 背景
    ctx.fillStyle = '#333';
    ctx.fillRect(x, y, barWidth, barHeight);
    
    // 进度
    const progress = Math.min((painValue / currentMaxPain) * barWidth, barWidth);
    const painRatio = painValue / currentMaxPain;
    
    // 颜色渐变：粉红 -> 深红
    const r = 255;
    const g = Math.floor(150 - painRatio * 100);
    const b = Math.floor(150 - painRatio * 150);
    
    const gradient = ctx.createLinearGradient(x, y, x + progress, y);
    gradient.addColorStop(0, `rgb(${r}, ${g + 50}, ${b + 50})`);
    gradient.addColorStop(1, `rgb(${r}, ${g}, ${b})`);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, progress, barHeight);
    
    // 边框
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, barWidth, barHeight);
    
    // 标签
    ctx.fillStyle = '#fff';
    ctx.font = '14px Microsoft YaHei';
    ctx.textAlign = 'center';
    ctx.fillText(`痛苦值: ${painValue}/${currentMaxPain}`, canvas.width / 2, y + 20);
    
    // 显示当前轮回
    if (rejectCount > 0) {
        ctx.fillStyle = '#ff6666';
        ctx.font = '12px Microsoft YaHei';
        ctx.fillText(`第 ${rejectCount + 1} 轮 (痛苦值×${maxPainConfig.multiplier})`, canvas.width / 2, y - 25);
    }
    
    // 阶段提示
    let stageText = '';
    if (painRatio < 0.3) stageText = '挣扎中...';
    else if (painRatio < 0.6) stageText = '求饶中...';
    else if (painRatio < 0.9) stageText = '濒临崩溃...';
    else stageText = '即将投降!';
    
    ctx.fillStyle = `rgba(255, 100, 100, ${0.5 + painRatio * 0.5})`;
    ctx.fillText(stageText, canvas.width / 2, y - 10);
}

// 绘制审稿人
function drawReviewer() {
    ctx.save();
    
    const x = reviewer.x;
    const y = reviewer.y;
    const shakeX = (Math.random() - 0.5) * reviewer.bodyShake;
    const shakeY = (Math.random() - 0.5) * reviewer.bodyShake;
    
    ctx.translate(x + shakeX, y + shakeY);
    
    // 凳子
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(-40, 100, 80, 100);
    ctx.fillRect(-50, 190, 100, 15);
    
    // 腿（被绑）
    ctx.strokeStyle = '#4a4a4a';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(-30, 100);
    ctx.lineTo(-35, 180);
    ctx.moveTo(30, 100);
    ctx.lineTo(35, 180);
    ctx.stroke();
    
    // 绑腿绳
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-38, 160);
    ctx.lineTo(-32, 160);
    ctx.moveTo(32, 160);
    ctx.lineTo(38, 160);
    ctx.stroke();
    
    // 身体（肥胖）
    const bodyWidth = 100 - reviewer.deflateLevel * 20;
    const bodyHeight = 90 - reviewer.deflateLevel * 10;
    
    // 衬衫
    ctx.fillStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.ellipse(0, 50, bodyWidth / 2, bodyHeight / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 衬衫褶皱
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, 30);
    ctx.quadraticCurveTo(0, 40, 20, 30);
    ctx.moveTo(-25, 60);
    ctx.quadraticCurveTo(0, 70, 25, 60);
    ctx.stroke();
    
    // 手臂（被绑在后面）
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-bodyWidth / 2 + 5, 40);
    ctx.quadraticCurveTo(-bodyWidth / 2 - 20, 60, -bodyWidth / 2 + 5, 80);
    ctx.moveTo(bodyWidth / 2 - 5, 40);
    ctx.quadraticCurveTo(bodyWidth / 2 + 20, 60, bodyWidth / 2 - 5, 80);
    ctx.stroke();
    
    // 绑手绳
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-bodyWidth / 2 - 5, 60);
    ctx.lineTo(bodyWidth / 2 + 5, 60);
    ctx.stroke();
    
    // 头部（带旋转）
    ctx.save();
    ctx.rotate(reviewer.headRotation * Math.PI / 180);
    
    // 脖子
    ctx.fillStyle = '#fdbcb4';
    ctx.fillRect(-15, -10, 30, 20);
    
    // 头
    ctx.fillStyle = '#fdbcb4';
    ctx.beginPath();
    ctx.arc(0, -35, 35, 0, Math.PI * 2);
    ctx.fill();
    
    // 黑色袋子
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(0, -35, 36, Math.PI, 0);
    ctx.lineTo(36, -35);
    ctx.lineTo(-36, -35);
    ctx.fill();
    
    // 袋子破损效果
    if (reviewer.bagDamage > 0) {
        ctx.fillStyle = '#2d2d2d';
        for (let i = 0; i < reviewer.bagDamage * 3; i++) {
            const angle = Math.random() * Math.PI;
            const dist = 30 + Math.random() * 5;
            ctx.beginPath();
            ctx.arc(Math.cos(angle) * dist, -35 + Math.sin(angle) * dist * 0.5, 2 + Math.random() * 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    // 袋子上的表情
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 3;
    
    // 左眼（哭泣）
    ctx.beginPath();
    ctx.arc(-12, -40, 6, 0, Math.PI * 2);
    ctx.stroke();
    
    // 右眼（哭泣）
    ctx.beginPath();
    ctx.arc(12, -40, 6, 0, Math.PI * 2);
    ctx.stroke();
    
    // 眼泪
    if (reviewer.isCrying || painValue > 30) {
        ctx.fillStyle = '#66ccff';
        ctx.beginPath();
        ctx.arc(-12, -32, 3, 0, Math.PI * 2);
        ctx.arc(12, -32, 3, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 嘴巴（根据痛苦值变化）
    ctx.beginPath();
    if (reviewer.isLaughing) {
        // 大笑
        ctx.arc(0, -25, 10, 0, Math.PI);
    } else if (painValue > 70) {
        // 痛苦大喊
        ctx.ellipse(0, -25, 8, 12, 0, 0, Math.PI * 2);
    } else if (painValue > 40) {
        // 痛苦
        ctx.arc(0, -20, 8, Math.PI, 0);
    } else {
        // 平静
        ctx.moveTo(-8, -25);
        ctx.lineTo(8, -25);
    }
    ctx.stroke();
    
    // 臭鸡蛋效果
    if (reviewer.eggOnFace) {
        ctx.fillStyle = '#99cc66';
        ctx.beginPath();
        ctx.arc(-20, -50, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffff99';
        ctx.beginPath();
        ctx.arc(-18, -48, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // 蛋液流下
        ctx.strokeStyle = '#99cc66';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-20, -42);
        ctx.quadraticCurveTo(-25, -30, -22, -20);
        ctx.stroke();
    }
    
    // 电击效果
    if (reviewer.isElectrocuted) {
        ctx.strokeStyle = '#ffff00';
        ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo(-30 + Math.random() * 60, -60 + Math.random() * 40);
            ctx.lineTo(-30 + Math.random() * 60, -60 + Math.random() * 40);
            ctx.stroke();
        }
    }
    
    // 眩晕星星
    reviewer.stars.forEach(star => {
        ctx.fillStyle = '#ffff00';
        ctx.font = '20px Arial';
        ctx.fillText('⭐', star.x, star.y);
    });
    
    ctx.restore(); // 头部旋转
    ctx.restore(); // 整体位置
    
    // 绘制眼泪粒子
    reviewer.tears.forEach(tear => {
        ctx.fillStyle = 'rgba(102, 204, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(tear.x, tear.y, tear.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

// 绘制粒子效果
function drawParticles() {
    particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
}

// 绘制浮动文字
function drawFloatingTexts() {
    floatingTexts.forEach(t => {
        ctx.save();
        ctx.globalAlpha = t.life;
        ctx.fillStyle = t.color;
        ctx.font = `bold ${t.size}px Microsoft YaHei`;
        ctx.textAlign = 'center';
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
    });
}

// 绘制工具栏
function drawToolBar() {
    const y = canvas.height - 100;
    
    toolButtons.forEach((btn, i) => {
        const isSelected = i === selectedTool;
        const tool = tools[i];
        
        // 按钮背景
        ctx.fillStyle = isSelected ? tool.color : '#444';
        if (isSelected) {
            ctx.shadowColor = tool.color;
            ctx.shadowBlur = 20;
        }
        
        // 圆形按钮
        ctx.beginPath();
        ctx.arc(btn.x + btn.width / 2, btn.y + btn.height / 2, btn.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // 边框
        ctx.strokeStyle = isSelected ? '#fff' : '#666';
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.stroke();
        
        // 图标
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(tool.icon, btn.x + btn.width / 2, btn.y + btn.height / 2);
        
        // 工具名称
        ctx.font = '12px Microsoft YaHei';
        ctx.fillStyle = '#aaa';
        ctx.fillText(tool.name, btn.x + btn.width / 2, btn.y + btn.height + 15);
        
        // 伤害值
        ctx.font = '10px Microsoft YaHei';
        ctx.fillStyle = '#ff6666';
        ctx.fillText(`+${tool.damage}`, btn.x + btn.width / 2, btn.y + btn.height + 28);
    });
}

// 绘制连击数
function drawCombo() {
    ctx.save();
    ctx.font = 'bold 36px Microsoft YaHei';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffaa00';
    ctx.shadowColor = '#ff6600';
    ctx.shadowBlur = 10;
    ctx.fillText(`${combo} 连击!`, canvas.width / 2, 200);
    
    // 连击加成提示
    let bonus = '';
    if (combo >= 5) bonus = '+50%';
    else if (combo >= 4) bonus = '+40%';
    else if (combo >= 3) bonus = '+30%';
    else if (combo >= 2) bonus = '+20%';
    
    if (bonus) {
        ctx.font = '18px Microsoft YaHei';
        ctx.fillStyle = '#ff6600';
        ctx.fillText(`伤害加成 ${bonus}`, canvas.width / 2, 230);
    }
    ctx.restore();
}

// 鼠标点击事件
canvas.addEventListener('click', (e) => {
    if (currentState !== GameState.PLAYING) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // 检查是否点击工具按钮
    for (let btn of toolButtons) {
        const dx = x - (btn.x + btn.width / 2);
        const dy = y - (btn.y + btn.height / 2);
        if (Math.sqrt(dx * dx + dy * dy) < btn.width / 2) {
            selectedTool = btn.toolIndex;
            return;
        }
    }
    
    // 检查是否点击审稿人
    const dx = x - reviewer.x;
    const dy = y - reviewer.y;
    if (Math.sqrt(dx * dx + dy * dy) < 100) {
        hitReviewer();
    }
});

// 鼠标移动事件（改变光标）
canvas.addEventListener('mousemove', (e) => {
    if (currentState !== GameState.PLAYING) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // 检查是否在审稿人身上
    const dx = x - reviewer.x;
    const dy = y - reviewer.y;
    if (Math.sqrt(dx * dx + dy * dy) < 100) {
        canvas.style.cursor = 'pointer';
    } else {
        canvas.style.cursor = 'default';
    }
});

// 击打审稿人
function hitReviewer() {
    const tool = tools[selectedTool];
    const now = Date.now();
    
    // 连击计算
    if (now - lastHitTime < 1000) {
        combo++;
    } else {
        combo = 1;
    }
    lastHitTime = now;
    
    // 计算伤害（含连击加成）
    let damage = tool.damage;
    if (combo >= 5) damage *= 1.5;
    else if (combo >= 4) damage *= 1.4;
    else if (combo >= 3) damage *= 1.3;
    else if (combo >= 2) damage *= 1.2;
    
    damage = Math.floor(damage);
    painValue = Math.min(painValue + damage, MAX_PAIN);
    totalHits++;
    toolUsage[selectedTool]++;
    
    // 触发工具特效
    applyToolEffect(selectedTool);
    
    // 添加浮动文字
    floatingTexts.push({
        text: `+${damage}`,
        x: reviewer.x + (Math.random() - 0.5) * 60,
        y: reviewer.y - 50,
        color: '#ff4444',
        size: 24,
        life: 1
    });
    
    // 添加粒子
    for (let i = 0; i < 8; i++) {
        particles.push({
            x: reviewer.x + (Math.random() - 0.5) * 60,
            y: reviewer.y - 30 + (Math.random() - 0.5) * 40,
            vx: (Math.random() - 0.5) * 10,
            vy: -Math.random() * 10,
            size: 3 + Math.random() * 4,
            color: tool.color,
            life: 1
        });
    }
    
    // 检查是否达到ACCEPT（使用当前痛苦值上限）
    if (painValue >= getCurrentMaxPain()) {
        triggerAccept();
    }
}

// 工具特效
function applyToolEffect(toolIndex) {
    switch(toolIndex) {
        case 0: // 巴掌
            reviewer.headRotation = Math.random() > 0.5 ? 30 : -30;
            reviewer.bodyShake = 10;
            // 10%概率暴击
            if (Math.random() < 0.1) {
                reviewer.headRotation *= 2;
                floatingTexts.push({
                    text: '暴击!',
                    x: reviewer.x,
                    y: reviewer.y - 100,
                    color: '#ff0000',
                    size: 28,
                    life: 1
                });
            }
            break;
            
        case 1: // 锤子
            reviewer.headRotation = 15;
            reviewer.bodyShake = 20;
            reviewer.isCrying = true;
            // 添加眼泪
            for (let i = 0; i < 3; i++) {
                reviewer.tears.push({
                    x: reviewer.x + (Math.random() - 0.5) * 40,
                    y: reviewer.y - 40,
                    size: 4,
                    speed: 2 + Math.random() * 2,
                    life: 1
                });
            }
            setTimeout(() => reviewer.isCrying = false, 1000);
            break;
            
        case 2: // 钢针
            reviewer.bodyShake = 15;
            // 积累5次后漏气
            if (toolUsage[2] % 5 === 0) {
                reviewer.deflateLevel = Math.min(reviewer.deflateLevel + 0.2, 1);
                floatingTexts.push({
                    text: '漏气!',
                    x: reviewer.x,
                    y: reviewer.y - 80,
                    color: '#cccccc',
                    size: 24,
                    life: 1
                });
            }
            break;
            
        case 3: // 痒痒挠
            reviewer.isLaughing = true;
            reviewer.bodyShake = 5;
            setTimeout(() => reviewer.isLaughing = false, 800);
            break;
            
        case 4: // 电击棒
            reviewer.isElectrocuted = true;
            reviewer.bodyShake = 25;
            setTimeout(() => reviewer.isElectrocuted = false, 500);
            // 20%概率装死
            if (Math.random() < 0.2) {
                setTimeout(() => {
                    floatingTexts.push({
                        text: '装死中...',
                        x: reviewer.x,
                        y: reviewer.y - 80,
                        color: '#888',
                        size: 20,
                        life: 1
                    });
                }, 500);
            }
            break;
            
        case 5: // 臭鸡蛋
            reviewer.eggOnFace = true;
            reviewer.bodyShake = 8;
            setTimeout(() => reviewer.eggOnFace = false, 3000);
            break;
    }
}

// 触发ACCEPT
function triggerAccept() {
    currentState = GameState.ACCEPT;
    document.getElementById('acceptScreen').classList.remove('hidden');
}

// 选择结局
function chooseEnding(choice) {
    document.getElementById('acceptScreen').classList.add('hidden');
    document.getElementById('endScreen').classList.remove('hidden');
    currentState = GameState.ENDING;
    
    const endTitle = document.getElementById('endTitle');
    const endStats = document.getElementById('endStats');
    const gameTime = Math.floor((Date.now() - gameStartTime) / 1000);
    
    if (choice === 'publish') {
        endTitle.textContent = '🎉 论文发表!';
        endTitle.style.color = '#44ff44';
        endStats.innerHTML = `
            <p>你与审稿人达成了和解</p>
            <p>总攻击次数: ${totalHits}</p>
            <p>最高连击: ${combo}</p>
            <p>游戏用时: ${gameTime}秒</p>
            <p>审稿人留言: "下次...下次我一定好好审..."</p>
        `;
    } else {
        rejectCount++;
        const nextRoundPain = maxPainConfig.base * maxPainConfig.multiplier * 2;
        endTitle.textContent = '😈 继续折磨!';
        endTitle.style.color = '#ff4444';
        endStats.innerHTML = `
            <p>你选择继续惩罚审稿人</p>
            <p>当前轮回: 第${rejectCount}轮</p>
            <p>审稿人已进入绝望模式</p>
            <p>下一轮痛苦值上限: ${nextRoundPain} (×2)</p>
            <p>下一轮所有伤害+10%</p>
            <p>审稿人: "Re...Reject..."</p>
        `;
        
        // 修改按钮为继续游戏
        const btn = document.querySelector('#endScreen .btn');
        btn.textContent = '继续折磨';
        btn.onclick = continueGame;
    }
}

// 继续游戏（撤稿后）
function continueGame() {
    document.getElementById('endScreen').classList.add('hidden');
    painValue = 0;
    currentState = GameState.PLAYING;
    resetReviewer();
    
    // 痛苦值上限翻倍
    maxPainConfig.multiplier *= 2;
    
    // 增加所有工具伤害10%
    tools.forEach(tool => {
        tool.damage = Math.ceil(tool.damage * 1.1);
    });
    
    gameLoop();
}

// 重新开始游戏
function restartGame() {
    document.getElementById('endScreen').classList.add('hidden');
    
    // 重置工具伤害为基础值
    tools.forEach((tool, i) => {
        tool.damage = baseToolDamages[i];
    });
    
    rejectCount = 0;
    startGame();
}

// 初始化
initToolButtons();
