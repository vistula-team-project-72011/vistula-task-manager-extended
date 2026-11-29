const state = {
  supabaseUrl: '',
  supabasePublishableKey: '',
  tableName: 'tasks',
  categoriesTableName: 'categories',
  categories: [],
  tasks: [],
  editingTaskId: null,
  selectedCategoryId: '',
  completionFilter: 'all'
};

const els = {
  statusMessage: document.getElementById('status-message'),
  categoryForm: document.getElementById('category-form'),
  categoryNameInput: document.getElementById('category-name-input'),
  categoryList: document.getElementById('category-list'),
  taskForm: document.getElementById('task-form'),
  taskFormHeading: document.getElementById('task-form-heading'),
  taskSubmitBtn: document.getElementById('task-submit-btn'),
  cancelEditBtn: document.getElementById('cancel-edit-btn'),
  taskTitle: document.getElementById('task-title'),
  taskDescription: document.getElementById('task-description'),
  taskCategory: document.getElementById('task-category'),
  filterCategory: document.getElementById('filter-category'),
  filterStatus: document.getElementById('filter-status'),
  taskList: document.getElementById('task-list')
};

function showStatus(message, isError = false) {
  if (!els.statusMessage) return;
  els.statusMessage.textContent = message;
  els.statusMessage.classList.toggle('is-error', Boolean(isError));
  els.statusMessage.classList.toggle('is-success', !isError && Boolean(message));
}

function getHeaders(extraHeaders = {}) {
  return {
    apikey: state.supabasePublishableKey,
    Authorization: `Bearer ${state.supabasePublishableKey}`,
    'Content-Type': 'application/json',
    ...extraHeaders
  };
}

async function loadConfig() {
  const response = await fetch('config.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to load config.json');
  }
  const config = await response.json();
  state.supabaseUrl = String(config.supabaseUrl || '').replace(/\/+$/, '');
  state.supabasePublishableKey = String(config.supabasePublishableKey || '').trim();
  state.tableName = String(config.tableName || 'tasks').trim();

  if (!state.supabaseUrl || !state.supabasePublishableKey) {
    throw new Error('Missing supabaseUrl or supabasePublishableKey in config.json');
  }
}

function getCategoryNameById(categoryId) {
  if (categoryId === null || categoryId === undefined || categoryId === '') {
    return 'Uncategorized';
  }
  const match = state.categories.find((cat) => String(cat.id) === String(categoryId));
  return match ? match.name : 'Uncategorized';
}

function renderCategories() {
  if (els.categoryList) {
    els.categoryList.innerHTML = '';
    if (state.categories.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'muted-text';
      empty.textContent = 'No categories yet.';
      els.categoryList.appendChild(empty);
    } else {
      state.categories.forEach((category) => {
        const chip = document.createElement('span');
        chip.className = 'category-chip';
        chip.textContent = category.name;
        els.categoryList.appendChild(chip);
      });
    }
  }

  const currentFormCategory = els.taskCategory ? els.taskCategory.value : '';
  if (els.taskCategory) {
    els.taskCategory.innerHTML = '<option value="">Uncategorized</option>';
    state.categories.forEach((category) => {
      const option = document.createElement('option');
      option.value = String(category.id);
      option.textContent = category.name;
      els.taskCategory.appendChild(option);
    });
    if (currentFormCategory) {
      els.taskCategory.value = currentFormCategory;
    }
  }

  if (els.filterCategory) {
    els.filterCategory.innerHTML = '<option value="">All Categories</option>';
    state.categories.forEach((category) => {
      const option = document.createElement('option');
      option.value = String(category.id);
      option.textContent = category.name;
      els.filterCategory.appendChild(option);
    });
    els.filterCategory.value = state.selectedCategoryId || '';
  }
}

