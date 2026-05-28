/* ========================================
   CalorieLens — Smart Calorie Tracker
   Vanilla JS Application
   ======================================== */

(function () {
    'use strict';

    // ===== Constants =====
    const STORAGE_KEYS = {
        ENTRIES: 'calorielens_entries',
        GOALS: 'calorielens_goals'
    };

    const DEFAULT_GOALS = {
        calories: 2000,
        protein: 150,
        carbs: 250,
        fat: 65
    };

    const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];

    // ===== State =====
    let currentDate = getTodayString();
    let goals = loadGoals();
    let currentMealTarget = 'breakfast';

    // ===== Utility Functions =====
    function getTodayString() {
        return formatDateString(new Date());
    }

    function formatDateString(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function parseDate(dateStr) {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    function formatDisplayDate(dateStr) {
        const today = getTodayString();
        const yesterday = formatDateString(new Date(Date.now() - 86400000));
        const tomorrow = formatDateString(new Date(Date.now() + 86400000));

        if (dateStr === today) return 'Today';
        if (dateStr === yesterday) return 'Yesterday';
        if (dateStr === tomorrow) return 'Tomorrow';

        const date = parseDate(dateStr);
        const options = { weekday: 'short', month: 'short', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    // ===== Storage =====
    function loadEntries() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
            return raw ? JSON.parse(raw) : {};
        } catch {
            return {};
        }
    }

    function saveEntries(entries) {
        localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    }

    function getEntriesForDate(dateStr) {
        const all = loadEntries();
        return all[dateStr] || [];
    }

    function addEntry(dateStr, entry) {
        const all = loadEntries();
        if (!all[dateStr]) all[dateStr] = [];
        all[dateStr].push(entry);
        saveEntries(all);
    }

    function removeEntry(dateStr, entryId) {
        const all = loadEntries();
        if (all[dateStr]) {
            all[dateStr] = all[dateStr].filter(e => e.id !== entryId);
            if (all[dateStr].length === 0) delete all[dateStr];
            saveEntries(all);
        }
    }

    function clearEntriesForDate(dateStr) {
        const all = loadEntries();
        delete all[dateStr];
        saveEntries(all);
    }

    function clearAllEntries() {
        localStorage.removeItem(STORAGE_KEYS.ENTRIES);
    }

    function loadGoals() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.GOALS);
            return raw ? { ...DEFAULT_GOALS, ...JSON.parse(raw) } : { ...DEFAULT_GOALS };
        } catch {
            return { ...DEFAULT_GOALS };
        }
    }

    function saveGoals(newGoals) {
        goals = { ...newGoals };
        localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
    }

    // ===== DOM References =====
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const dom = {
        // Date navigation
        dateDisplay: $('#date-display'),
        datePrev: $('#date-prev'),
        dateNext: $('#date-next'),

        // Ring
        ringProgress: $('#ring-progress'),
        caloriesRemaining: $('#calories-remaining'),
        caloriesConsumed: $('#calories-consumed'),
        caloriesGoal: $('#calories-goal'),

        // Macros
        proteinConsumed: $('#protein-consumed'),
        proteinGoal: $('#protein-goal'),
        proteinBar: $('#protein-bar'),
        carbsConsumed: $('#carbs-consumed'),
        carbsGoal: $('#carbs-goal'),
        carbsBar: $('#carbs-bar'),
        fatConsumed: $('#fat-consumed'),
        fatGoal: $('#fat-goal'),
        fatBar: $('#fat-bar'),

        // Meal lists
        breakfastList: $('#breakfast-list'),
        lunchList: $('#lunch-list'),
        dinnerList: $('#dinner-list'),
        snacksList: $('#snacks-list'),

        // Meal calories
        breakfastCalories: $('#breakfast-calories'),
        lunchCalories: $('#lunch-calories'),
        dinnerCalories: $('#dinner-calories'),
        snacksCalories: $('#snacks-calories'),

        // Add food modal
        addFoodModal: $('#add-food-modal'),
        modalTitle: $('#modal-title'),
        addFoodForm: $('#add-food-form'),
        modalClose: $('#modal-close'),
        foodName: $('#food-name'),
        foodCalories: $('#food-calories'),
        foodServings: $('#food-servings'),
        foodProtein: $('#food-protein'),
        foodCarbs: $('#food-carbs'),
        foodFat: $('#food-fat'),

        // Settings modal
        settingsModal: $('#settings-modal'),
        settingsBtn: $('#settings-btn'),
        settingsClose: $('#settings-close'),
        settingsForm: $('#settings-form'),
        goalCalories: $('#goal-calories'),
        goalProtein: $('#goal-protein'),
        goalCarbs: $('#goal-carbs'),
        goalFat: $('#goal-fat'),
        clearTodayBtn: $('#clear-today-btn'),
        clearAllBtn: $('#clear-all-btn'),

        // Toast
        toast: $('#toast')
    };

    // ===== Inject SVG Gradient for the Ring =====
    function injectRingGradient() {
        const svg = document.querySelector('.calorie-ring');
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.setAttribute('id', 'ringGradient');
        gradient.setAttribute('x1', '0%');
        gradient.setAttribute('y1', '0%');
        gradient.setAttribute('x2', '100%');
        gradient.setAttribute('y2', '100%');

        const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', '#6366f1');

        const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', '#a855f7');

        gradient.appendChild(stop1);
        gradient.appendChild(stop2);
        defs.appendChild(gradient);
        svg.insertBefore(defs, svg.firstChild);
    }

    // ===== Toast =====
    let toastTimeout = null;
    function showToast(message) {
        dom.toast.textContent = message;
        dom.toast.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            dom.toast.classList.remove('show');
        }, 2500);
    }

    // ===== Rendering =====
    function render() {
        renderDate();
        renderStats();
        renderMeals();
    }

    function renderDate() {
        dom.dateDisplay.textContent = formatDisplayDate(currentDate);
    }

    function renderStats() {
        const entries = getEntriesForDate(currentDate);

        // Calculate totals
        let totalCal = 0, totalP = 0, totalC = 0, totalF = 0;
        entries.forEach(e => {
            totalCal += e.calories;
            totalP += e.protein || 0;
            totalC += e.carbs || 0;
            totalF += e.fat || 0;
        });

        const remaining = goals.calories - totalCal;
        const isOver = remaining < 0;

        // Update ring
        const circumference = 2 * Math.PI * 70; // r=70
        const progress = Math.min(totalCal / goals.calories, 1);
        const offset = circumference - (progress * circumference);
        dom.ringProgress.style.strokeDasharray = circumference;
        dom.ringProgress.style.strokeDashoffset = offset;

        if (isOver) {
            dom.ringProgress.classList.add('over-goal');
            dom.caloriesRemaining.classList.add('over-goal');
        } else {
            dom.ringProgress.classList.remove('over-goal');
            dom.caloriesRemaining.classList.remove('over-goal');
        }

        // Update text
        dom.caloriesRemaining.textContent = Math.abs(remaining);
        dom.ringProgress.closest('.ring-card').querySelector('.ring-label').textContent =
            isOver ? 'over goal' : 'remaining';
        dom.caloriesConsumed.textContent = Math.round(totalCal);
        dom.caloriesGoal.textContent = goals.calories;

        // Update macros
        dom.proteinConsumed.textContent = Math.round(totalP);
        dom.proteinGoal.textContent = goals.protein;
        dom.proteinBar.style.width = Math.min((totalP / goals.protein) * 100, 100) + '%';

        dom.carbsConsumed.textContent = Math.round(totalC);
        dom.carbsGoal.textContent = goals.carbs;
        dom.carbsBar.style.width = Math.min((totalC / goals.carbs) * 100, 100) + '%';

        dom.fatConsumed.textContent = Math.round(totalF);
        dom.fatGoal.textContent = goals.fat;
        dom.fatBar.style.width = Math.min((totalF / goals.fat) * 100, 100) + '%';
    }

    function renderMeals() {
        MEALS.forEach(meal => {
            const entries = getEntriesForDate(currentDate).filter(e => e.meal === meal);
            const listEl = dom[meal + 'List'];
            const calEl = dom[meal + 'Calories'];

            // Calculate meal total
            const mealTotal = entries.reduce((sum, e) => sum + e.calories, 0);
            calEl.textContent = mealTotal + ' kcal';

            // Render entries
            if (entries.length === 0) {
                listEl.innerHTML = '';
            } else {
                listEl.innerHTML = entries.map(entry => `
                    <div class="food-item" data-id="${entry.id}">
                        <div class="food-item-info">
                            <div class="food-item-name">${escapeHtml(entry.name)}</div>
                            <div class="food-item-macros">
                                ${entry.protein ? `<span><span class="dot dot-protein"></span>${Math.round(entry.protein)}g</span>` : ''}
                                ${entry.carbs ? `<span><span class="dot dot-carbs"></span>${Math.round(entry.carbs)}g</span>` : ''}
                                ${entry.fat ? `<span><span class="dot dot-fat"></span>${Math.round(entry.fat)}g</span>` : ''}
                                ${entry.servings && entry.servings !== 1 ? `<span style="color: var(--text-muted); opacity: 0.7;">×${entry.servings}</span>` : ''}
                            </div>
                        </div>
                        <div class="food-item-right">
                            <span class="food-item-calories">${Math.round(entry.calories)} <small>kcal</small></span>
                            <button class="food-delete-btn" data-id="${entry.id}" aria-label="Delete ${escapeHtml(entry.name)}">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                                    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                `).join('');
            }
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ===== Modal Logic =====
    function openAddFoodModal(meal) {
        currentMealTarget = meal;
        const mealName = meal.charAt(0).toUpperCase() + meal.slice(1);
        dom.modalTitle.textContent = `Add to ${mealName}`;
        dom.addFoodForm.reset();
        dom.foodServings.value = '1';
        dom.addFoodModal.classList.add('active');
        setTimeout(() => dom.foodName.focus(), 300);
    }

    function closeAddFoodModal() {
        dom.addFoodModal.classList.remove('active');
    }

    function openSettingsModal() {
        dom.goalCalories.value = goals.calories;
        dom.goalProtein.value = goals.protein;
        dom.goalCarbs.value = goals.carbs;
        dom.goalFat.value = goals.fat;
        dom.settingsModal.classList.add('active');
    }

    function closeSettingsModal() {
        dom.settingsModal.classList.remove('active');
    }

    // ===== Event Handlers =====
    function handleAddFood(e) {
        e.preventDefault();

        const servings = parseFloat(dom.foodServings.value) || 1;
        const caloriesPerServing = parseFloat(dom.foodCalories.value) || 0;

        const entry = {
            id: generateId(),
            meal: currentMealTarget,
            name: dom.foodName.value.trim(),
            calories: Math.round(caloriesPerServing * servings),
            protein: Math.round(((parseFloat(dom.foodProtein.value) || 0) * servings) * 10) / 10,
            carbs: Math.round(((parseFloat(dom.foodCarbs.value) || 0) * servings) * 10) / 10,
            fat: Math.round(((parseFloat(dom.foodFat.value) || 0) * servings) * 10) / 10,
            servings: servings,
            timestamp: Date.now()
        };

        if (!entry.name || entry.calories <= 0) {
            showToast('Please enter a valid food name and calories');
            return;
        }

        addEntry(currentDate, entry);
        closeAddFoodModal();
        render();
        showToast(`Added ${entry.name}`);
    }

    function handleDeleteFood(entryId) {
        removeEntry(currentDate, entryId);
        render();
        showToast('Entry removed');
    }

    function handleSaveGoals(e) {
        e.preventDefault();
        const newGoals = {
            calories: parseInt(dom.goalCalories.value) || DEFAULT_GOALS.calories,
            protein: parseInt(dom.goalProtein.value) || DEFAULT_GOALS.protein,
            carbs: parseInt(dom.goalCarbs.value) || DEFAULT_GOALS.carbs,
            fat: parseInt(dom.goalFat.value) || DEFAULT_GOALS.fat
        };
        saveGoals(newGoals);
        closeSettingsModal();
        render();
        showToast('Goals updated');
    }

    function navigateDate(direction) {
        const date = parseDate(currentDate);
        date.setDate(date.getDate() + direction);
        currentDate = formatDateString(date);
        render();
    }

    // ===== Bind Events =====
    function bindEvents() {
        // Date navigation
        dom.datePrev.addEventListener('click', () => navigateDate(-1));
        dom.dateNext.addEventListener('click', () => navigateDate(1));

        // Add food buttons
        $$('.add-food-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                openAddFoodModal(btn.dataset.meal);
            });
        });

        // Add food form
        dom.addFoodForm.addEventListener('submit', handleAddFood);
        dom.modalClose.addEventListener('click', closeAddFoodModal);

        // Settings
        dom.settingsBtn.addEventListener('click', openSettingsModal);
        dom.settingsClose.addEventListener('click', closeSettingsModal);
        dom.settingsForm.addEventListener('submit', handleSaveGoals);

        // Clear buttons
        dom.clearTodayBtn.addEventListener('click', () => {
            if (confirm('Clear all entries for today?')) {
                clearEntriesForDate(currentDate);
                closeSettingsModal();
                render();
                showToast('Today\'s entries cleared');
            }
        });

        dom.clearAllBtn.addEventListener('click', () => {
            if (confirm('Clear ALL data? This cannot be undone.')) {
                clearAllEntries();
                closeSettingsModal();
                render();
                showToast('All data cleared');
            }
        });

        // Delete food items (event delegation)
        document.addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('.food-delete-btn');
            if (deleteBtn) {
                handleDeleteFood(deleteBtn.dataset.id);
            }
        });

        // Close modals on overlay click
        [dom.addFoodModal, dom.settingsModal].forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });

        // Close modals on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeAddFoodModal();
                closeSettingsModal();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Left/Right arrow for date navigation (when not in modal/input)
            if (document.activeElement.tagName === 'INPUT') return;
            if (e.key === 'ArrowLeft') navigateDate(-1);
            if (e.key === 'ArrowRight') navigateDate(1);
        });
    }

    // ===== Initialize =====
    function init() {
        injectRingGradient();
        bindEvents();
        render();
    }

    // Wait for DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
