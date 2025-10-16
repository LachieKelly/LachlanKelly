// Casino Royale - Main JavaScript File
class CasinoGame {
    constructor() {
        this.user = {
            name: '',
            avatar: '',
            balance: 500.00
        };
        this.currentGame = null;
        this.avatars = ['🎮', '🎯', '🎲', '🎪', '🎭', '🎨', '🎸', '🎺', '🎻', '🎹', '🎤', '🎧', '🎵', '🎶', '🎼', '🎵'];
        this.lastMessageId = 0;
        this.userBalances = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.populateAvatars();
        this.showProfileModal();

        // Chat polling
        this.chatPollingInterval = null;
    }

    setupEventListeners() {
        // Profile setup
        document.getElementById('username').addEventListener('input', this.validateProfile.bind(this));
        document.getElementById('startGame').addEventListener('click', this.startGame.bind(this));
        document.getElementById('changeProfile').addEventListener('click', this.showProfileModal.bind(this));
        // Chat toggle
        const toggleChatBtn = document.getElementById('toggleChat');
        if (toggleChatBtn) toggleChatBtn.addEventListener('click', this.openChat.bind(this));

        // Direct chat button handlers (preferred)
        const closeBtn = document.getElementById('closeChat');
        const sendBtn = document.getElementById('sendChat');
        if (closeBtn) closeBtn.addEventListener('click', this.closeChat.bind(this));
        if (sendBtn) sendBtn.addEventListener('click', this.sendChatMessage.bind(this));
        // Send money button
        const sendMoneyBtn = document.getElementById('sendMoneyBtn');
        if (sendMoneyBtn) sendMoneyBtn.addEventListener('click', this.handleSendMoney.bind(this));

        // Chat buttons (delegated because chat elements are added after load)
        // Fallback delegation using closest() to handle clicks on child nodes
        document.addEventListener('click', (e) => {
            const closeTarget = e.target.closest ? e.target.closest('#closeChat') : null;
            const sendTarget = e.target.closest ? e.target.closest('#sendChat') : null;
            if (closeTarget) this.closeChat();
            if (sendTarget) this.sendChatMessage();
        });

        // Enter key to send
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const chatInput = document.getElementById('chatInput');
                if (chatInput && document.getElementById('chatPanel') && !document.getElementById('chatPanel').classList.contains('hidden')) {
                    this.sendChatMessage();
                }
            }
        });

        // Game selection (delegated) - ensures cards added/modified later still work
        const gamesGrid = document.querySelector('.games-grid');
        if (gamesGrid) {
            gamesGrid.addEventListener('click', (e) => {
                const card = e.target.closest('.game-card');
                if (!card) return;
                if (card.classList.contains('locked')) return; // locked
                const game = card.dataset.game;
                if (game) this.selectGame(game);
            });
        }

        // Back to menu
        document.getElementById('backToMenu').addEventListener('click', this.backToMenu.bind(this));

    }

    populateAvatars() {
        const avatarGrid = document.getElementById('avatarGrid');
        avatarGrid.innerHTML = '';
        
        this.avatars.forEach((avatar, index) => {
            const avatarOption = document.createElement('div');
            avatarOption.className = 'avatar-option';
            avatarOption.textContent = avatar;
            avatarOption.dataset.avatar = avatar;
            avatarOption.addEventListener('click', () => this.selectAvatar(avatarOption));
            avatarGrid.appendChild(avatarOption);
        });
    }

    selectAvatar(avatarElement) {
        document.querySelectorAll('.avatar-option').forEach(option => {
            option.classList.remove('selected');
        });
        avatarElement.classList.add('selected');
        this.user.avatar = avatarElement.dataset.avatar;
        this.validateProfile();
    }

    validateProfile() {
        const username = document.getElementById('username').value.trim();
        const startButton = document.getElementById('startGame');
        
        if (username.length >= 2 && this.user.avatar) {
            this.user.name = username;
            startButton.disabled = false;
        } else {
            startButton.disabled = true;
        }
    }

    showProfileModal() {
        document.getElementById('profileModal').classList.remove('hidden');
        document.getElementById('mainGame').classList.add('hidden');
    }

    async startGame() {
        document.getElementById('profileModal').classList.add('hidden');
        document.getElementById('mainGame').classList.remove('hidden');
        
        // Immediately update display so chosen name and avatar show right away
        this.updateUserDisplay();
        
        // Sync balance with server
        if (this.user.name) {
            const serverBalance = await this.getUserBalance(this.user.name);
            this.user.balance = serverBalance;
            this.updateUserDisplay();
        }
    }

    updateUserDisplay() {
        document.getElementById('userName').textContent = this.user.name;
        document.getElementById('userAvatar').textContent = this.user.avatar;
        document.getElementById('walletAmount').textContent = `$${this.user.balance.toFixed(2)}`;
    }

    selectGame(gameType) {
        this.currentGame = gameType;
        document.getElementById('gameArea').classList.remove('hidden');
        document.querySelector('.game-main').classList.add('hidden');
        
        const gameTitle = document.getElementById('currentGameTitle');
        const gameContent = document.getElementById('gameContent');
        // Clear previous game content to prevent leftover DOM from other games
        gameContent.innerHTML = '';
        
        switch(gameType) {
            case 'roulette':
                gameTitle.textContent = 'Roulette';
                this.loadRouletteGame();
                break;
            case 'horse':
                gameTitle.textContent = 'Horse Racing';
                this.loadHorseGame();
                break;
            case 'blackjack':
                gameTitle.textContent = 'Blackjack';
                this.loadBlackjackGame();
                break;
            case 'slots':
                gameTitle.textContent = 'Slot Machine';
                this.loadSlotGame();
                break;
            case 'mines':
                gameTitle.textContent = 'Mines';
                this.loadMinesGame();
                break;
        }
    }
    
    backToMenu() {
        document.getElementById('gameArea').classList.add('hidden');
        document.querySelector('.game-main').classList.remove('hidden');
        this.currentGame = null;
    }

    async updateBalance(amount, reason = '') {
        this.user.balance += amount;
        console.log(`Balance updated by ${amount}, new balance: ${this.user.balance}`);
        this.updateUserDisplay();
        
        // Update balance on server
        if (this.user.name) {
            const serverBalance = await this.updateUserBalance(this.user.name, amount);
            // Sync local balance with server balance
            this.user.balance = serverBalance;
            this.updateUserDisplay();
        }
        
        // Send win notification to chat if it's a win and reason is provided
        if (amount > 0 && reason) {
            await this.sendWinNotification(amount, reason);
        }
    }

    canAfford(amount) {
        return this.user.balance >= amount;
    }

    // Roulette Game
    loadRouletteGame() {
        const gameContent = document.getElementById('gameContent');
        gameContent.innerHTML = `
            <div class="game-content">
                <div class="roulette-table">
                    <div class="roulette-wheel-container">
                        <div class="roulette-wheel" id="rouletteWheel">
                            <div class="wheel-center">
                                <div class="wheel-spindle"></div>
                            </div>
                            <div class="wheel-numbers" id="wheelNumbers"></div>
                        </div>
                        <div class="roulette-pointer"></div>
                    </div>
                    
                    <div class="betting-table">
                        <div class="betting-controls">
                            <div class="bet-input-group">
                                <label for="rouletteBet">Bet Amount:</label>
                                <input type="number" id="rouletteBet" min="1" max="${this.user.balance}" value="10">
                            </div>
                            <button class="game-btn spin-btn" id="spinRoulette">SPIN!</button>
                        </div>
                        
                        <div class="betting-grid">
                            <div class="zero-section">
                                <div class="bet-option zero-bet" data-bet="0">0</div>
                            </div>
                            
                            <div class="numbers-grid">
                                <div class="number-row">
                                    <div class="bet-option number-bet red" data-bet="3">3</div>
                                    <div class="bet-option number-bet black" data-bet="6">6</div>
                                    <div class="bet-option number-bet red" data-bet="9">9</div>
                                    <div class="bet-option number-bet red" data-bet="12">12</div>
                                    <div class="bet-option number-bet black" data-bet="15">15</div>
                                    <div class="bet-option number-bet red" data-bet="18">18</div>
                                    <div class="bet-option number-bet red" data-bet="21">21</div>
                                    <div class="bet-option number-bet black" data-bet="24">24</div>
                                    <div class="bet-option number-bet red" data-bet="27">27</div>
                                    <div class="bet-option number-bet red" data-bet="30">30</div>
                                    <div class="bet-option number-bet black" data-bet="33">33</div>
                                    <div class="bet-option number-bet black" data-bet="36">36</div>
                                </div>
                                <div class="number-row">
                                    <div class="bet-option number-bet black" data-bet="2">2</div>
                                    <div class="bet-option number-bet red" data-bet="5">5</div>
                                    <div class="bet-option number-bet black" data-bet="8">8</div>
                                    <div class="bet-option number-bet black" data-bet="11">11</div>
                                    <div class="bet-option number-bet red" data-bet="14">14</div>
                                    <div class="bet-option number-bet black" data-bet="17">17</div>
                                    <div class="bet-option number-bet black" data-bet="20">20</div>
                                    <div class="bet-option number-bet red" data-bet="23">23</div>
                                    <div class="bet-option number-bet black" data-bet="26">26</div>
                                    <div class="bet-option number-bet black" data-bet="29">29</div>
                                    <div class="bet-option number-bet red" data-bet="32">32</div>
                                    <div class="bet-option number-bet red" data-bet="35">35</div>
                                </div>
                                <div class="number-row">
                                    <div class="bet-option number-bet red" data-bet="1">1</div>
                                    <div class="bet-option number-bet black" data-bet="4">4</div>
                                    <div class="bet-option number-bet red" data-bet="7">7</div>
                                    <div class="bet-option number-bet black" data-bet="10">10</div>
                                    <div class="bet-option number-bet black" data-bet="13">13</div>
                                    <div class="bet-option number-bet red" data-bet="16">16</div>
                                    <div class="bet-option number-bet red" data-bet="19">19</div>
                                    <div class="bet-option number-bet black" data-bet="22">22</div>
                                    <div class="bet-option number-bet red" data-bet="25">25</div>
                                    <div class="bet-option number-bet black" data-bet="28">28</div>
                                    <div class="bet-option number-bet black" data-bet="31">31</div>
                                    <div class="bet-option number-bet red" data-bet="34">34</div>
                                </div>
                            </div>
                            
                            <div class="outside-bets">
                                <div class="bet-option outside-bet" data-bet="1-12">1st 12</div>
                                <div class="bet-option outside-bet" data-bet="13-24">2nd 12</div>
                                <div class="bet-option outside-bet" data-bet="25-36">3rd 12</div>
                            </div>
                            
                            <div class="even-money-bets">
                                <div class="bet-option even-bet" data-bet="1-18">1-18</div>
                                <div class="bet-option even-bet" data-bet="even">EVEN</div>
                                <div class="bet-option even-bet red" data-bet="red">RED</div>
                                <div class="bet-option even-bet black" data-bet="black">BLACK</div>
                                <div class="bet-option even-bet" data-bet="odd">ODD</div>
                                <div class="bet-option even-bet" data-bet="19-36">19-36</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div id="rouletteResult"></div>
            </div>
        `;

        this.setupRouletteEvents();
        this.setupRouletteWheel();
    }

    setupRouletteWheel() {
        const wheelNumbers = document.getElementById('wheelNumbers');
        const numbers = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
        
        numbers.forEach((number, index) => {
            const numberElement = document.createElement('div');
            numberElement.className = 'wheel-number';
            numberElement.textContent = number;
            numberElement.style.transform = `rotate(${index * 9.73}deg) translateY(-80px)`;
            wheelNumbers.appendChild(numberElement);
        });
    }

    setupRouletteEvents() {
        const betOptions = document.querySelectorAll('.bet-option');
        const spinButton = document.getElementById('spinRoulette');
        const betInput = document.getElementById('rouletteBet');
        this.attachNumericFilter(betInput);

        betOptions.forEach(option => {
            option.addEventListener('click', () => {
                // Allow multiple selections for different bet types
                option.classList.toggle('selected');
            });
        });

        spinButton.addEventListener('click', () => {
            const selectedBets = document.querySelectorAll('.bet-option.selected');
            const betAmount = this.getSanitizedBet(betInput);

            if (selectedBets.length === 0 || isNaN(betAmount) || betAmount <= 0 || betAmount > this.user.balance) {
                alert('Please select at least one bet and enter a valid positive amount!');
                return;
            }

            this.spinRoulette(selectedBets, betAmount);
        });
    }

    spinRoulette(selectedBets, betAmount) {
        const wheel = document.getElementById('rouletteWheel');
        const resultDiv = document.getElementById('rouletteResult');
        const spinButton = document.getElementById('spinRoulette');

        spinButton.disabled = true;
        wheel.classList.add('spinning');
        this.updateBalance(-betAmount);

        setTimeout(() => {
            // Generate random number 0-36 (European roulette)
            const winningNumber = Math.floor(Math.random() * 37);
            wheel.classList.remove('spinning');
            
            // Calculate rotation to land on the winning number
            const rotation = this.getNumberRotation(winningNumber);
            wheel.style.transform = `rotate(${rotation}deg)`;
            
            // Check all selected bets
            let totalPayout = 0;
            let winningBets = [];
            let losingBets = [];

            selectedBets.forEach(bet => {
                const betType = bet.dataset.bet;
                const won = this.checkRouletteWin(betType, winningNumber);
                
                if (won) {
                    const payout = this.getRoulettePayout(betType, betAmount);
                    totalPayout += payout;
                    winningBets.push({ type: betType, payout: payout });
                } else {
                    losingBets.push(betType);
                }
            });

            if (totalPayout > 0) {
                this.updateBalance(totalPayout, 'Roulette');
                let resultHtml = `<div class="winning">🎉 Winning number: ${winningNumber}! 🎉<br>`;
                winningBets.forEach(bet => {
                    resultHtml += `✅ ${bet.type}: +$${bet.payout.toFixed(2)}<br>`;
                });
                resultHtml += `Total won: $${totalPayout.toFixed(2)}</div>`;
                resultDiv.innerHTML = resultHtml;
            } else {
                resultDiv.innerHTML = `<div class="losing">💸 Winning number: ${winningNumber}. You lost $${betAmount.toFixed(2)}.</div>`;
            }

            // Reset wheel and clear selections
            setTimeout(() => {
                wheel.style.transform = 'rotate(0deg)';
                selectedBets.forEach(bet => bet.classList.remove('selected'));
            }, 3000);

            spinButton.disabled = false;
        }, 3000);
    }

    getNumberRotation(number) {
        // Map numbers to their positions on the wheel (0-36)
        const positions = {
            0: 0, 32: 1, 15: 2, 19: 3, 4: 4, 21: 5, 2: 6, 25: 7, 17: 8, 34: 9, 6: 10, 27: 11, 13: 12, 36: 13, 11: 14, 30: 15, 8: 16, 23: 17, 10: 18, 5: 19, 24: 20, 16: 21, 33: 22, 1: 23, 20: 24, 14: 25, 31: 26, 9: 27, 22: 28, 18: 29, 29: 30, 7: 31, 28: 32, 12: 33, 35: 34, 3: 35, 26: 36
        };
        // Rotate to position the winning number at the top (pointer position)
        return -(positions[number] * 9.73) + 3600; // Add multiple spins for effect
    }


    checkRouletteWin(betType, number) {
        const redNumbers = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
        const blackNumbers = [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35];
        
        switch(betType) {
            case '0': return number === 0;
            case 'red': return redNumbers.includes(number);
            case 'black': return blackNumbers.includes(number);
            case 'even': return number !== 0 && number % 2 === 0;
            case 'odd': return number % 2 === 1;
            case '1-18': return number >= 1 && number <= 18;
            case '19-36': return number >= 19 && number <= 36;
            case '1-12': return number >= 1 && number <= 12;
            case '13-24': return number >= 13 && number <= 24;
            case '25-36': return number >= 25 && number <= 36;
            default: 
                // Individual number bet
                return parseInt(betType) === number;
        }
    }

    getRoulettePayout(betType, betAmount) {
        const payouts = {
            '0': 36, // Single number
            'red': 1, 'black': 1, 'even': 1, 'odd': 1, '1-18': 1, '19-36': 1, // Even money
            '1-12': 2, '13-24': 2, '25-36': 2 // Dozen bets
        };
        
        // Individual number bets (1-36)
        if (parseInt(betType) >= 1 && parseInt(betType) <= 36) {
            return (betAmount * 36) + betAmount; // 35:1 payout
        }
        
        const multiplier = payouts[betType] || 1;
        return (betAmount * multiplier) + betAmount;
    }

    // Horse Racing Game
    loadHorseGame() {
        const horses = [
            { name: 'Thunder Bolt', icon: '🐎', odds: 2.5, emoji: '🐎' },
            { name: 'Lightning Strike', icon: '⚡', odds: 3.0, emoji: '⚡' },
            { name: 'Storm Chaser', icon: '🌩️', odds: 4.0, emoji: '🌩️' },
            { name: 'Wind Runner', icon: '💨', odds: 5.0, emoji: '💨' }
        ];

        const gameContent = document.getElementById('gameContent');
        gameContent.innerHTML = `
            <div class="game-content">
                <div class="horse-race">
                    <div class="betting-controls">
                        <div class="bet-input-group">
                            <label for="horseBet">Bet Amount:</label>
                            <input type="number" id="horseBet" min="1" max="${this.user.balance}" value="10">
                        </div>
                    </div>
                    <div class="race-status" id="raceStatus">Select a horse and place your bet!</div>
                    <div class="race-track" id="raceTrack">
                        <div class="finish-line"></div>
                        ${horses.map((horse, index) => `
                            <div class="horse-lane" data-horse="${index}">
                                <div class="horse-info">
                                    <div class="horse-icon">${horse.icon}</div>
                                    <div class="horse-name">${horse.name}</div>
                                    <div class="horse-odds">${horse.odds}x</div>
                                </div>
                                <div class="horse-runner" id="horse-${index}" style="left: 20px;">${horse.emoji}</div>
                                <div class="speed-indicator" id="speed-${index}">SPEED BOOST!</div>
                                <!-- comeback indicator removed to avoid visible "COMEBACK" text -->
                            </div>
                        `).join('')}
                    </div>
                    <button class="game-btn spin-btn" id="startRace">Start Race!</button>
                    <div id="horseResult"></div>
                </div>
            </div>
        `;

        this.setupHorseEvents(horses);
    }

    setupHorseEvents(horses) {
        const horseLanes = document.querySelectorAll('.horse-lane');
        const startButton = document.getElementById('startRace');
        const betInput = document.getElementById('horseBet');
        this.attachNumericFilter(betInput);

        horseLanes.forEach((lane, index) => {
            lane.addEventListener('click', () => {
                horseLanes.forEach(l => l.classList.remove('selected'));
                lane.classList.add('selected');
            });
        });

        startButton.addEventListener('click', () => {
             const selectedHorse = document.querySelector('.horse-lane.selected');
             const betAmount = this.getSanitizedBet(betInput);

            if (!selectedHorse || isNaN(betAmount) || betAmount <= 0 || betAmount > this.user.balance) {
                alert('Please select a horse and enter a valid positive bet amount!');
                return;
            }

            this.startHorseRace(selectedHorse.dataset.horse, betAmount, horses);
        });
    }

    startHorseRace(selectedHorseIndex, betAmount, horses) {
        const startButton = document.getElementById('startRace');
        const resultDiv = document.getElementById('horseResult');
        const raceStatus = document.getElementById('raceStatus');
        const trackWidth = document.getElementById('raceTrack').offsetWidth - 60; // Account for finish line

        startButton.disabled = true;
        this.updateBalance(-betAmount);
        raceStatus.textContent = "🏁 RACE IN PROGRESS! 🏁";

        // Reset horse positions and hide names
        horses.forEach((horse, index) => {
            const horseElement = document.getElementById(`horse-${index}`);
            const speedIndicator = document.getElementById(`speed-${index}`);
            const horseInfo = document.querySelector(`#horse-${index}`).parentElement.querySelector('.horse-info');

            horseElement.style.left = '20px';
            speedIndicator.classList.remove('show');
            horseInfo.style.opacity = '0'; // Hide horse names during race
            horseElement.classList.remove('comeback');
            horseElement.classList.remove('speed-boost');
        });

        // Initialize race data
        const raceData = horses.map((horse, index) => ({
            position: 20,
            speed: 0.5 + Math.random() * 0.5, // Base speed between 0.5-1.0
            baseSpeed: 0, // will set below
            speedBoost: null, // Will be set during race
            hasBoosted: false,
            comebackAvailable: true,
            hasComeback: false,
            comebackChance: 0.75 // increased chance so comebacks are more common
        }));

        // store base speeds
        raceData.forEach(d => d.baseSpeed = d.speed);

        // Determine speed boost timing for each horse
        horses.forEach((horse, index) => {
            const boostTiming = Math.random();
            if (boostTiming < 0.3) {
                raceData[index].speedBoost = 'start'; // 0-30% of race
            } else if (boostTiming < 0.6) {
                raceData[index].speedBoost = 'middle'; // 30-60% of race
            } else if (boostTiming < 0.8) {
                raceData[index].speedBoost = 'end'; // 60-80% of race
            }
            // 20% chance of no speed boost
        });

        let raceTime = 0;
        const raceDuration = 8000; // 8 seconds
        const updateInterval = 50; // Update every 50ms

        // Only one comeback allowed at a time and add cooldown between comebacks
        let comebackActive = false;
        let lastComebackAt = 0;
        const comebackCooldownMs = 3000; // 3s minimum between comebacks

        const raceInterval = setInterval(() => {
            raceTime += updateInterval;
            const progress = raceTime / raceDuration;

            // compute leader position to check for lagging horses
            const leaderPos = Math.max(...raceData.map(d => d.position));

            // compute current ranking (indices sorted by position desc)
            const ranking = raceData
                .map((d, i) => ({ index: i, pos: d.position }))
                .sort((a, b) => b.pos - a.pos)
                .map(x => x.index);

            horses.forEach((horse, index) => {
                const data = raceData[index];
                let currentSpeed = data.speed;

                // Determine dynamic comeback chance based on current rank (1 = leader)
                const rank = ranking.indexOf(index) + 1; // 1-based
                let effectiveChance = data.comebackChance || 0.1;
                // Make leaders less likely to comeback, trailers more likely
                if (rank === 1) effectiveChance = 0.05;
                else if (rank === 2) effectiveChance = 0.2;
                else if (rank === 3) effectiveChance = 0.6;
                else effectiveChance = 0.85;

                // Comeback mechanic: if a horse is lagging significantly and hasn't used comeback, it has a chance to burst
                const lagThreshold = 40; // reduced threshold so comebacks trigger earlier/more often

                // Only allow triggering if cooldown has passed
                const now = Date.now();
                const canTriggerNow = (now - lastComebackAt) >= comebackCooldownMs;

                if (data.comebackAvailable && !data.hasComeback && !comebackActive && canTriggerNow && (leaderPos - data.position) > lagThreshold) {
                    if (Math.random() < effectiveChance) {
                        // trigger comeback burst
                        data.hasComeback = true;
                        data.comebackAvailable = false;
                        comebackActive = true; // mark that a comeback is active
                        lastComebackAt = now; // record time so next comeback waits
                        const horseElement = document.getElementById(`horse-${index}`);

                        // Visual cue via runner class only (no visible text)
                        horseElement.classList.add('comeback');

                        // Make comebacks less powerful than before
                        const burstMultiplier = 1.8; // reduced power
                        const burstDuration = 1500; // shorter burst (ms)
                        const originalSpeed = data.speed;
                        data.speed = data.speed * burstMultiplier;

                        // Remove burst after burstDuration and slightly reduce base speed to simulate fatigue
                        setTimeout(() => {
                            data.speed = Math.max(0.12, data.baseSpeed * 0.92);
                            horseElement.classList.remove('comeback');
                            comebackActive = false; // allow another horse to comeback after cooldown
                        }, burstDuration);
                    }
                }

                // Check for scheduled speed boost (one per horse)
                if (data.speedBoost && !data.hasBoosted) {
                    let shouldBoost = false;
                    if (data.speedBoost === 'start' && progress < 0.3) shouldBoost = true;
                    if (data.speedBoost === 'middle' && progress >= 0.3 && progress < 0.6) shouldBoost = true;
                    if (data.speedBoost === 'end' && progress >= 0.6) shouldBoost = true;

                    if (shouldBoost) {
                        currentSpeed *= 2.5; // 2.5x speed boost
                        data.hasBoosted = true;
                        const speedIndicator = document.getElementById(`speed-${index}`);
                        const horseElement = document.getElementById(`horse-${index}`);
                        speedIndicator.classList.add('show');
                        horseElement.classList.add('speed-boost');

                        setTimeout(() => {
                            speedIndicator.classList.remove('show');
                            horseElement.classList.remove('speed-boost');
                        }, 2000);
                    }
                }

                // Add some randomness
                currentSpeed += (Math.random() - 0.5) * 0.3;
                currentSpeed = Math.max(0.1, currentSpeed); // Minimum speed

                // Update position
                data.position += currentSpeed * 3; // Increased speed multiplier
                data.position = Math.min(data.position, trackWidth);

                // Update visual position
                const horseElement = document.getElementById(`horse-${index}`);
                horseElement.style.left = data.position + 'px';
            });

            // Check if any horse has finished
            const finishedHorses = raceData.filter(data => data.position >= trackWidth);
            if (finishedHorses.length > 0) {
                clearInterval(raceInterval);
                this.finishHorseRace(selectedHorseIndex, betAmount, horses, raceData);
                startButton.disabled = false;
            }
        }, updateInterval);
    }

    finishHorseRace(selectedHorseIndex, betAmount, horses, raceData) {
        const resultDiv = document.getElementById('horseResult');
        const raceStatus = document.getElementById('raceStatus');
        
        // Show horse names again
        horses.forEach((horse, index) => {
            const horseInfo = document.querySelector(`#horse-${index}`).parentElement.querySelector('.horse-info');
            horseInfo.style.opacity = '1';
        });
        
        // Sort horses by position to determine finishing order
        const sortedHorses = raceData.map((data, index) => ({
            index: index,
            position: data.position,
            name: horses[index].name,
            odds: horses[index].odds
        })).sort((a, b) => b.position - a.position); // Sort by position (highest first)
        
        const firstPlace = sortedHorses[0];
        const secondPlace = sortedHorses[1];
        const thirdPlace = sortedHorses[2];
        const fourthPlace = sortedHorses[3];
        
        const selectedHorseIndexNum = parseInt(selectedHorseIndex);
        let result = '';
        let payout = 0;
        
        raceStatus.textContent = `🏆 ${firstPlace.name} wins! 🏆`;
        
        if (selectedHorseIndexNum === firstPlace.index) {
            // First place - full payout plus original bet
            payout = (betAmount * firstPlace.odds) + betAmount;
            this.updateBalance(payout, 'Horse Racing - 1st Place');
            result = `
                <div class="winning">
                    🥇 1st Place! ${firstPlace.name} won! You earned $${payout.toFixed(2)}! 🥇
                </div>
            `;
        } else if (selectedHorseIndexNum === secondPlace.index) {
            // Second place - half bet back
            payout = betAmount * 0.5;
            this.updateBalance(payout, 'Horse Racing - 2nd Place');
            result = `
                <div class="winning">
                    🥈 2nd Place! ${secondPlace.name} came in second! You got back $${payout.toFixed(2)}! 🥈
                </div>
            `;
        } else if (selectedHorseIndexNum === thirdPlace.index) {
            // Third place - no loss, no gain (tie) - no money returned
            result = `
                <div>
                    🥉 3rd Place! ${thirdPlace.name} came in third! You broke even! 🥉
                </div>
            `;
        } else {
            // Fourth place - lost
            result = `
                <div class="losing">
                    💸 4th Place! ${horses[selectedHorseIndexNum].name} came in last. You lost $${betAmount.toFixed(2)}.
                </div>
            `;
        }
        
        resultDiv.innerHTML = result;
    }

    // Blackjack Game (recreated)
    loadBlackjackGame() {
        // initialize game state
        this.blackjackGame = {
            deck: this.createDeck(),
            playerHand: [],
            dealerHand: [],
            betAmount: 0,
            gameOver: false
        };

        const gameContent = document.getElementById('gameContent');
        // Ensure game area visible
        document.getElementById('gameArea').classList.remove('hidden');
        const mainGame = document.querySelector('.game-main');
        if (mainGame) mainGame.classList.add('hidden');

        gameContent.innerHTML = `
            <div class="game-content">
                <div class="blackjack-table">
                    <div class="betting-controls">
                        <div class="bet-input-group">
                            <label for="blackjackBet">Bet Amount:</label>
                            <input type="number" id="blackjackBet" min="1" max="${this.user.balance}" value="10">
                        </div>
                        <button class="game-btn spin-btn" id="dealCards">Deal</button>
                    </div>

                    <div class="hand">
                        <div class="hand-title">Dealer's Hand</div>
                        <div id="dealerHand" class="hand-cards"></div>
                        <div id="dealerValue" class="hand-value"></div>
                    </div>

                    <div class="hand">
                        <div class="hand-title">Your Hand</div>
                        <div id="playerHand" class="hand-cards"></div>
                        <div id="playerValue" class="hand-value"></div>
                    </div>

                    <div class="game-controls" id="gameControls" style="display:none;">
                        <button class="game-btn hit-btn" id="hitButton">Hit</button>
                        <button class="game-btn stand-btn" id="standButton">Stand</button>
                    </div>

                    <div id="blackjackResult"></div>
                </div>
            </div>
        `;

        // Attach numeric filter to bet input
        const betInput = document.getElementById('blackjackBet');
        this.attachNumericFilter(betInput);

        // Wire up buttons
        this.setupBlackjackEvents();
    }

    setupBlackjackEvents() {
        const dealButton = document.getElementById('dealCards');
        const hitButton = document.getElementById('hitButton');
        const standButton = document.getElementById('standButton');

        if (dealButton) dealButton.addEventListener('click', () => this.dealBlackjack());
        if (hitButton) hitButton.addEventListener('click', () => this.hitBlackjack());
        if (standButton) standButton.addEventListener('click', () => this.standBlackjack());
    }

    createDeck() {
        const suits = ['♠', '♥', '♦', '♣'];
        const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        const deck = [];
        for (let suit of suits) for (let value of values) deck.push({ suit, value });
        return this.shuffleDeck(deck);
    }

    shuffleDeck(deck) {
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        return deck;
    }

    drawCard() {
        // Ensure deck exists
        if (!this.blackjackGame || !this.blackjackGame.deck) return null;
        if (this.blackjackGame.deck.length === 0) this.blackjackGame.deck = this.createDeck();
        return this.blackjackGame.deck.pop();
    }

    getCardValue(card) {
        if (!card) return 0;
        if (card.value === 'A') return 11;
        if (['J','Q','K'].includes(card.value)) return 10;
        return parseInt(card.value, 10);
    }

    getHandValue(hand) {
        let value = 0, aces = 0;
        for (const card of hand) {
            if (card.value === 'A') { aces++; value += 11; }
            else value += this.getCardValue(card);
        }
        while (value > 21 && aces > 0) { value -= 10; aces--; }
        return value;
    }

    updateBlackjackDisplay() {
        const playerHandDiv = document.getElementById('playerHand');
        const dealerHandDiv = document.getElementById('dealerHand');
        const playerValueDiv = document.getElementById('playerValue');
        const dealerValueDiv = document.getElementById('dealerValue');

        if (!this.blackjackGame) return;

        playerHandDiv.innerHTML = this.blackjackGame.playerHand.map(card => `<div class="card ${this.getCardColor(card)}">${card.value}${card.suit}</div>`).join('');
        playerValueDiv.textContent = `Value: ${this.getHandValue(this.blackjackGame.playerHand)}`;

        // Dealer shows one card if game not over
        if (this.blackjackGame.gameOver) {
            dealerHandDiv.innerHTML = this.blackjackGame.dealerHand.map(card => `<div class="card ${this.getCardColor(card)}">${card.value}${card.suit}</div>`).join('');
            dealerValueDiv.textContent = `Value: ${this.getHandValue(this.blackjackGame.dealerHand)}`;
        } else {
            if (this.blackjackGame.dealerHand.length > 0) {
                const first = this.blackjackGame.dealerHand[0];
                dealerHandDiv.innerHTML = `<div class="card ${this.getCardColor(first)}">${first.value}${first.suit}</div><div class="card">?</div>`;
                dealerValueDiv.textContent = `Value: ${this.getCardValue(first)}`;
            } else {
                dealerHandDiv.innerHTML = '';
                dealerValueDiv.textContent = '';
            }
        }
    }

    getCardColor(card) {
        return ['♥','♦'].includes(card.suit) ? 'red' : 'black';
    }

    dealBlackjack() {
        const betInput = document.getElementById('blackjackBet');
        this.attachNumericFilter(betInput);
        const betAmount = this.getSanitizedBet(betInput);
        if (isNaN(betAmount) || betAmount <= 0 || betAmount > this.user.balance) {
            alert('Please enter a valid positive bet amount!');
            return;
        }

        // reset hands
        this.blackjackGame.deck = this.createDeck();
        this.blackjackGame.playerHand = [];
        this.blackjackGame.dealerHand = [];
        this.blackjackGame.betAmount = betAmount;
        this.blackjackGame.gameOver = false;

        // deduct bet
        this.updateBalance(-betAmount);

        // initial deal
        this.blackjackGame.playerHand.push(this.drawCard());
        this.blackjackGame.dealerHand.push(this.drawCard());
        this.blackjackGame.playerHand.push(this.drawCard());
        this.blackjackGame.dealerHand.push(this.drawCard());

        // update UI
        document.getElementById('gameControls').style.display = 'block';
        document.getElementById('dealCards').style.display = 'none';
        document.getElementById('blackjackResult').innerHTML = '';
        this.updateBlackjackDisplay();

        // auto-check for naturals
        const playerValue = this.getHandValue(this.blackjackGame.playerHand);
        const dealerValue = this.getHandValue(this.blackjackGame.dealerHand);
        if (playerValue === 21 || dealerValue === 21) {
            this.standBlackjack();
        }
    }

    hitBlackjack() {
        if (!this.blackjackGame || this.blackjackGame.gameOver) return;
        this.blackjackGame.playerHand.push(this.drawCard());
        this.updateBlackjackDisplay();
        const playerValue = this.getHandValue(this.blackjackGame.playerHand);
        if (playerValue > 21) this.endBlackjackGame('bust');
        else if (playerValue === 21) this.standBlackjack();
    }

    standBlackjack() {
        if (!this.blackjackGame || this.blackjackGame.gameOver) return;
        this.blackjackGame.gameOver = true;

        // dealer draws to 17
        while (this.getHandValue(this.blackjackGame.dealerHand) < 17) {
            this.blackjackGame.dealerHand.push(this.drawCard());
        }

        this.updateBlackjackDisplay();
        this.endBlackjackGame('stand');
    }

    endBlackjackGame(result) {
        if (!this.blackjackGame) return;
        this.blackjackGame.gameOver = true;
        const playerValue = this.getHandValue(this.blackjackGame.playerHand);
        const dealerValue = this.getHandValue(this.blackjackGame.dealerHand);
        const resultDiv = document.getElementById('blackjackResult');

        let message = '';
        let payout = 0;

        if (result === 'bust') {
            message = 'You busted! Dealer wins.';
        } else if (dealerValue > 21) {
            message = 'Dealer busted! You win!';
            payout = this.blackjackGame.betAmount * 2;
        } else if (playerValue > dealerValue) {
            message = 'You win!';
            payout = this.blackjackGame.betAmount * 2;
        } else if (playerValue < dealerValue) {
            message = 'Dealer wins!';
        } else {
            message = 'Push! It\'s a tie.';
            payout = this.blackjackGame.betAmount; // refund
        }

        // show full dealer hand and result
        this.updateBlackjackDisplay();

        if (payout > 0) {
            this.updateBalance(payout, 'Blackjack');
            if (payout === this.blackjackGame.betAmount) {
                resultDiv.innerHTML = `<div class="winning">🤝 ${message} Your bet of $${this.blackjackGame.betAmount.toFixed(2)} has been returned.</div>`;
            } else {
                resultDiv.innerHTML = `<div class="winning">🎉 ${message} You won $${payout.toFixed(2)}! 🎉</div>`;
            }
        } else {
            resultDiv.innerHTML = `<div class="losing">💸 ${message} You lost $${this.blackjackGame.betAmount.toFixed(2)}.</div>`;
        }

        // reset controls
        document.getElementById('gameControls').style.display = 'none';
        document.getElementById('dealCards').style.display = 'inline-block';
    }

    // Slot Machine Game
    loadSlotGame() {
        const gameContent = document.getElementById('gameContent');
        gameContent.innerHTML = `
            <div class="game-content">
                <div class="slot-machine">
                    <div class="betting-controls">
                        <div class="bet-input-group">
                            <label for="slotBet">Bet Amount:</label>
                            <input type="number" id="slotBet" min="1" max="${this.user.balance}" value="5">
                        </div>
                    </div>
                    <div class="slot-reels">
                        <div class="slot-reel" id="reel1">🎰</div>
                        <div class="slot-reel" id="reel2">🎰</div>
                        <div class="slot-reel" id="reel3">🎰</div>
                    </div>
                    <div class="slot-lever" id="slotLever">🎰</div>
                    <div id="slotResult"></div>
                </div>
            </div>
        `;

        this.setupSlotEvents();
    }

    setupSlotEvents() {
        const lever = document.getElementById('slotLever');
        const betInput = document.getElementById('slotBet');
        this.attachNumericFilter(betInput);

        lever.addEventListener('click', () => {
            const betAmount = this.getSanitizedBet(betInput);
            
            if (isNaN(betAmount) || betAmount <= 0 || betAmount > this.user.balance) {
                alert('Please enter a valid positive bet amount!');
                return;
            }

            this.spinSlots(betAmount);
        });
    }

    spinSlots(betAmount) {
        const reels = ['🎰', '🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣'];
        const lever = document.getElementById('slotLever');
        const resultDiv = document.getElementById('slotResult');

        lever.style.pointerEvents = 'none';
        this.updateBalance(-betAmount);

        // Animate reels
        const reelElements = document.querySelectorAll('.slot-reel');
        let spins = 0;
        const maxSpins = 20;

        const spinInterval = setInterval(() => {
            reelElements.forEach(reel => {
                reel.textContent = reels[Math.floor(Math.random() * reels.length)];
            });
            spins++;

            if (spins >= maxSpins) {
                clearInterval(spinInterval);
                this.checkSlotResult(betAmount, reels);
                lever.style.pointerEvents = 'auto';
            }
        }, 100);
    }

    checkSlotResult(betAmount, reels) {
        const reel1 = document.getElementById('reel1').textContent;
        const reel2 = document.getElementById('reel2').textContent;
        const reel3 = document.getElementById('reel3').textContent;
        const resultDiv = document.getElementById('slotResult');

        let payout = 0;
        let message = '';

        if (reel1 === reel2 && reel2 === reel3) {
            // Three of a kind
            if (reel1 === '7️⃣') {
                payout = (betAmount * 100) + betAmount; // Jackpot! + original bet
                message = `🎰 JACKPOT! Three 7s! You won $${payout.toFixed(2)}! 🎰`;
            } else if (reel1 === '💎') {
                payout = (betAmount * 50) + betAmount;
                message = `💎 Three diamonds! You won $${payout.toFixed(2)}! 💎`;
            } else if (reel1 === '⭐') {
                payout = (betAmount * 25) + betAmount;
                message = `⭐ Three stars! You won $${payout.toFixed(2)}! ⭐`;
            } else {
                payout = (betAmount * 10) + betAmount;
                message = `🎉 Three ${reel1}! You won $${payout.toFixed(2)}! 🎉`;
            }
        } else if (reel1 === reel2 || reel2 === reel3 || reel1 === reel3) {
            // Two of a kind - only 1/3 of the winnings
            payout = (betAmount * 0.33) + betAmount; // 1/3 winnings + original bet
            message = `🎯 Two of a kind! You won $${payout.toFixed(2)}! 🎯`;
        } else {
            message = `💸 No match. You lost $${betAmount.toFixed(2)}.`;
        }

        if (payout > 0) {
            this.updateBalance(payout, 'Slot Machine');
            resultDiv.innerHTML = `<div class="winning">${message}</div>`;
        } else {
            resultDiv.innerHTML = `<div class="losing">${message}</div>`;
        }
    }


    // Mines Game
    loadMinesGame() {
        const gameContent = document.getElementById('gameContent');
        gameContent.innerHTML = `
            <div class="game-content">
                <div class="mines-game">
                    <div class="betting-controls">
                        <div class="bet-input-group">
                            <label for="minesBet">Bet Amount:</label>
                            <input type="number" id="minesBet" min="1" max="${this.user.balance}" value="5">
                        </div>
                        <div class="mines-controls">
                            <div style="font-weight:700;color:#f5f5dc;">Grid: 5x5 | Bombs: 1</div>
                            <button class="game-btn" id="startMines">Start</button>
                        </div>
                    </div>
                    <div id="minesStatus">Place a bet and start the game.</div>
                    <div id="minesGrid" class="mines-grid"></div>
                    <div id="minesResult"></div>
                </div>
            </div>
        `;

        this.setupMinesEvents();
    }

    setupMinesEvents() {
        const startBtn = document.getElementById('startMines');
        startBtn.addEventListener('click', () => this.startMinesGame());
    }

    startMinesGame() {
        const betInput = document.getElementById('minesBet');
        this.attachNumericFilter(betInput);
        const betAmount = this.getSanitizedBet(betInput);
        const size = 5; // fixed 5x5
        const bombs = 1; // fixed 1 bomb

        if (isNaN(betAmount) || betAmount <= 0 || betAmount > this.user.balance) {
            alert('Please enter a valid positive bet amount!');
            return;
        }

        if (bombs >= size * size) {
            alert('Too many bombs for the selected grid size.');
            return;
        }

        // Initialize game state
        this.minesGame = {
            size: size,
            bombs: bombs,
            bet: betAmount,
            revealed: 0,
            totalSafe: size * size - bombs,
            grid: [],
            gameOver: false
        };

        // Deduct bet immediately
        this.updateBalance(-betAmount);

        // Build grid with unique cell objects
        const grid = Array.from({ length: size }, () =>
            Array.from({ length: size }, () => ({ isBomb: false, revealed: false }))
        );

        // Place bombs randomly
        let placed = 0;
        while (placed < bombs) {
            const r = Math.floor(Math.random() * size);
            const c = Math.floor(Math.random() * size);
            if (!grid[r][c].isBomb) {
                grid[r][c].isBomb = true;
                placed++;
            }
        }
        this.minesGame.grid = grid;

        // Render grid
        const gridDiv = document.getElementById('minesGrid');
        gridDiv.innerHTML = '';
        // Increase the visual size of each column to make the grid larger
        gridDiv.style.gridTemplateColumns = `repeat(${size}, 80px)`;
        gridDiv.classList.add('active');

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const cell = document.createElement('div');
                cell.className = 'mine-cell';
                cell.dataset.r = r;
                cell.dataset.c = c;
                cell.textContent = '';
                cell.addEventListener('click', (e) => this.revealMineCell(e.currentTarget));
                gridDiv.appendChild(cell);
            }
        }

        document.getElementById('minesStatus').textContent = `Click squares to find gems. Avoid bombs! Safe to reveal: ${this.minesGame.totalSafe}.`;
        document.getElementById('minesResult').innerHTML = '';
    }

    revealMineCell(cellElement) {
        if (!this.minesGame || this.minesGame.gameOver) return;

        const r = parseInt(cellElement.dataset.r);
        const c = parseInt(cellElement.dataset.c);
        const cellData = this.minesGame.grid[r][c];

        if (cellData.revealed) return; // already revealed

        cellData.revealed = true;
        cellElement.classList.add('revealed');

        if (cellData.isBomb) {
            cellElement.textContent = '💣';
            cellElement.classList.add('bomb');
            this.endMinesGame(false);
            return;
        } else {
            // Show gem emoji
            cellElement.textContent = '💎';
            this.minesGame.revealed++;

            if (this.minesGame.revealed >= this.minesGame.totalSafe) {
                this.endMinesGame(true);
                return;
            }
            // Continue playing
            document.getElementById('minesStatus').textContent = `Found ${this.minesGame.revealed} gems. ${this.minesGame.totalSafe - this.minesGame.revealed} safe squares left.`;
        }
    }

    endMinesGame(won) {
        if (!this.minesGame) return;
        this.minesGame.gameOver = true;
        const resultDiv = document.getElementById('minesResult');
        const gridDiv = document.getElementById('minesGrid');

        // Reveal all bombs
        for (let r = 0; r < this.minesGame.size; r++) {
            for (let c = 0; c < this.minesGame.size; c++) {
                const idx = r * this.minesGame.size + c;
                const cellEl = gridDiv.children[idx];
                const data = this.minesGame.grid[r][c];
                if (data.isBomb) {
                    cellEl.textContent = '💣';
                    cellEl.classList.add('bomb');
                }
            }
        }

        if (won) {
            // Pay out exactly 5x the bet (user requested 5×)
            const payout = this.minesGame.bet * 5;
            this.updateBalance(payout, 'Mines');
            resultDiv.innerHTML = `<div class="winning">🎉 You cleared the board! You win $${payout.toFixed(2)} (5x)! 🎉</div>`;
        } else {
            resultDiv.innerHTML = `<div class="losing">💥 Boom! You hit a bomb and lost your bet of $${this.minesGame.bet.toFixed(2)}.</div>`;
        }
    }

    // Server API helpers
    async getUserBalance(username) {
        try {
            const url = `/api/balance?username=${encodeURIComponent(username)}`;
            const res = await fetch(url, { method: 'GET' });
            if (!res.ok) return this.user.balance;
            const data = await res.json();
            return parseFloat(data.balance) || this.user.balance;
        } catch (err) {
            console.error('getUserBalance error', err);
            return this.user.balance;
        }
    }

    async updateUserBalance(username, amount) {
        try {
            const res = await fetch('/api/balance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, amount })
            });
            if (!res.ok) return this.user.balance;
            const data = await res.json();
            return parseFloat(data.balance) || this.user.balance;
        } catch (err) {
            console.error('updateUserBalance error', err);
            return this.user.balance;
        }
    }

    async sendWinNotification(amount, reason) {
        try {
            if (!this.user.name) return;
            const payload = {
                username: this.user.name,
                avatar: this.user.avatar,
                message: `${this.user.name} won $${amount.toFixed(2)} on ${reason}!`,
                type: 'win'
            };
            await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch (err) {
            console.error('sendWinNotification error', err);
        }
    }

    // Sanitizes and validates numeric bet input values
    getSanitizedBet(inputElement) {
        if (!inputElement) return NaN;
        const raw = String(inputElement.value).trim();
        // Only allow digits and optional single decimal point
        if (!/^\d+(\.\d+)?$/.test(raw)) return NaN;
        const val = parseFloat(raw);
        if (!isFinite(val)) return NaN;
        return val;
    }
    // Attach keydown filter to prevent entering minus, e, + characters
    attachNumericFilter(inputElement) {
        if (!inputElement) return;
        inputElement.addEventListener('keydown', (e) => {
            const blocked = ['e', 'E', '+', '-'];
            // Allow control keys
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (blocked.includes(e.key)) e.preventDefault();
        });
        // Optional: sanitize on paste
        inputElement.addEventListener('paste', (e) => {
            const text = (e.clipboardData || window.clipboardData).getData('text');
            if (!/^\d+(\.\d+)?$/.test(text.trim())) e.preventDefault();
        });
    }

    openChat() {
        document.getElementById('chatPanel').classList.remove('hidden');
        // Start polling if not started
        if (!this.chatPollingInterval) {
            this.chatPollingInterval = setInterval(() => this.fetchChatMessages(), 2000);
            this.fetchChatMessages();
        }
    }

    closeChat() {
        document.getElementById('chatPanel').classList.add('hidden');
        // Stop polling when chat is closed
        if (this.chatPollingInterval) {
            clearInterval(this.chatPollingInterval);
            this.chatPollingInterval = null;
        }
    }

    async sendChatMessage() {
        const input = document.getElementById('chatInput');
        if (!input) return;
        const text = input.value.trim();
        if (!text) return;
        const payload = {
            username: this.user.name || 'Player',
            avatar: this.user.avatar || '🎮',
            message: text,
            type: 'normal'
        };

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                input.value = '';
                this.fetchChatMessages();
            } else {
                console.error('Chat send failed', res.status);
            }
        } catch (err) {
            console.error('sendChatMessage error', err);
        }
    }

    async fetchChatMessages() {
        try {
            const res = await fetch('/api/chat');
            if (!res.ok) return;
            const data = await res.json();
            this.renderChatMessages(data);
        } catch (err) {
            console.error('fetchChatMessages error', err);
        }
    }

    renderChatMessages(messages) {
        const container = document.getElementById('chatMessages');
        if (!container) return;
        container.innerHTML = '';
        messages.forEach(msg => {
            const el = document.createElement('div');
            el.className = 'chat-message';
            el.innerHTML = `
                <div class="avatar">${msg.avatar || '🎮'}</div>
                <div>
                    <div style="font-weight:700;color:#f5f5dc;">${msg.username}</div>
                    <div class="bubble">${msg.message}</div>
                </div>
            `;
            container.appendChild(el);
        });
        // Scroll to bottom
        container.scrollTop = container.scrollHeight;
    }

    async handleSendMoney() {
        const recipientInput = document.getElementById('sendRecipient');
        const amountInput = document.getElementById('sendAmount');
        if (!recipientInput || !amountInput) return;

        const recipient = recipientInput.value.trim();
        this.attachNumericFilter(amountInput);
        const amount = this.getSanitizedBet(amountInput);

        if (!recipient || recipient.length < 1) {
            alert('Please enter a recipient username.');
            return;
        }
        if (isNaN(amount) || amount <= 0) {
            alert('Please enter a valid amount.');
            return;
        }
        if (amount > this.user.balance) {
            alert('Insufficient funds.');
            return;
        }

        try {
            const res = await fetch('/api/transfer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sender: this.user.name, recipient, amount })
            });

            const data = await res.json();
            if (!res.ok) {
                alert(data.message || 'Transfer failed');
                return;
            }

            // Update local balance with returned sender_balance
            if (data.sender_balance !== undefined) {
                this.user.balance = parseFloat(data.sender_balance);
                this.updateUserDisplay();
            }

            // Post a system chat message was already added by server - but also fetch latest
            this.fetchChatMessages();
            recipientInput.value = '';
            amountInput.value = '';
        } catch (err) {
            console.error('handleSendMoney error', err);
            alert('Transfer failed');
        }
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new CasinoGame();
});
