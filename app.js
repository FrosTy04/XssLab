class XSSLab {
    constructor() {
        this.currentLevel = 'beginner';
        this.completedChallenges = JSON.parse(localStorage.getItem('completedChallenges') || '[]');
        this.score = parseInt(localStorage.getItem('score') || '0');
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadChallenges();
        this.updateProgress();
        this.updateStats();
    }

    setupEventListeners() {
        // Level selector buttons
        document.querySelectorAll('.level-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchLevel(e.target.dataset.level);
            });
        });
    }

    switchLevel(level) {
        this.currentLevel = level;
        
        // Update active button
        document.querySelectorAll('.level-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-level="${level}"]`).classList.add('active');
        
        this.loadChallenges();
    }

    loadChallenges() {
        const challenges = getChallengesByLevel(this.currentLevel);
        const container = document.getElementById('challengesContainer');
        
        if (challenges.length === 0) {
            container.innerHTML = '<p>No challenges available for this level.</p>';
            return;
        }

        container.innerHTML = challenges.map(challenge => this.createChallengeHTML(challenge)).join('');
        
        // Add event listeners to challenge buttons
        container.querySelectorAll('.test-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const challengeId = e.target.dataset.challenge;
                this.testChallenge(challengeId);
            });
        });

        container.querySelectorAll('.hint-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const challengeId = e.target.dataset.challenge;
                this.showHints(challengeId);
            });
        });

        container.querySelectorAll('.solution-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const challengeId = e.target.dataset.challenge;
                this.showSolution(challengeId);
            });
        });
    }

    createChallengeHTML(challenge) {
        const isCompleted = this.completedChallenges.includes(challenge.id);
        const completedClass = isCompleted ? 'completed' : '';
        
        return `
            <div class="challenge ${completedClass}" id="challenge-${challenge.id}">
                <div class="challenge-header">
                    <h3 class="challenge-title">${challenge.title}</h3>
                    <span class="challenge-difficulty difficulty-${challenge.difficulty}">
                        ${challenge.difficulty}
                    </span>
                </div>
                <div class="challenge-description">
                    ${challenge.description}
                </div>
                <div class="challenge-content">
                    <input type="text" 
                           class="challenge-input" 
                           id="input-${challenge.id}" 
                           placeholder="Enter your XSS payload here..."
                           ${isCompleted ? 'disabled' : ''}>
                    <div class="challenge-buttons">
                        <button class="btn btn-primary test-btn" 
                                data-challenge="${challenge.id}"
                                ${isCompleted ? 'disabled' : ''}>
                            <i class="fas fa-play"></i> Test
                        </button>
                        <button class="btn btn-secondary hint-btn" 
                                data-challenge="${challenge.id}">
                            <i class="fas fa-lightbulb"></i> Hint
                        </button>
                        <button class="btn btn-danger solution-btn" 
                                data-challenge="${challenge.id}">
                            <i class="fas fa-key"></i> Solution
                        </button>
                    </div>
                    <div class="challenge-result" id="result-${challenge.id}"></div>
                </div>
            </div>
        `;
    }

    testChallenge(challengeId) {
        const challenge = getChallengeById(challengeId);
        const input = document.getElementById(`input-${challengeId}`).value;
        const resultDiv = document.getElementById(`result-${challengeId}`);
        
        if (!input.trim()) {
            this.showResult(challengeId, 'error', 'Please enter a payload to test.');
            return;
        }

        try {
            const testResult = challenge.testFunction(input);
            
            if (testResult.success) {
                this.showResult(challengeId, 'success', 
                    `✅ Challenge completed! Your payload: ${testResult.message}`);
                this.completeChallenge(challengeId);
            } else {
                this.showResult(challengeId, 'error', 
                    `❌ Payload didn't work. Result: ${testResult.message}`);
            }
        } catch (error) {
            this.showResult(challengeId, 'error', `Error testing payload: ${error.message}`);
        }
    }

    showResult(challengeId, type, message) {
        const resultDiv = document.getElementById(`result-${challengeId}`);
        resultDiv.className = `challenge-result result-${type}`;
        resultDiv.innerHTML = message;
        resultDiv.style.display = 'block';
    }

    completeChallenge(challengeId) {
        if (!this.completedChallenges.includes(challengeId)) {
            this.completedChallenges.push(challengeId);
            const challenge = getChallengeById(challengeId);
            this.score += challenge.points;
            
            // Save to localStorage
            localStorage.setItem('completedChallenges', JSON.stringify(this.completedChallenges));
            localStorage.setItem('score', this.score.toString());
            
            // Update UI
            this.updateProgress();
            this.updateStats();
            this.loadChallenges(); // Reload to show completed state
        }
    }

    showHints(challengeId) {
        const challenge = getChallengeById(challengeId);
        const hintsContainer = document.getElementById('hintsContainer');
        
        hintsContainer.innerHTML = `
            <h4>Hints for: ${challenge.title}</h4>
            ${challenge.hints.map((hint, index) => 
                `<div class="hint">${index + 1}. ${hint}</div>`
            ).join('')}
        `;
    }

    showSolution(challengeId) {
        const challenge = getChallengeById(challengeId);
        
        // Create modal
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Solution: ${challenge.title}</h3>
                    <span class="close">&times;</span>
                </div>
                <div class="modal-body">
                    <p><strong>Solution:</strong></p>
                    <div class="code-block">${challenge.solution}</div>
                    <p><strong>Explanation:</strong></p>
                    <p>This solution works because ${this.getSolutionExplanation(challengeId)}</p>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.style.display = 'block';
        
        // Close modal
        modal.querySelector('.close').onclick = () => {
            document.body.removeChild(modal);
        };
        
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };
    }

    getSolutionExplanation(challengeId) {
        const explanations = {
            'reflected-basic': 'the application directly reflects user input without any sanitization, allowing script tags to be executed.',
            'stored-basic': 'the input is stored in the database and displayed to all users, making it a persistent XSS vulnerability.',
            'dom-basic': 'the client-side JavaScript uses innerHTML to display URL parameters without sanitization.',
            'event-handler-basic': 'HTML event handlers like onerror can execute JavaScript when certain conditions are met.',
            'filter-bypass-1': 'case variations can bypass simple string filters that only check for lowercase "script".',
            'attribute-bypass': 'different quote styles and HTML entities can bypass attribute filters.',
            'encoding-bypass': 'HTML entities are decoded by the browser, allowing encoded payloads to bypass filters.',
            'css-injection': 'CSS can execute JavaScript through certain functions and protocols.',
            'csp-bypass-1': 'unsafe-eval allows the use of eval() and Function() constructor to execute code.',
            'csp-bypass-2': 'JSONP endpoints can be exploited to execute code through callback parameters.',
            'dom-clobbering': 'DOM elements can overwrite JavaScript variables, leading to code execution.',
            'prototype-pollution': 'prototype pollution can modify object prototypes to change application behavior.',
            'csp-strict-bypass': 'data URLs can bypass strict CSP policies in certain scenarios.',
            'mutation-xss': 'browser parsing differences can cause elements to mutate and execute code.',
            'svg-xss': 'SVG elements have different parsing rules that can bypass HTML filters.',
            'webassembly-xss': 'WebAssembly can execute code while bypassing most CSP policies.'
        };
        
        return explanations[challengeId] || 'this technique exploits a specific vulnerability in the application.';
    }

    updateProgress() {
        const allChallenges = getAllChallenges();
        const totalChallenges = allChallenges.length;
        const completedCount = this.completedChallenges.length;
        const progress = (completedCount / totalChallenges) * 100;
        
        document.getElementById('progressFill').style.width = `${progress}%`;
    }

    updateStats() {
        const allChallenges = getAllChallenges();
        const completedCount = this.completedChallenges.length;
        const totalCount = allChallenges.length;
        
        document.getElementById('completedCount').textContent = completedCount;
        document.getElementById('totalCount').textContent = totalCount;
        document.getElementById('score').textContent = this.score;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new XSSLab();
});
