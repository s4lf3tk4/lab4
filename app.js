// Собственный тип объекта для хранения задач
function TaskStorage() {
    this.storage = new Map();
}

TaskStorage.prototype = {
    addTask: function(dateString, task) {
        if (!this.storage.has(dateString)) {
            this.storage.set(dateString, []);
        }
        this.storage.get(dateString).push(task);
        this.save();
    },

    getTasks: function(dateString) {
        return this.storage.get(dateString) || [];
    },

    removeTask: function(dateString, index) {
        const tasks = this.storage.get(dateString);
        if (tasks && tasks[index]) {
            tasks.splice(index, 1);
            if (tasks.length === 0) {
                this.storage.delete(dateString);
            }
            this.save();
        }
    },

    hasTasks: function(dateString) {
        return this.storage.has(dateString) && this.storage.get(dateString).length > 0;
    },

    save: function() {
        localStorage.setItem('tasks', JSON.stringify([...this.storage]));
    },

    load: function() {
        const data = localStorage.getItem('tasks');
        if (data) {
            this.storage = new Map(JSON.parse(data));
        }
    }
};

// Расширение Date
Date.prototype.getMonthName = function() {
    const months = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    return months[this.getMonth()];
};

Date.prototype.toDateString = function() {
    const day = this.getDate().toString().padStart(2, '0');
    const month = (this.getMonth() + 1).toString().padStart(2, '0');
    const year = this.getFullYear();
    return `${day}.${month}.${year}`;
};

Date.prototype.toKeyString = function() {
    const day = this.getDate().toString().padStart(2, '0');
    const month = (this.getMonth() + 1).toString().padStart(2, '0');
    const year = this.getFullYear();
    return `${year}-${month}-${day}`;
};

// Функция для получения дня недели (1-понедельник, 7-воскресенье)
Date.prototype.getDayOfWeek = function() {
    let day = this.getDay();
    return day === 0 ? 7 : day;
};

// Основной класс приложения
function OrganizerApp() {
    this.currentDate = new Date();
    this.selectedDate = null;
    this.taskStorage = new TaskStorage();

    this.currentMonthElement = document.getElementById('current-month');
    this.calendarElement = document.getElementById('calendar');
    this.selectedDateElement = document.getElementById('selected-date-text');
    this.tasksListElement = document.getElementById('tasks-list');
    this.addTaskForm = document.getElementById('add-task-form');
    this.taskInput = document.getElementById('task-input');

    this.init();
}

OrganizerApp.prototype = {
    init: function() {
        this.taskStorage.load();
        this.setupEventListeners();
        this.renderCalendar();
    },

    setupEventListeners: function() {
        document.getElementById('prev-month').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderCalendar();
        });

        document.getElementById('next-month').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderCalendar();
        });

        document.getElementById('add-task').addEventListener('click', () => {
            this.addNewTask();
        });

        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addNewTask();
            }
        });
    },

    renderCalendar: function() {
        // Обновляем заголовок
        this.currentMonthElement.textContent = 
            `${this.currentDate.getMonthName()} ${this.currentDate.getFullYear()}`;

        // Очищаем календарь
        this.calendarElement.innerHTML = '';

        // Получаем первый и последний день месяца
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);

        // Получаем день недели первого дня (1-понедельник, 7-воскресенье)
        const firstDayOfWeek = firstDay.getDayOfWeek();

        // Добавляем пустые дни для начала месяца
        for (let i = 1; i < firstDayOfWeek; i++) {
            const emptyDay = document.createElement('div');
            emptyDay.className = 'day';
            this.calendarElement.appendChild(emptyDay);
        }

        // Добавляем дни месяца
        const today = new Date();
        const todayKey = today.toKeyString();

        for (let day = 1; day <= lastDay.getDate(); day++) {
            const date = new Date(year, month, day);
            const dateKey = date.toKeyString();
            
            const dayElement = document.createElement('div');
            dayElement.className = 'day';
            dayElement.textContent = day;

            // Проверяем, сегодня ли это
            if (dateKey === todayKey) {
                dayElement.classList.add('today');
            }

            // Проверяем, есть ли задачи
            if (this.taskStorage.hasTasks(dateKey)) {
                dayElement.classList.add('has-tasks');
            }

            // Обработчик клика
            dayElement.addEventListener('click', () => {
                this.selectDate(date);
            });

            // Если эта дата выбрана
            if (this.selectedDate && dateKey === this.selectedDate.toKeyString()) {
                dayElement.classList.add('selected');
            }

            this.calendarElement.appendChild(dayElement);
        }
    },

    selectDate: function(date) {
        this.selectedDate = date;
        this.renderCalendar();
        this.showTasksForDate();
    },

    showTasksForDate: function() {
        if (!this.selectedDate) return;
        
        const dateString = this.selectedDate.toDateString();
        const dateKey = this.selectedDate.toKeyString();
        const tasks = this.taskStorage.getTasks(dateKey);

        this.selectedDateElement.textContent = `Задачи на ${dateString}`;
        this.tasksListElement.innerHTML = '';

        if (tasks.length === 0) {
            const noTasks = document.createElement('p');
            noTasks.textContent = 'Планов нет';
            this.tasksListElement.appendChild(noTasks);
        } else {
            tasks.forEach((task, index) => {
                const taskItem = document.createElement('div');
                taskItem.className = 'task-item';
                
                const taskText = document.createElement('span');
                taskText.textContent = `${index + 1}. ${task}`;
                
                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = '✕';
                deleteBtn.style.padding = '2px 6px';
                deleteBtn.addEventListener('click', () => {
                    this.taskStorage.removeTask(dateKey, index);
                    this.renderCalendar();
                    this.showTasksForDate();
                });

                taskItem.appendChild(taskText);
                taskItem.appendChild(deleteBtn);
                this.tasksListElement.appendChild(taskItem);
            });
        }

        // Показываем форму добавления
        this.addTaskForm.style.display = 'block';
        this.taskInput.value = '';
        this.taskInput.focus();
    },

    addNewTask: function() {
        if (!this.selectedDate) return;
        
        const taskText = this.taskInput.value.trim();
        if (taskText === '') return;
        
        const dateKey = this.selectedDate.toKeyString();
        this.taskStorage.addTask(dateKey, taskText);

        this.renderCalendar();
        this.showTasksForDate();
    }
};

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    new OrganizerApp();
});