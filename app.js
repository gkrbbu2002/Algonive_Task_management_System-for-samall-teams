// Check Authentication First
const userStr = localStorage.getItem('taskOrbitUser');
if (!userStr && !window.location.href.includes('login.html')) {
    if(window.location.href.includes('dashboard.html')) {
        window.location.href = 'login.html';
    }
}

const user = JSON.parse(userStr || '{}');

// Real-world dummy data (Dashboard Cards)
const defaultTasks = [
    {
        id: 'task-1',
        title: 'Project Kickoff with Client',
        desc: 'Discuss the new web application requirements and finalize the timeline.',
        assignee: 'Amarjit',
        dueDate: new Date(new Date().getTime() + 86400000).toISOString().split('T')[0],
        status: 'pending'
    },
    {
        id: 'task-2',
        title: 'Review UI Design',
        desc: 'Check the Figma file provided for the new login screen and give feedback.',
        assignee: 'Muskan',
        dueDate: new Date(new Date().getTime() - 86400000).toISOString().split('T')[0], // Overdue
        status: 'progress'
    },
    {
        id: 'task-3',
        title: 'Fix API bug',
        desc: 'Reported a 500 error on the payment gateway. Needs immediate debugging.',
        assignee: 'Ananya',
        dueDate: new Date().toISOString().split('T')[0], // Due Today
        status: 'pending'
    },
    {
        id: 'task-4',
        title: 'Call Client for Onboarding',
        desc: 'Guide the client through the admin panel features so they can start uploading products.',
        assignee: 'Guddu',
        dueDate: new Date(new Date().getTime() + 172800000).toISOString().split('T')[0],
        status: 'progress'
    },
    {
        id: 'task-5',
        title: 'Send Invoice',
        desc: 'Generate and email the monthly server maintenance invoice.',
        assignee: 'Amarjit',
        dueDate: new Date(new Date().getTime() - 172800000).toISOString().split('T')[0],
        status: 'completed'
    },
    {
        id: 'task-6',
        title: 'Server Migration',
        desc: 'Move the database to the new AWS EC2 instance without downtime.',
        assignee: 'Muskan',
        dueDate: new Date(new Date().getTime() + 259200000).toISOString().split('T')[0],
        status: 'pending'
    },
    {
        id: 'task-7',
        title: 'Approve PR',
        desc: 'Review the pull request for the new dashboard cards components.',
        assignee: 'Ananya',
        dueDate: new Date().toISOString().split('T')[0],
        status: 'completed'
    }
];

// Independent Assignee Team List (Not tied to user logins)
const defaultTeam = ['Muskan', 'Amarjit', 'Ananya', 'Guddu'];
let teamMembers = JSON.parse(localStorage.getItem('taskOrbitTeamList')) || defaultTeam;

// Load Tasks
let tasks = JSON.parse(localStorage.getItem('taskOrbitTasks')) || defaultTasks;

document.addEventListener('DOMContentLoaded', () => {
    if(user.name && document.getElementById('userGreeting')) {
        const cName = capitalize(user.name);
        document.getElementById('userGreeting').innerHTML = `Hello, ${cName}! <span style="font-size: 1.5rem;">👋</span>`;
        document.getElementById('userAvatar').textContent = cName.charAt(0);
        
        document.getElementById('dropdownAvatar').textContent = cName.charAt(0);
        document.getElementById('dropdownName').textContent = cName;
        document.getElementById('dropdownEmail').textContent = user.email;
    }

    populateAssigneeDropdown();

    if(document.getElementById('list-pending')) {
        renderAllViews();
        checkDeadlinesForNotifications();
    }
});

function saveTeam() {
    localStorage.setItem('taskOrbitTeamList', JSON.stringify(teamMembers));
}

function populateAssigneeDropdown() {
    const assigneeSelect = document.getElementById('taskAssignee');
    if(!assigneeSelect) return;
    assigneeSelect.innerHTML = '';
    teamMembers.forEach(member => {
        const option = document.createElement('option');
        option.value = member;
        option.textContent = member;
        assigneeSelect.appendChild(option);
    });
}

// Profile Toggle
function toggleProfile() {
    const dropdown = document.getElementById('profileDropdown');
    dropdown.classList.toggle('active');
}

