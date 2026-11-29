// Application State
const state = {
    supabaseUrl: '',
    supabaseKey: '',
    tableName: 'tasks',
    editingTaskId: null
};

// API Helper for Headers
function getHeaders() {
    return {
        'apikey': state.supabaseKey,
        'Authorization': `Bearer ${state.supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
    };
}

// Initialize Application
async function initApp() {
    try {
        const response = await fetch('config.json');
        if (!response.ok) throw new Error('Failed to load config.json');

        const config = await response.json();
        state.supabaseUrl = config.supabaseUrl;
        state.supabaseKey = config.supabasePublishableKey;
        state.tableName = config.tableName;

        await fetchTasks();
    } catch (error) {
        showStatus('Error initializing application. Check config.json.', true);
        console.error(error);
    }
}

// --- CRUD Operations ---

// READ: Fetch all tasks
async function fetchTasks() {
    try {
        const response = await fetch(`${state.supabaseUrl}/rest/v1/${state.tableName}?select=*&order=id.desc`, {
            method: 'GET',
            headers: getHeaders()
        });

        if (!response.ok) throw new Error('Failed to fetch tasks');

        const tasks = await response.json();
        renderTasks(tasks);
    } catch (error) {
        showStatus('Error fetching tasks.', true);
        console.error(error);
    }
}

// CREATE: Add a new task
async function addTask(event) {
    event.preventDefault(); // Prevent page reload

    const title = document.getElementById('task-title').value;
    const description = document.getElementById('task-description').value;

    const newTask = {
        title: title,
        description: description,
        completed: false // Default value required by assignment
    };

    try {
        const response = await fetch(`${state.supabaseUrl}/rest/v1/${state.tableName}`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(newTask)
        });

        if (!response.ok) throw new Error('Failed to create task');

        document.getElementById('task-form').reset();
        showStatus('Task added successfully!');
        await fetchTasks(); // Refresh the list
    } catch (error) {
        showStatus('Error adding task.', true);
        console.error(error);
    }
}

// UPDATE (Inline): Enter edit mode for a task
function startEditTask(taskId) {
    state.editingTaskId = String(taskId);
    fetchTasks();
}

// UPDATE (Inline): Cancel edit mode
function cancelEditTask() {
    state.editingTaskId = null;
    fetchTasks();
}

// UPDATE (Inline): Save edited title and description to Supabase
async function saveTaskEdit(id) {
    const titleInput = document.getElementById(`edit-title-${id}`);
    const descriptionInput = document.getElementById(`edit-description-${id}`);

    const trimmedTitle = (titleInput ? titleInput.value : '').trim();
    if (!trimmedTitle) {
        showStatus('Task title cannot be empty.', true);
        return;
    }

    const trimmedDescription = (descriptionInput ? descriptionInput.value : '').trim();

    try {
        const response = await fetch(`${state.supabaseUrl}/rest/v1/${state.tableName}?id=eq.${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify({
                title: trimmedTitle,
                description: trimmedDescription
            })
        });

        if (!response.ok) throw new Error('Failed to edit task');

        state.editingTaskId = null;
        showStatus('Task edited successfully!');
        await fetchTasks();
    } catch (error) {
        showStatus('Error editing task.', true);
        console.error(error);
    }
}

// UPDATE: Toggle task completion status
async function updateTask(id, currentStatus) {
    try {
        const response = await fetch(`${state.supabaseUrl}/rest/v1/${state.tableName}?id=eq.${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify({ completed: !currentStatus })
        });

        if (!response.ok) throw new Error('Failed to update task');

        showStatus('Task updated successfully!');
        await fetchTasks(); // Refresh the list to show the new status
    } catch (error) {
        showStatus('Error updating task.', true);
        console.error(error);
    }
}

// DELETE: Remove a task completely
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    try {
        const response = await fetch(`${state.supabaseUrl}/rest/v1/${state.tableName}?id=eq.${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: getHeaders()
        });

        if (!response.ok) throw new Error('Failed to delete task');

        if (state.editingTaskId === String(id)) {
            state.editingTaskId = null;
        }
        showStatus('Task deleted!');
        await fetchTasks(); // Refresh the list to remove the deleted task
    } catch (error) {
        showStatus('Error deleting task.', true);
        console.error(error);
    }
}

// --- UI Rendering ---

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

function renderTasks(tasks) {
    const taskList = document.getElementById('task-list');
    taskList.innerHTML = '';

    tasks.forEach(task => {
        const taskElement = document.createElement('div');
        taskElement.style.border = "1px solid #ccc";
        taskElement.style.margin = "10px 0";
        taskElement.style.padding = "10px";

        const taskIdStr = String(task.id);
        const safeTitle = escapeHtml(task.title);
        const safeDescription = escapeHtml(task.description || 'No description');
        const encodedId = escapeHtml(JSON.stringify(taskIdStr));
        const safeIdAttr = escapeHtml(taskIdStr);

        if (state.editingTaskId === taskIdStr) {
            const rawTitleAttr = escapeHtml(task.title ?? '');
            const rawDescriptionAttr = escapeHtml(task.description ?? '');

            taskElement.innerHTML = `
                <div style="margin-bottom: 8px;">
                    <label><strong>Title:</strong></label><br>
                    <input type="text" id="edit-title-${safeIdAttr}" value="${rawTitleAttr}" style="width: 100%; max-width: 400px; margin-top: 4px;">
                </div>
                <div style="margin-bottom: 8px;">
                    <label><strong>Description:</strong></label><br>
                    <input type="text" id="edit-description-${safeIdAttr}" value="${rawDescriptionAttr}" style="width: 100%; max-width: 400px; margin-top: 4px;">
                </div>
                <button onclick="saveTaskEdit(${encodedId})">Save</button>
                <button onclick="cancelEditTask()" style="margin-left: 10px;">Cancel</button>
            `;
        } else {
            taskElement.innerHTML = `
                <h3>${safeTitle}</h3>
                <p>${safeDescription}</p>
                <p><strong>Status:</strong> ${task.completed ? 'Completed' : 'Pending'}</p>
                <button onclick="updateTask(${encodedId}, ${Boolean(task.completed)})">Toggle Status</button>
                <button onclick="startEditTask(${encodedId})" style="margin-left: 10px;">Edit</button>
                <button onclick="deleteTask(${encodedId})" style="color: red; margin-left: 10px;">Delete</button>
            `;
        }

        taskList.appendChild(taskElement);
    });
}

function showStatus(message, isError = false) {
    const statusDiv = document.getElementById('status-message');
    statusDiv.textContent = message;
    statusDiv.style.color = isError ? 'red' : 'green';
    setTimeout(() => { statusDiv.textContent = ''; }, 3000);
}

// --- Event Listeners ---
document.getElementById('task-form').addEventListener('submit', addTask);

// Start the app
initApp();