async function fetchCategories() {
  const url = `${state.supabaseUrl}/rest/v1/${state.categoriesTableName}?select=*&order=name.asc`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch categories (${response.status})`);
  }

  state.categories = await response.json();
  renderCategories();
}

async function createCategory(name) {
  const cleanName = String(name || '').trim();
  if (!cleanName) {
    showStatus('Please enter a category name.', true);
    return;
  }

  try {
    const url = `${state.supabaseUrl}/rest/v1/${state.categoriesTableName}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: getHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify({ name: cleanName })
    });

    if (!response.ok) {
      throw new Error(`Failed to create category (${response.status})`);
    }

    const created = await response.json();
    if (els.categoryNameInput) {
      els.categoryNameInput.value = '';
    }
    await fetchCategories();
    await fetchTasks();

    const newCat = Array.isArray(created) ? created[0] : null;
    if (newCat && els.taskCategory) {
      els.taskCategory.value = String(newCat.id);
    }

    showStatus(`Category "${cleanName}" created!`);
  } catch (error) {
    console.error(error);
    showStatus('Error creating category.', true);
  }
}

function buildTasksQueryUrl() {
  const params = new URLSearchParams();
  params.set('select', '*,categories(name)');
  params.set('order', 'id.desc');

  if (state.selectedCategoryId) {
    params.set('category_id', `eq.${state.selectedCategoryId}`);
  }

  if (state.completionFilter === 'incomplete') {
    params.set('completed', 'eq.false');
  } else if (state.completionFilter === 'completed') {
    params.set('completed', 'eq.true');
  }

  return `${state.supabaseUrl}/rest/v1/${state.tableName}?${params.toString()}`;
}

async function fetchTasks() {
  const url = buildTasksQueryUrl();
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch tasks (${response.status})`);
  }

  state.tasks = await response.json();
  renderTasks();
}

function resetTaskForm() {
  state.editingTaskId = null;
  if (els.taskForm) {
    els.taskForm.reset();
  }
  if (els.taskFormHeading) {
    els.taskFormHeading.textContent = 'Add Task';
  }
  if (els.taskSubmitBtn) {
    els.taskSubmitBtn.textContent = 'Add Task';
  }
  if (els.cancelEditBtn) {
    els.cancelEditBtn.classList.add('hidden');
  }
}

function startEditingTask(task) {
  state.editingTaskId = String(task.id);
  if (els.taskTitle) {
    els.taskTitle.value = task.title || '';
  }
  if (els.taskDescription) {
    els.taskDescription.value = task.description || '';
  }
  if (els.taskCategory) {
    els.taskCategory.value =
      task.category_id === null || task.category_id === undefined ? '' : String(task.category_id);
  }
  if (els.taskFormHeading) {
    els.taskFormHeading.textContent = 'Edit Task';
  }
  if (els.taskSubmitBtn) {
    els.taskSubmitBtn.textContent = 'Save Changes';
  }
  if (els.cancelEditBtn) {
    els.cancelEditBtn.classList.remove('hidden');
  }
  if (els.taskTitle) {
    els.taskTitle.focus();
  }
}

async function createTask(payload) {
  const url = `${state.supabaseUrl}/rest/v1/${state.tableName}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Failed to create task (${response.status})`);
  }

  resetTaskForm();
  showStatus('Task added!');
  await fetchTasks();
}

async function updateTask(id, patchPayload) {
  const url = `${state.supabaseUrl}/rest/v1/${state.tableName}?id=eq.${encodeURIComponent(id)}`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify(patchPayload)
  });

  if (!response.ok) {
    throw new Error(`Failed to update task (${response.status})`);
  }
}

// DELETE: Remove a task immediately (no blocking confirmation dialog for automated tests)[cite: 17]
async function deleteTask(id) {
  try {
    const response = await fetch(
      `${state.supabaseUrl}/rest/v1/${state.tableName}?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: getHeaders()
      }
    );

    if (!response.ok) throw new Error('Failed to delete task');

    if (state.editingTaskId === String(id)) {
      resetTaskForm();
    }
    showStatus('Task deleted!');
    await fetchTasks();
  } catch (error) {
    showStatus('Error deleting task.', true);
    console.error(error);
  }
}