window.addEventListener('click', function(e) {
    const dropdown = document.getElementById('profileDropdown');
    const avatar = document.getElementById('userAvatar');
    if (dropdown && !dropdown.contains(e.target) && e.target !== avatar) {
        dropdown.classList.remove('active');
    }
});

// Switch Views
function switchView(viewId, navElement) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    navElement.classList.add('active');

    document.getElementById('view-dashboard').style.display = 'none';
    document.getElementById('view-mytasks').style.display = 'none';
    document.getElementById('view-team').style.display = 'none';

    const view = document.getElementById(viewId);
    if(viewId === 'view-dashboard') {
        view.style.display = 'grid';
        document.getElementById('greetingSub').textContent = "Here is what's happening with your projects today.";
    } else {
        view.style.display = 'block';
        if(viewId === 'view-mytasks') {
            document.getElementById('greetingSub').textContent = "Here is your personal task list.";
            renderMyTasks();
        }
        if(viewId === 'view-team') {
            document.getElementById('greetingSub').textContent = "Meet the brilliant minds behind the work.";
            renderTeam();
        }
    }
}

// Render All Views
function renderAllViews() {
    renderTasks();
    const myTasksView = document.getElementById('view-mytasks');
    const teamView = document.getElementById('view-team');
    if(myTasksView && myTasksView.style.display === 'block') renderMyTasks();
    if(teamView && teamView.style.display === 'block') renderTeam();
}

function renderMyTasks() {
    const list = document.getElementById('myTasksList');
    if(!list) return;
    
    list.innerHTML = '';
    const myTasks = tasks.filter(t => t.assignee.toLowerCase() === user.name.toLowerCase() || t.assignee.includes(user.name));
    
    if(myTasks.length === 0) {
        list.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px;">You have no tasks assigned currently. Enjoy your day!</p>';
        return;
    }

    myTasks.forEach(task => {
        const deadline = getDeadlineStatus(task.dueDate);
        const div = document.createElement('div');
        div.className = 'list-view-item';
        
        let statusBadge = '';
        if(task.status === 'pending') statusBadge = `<span class="badge badge-pending">Pending</span>`;
        if(task.status === 'progress') statusBadge = `<span class="badge badge-progress">In Progress</span>`;
        if(task.status === 'completed') statusBadge = `<span class="badge badge-completed">Completed</span>`;

        div.innerHTML = `
            <div>
                <h4 style="margin-bottom: 5px; color: #fff; font-size: 1.1rem;">${task.title}</h4>
                <p style="color: var(--text-muted); font-size: 0.9rem;">${task.desc}</p>
            </div>
            <div style="text-align: right;">
                <div style="margin-bottom: 8px;">${statusBadge}</div>
                <div class="due-date ${task.status !== 'completed' ? deadline.class : ''}" style="justify-content: flex-end;">
                    <i class="ri-calendar-event-line"></i> ${task.status === 'completed' ? 'Done' : deadline.text}
                </div>
            </div>
        `;
        list.appendChild(div);
    });
}

function renderTeam() {
    const grid = document.getElementById('teamGrid');
    if(!grid) return;
    grid.innerHTML = '';
    
    teamMembers.forEach(member => {
        const memberTasks = tasks.filter(t => t.assignee === member && t.status !== 'completed').length;
        const totalTasks = tasks.filter(t => t.assignee === member).length;
        
        const card = document.createElement('div');
        card.className = 'team-card';
        card.innerHTML = `
            <button class="team-card-delete" onclick="deleteMember('${member}')" title="Remove Assignee">
                <i class="ri-delete-bin-line"></i>
            </button>
            <div class="team-avatar">${member.charAt(0)}</div>
            <h3 style="margin-bottom: 5px; color: #fff;">${member}</h3>
            <p style="color: var(--primary); font-size: 0.9rem; margin-bottom: 15px;">Active Tasks: <strong>${memberTasks}</strong></p>
            <div style="font-size: 0.85rem; color: var(--text-muted);">
                Total Lifetime Assigned: ${totalTasks}
            </div>
        `;
        grid.appendChild(card);
    });
}

// Add/Delete Member Logic
function openMemberModal() {
    document.getElementById('memberModal').classList.add('active');
    document.getElementById('newMemberName').value = '';
}

