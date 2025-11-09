
/* Todo app in vanilla JS */
(function () {
    const STORAGE_KEY = 'todo-htmljs:v1';
    const todoForm = document.getElementById('todoForm');
    const todoInput = document.getElementById('todoInput');
    const addBtn = document.getElementById('addBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const prioritySelect = document.getElementById('prioritySelect');
    const dueInput = document.getElementById('dueInput');

    const filters = Array.from(document.querySelectorAll('.filters button'));
    const searchInput = document.getElementById('searchInput');
    const todoList = document.getElementById('todoList');
    const remainingSpan = document.getElementById('remainingSpan');

    const exportBtn = document.getElementById('exportBtn');
    const copyBtn = document.getElementById('copyBtn');
    const clearCompletedBtn = document.getElementById('clearCompletedBtn');

    const importTextarea = document.getElementById('importTextarea');
    const importBtn = document.getElementById('importBtn');
    const replaceBtn = document.getElementById('replaceBtn');
    const clearImportBtn = document.getElementById('clearImportBtn');
    const fileInput = document.getElementById('fileInput');

    let todos = [];
    let currentFilter = 'all';
    let editingId = null;

    // util id
    function uid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9); }

    // load
    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            todos = raw ? JSON.parse(raw) : [];
        } catch (e) {
            console.error('load error', e);
            todos = [];
        }
    }

    function save() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch (e) { console.error(e); }
    }

    // render
    function render() {
        // apply filter & search
        const q = searchInput.value.trim().toLowerCase();
        const filtered = todos.filter(t => {
            if (currentFilter === 'active' && t.completed) return false;
            if (currentFilter === 'completed' && !t.completed) return false;
            if (q && !t.text.toLowerCase().includes(q)) return false;
            return true;
        });

        todoList.innerHTML = '';
        if (filtered.length === 0) {
            const li = document.createElement('li');
            li.className = 'todo';
            li.innerHTML = '<div class="left"><div style="width:18px"></div><div><div class="title small" style="color:var(--muted)">No todos</div></div></div>';
            todoList.appendChild(li);
        } else {
            for (const t of filtered) {
                const li = document.createElement('li');
                li.className = 'todo';
                li.dataset.id = t.id;

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.checked = !!t.completed;
                checkbox.addEventListener('change', () => toggleComplete(t.id));

                const left = document.createElement('div');
                left.className = 'left';
                left.appendChild(checkbox);

                const content = document.createElement('div');
                content.style.flex = '1';

                const titleLine = document.createElement('div');
                titleLine.style.display = 'flex';
                titleLine.style.alignItems = 'center';
                titleLine.style.gap = '8px';

                const title = document.createElement('div');
                title.className = 'title';
                title.textContent = t.text || '(no text)';
                if (t.completed) title.classList.add('completed');
                
                const badges = document.createElement('div');
                badges.style.marginLeft = 'auto';
                badges.style.display = 'flex';
                badges.style.gap = '6px';

                if (t.due) {
                    const dueDate = new Date(t.due);
                    const dueBadge = document.createElement('div');
                    dueBadge.className = 'badge small';
                    dueBadge.textContent = 'Due: ' + dueDate.toLocaleDateString();
                    badges.appendChild(dueBadge);
                    
                }
                const pBadge = document.createElement('div');
                pBadge.className = 'badge small';
                pBadge.textContent = t.priority || 'normal';
                badges.appendChild(pBadge);

                titleLine.appendChild(title);
                titleLine.appendChild(badges);

                const meta = document.createElement('div');
                meta.className = 'meta';
                const created = document.createElement('div');
                created.className = 'small';
                created.textContent = 'Added: ' + new Date(t.createdAt).toLocaleDateString();
                meta.appendChild(created);

                content.appendChild(titleLine);
                content.appendChild(meta);

                left.appendChild(content);

                // actions
                const actions = document.createElement('div');
                actions.className = 'actions';
                const editBtn = document.createElement('button');
                editBtn.textContent = 'Edit';
                editBtn.addEventListener('click', () => startEdit(t.id));
                const delBtn = document.createElement('button');
                delBtn.textContent = 'Delete';
                delBtn.addEventListener('click', () => deleteTodo(t.id));

                // due date inline change
                const dueInline = document.createElement('input');
                dueInline.type = 'date';
                dueInline.value = t.due ? t.due.split('T')[0] : '';
                dueInline.title = 'Due date';
                dueInline.addEventListener('change', (e) => {
                    const v = e.target.value ? new Date(e.target.value).toISOString() : null;
                    setDue(t.id, v);
                });

                // priority inline
                const pr = document.createElement('select');
                pr.id = 'prioritySelect';
                ['low', 'normal', 'high'].forEach(opt => {
                    const o = document.createElement('option'); o.value = opt; o.textContent = opt;
                    if (opt === (t.priority || 'normal')) o.selected = true;
                    pr.appendChild(o);
                });
                pr.addEventListener('change', (e) => setPriority(t.id, e.target.value));

                actions.appendChild(dueInline);
                actions.appendChild(pr);
                actions.appendChild(editBtn);
                actions.appendChild(delBtn);

                li.appendChild(left);
                li.appendChild(actions);
                todoList.appendChild(li);
            }
        }

        const remaining = todos.filter(t => !t.completed).length;
        remainingSpan.textContent = `${remaining} remaining`;
    }

    // CRUD
    function addTodoFromForm(e) {
        if (e) e.preventDefault();
        const text = todoInput.value.trim();
        if (!text) return;
        const p = prioritySelect.value;
        const due = dueInput.value ? new Date(dueInput.value).toISOString() : null;

        if (editingId) {
            // save edit
            todos = todos.map(t => t.id === editingId ? { ...t, text, priority: p, due } : t);
            editingId = null;
            addBtn.textContent = 'Add';
            cancelEditBtn.style.display = 'none';
        } else {
            const newTodo = { id: uid(), text, completed: false, createdAt: new Date().toISOString(), due, priority: p };
            todos.unshift(newTodo);
        }
        todoInput.value = '';
        dueInput.value = '';
        prioritySelect.value = 'normal';
        save(); render();
        todoInput.focus();
    }

    function startEdit(id) {
        const it = todos.find(t => t.id === id);
        if (!it) return;
        editingId = id;
        todoInput.value = it.text;
        prioritySelect.value = it.priority || 'normal';
        dueInput.value = it.due ? it.due.split('T')[0] : '';
        addBtn.textContent = 'Save';
        cancelEditBtn.style.display = 'inline-block';
        todoInput.focus();
    }

    function cancelEdit() {
        editingId = null;
        todoInput.value = '';
        prioritySelect.value = 'normal';
        dueInput.value = '';
        addBtn.textContent = 'Add';
        cancelEditBtn.style.display = 'none';
    }

    function deleteTodo(id) {
        if (!confirm('Delete this todo?')) return;
        todos = todos.filter(t => t.id !== id);
        save(); render();
    }

    function toggleComplete(id) {
        todos = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
        save(); render();
    }

    function setDue(id, due) {
        todos = todos.map(t => t.id === id ? { ...t, due } : t);
        save(); render();
    }

    function setPriority(id, priority) {
        todos = todos.map(t => t.id === id ? { ...t, priority } : t);
        save(); render();
    }

    // filter & search actions
    filters.forEach(btn => btn.addEventListener('click', () => {
        filters.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        render();
    }));

    searchInput.addEventListener('input', () => render());

    // export / copy / clear completed
    exportBtn.addEventListener('click', () => {
        const data = JSON.stringify(todos, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'todos.json'; a.click();
        URL.revokeObjectURL(url);
    });

    copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(JSON.stringify(todos, null, 2));
            alert('Todos copied to clipboard');
        } catch (e) {
            alert('Copy failed');
        }
    });

    clearCompletedBtn.addEventListener('click', () => {
        if (!confirm('Remove all completed todos?')) return;
        todos = todos.filter(t => !t.completed);
        save(); render();
    });

    // import paste/replace
    importBtn.addEventListener('click', () => {
        try {
            const parsed = JSON.parse(importTextarea.value);
            if (!Array.isArray(parsed)) throw new Error('JSON must be an array');
            // append parsed to existing list (with minimal normalization)
            const cleaned = parsed.map(p => ({
                id: p.id || uid(),
                text: String(p.text || ''),
                completed: !!p.completed,
                createdAt: p.createdAt || new Date().toISOString(),
                due: p.due || null,
                priority: p.priority || 'normal'
            }));
            todos = cleaned.concat(todos);
            save(); render();
            importTextarea.value = '';
            alert('Imported (appended) todos');
        } catch (e) {
            alert('Import failed: ' + (e.message || e));
        }
    });

    replaceBtn.addEventListener('click', () => {
        try {
            const parsed = JSON.parse(importTextarea.value);
            if (!Array.isArray(parsed)) throw new Error('JSON must be an array');
            const cleaned = parsed.map(p => ({
                id: p.id || uid(),
                text: String(p.text || ''),
                completed: !!p.completed,
                createdAt: p.createdAt || new Date().toISOString(),
                due: p.due || null,
                priority: p.priority || 'normal'
            }));
            todos = cleaned;
            save(); render();
            importTextarea.value = '';
            alert('Replaced current todos with imported list');
        } catch (e) {
            alert('Replace failed: ' + (e.message || e));
        }
    });

    clearImportBtn.addEventListener('click', () => importTextarea.value = '');

    // file import
    fileInput.addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(reader.result);
                if (!Array.isArray(parsed)) throw new Error('JSON must be array');
                const cleaned = parsed.map(p => ({
                    id: p.id || uid(),
                    text: String(p.text || ''),
                    completed: !!p.completed,
                    createdAt: p.createdAt || new Date().toISOString(),
                    due: p.due || null,
                    priority: p.priority || 'normal'
                }));
                todos = cleaned.concat(todos);
                save(); render();
                fileInput.value = '';
                alert('File imported (appended)');
            } catch (err) { alert('File import failed: ' + err.message); }
        };
        reader.readAsText(f);
    });

    // form submit
    todoForm.addEventListener('submit', addTodoFromForm);
    cancelEditBtn.addEventListener('click', cancelEdit);

    // keyboard helpers
    todoInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') cancelEdit();
    });

    // initialize
    load(); render();

})();