function renderTasks() {
  if (!els.taskList) return;
  els.taskList.innerHTML = '';

  if (state.tasks.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'empty-state';
    emptyItem.textContent = 'No tasks match the current filters.';
    els.taskList.appendChild(emptyItem);
    return;
  }

  state.tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item${task.completed ? ' is-completed' : ''}`;

    const mainCol = document.createElement('div');
    mainCol.className = 'task-main';

    const topLine = document.createElement('div');
    topLine.className = 'task-top-line';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute('aria-label', `Mark "${task.title}" as completed`);
    checkbox.addEventListener('change', async () => {
      try {
        await updateTask(task.id, { completed: checkbox.checked });
        showStatus(checkbox.checked ? 'Task marked completed!' : 'Task marked incomplete!');
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error updating task status.', true);
      }
    });

    const titleEl = document.createElement('span');
    titleEl.className = 'task-title';
    titleEl.textContent = task.title;

    const categoryBadge = document.createElement('span');
    categoryBadge.className = 'task-category-badge';
    const embeddedName =
      task.categories && typeof task.categories === 'object' && task.categories.name
        ? task.categories.name
        : getCategoryNameById(task.category_id);
    categoryBadge.textContent = embeddedName;

    topLine.appendChild(checkbox);
    topLine.appendChild(titleEl);
    topLine.appendChild(categoryBadge);
    mainCol.appendChild(topLine);

    if (task.description) {
      const descEl = document.createElement('p');
      descEl.className = 'task-description';
      descEl.textContent = task.description;
      mainCol.appendChild(descEl);
    }

    const controlsCol = document.createElement('div');
    controlsCol.className = 'task-controls';

    const quickCategorySelect = document.createElement('select');
    quickCategorySelect.className = 'inline-category-select';
    quickCategorySelect.setAttribute('aria-label', `Category for "${task.title}"`);

    const noneOption = document.createElement('option');
    noneOption.value = '';
    noneOption.textContent = 'Uncategorized';
    quickCategorySelect.appendChild(noneOption);

    state.categories.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = String(cat.id);
      opt.textContent = cat.name;
      quickCategorySelect.appendChild(opt);
    });

    quickCategorySelect.value =
      task.category_id === null || task.category_id === undefined ? '' : String(task.category_id);

    quickCategorySelect.addEventListener('change', async () => {
      const nextCategoryId = quickCategorySelect.value ? Number(quickCategorySelect.value) : null;
      try {
        await updateTask(task.id, { category_id: nextCategoryId });
        showStatus('Task category updated!');
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error changing task category.', true);
      }
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-small btn-secondary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEditingTask(task));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-small btn-danger';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    controlsCol.appendChild(quickCategorySelect);
    controlsCol.appendChild(editBtn);
    controlsCol.appendChild(deleteBtn);

    li.appendChild(mainCol);
    li.appendChild(controlsCol);
    els.taskList.appendChild(li);
  });
}

function bindEvents() {
  if (els.categoryForm) {
    els.categoryForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      await createCategory(els.categoryNameInput ? els.categoryNameInput.value : '');
    });
  }

  if (els.taskForm) {
    els.taskForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = els.taskTitle ? els.taskTitle.value.trim() : '';
      const description = els.taskDescription ? els.taskDescription.value.trim() : '';
      const rawCategory = els.taskCategory ? els.taskCategory.value : '';
      const categoryId = rawCategory ? Number(rawCategory) : null;

      if (!title) {
        showStatus('Task title is required.', true);
        return;
      }

      try {
        if (state.editingTaskId) {
          await updateTask(state.editingTaskId, {
            title,
            description: description || null,
            category_id: categoryId
          });
          resetTaskForm();
          showStatus('Task updated!');
          await fetchTasks();
        } else {
          await createTask({
            title,
            description: description || null,
            completed: false,
            category_id: categoryId
          });
        }
      } catch (error) {
        console.error(error);
        showStatus('Error saving task.', true);
      }
    });
  }

  if (els.cancelEditBtn) {
    els.cancelEditBtn.addEventListener('click', () => {
      resetTaskForm();
      showStatus('Edit cancelled.');
    });
  }

  if (els.filterCategory) {
    els.filterCategory.addEventListener('change', async () => {
      state.selectedCategoryId = els.filterCategory.value;
      try {
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error filtering tasks by category.', true);
      }
    });
  }

  if (els.filterStatus) {
    els.filterStatus.addEventListener('change', async () => {
      state.completionFilter = els.filterStatus.value;
      try {
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error filtering tasks by status.', true);
      }
    });
  }
}

async function init() {
  bindEvents();
  try {
    await loadConfig();
    await fetchCategories();
    await fetchTasks();
    showStatus('Ready.');
  } catch (error) {
    console.error(error);
    showStatus(error.message || 'Initialization failed.', true);
  }
}

document.addEventListener('DOMContentLoaded', init);