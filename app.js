const DEFAULT_COLOR_HEX = '#4f46e5';
const NEW_COLOR_OPTION_VALUE = '__new__';

const state = {
  supabaseUrl: '',
  supabasePublishableKey: '',
  tableName: 'tasks',
  categoriesTableName: 'categories',
  colorsTableName: 'colors',
  usersTableName: 'users',
  categories: [],
  colors: [],
  users: [],
  tasks: [],
  editingTaskId: null,
  selectedCategoryId: '',
  selectedColorId: '',
  selectedUserId: '',
  completionFilter: 'all'
};

const els = {
  statusMessage: document.getElementById('status-message'),
  categoryForm: document.getElementById('category-form'),
  categoryNameInput: document.getElementById('category-name-input'),
  categoryList: document.getElementById('category-list'),
  colorForm: document.getElementById('color-form'),
  colorNameInput: document.getElementById('color-name-input'),
  colorHexInput: document.getElementById('color-hex-input'),
  colorList: document.getElementById('color-list'),
  userForm: document.getElementById('user-form'),
  userNameInput: document.getElementById('user-name-input'),
  userList: document.getElementById('user-list'),
  taskForm: document.getElementById('task-form'),
  taskFormHeading: document.getElementById('task-form-heading'),
  taskSubmitBtn: document.getElementById('task-submit-btn'),
  cancelEditBtn: document.getElementById('cancel-edit-btn'),
  taskTitle: document.getElementById('task-title'),
  taskDescription: document.getElementById('task-description'),
  taskCategory: document.getElementById('task-category'),
  taskColor: document.getElementById('task-color'),
  taskUser: document.getElementById('task-user'),
  newTaskColorFields: document.getElementById('new-task-color-fields'),
  taskNewColorName: document.getElementById('task-new-color-name'),
  taskNewColorHex: document.getElementById('task-new-color-hex'),
  filterCategory: document.getElementById('filter-category'),
  filterColor: document.getElementById('filter-color'),
  filterUser: document.getElementById('filter-user'),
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

function normalizeHex(hex) {
  const value = String(hex || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : DEFAULT_COLOR_HEX;
}

function createColorDot(hex) {
  const dot = document.createElement('span');
  dot.className = 'color-dot';
  dot.style.setProperty('--swatch-color', normalizeHex(hex));
  dot.setAttribute('aria-hidden', 'true');
  return dot;
}

function syncNewTaskColorVisibility() {
  if (!els.newTaskColorFields || !els.taskColor) return;
  const isCreatingInline = els.taskColor.value === NEW_COLOR_OPTION_VALUE;
  els.newTaskColorFields.classList.toggle('hidden', !isCreatingInline);
  if (els.taskNewColorName) {
    els.taskNewColorName.required = isCreatingInline;
    if (!isCreatingInline) {
      els.taskNewColorName.value = '';
    }
  }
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

function getColorById(colorId) {
  if (colorId === null || colorId === undefined || colorId === '') {
    return null;
  }
  return state.colors.find((col) => String(col.id) === String(colorId)) || null;
}

function getUserById(userId) {
  if (userId === null || userId === undefined || userId === '') {
    return null;
  }
  return state.users.find((usr) => String(usr.id) === String(userId)) || null;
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

function renderColors() {
  if (els.colorList) {
    els.colorList.innerHTML = '';
    if (state.colors.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'muted-text';
      empty.textContent = 'No colors yet.';
      els.colorList.appendChild(empty);
    } else {
      state.colors.forEach((color) => {
        const safeHex = normalizeHex(color.hex);
        const chip = document.createElement('span');
        chip.className = 'category-chip color-chip';
        chip.style.setProperty('--swatch-color', safeHex);
        chip.appendChild(createColorDot(safeHex));

        const label = document.createElement('span');
        label.textContent = color.name;
        chip.appendChild(label);

        els.colorList.appendChild(chip);
      });
    }
  }

  const currentFormColor = els.taskColor ? els.taskColor.value : '';
  if (els.taskColor) {
    els.taskColor.innerHTML = '';

    const noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.textContent = 'No Color';
    els.taskColor.appendChild(noneOpt);

    state.colors.forEach((color) => {
      const option = document.createElement('option');
      option.value = String(color.id);
      option.textContent = color.name;
      els.taskColor.appendChild(option);
    });

    const newOpt = document.createElement('option');
    newOpt.value = NEW_COLOR_OPTION_VALUE;
    newOpt.textContent = '+ Create New Color...';
    els.taskColor.appendChild(newOpt);

    if (currentFormColor) {
      els.taskColor.value = currentFormColor;
    }
  }

  if (els.filterColor) {
    els.filterColor.innerHTML = '<option value="">All Colors</option>';
    state.colors.forEach((color) => {
      const option = document.createElement('option');
      option.value = String(color.id);
      option.textContent = color.name;
      els.filterColor.appendChild(option);
    });
    els.filterColor.value = state.selectedColorId || '';
  }

  syncNewTaskColorVisibility();
}

function renderUsers() {
  if (els.userList) {
    els.userList.innerHTML = '';
    if (state.users.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'muted-text';
      empty.textContent = 'No users yet.';
      els.userList.appendChild(empty);
    } else {
      state.users.forEach((user) => {
        const chip = document.createElement('span');
        chip.className = 'category-chip';
        chip.textContent = user.name;
        els.userList.appendChild(chip);
      });
    }
  }

  const currentFormUser = els.taskUser ? els.taskUser.value : '';
  if (els.taskUser) {
    els.taskUser.innerHTML = '<option value="">Unassigned</option>';
    state.users.forEach((user) => {
      const option = document.createElement('option');
      option.value = String(user.id);
      option.textContent = user.name;
      els.taskUser.appendChild(option);
    });
    if (currentFormUser) {
      els.taskUser.value = currentFormUser;
    }
  }

  if (els.filterUser) {
    els.filterUser.innerHTML = '<option value="">All Users</option>';
    state.users.forEach((user) => {
      const option = document.createElement('option');
      option.value = String(user.id);
      option.textContent = user.name;
      els.filterUser.appendChild(option);
    });
    els.filterUser.value = state.selectedUserId || '';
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

async function fetchColors() {
  const url = `${state.supabaseUrl}/rest/v1/${state.colorsTableName}?select=*&order=name.asc`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch colors (${response.status})`);
  }

  state.colors = await response.json();
  renderColors();
}

async function fetchUsers() {
  const url = `${state.supabaseUrl}/rest/v1/${state.usersTableName}?select=*&order=name.asc`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch users (${response.status})`);
  }

  state.users = await response.json();
  renderUsers();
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

async function insertColorRecord(name, hex) {
  const cleanName = String(name || '').trim();
  if (!cleanName) {
    throw new Error('Color name is required.');
  }

  const safeHex = normalizeHex(hex);
  const url = `${state.supabaseUrl}/rest/v1/${state.colorsTableName}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify({ name: cleanName, hex: safeHex })
  });

  if (!response.ok) {
    throw new Error(`Failed to create color (${response.status})`);
  }

  const created = await response.json();
  return Array.isArray(created) ? created[0] : null;
}

async function createColor(name, hex) {
  const cleanName = String(name || '').trim();
  if (!cleanName) {
    showStatus('Please enter a color name.', true);
    return;
  }

  try {
    const newColor = await insertColorRecord(cleanName, hex);
    if (els.colorNameInput) {
      els.colorNameInput.value = '';
    }
    await fetchColors();
    await fetchTasks();

    if (newColor && els.taskColor) {
      els.taskColor.value = String(newColor.id);
      syncNewTaskColorVisibility();
    }

    showStatus(`Color "${cleanName}" created!`);
  } catch (error) {
    console.error(error);
    showStatus('Error creating color.', true);
  }
}

async function createUser(name) {
  const cleanName = String(name || '').trim();
  if (!cleanName) {
    showStatus('Please enter a user name.', true);
    return;
  }

  try {
    const url = `${state.supabaseUrl}/rest/v1/${state.usersTableName}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: getHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify({ name: cleanName })
    });

    if (!response.ok) {
      throw new Error(`Failed to create user (${response.status})`);
    }

    const created = await response.json();
    if (els.userNameInput) {
      els.userNameInput.value = '';
    }
    await fetchUsers();
    await fetchTasks();

    const newUser = Array.isArray(created) ? created[0] : null;
    if (newUser && els.taskUser) {
      els.taskUser.value = String(newUser.id);
    }

    showStatus(`User "${cleanName}" created!`);
  } catch (error) {
    console.error(error);
    showStatus('Error creating user.', true);
  }
}

function buildTasksQueryUrl() {
  const params = new URLSearchParams();
  params.set('select', '*,categories(name),colors(id,name,hex),users(id,name)');
  params.set('order', 'id.desc');

  if (state.selectedCategoryId) {
    params.set('category_id', `eq.${state.selectedCategoryId}`);
  }

  if (state.selectedColorId) {
    params.set('color_id', `eq.${state.selectedColorId}`);
  }

  if (state.selectedUserId) {
    params.set('user_id', `eq.${state.selectedUserId}`);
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
  syncNewTaskColorVisibility();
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
  if (els.taskColor) {
    els.taskColor.value =
      task.color_id === null || task.color_id === undefined ? '' : String(task.color_id);
  }
  if (els.taskUser) {
    els.taskUser.value =
      task.user_id === null || task.user_id === undefined ? '' : String(task.user_id);
  }
  syncNewTaskColorVisibility();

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

// DELETE: Remove a task immediately (no blocking confirmation dialog for automated tests)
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

    const matchedColor = getColorById(task.color_id);
    const embeddedColor =
      task.colors && typeof task.colors === 'object' && task.colors.name ? task.colors : null;
    const activeColor = embeddedColor || matchedColor;

    if (activeColor) {
      const safeHex = normalizeHex(activeColor.hex);
      li.classList.add('has-color');
      li.style.setProperty('--task-color', safeHex);

      const colorBadge = document.createElement('span');
      colorBadge.className = 'task-color-badge';
      colorBadge.style.setProperty('--swatch-color', safeHex);
      colorBadge.appendChild(createColorDot(safeHex));

      const colorText = document.createElement('span');
      colorText.textContent = activeColor.name;
      colorBadge.appendChild(colorText);

      topLine.appendChild(colorBadge);
    }

    const matchedUser = getUserById(task.user_id);
    const embeddedUser =
      task.users && typeof task.users === 'object' && task.users.name ? task.users : null;
    const activeUser = embeddedUser || matchedUser;

    if (activeUser) {
      const userBadge = document.createElement('span');
      userBadge.className = 'task-user-badge';
      userBadge.textContent = activeUser.name;
      topLine.appendChild(userBadge);
    }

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

    const noneCategoryOption = document.createElement('option');
    noneCategoryOption.value = '';
    noneCategoryOption.textContent = 'Uncategorized';
    quickCategorySelect.appendChild(noneCategoryOption);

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

    const quickColorSelect = document.createElement('select');
    quickColorSelect.className = 'inline-category-select';
    quickColorSelect.setAttribute('aria-label', `Color for "${task.title}"`);

    const noneColorOption = document.createElement('option');
    noneColorOption.value = '';
    noneColorOption.textContent = 'No Color';
    quickColorSelect.appendChild(noneColorOption);

    state.colors.forEach((col) => {
      const opt = document.createElement('option');
      opt.value = String(col.id);
      opt.textContent = col.name;
      quickColorSelect.appendChild(opt);
    });

    quickColorSelect.value =
      task.color_id === null || task.color_id === undefined ? '' : String(task.color_id);

    quickColorSelect.addEventListener('change', async () => {
      const nextColorId = quickColorSelect.value ? Number(quickColorSelect.value) : null;
      try {
        await updateTask(task.id, { color_id: nextColorId });
        showStatus('Task color updated!');
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error changing task color.', true);
      }
    });

    const quickUserSelect = document.createElement('select');
    quickUserSelect.className = 'inline-category-select';
    quickUserSelect.setAttribute('aria-label', `User for "${task.title}"`);

    const noneUserOption = document.createElement('option');
    noneUserOption.value = '';
    noneUserOption.textContent = 'Unassigned';
    quickUserSelect.appendChild(noneUserOption);

    state.users.forEach((usr) => {
      const opt = document.createElement('option');
      opt.value = String(usr.id);
      opt.textContent = usr.name;
      quickUserSelect.appendChild(opt);
    });

    quickUserSelect.value =
      task.user_id === null || task.user_id === undefined ? '' : String(task.user_id);

    quickUserSelect.addEventListener('change', async () => {
      const nextUserId = quickUserSelect.value ? Number(quickUserSelect.value) : null;
      try {
        await updateTask(task.id, { user_id: nextUserId });
        showStatus('Task user updated!');
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error changing task user.', true);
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
    controlsCol.appendChild(quickColorSelect);
    controlsCol.appendChild(quickUserSelect);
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

  if (els.colorForm) {
    els.colorForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      await createColor(
        els.colorNameInput ? els.colorNameInput.value : '',
        els.colorHexInput ? els.colorHexInput.value : DEFAULT_COLOR_HEX
      );
    });
  }

  if (els.userForm) {
    els.userForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      await createUser(els.userNameInput ? els.userNameInput.value : '');
    });
  }

  if (els.taskColor) {
    els.taskColor.addEventListener('change', syncNewTaskColorVisibility);
  }

  if (els.taskForm) {
    els.taskForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = els.taskTitle ? els.taskTitle.value.trim() : '';
      const description = els.taskDescription ? els.taskDescription.value.trim() : '';
      const rawCategory = els.taskCategory ? els.taskCategory.value : '';
      const rawColor = els.taskColor ? els.taskColor.value : '';
      const rawUser = els.taskUser ? els.taskUser.value : '';
      const categoryId = rawCategory ? Number(rawCategory) : null;
      const userId = rawUser ? Number(rawUser) : null;

      if (!title) {
        showStatus('Task title is required.', true);
        return;
      }

      let colorId = rawColor ? Number(rawColor) : null;

      try {
        if (rawColor === NEW_COLOR_OPTION_VALUE) {
          const newName = els.taskNewColorName ? els.taskNewColorName.value.trim() : '';
          const newHex = els.taskNewColorHex ? els.taskNewColorHex.value : DEFAULT_COLOR_HEX;
          if (!newName) {
            showStatus('Please enter a name for the new color.', true);
            return;
          }
          const createdColor = await insertColorRecord(newName, newHex);
          colorId = createdColor ? Number(createdColor.id) : null;
          await fetchColors();
        }

        if (state.editingTaskId) {
          await updateTask(state.editingTaskId, {
            title,
            description: description || null,
            category_id: categoryId,
            color_id: colorId,
            user_id: userId
          });
          resetTaskForm();
          showStatus('Task updated!');
          await fetchTasks();
        } else {
          await createTask({
            title,
            description: description || null,
            completed: false,
            category_id: categoryId,
            color_id: colorId,
            user_id: userId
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

  if (els.filterColor) {
    els.filterColor.addEventListener('change', async () => {
      state.selectedColorId = els.filterColor.value;
      try {
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error filtering tasks by color.', true);
      }
    });
  }

  if (els.filterUser) {
    els.filterUser.addEventListener('change', async () => {
      state.selectedUserId = els.filterUser.value;
      try {
        await fetchTasks();
      } catch (error) {
        console.error(error);
        showStatus('Error filtering tasks by user.', true);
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
    await fetchColors();
    await fetchUsers();
    await fetchTasks();
    showStatus('Ready.');
  } catch (error) {
    console.error(error);
    showStatus(error.message || 'Initialization failed.', true);
  }
}

document.addEventListener('DOMContentLoaded', init);