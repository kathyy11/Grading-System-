class GradingCalculator {
    constructor() {
        this.results = JSON.parse(localStorage.getItem('gradeResults')) || [];
        this.currentResult = null;
        this.init();
    }

    init() {
        // Form events
        const gradeForm = document.getElementById('gradeForm');
        const resetBtn = document.getElementById('resetBtn');
        const saveBtn = document.getElementById('saveBtn');
        const newCalcBtn = document.getElementById('newCalcBtn');
        const clearAllBtn = document.getElementById('clearAllBtn');

        if (gradeForm) gradeForm.addEventListener('submit', (e) => this.handleCalculate(e));
        if (resetBtn) resetBtn.addEventListener('click', () => this.resetForm());
        if (saveBtn) saveBtn.addEventListener('click', () => this.saveResult());
        if (newCalcBtn) newCalcBtn.addEventListener('click', () => this.newCalculation());
        if (clearAllBtn) clearAllBtn.addEventListener('click', () => this.clearAll());
        
        // Live contribution calculation
        this.setupLiveCalculation();
        
        // Load saved results
        this.renderResults();
    }

    setupLiveCalculation() {
        const inputs = document.querySelectorAll('.grade-box input');
        inputs.forEach(input => {
            input.addEventListener('input', (e) => {
                const box = e.target.closest('.grade-box');
                const score = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)); // Clamp 0-100
                const weight = parseFloat(box.dataset.weight);
                const contrib = (score * weight / 100).toFixed(2);
                box.querySelector('.contrib').textContent = contrib + '%';
            });
        });
    }

    handleCalculate(e) {
        e.preventDefault();
        
        const studentName = document.getElementById('studentName')?.value?.trim();
        if (!studentName) {
            this.showAlert('Please enter student name', 'error');
            return;
        }

        const scores = this.getScores();
        const calculation = this.calculateWeightedAverage(scores);
        const letterGrade = this.getLetterGrade(calculation.final);
        
        this.currentResult = {
            id: Date.now(),
            studentName,
            scores,
            ...calculation,
            letterGrade,
            date: new Date().toISOString() // Store ISO string for better parsing
        };

        this.displayResult(this.currentResult);
        const resultBox = document.getElementById('resultBox');
        if (resultBox) {
            resultBox.classList.remove('hidden');
            resultBox.scrollIntoView({ behavior: 'smooth' });
        }
    }

    getScores() {
        return {
            quiz: this.getScore('quiz', 20),
            lab: this.getScore('lab', 30),
            assignment: this.getScore('assignment', 10),
            attendance: this.getScore('attendance', 10),
            majorExam: this.getScore('majorExam', 30)
        };
    }

    getScore(id, weight) {
        const value = parseFloat(document.getElementById(id)?.value) || 0;
        return Math.min(100, Math.max(0, value)); // Clamp between 0-100
    }

    calculateWeightedAverage(scores) {
        const weights = {
            quiz: 0.20,
            lab: 0.30,
            assignment: 0.10,
            attendance: 0.10,
            majorExam: 0.30
        };
        
        const breakdown = {};
        let final = 0;
        
        Object.keys(scores).forEach(category => {
            const contrib = scores[category] * weights[category];
            breakdown[category] = parseFloat(contrib.toFixed(2));
            final += contrib;
        });
        
        return {
            final: parseFloat(final.toFixed(2)),
            breakdown
        };
    }

    getLetterGrade(percentage) {
        const ranges = [
            { min: 90, grade: 'A' },
            { min: 80, grade: 'B' },
            { min: 75, grade: 'C+' },
            { min: 70, grade: 'C' },
            { min: 65, grade: 'D+' },
            { min: 60, grade: 'D' }
        ];
        
        for (const range of ranges) {
            if (percentage >= range.min) return range.grade;
        }
        return 'F';
    }

    displayResult(result) {
        const resultStudent = document.getElementById('resultStudent');
        const finalScore = document.getElementById('finalScore');
        const gradeLetter = document.getElementById('gradeLetter');
        const breakdownSummary = document.getElementById('breakdownSummary');
        
        if (resultStudent) resultStudent.textContent = `${result.studentName}'s Final Grade`;
        if (finalScore) finalScore.textContent = `${result.final}%`;
        if (gradeLetter) gradeLetter.textContent = result.letterGrade;
        
        if (breakdownSummary) {
            const breakdown = result.breakdown;
            const summary = `
                📊 Breakdown: 
                Quiz(${breakdown.quiz}%) | 
                Lab(${breakdown.lab}%) | 
                Assign(${breakdown.assignment}%) | 
                Attend(${breakdown.attendance}%) | 
                Major(${breakdown.major}%)
            `;
            breakdownSummary.innerHTML = summary;
        }
    }

    saveResult() {
        if (!this.currentResult) {
            this.showAlert('No result to save. Please calculate first.', 'error');
            return;
        }

        // Check if already saved
        const exists = this.results.some(r => r.id === this.currentResult.id);
        if (exists) {
            this.showAlert('This result is already saved!', 'warning');
            return;
        }

        this.results.unshift(this.currentResult);
        this.saveToStorage();
        this.renderResults();
        this.showAlert('✅ Result saved successfully!', 'success');
    }

    newCalculation() {
        this.resetForm();
    }

    resetForm() {
        const form = document.getElementById('gradeForm');
        if (form) form.reset();
        
        document.querySelectorAll('.contrib').forEach(el => el.textContent = '0.00%');
        const resultBox = document.getElementById('resultBox');
        if (resultBox) resultBox.classList.add('hidden');
        
        const studentName = document.getElementById('studentName');
        if (studentName) studentName.focus();
    }

    clearAll() {
        if (confirm('Are you sure you want to delete ALL saved results? This cannot be undone.')) {
            this.results = [];
            this.saveToStorage();
            this.renderResults();
            this.showAlert('All results cleared!', 'info');
        }
    }

    deleteResult(id) {
        this.results = this.results.filter(result => result.id !== id);
        this.saveToStorage();
        this.renderResults();
    }

    saveToStorage() {
        localStorage.setItem('gradeResults', JSON.stringify(this.results));
    }

    renderResults() {
        const container = document.getElementById('resultsList');
        if (!container) return;
        
        if (this.results.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calculator"></i>
                    <p>No saved results yet. Calculate and save your first result!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.results.map(result => {
            const date = new Date(result.date);
            return `
                <div class="result-item">
                    <div class="result-info">
                        <h4>${this.escapeHtml(result.studentName)}</h4>
                        <p>${date.toLocaleDateString()} ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                    </div>
                    <div class="result-score">
                        <span class="final-grade">${result.final}%</span>
                        <span class="grade-badge">${result.letterGrade}</span>
                    </div>
                    <button class="delete-btn" onclick="calculator.deleteResult(${result.id})" title="Delete result">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    // Utility methods
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showAlert(message, type = 'info') {
        // Remove existing alerts
        document.querySelectorAll('.alert').forEach(el => el.remove());
        
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()" style="margin-left: 10px;">×</button>
        `;
        document.body.prepend(alert);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (alert.parentNode) alert.remove();
        }, 3000);
    }
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.calculator = new GradingCalculator();
    });
} else {
    window.calculator = new GradingCalculator();
}