/* ================================
   🌳 CARGAR Y RENDERIZAR TAREAS
================================ */
async function loadTasks() {
    const res = await fetch("/tasks");
    const tree = await res.json();

    renderTasks(tree);
    fillParentSelect(flattenTree(tree));
}

/* ================================
   🧩 CONVERTIR ÁRBOL A LISTA PLANA
================================ */
function flattenTree(nodes, parentId = null, arr = []) {
    for (const node of nodes) {
        arr.push({
            id: node.id,
            name: node.name,
            progress: node.progress,
            parent_id: parentId,
        });
        if (node.children && node.children.length > 0) {
            flattenTree(node.children, node.id, arr);
        }
    }
    return arr;
}

/* ================================
   🧩 LLENAR SELECT DE PADRES
================================ */
function fillParentSelect(tasks) {
    const select = document.getElementById("newParent");
    select.innerHTML = '<option value="">-- Sin padre --</option>';
    tasks.forEach((t) => {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = t.name;
        select.appendChild(opt);
    });
}

/* ================================
   🌳 RENDERIZAR TAREAS JERÁRQUICAS
================================ */
function renderTasks(tree, container = null) {
    if (!container) {
        container = document.getElementById("taskTree");
        container.innerHTML = "";
    }

    tree.forEach((task) => {
        const card = document.createElement("div");
        card.classList.add("task-card");

        const header = document.createElement("div");
        header.classList.add("task-header");

        // Botón de plegado
        const toggleBtn = document.createElement("button");
        toggleBtn.classList.add("toggle-btn");
        toggleBtn.textContent = task.children?.length ? "▸" : "";
        toggleBtn.title = "Mostrar / Ocultar subtareas";

        const nameSpan = document.createElement("span");
        nameSpan.classList.add("task-name");
        nameSpan.textContent = task.name;

        const progressSpan = document.createElement("span");
        progressSpan.classList.add("task-progress-text");
        progressSpan.textContent = `${task.progress}%`;

        header.append(toggleBtn, nameSpan, progressSpan);

        // Barra de progreso
        const progress = document.createElement("div");
        progress.classList.add("progress-bar");
        const fill = document.createElement("div");
        fill.classList.add("progress-fill");
        fill.style.width = `${task.progress}%`;

        if (task.progress < 40) fill.style.background = "#e74c3c";
        else if (task.progress < 80) fill.style.background = "#f1c40f";
        else fill.style.background = "#2ecc71";

        progress.appendChild(fill);

        // Acciones
        const actions = document.createElement("div");
        actions.classList.add("task-actions");
        actions.innerHTML = `
            <button class="btn success small" onclick="showAddSubForm(${task.id})">+ Subtarea</button>
            <button class="btn primary small" onclick="openEditModal(${task.id}, '${task.name}', ${task.progress})">Editar</button>
            <button class="btn danger small" onclick="confirmDelete(${task.id})">Eliminar</button>
        `;

        // Subtareas
        const childContainer = document.createElement("div");
        childContainer.classList.add("task-children", "collapsed");

        if (task.children && task.children.length > 0) {
            renderTasks(task.children, childContainer);
        }

        // Plegado animado
        toggleBtn.addEventListener("click", () => {
            childContainer.classList.toggle("collapsed");
            toggleBtn.textContent = childContainer.classList.contains("collapsed") ? "▸" : "▾";
        });

        card.append(header, progress, actions, childContainer);
        container.appendChild(card);
    });
}

/* ================================
   ➕ AGREGAR NUEVA TAREA
================================ */
document.getElementById("addForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = newName.value.trim();
    const progress = parseInt(newProgress.value) || 0;
    const parent = newParent.value || null;

    await fetch("/tasks/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, progress, parent_id: parent }),
    });

    loadTasks();
    e.target.reset();
});

/* ================================
   ✏️ EDITAR MODAL
================================ */
function openEditModal(id, name, progress) {
    document.getElementById("editId").value = id;
    document.getElementById("editName").value = name;
    document.getElementById("editProgress").value = progress;
    document.getElementById("editModal").classList.remove("hidden");
}

document.getElementById("cancelEdit").addEventListener("click", () => {
    document.getElementById("editModal").classList.add("hidden");
});

document.getElementById("editForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editId").value;
    const name = document.getElementById("editName").value.trim();
    const progress = parseInt(document.getElementById("editProgress").value);

    await fetch(`/tasks/update/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, progress }),
    });

    document.getElementById("editModal").classList.add("hidden");
    loadTasks();
});

/* ================================
   🌱 AGREGAR SUBTAREA
================================ */
async function showAddSubForm(parentId) {
    const name = prompt("Nombre de la subtarea:");
    if (!name) return;
    await fetch("/tasks/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, progress: 0, parent_id: parentId }),
    });
    loadTasks();
}

/* ================================
   🗑️ ELIMINAR TAREA
================================ */
async function confirmDelete(id) {
    if (!confirm("¿Eliminar esta tarea y todas sus subtareas?")) return;
    await fetch(`/tasks/delete/${id}`, { method: "POST" });
    loadTasks();
}

/* ================================
   🔄 RESETEAR BASE DE DATOS
================================ */
document.getElementById("resetBtn").addEventListener("click", async () => {
    if (confirm("¿Seguro que quieres resetear la base de datos?")) {
        await fetch("/tasks/reset", { method: "POST" });
        loadTasks();
    }
});

loadTasks();