function closeMemberModal() {
    document.getElementById('memberModal').classList.remove('active');
}

function handleAddMember(e) {
    e.preventDefault();
    const name = capitalize(document.getElementById('newMemberName').value.trim());
    if(!name) return;
    
    if(teamMembers.includes(name)) {
        alert("This assignee is already in your team.");
        return;
    }
    
    teamMembers.push(name);
    saveTeam();
    populateAssigneeDropdown();
    renderAllViews();
    showToast(`${name} added to assignees successfully!`, 'success');
    closeMemberModal();
}

function deleteMember(name) {
    if(confirm(`Are you sure you want to completely remove "${name}" from the assignee list?`)) {
        teamMembers = teamMembers.filter(m => m !== name);
        saveTeam();
        populateAssigneeDropdown();
        renderAllViews();
        showToast(`${name} removed from assignees.`, 'normal');
    }
}

function capitalize(str) {
    if(!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function handleLogout() {
    localStorage.removeItem('taskOrbitUser');
    window.location.href = 'index.html';
}

function saveTasks() {
    localStorage.setItem('taskOrbitTasks', JSON.stringify(tasks));
}

// Modal Control (Create & Edit)
function openTaskModal(taskId = null) {
    const modal = document.getElementById('taskModal');
    const form = document.querySelector('#taskModal form');
    const titleObj = document.getElementById('modalTitle');
    const submitBtn = document.getElementById('modalSubmitBtn');
    
    if (taskId) {
        // Edit Mode
        const task = tasks.find(t => t.id === taskId);
        if(!task) return;
        
        document.getElementById('editingTaskId').value = task.id;
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDesc').value = task.desc;
        document.getElementById('taskAssignee').value = task.assignee;
        document.getElementById('taskDue').value = task.dueDate;
        document.getElementById('taskStatus').value = task.status;
        
        titleObj.textContent = "Edit Task Details";
        submitBtn.textContent = "Save Changes";
    } else {
        // Create Mode
        form.reset();
        document.getElementById('editingTaskId').value = '';
        
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('taskDue').min = today;
        
        titleObj.textContent = "Create New Task";
        submitBtn.textContent = "Create Task";
    }
    
    modal.classList.add('active');
}

function closeTaskModal() {
    document.getElementById('taskModal').classList.remove('active');
}

function handleCreateTask(e) {
    e.preventDefault();
    
    const editingId = document.getElementById('editingTaskId').value;
    const title = document.getElementById('taskTitle').value;
    const desc = document.getElementById('taskDesc').value;
    const assignee = document.getElementById('taskAssignee').value;
    const dueDate = document.getElementById('taskDue').value;
    const status = document.getElementById('taskStatus').value;
    
    if (editingId) {
        // Update existing
        const index = tasks.findIndex(t => t.id === editingId);
        if(index > -1) {
            tasks[index] = { ...tasks[index], title, desc, assignee, dueDate, status };
            showToast(`Task updated successfully!`, 'success');
        }
    } else {
        // Create new
        const newTask = {
            id: 'task-' + Date.now(),
            title, desc, assignee, dueDate, status
        };
        tasks.push(newTask);
        showToast(`Task created successfully!`, 'success');
    }
    
    saveTasks();
    renderAllViews();
    closeTaskModal();
}

// Delete Logic
function deleteTask(taskId) {
    if(confirm("Are you sure you want to permanently delete this task?")) {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks();
        renderAllViews();
        showToast("Task deleted forever.", 'normal');
    }
}

function getDeadlineStatus(dueDate) {
    const today = new Date();
    today.setHours(0,0,0,0);
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { text: 'Overdue', class: 'urgent', days: diffDays };
    if (diffDays === 0) return { text: 'Due Today', class: 'urgent', days: 0 };
    if (diffDays <= 2) return { text: `Due in ${diffDays} days`, class: 'urgent', days: diffDays };
    return { text: `Due in ${diffDays} days`, class: 'normal', days: diffDays };
}

function checkDeadlinesForNotifications() {
    let notificationsCount = 0;
    tasks.forEach(task => {
        if(task.status === 'completed') return; 
        const deadline = getDeadlineStatus(task.dueDate);
        if(deadline.days < 0) {
            setTimeout(() => showToast(`OVERDUE: "${task.title}" was due ${Math.abs(deadline.days)} days ago!`, 'urgent'), notificationsCount * 800 + 500);
            notificationsCount++;
        } else if (deadline.days === 0) {
            setTimeout(() => showToast(`DUE TODAY: "${task.title}" is due today!`, 'urgent'), notificationsCount * 800 + 500);
            notificationsCount++;
        }
    });
}

function showToast(message, type = 'normal') {
    const container = document.getElementById('toastContainer');
    if(!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'ri-notification-3-line';
    if(type === 'urgent') icon = 'ri-error-warning-line';
    if(type === 'success') icon = 'ri-checkbox-circle-line';
    
    toast.innerHTML = `
        <div class="toast-icon"><i class="${icon}"></i></div>
        <div class="toast-content">
            <h4>${type === 'urgent' ? 'Urgent Reminder' : 'Notification'}</h4>
            <p>${message}</p>
        </div>
    `;
    
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 5000);
}

function renderTasks() {
    const lists = {
        pending: document.getElementById('list-pending'),
        progress: document.getElementById('list-progress'),
        completed: document.getElementById('list-completed')
    };
    
    const counts = { pending: 0, progress: 0, completed: 0 };
    Object.values(lists).forEach(list => list.innerHTML = '');
    
    tasks.forEach(task => {
        counts[task.status]++;
        const deadline = getDeadlineStatus(task.dueDate);
        const initial = task.assignee.charAt(0).toUpperCase();
        
        const card = document.createElement('div');
        card.className = 'task-card glass-panel';
        card.draggable = true;
        card.id = task.id;
        card.ondragstart = drag;
        card.ondragend = dragEnd;
        
        card.innerHTML = `
            <div class="task-header">
                <div class="task-title-wrapper">${task.title}</div>
                <div class="task-actions">
                    <button class="action-btn edit-btn" onclick="openTaskModal('${task.id}')" title="Edit Task"><i class="ri-edit-line"></i></button>
                    <button class="action-btn delete-btn" onclick="deleteTask('${task.id}')" title="Delete Task"><i class="ri-delete-bin-line"></i></button>
                </div>
            </div>
            <div class="task-desc">${task.desc}</div>
            <div class="task-meta">
                <div class="assignee">
                    <div class="avatar" title="${task.assignee}">${initial}</div>
                    <span style="font-size: 0.8rem; color: var(--text-muted);">${task.assignee}</span>
                </div>
                <div class="due-date ${task.status !== 'completed' ? deadline.class : ''}">
                    <i class="ri-calendar-event-line"></i> ${task.status === 'completed' ? 'Completed' : deadline.text}
                </div>
            </div>
        `;
        lists[task.status].appendChild(card);
    });
    
    document.getElementById('count-pending').textContent = counts.pending;
    document.getElementById('count-progress').textContent = counts.progress;
    document.getElementById('count-completed').textContent = counts.completed;
}

// Drag and Drop Logic
function allowDrop(e) {
    e.preventDefault();
    const column = e.target.closest('.task-column');
    if(column) column.style.background = 'rgba(255, 255, 255, 0.02)';
}

function drag(e) {
    e.dataTransfer.setData("text", e.target.id);
    setTimeout(() => e.target.classList.add('dragging'), 0);
}

function dragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.task-column').forEach(c => c.style.background = 'transparent');
}

document.querySelectorAll('.task-list').forEach(list => {
    list.addEventListener('dragleave', (e) => {
        const column = e.target.closest('.task-column');
        if(column) column.style.background = 'transparent';
    });
});

function drop(e) {
    e.preventDefault();
    const data = e.dataTransfer.getData("text");
    
    const column = e.target.closest('.task-column');
    if (!column) return;
    column.style.background = 'transparent';
    
    const listId = column.querySelector('.task-list').id;
    let newStatus = '';
    
    if (listId === 'list-pending') newStatus = 'pending';
    if (listId === 'list-progress') newStatus = 'progress';
    if (listId === 'list-completed') newStatus = 'completed';
    
    const taskIndex = tasks.findIndex(t => t.id === data);
    if (taskIndex > -1 && tasks[taskIndex].status !== newStatus) {
        tasks[taskIndex].status = newStatus;
        saveTasks();
        renderAllViews(); 
        showToast(`Task moved to ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`, 'success');
    }
}
