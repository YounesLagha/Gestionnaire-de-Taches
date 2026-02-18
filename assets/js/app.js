// app.js - logique principale de l'application
// utilise fetch pour les requetes asynchrones vers le backend PHP

const app = {
    currentUser: null,
    currentPage: 1,
    filters: {
        status: null,
        category_id: null,
        priority: null,
        search: ''
    },
    categories: [],
    tasks: [],

    // point d'entree
    init() {
        this.checkAuth();
    },

    // verifie si l'utilisateur est connecte
    checkAuth() {
        fetch('./config/check_auth.php')
            .then(r => r.json())
            .then(data => {
                if (data.authenticated) {
                    this.currentUser = data.user;
                    this.loadCategories().then(() => this.showMainApp());
                } else {
                    this.showAuthForms();
                }
            })
            .catch(() => this.showAuthForms());
    },

    // affiche le formulaire login / inscription
    showAuthForms() {
        document.body.innerHTML = `
        <div class="auth-page">
            <div class="auth-card">
                <h3 class="auth-title">Gestionnaire de Taches</h3>
                <p class="auth-subtitle">Connectez-vous pour continuer</p>

                <div id="loginForm">
                    <div class="mb-3">
                        <input type="email" id="loginEmail" class="form-control" placeholder="Email" required>
                    </div>
                    <div class="mb-3">
                        <input type="password" id="loginPassword" class="form-control" placeholder="Mot de passe" required>
                    </div>
                    <button onclick="app.login()" class="btn btn-primary w-100">Se connecter</button>
                    <p class="auth-link">
                        Pas encore inscrit ? <a href="#" onclick="app.toggleAuthForm(); return false;">Creer un compte</a>
                    </p>
                    <div id="loginError" class="alert alert-danger mt-3 d-none"></div>
                </div>

                <div id="registerForm" class="d-none">
                    <div class="mb-3">
                        <input type="email" id="registerEmail" class="form-control" placeholder="Email" required>
                    </div>
                    <div class="mb-3">
                        <input type="password" id="registerPassword" class="form-control" placeholder="Mot de passe (min 6 caracteres)" required>
                    </div>
                    <div class="mb-3">
                        <input type="password" id="registerConfirm" class="form-control" placeholder="Confirmer le mot de passe" required>
                    </div>
                    <button onclick="app.register()" class="btn btn-primary w-100">S'inscrire</button>
                    <p class="auth-link">
                        Deja inscrit ? <a href="#" onclick="app.toggleAuthForm(); return false;">Se connecter</a>
                    </p>
                    <div id="registerError" class="alert alert-danger mt-3 d-none"></div>
                </div>
            </div>
        </div>`;
    },

    // bascule entre login et inscription
    toggleAuthForm() {
        document.getElementById('loginForm').classList.toggle('d-none');
        document.getElementById('registerForm').classList.toggle('d-none');
    },

    // connexion
    async login() {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        if (!email || !password) {
            this.showError('loginError', 'Veuillez remplir tous les champs.');
            return;
        }

        try {
            const res = await fetch('./login.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();

            if (res.ok) {
                this.currentUser = data;
                this.loadCategories().then(() => this.showMainApp());
            } else {
                this.showError('loginError', data.error || 'Erreur de connexion');
            }
        } catch (e) {
            this.showError('loginError', 'Erreur reseau');
        }
    },

    // inscription
    async register() {
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('registerConfirm').value;

        if (!email || !password || !confirmPassword) {
            this.showError('registerError', 'Veuillez remplir tous les champs.');
            return;
        }

        try {
            const res = await fetch('./register.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, confirmPassword })
            });
            const data = await res.json();

            if (res.ok) {
                this.currentUser = data;
                this.loadCategories().then(() => this.showMainApp());
            } else {
                this.showError('registerError',
                    data.errors ? data.errors.join(', ') : (data.error || 'Erreur'));
            }
        } catch (e) {
            this.showError('registerError', 'Erreur reseau');
        }
    },

    // affiche une erreur dans un element donne
    showError(id, msg) {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = msg;
            el.classList.remove('d-none');
        }
    },

    // construit la page principale apres connexion
    showMainApp() {
        const catOptions = this.categories.map(c =>
            `<option value="${c.id}">${this.esc(c.name)}</option>`
        ).join('');

        document.body.innerHTML = `
        <nav class="top-bar">
            <div class="top-bar-inner">
                <span class="top-bar-brand">Gestionnaire de Taches</span>
                <div class="top-bar-right">
                    <span class="top-bar-email">${this.esc(this.currentUser.email)}</span>
                    <button onclick="app.logout()" class="btn-logout">Deconnexion</button>
                </div>
            </div>
        </nav>

        <main class="main-content">
            <div class="filters-bar">
                <input type="text" id="searchInput" class="form-control" placeholder="Rechercher...">
                <select id="statusFilter" class="form-select">
                    <option value="">Statut</option>
                    <option value="à faire">A faire</option>
                    <option value="en cours">En cours</option>
                    <option value="terminé">Termine</option>
                </select>
                <select id="categoryFilter" class="form-select">
                    <option value="">Categorie</option>
                    ${catOptions}
                </select>
                <select id="priorityFilter" class="form-select">
                    <option value="">Priorite</option>
                    <option value="haute">Haute</option>
                    <option value="moyenne">Moyenne</option>
                    <option value="faible">Faible</option>
                </select>
                <button onclick="app.resetFilters()" class="btn-reset">Reinitialiser</button>
            </div>

            <div class="toolbar">
                <button onclick="app.showCreateForm()" class="btn-add">+ Nouvelle tache</button>
            </div>

            <div id="tasksContainer" class="tasks-grid"></div>

            <nav id="pagination" class="d-flex justify-content-center mt-4"></nav>
        </main>

        <div class="modal fade" id="taskModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="modalTitle"></h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body" id="modalBody"></div>
                </div>
            </div>
        </div>`;

        this.attachEventListeners();
        this.loadTasks();
    },

    // ajoute les listeners sur les filtres
    attachEventListeners() {
        const search = document.getElementById('searchInput');
        const status = document.getElementById('statusFilter');
        const cat = document.getElementById('categoryFilter');
        const prio = document.getElementById('priorityFilter');

        if (search) search.addEventListener('input', () => {
            this.filters.search = search.value;
            this.currentPage = 1;
            this.loadTasks();
        });
        if (status) status.addEventListener('change', () => {
            this.filters.status = status.value || null;
            this.currentPage = 1;
            this.loadTasks();
        });
        if (cat) cat.addEventListener('change', () => {
            this.filters.category_id = cat.value || null;
            this.currentPage = 1;
            this.loadTasks();
        });
        if (prio) prio.addEventListener('change', () => {
            this.filters.priority = prio.value || null;
            this.currentPage = 1;
            this.loadTasks();
        });
    },

    // charge les categories depuis le serveur
    async loadCategories() {
        try {
            const res = await fetch('./search/categories.php');
            const data = await res.json();
            if (data.success) this.categories = data.data;
        } catch (e) {
            console.error('Erreur categories:', e);
        }
    },

    // charge les taches avec les filtres et la pagination
    async loadTasks() {
        const params = new URLSearchParams({ page: this.currentPage });

        if (this.filters.status) params.set('status', this.filters.status);
        if (this.filters.category_id) params.set('category_id', this.filters.category_id);
        if (this.filters.priority) params.set('priority', this.filters.priority);
        if (this.filters.search) params.set('search', this.filters.search);

        try {
            const res = await fetch('./tasks/list.php?' + params);
            const data = await res.json();

            if (data.success) {
                this.tasks = data.data;
                this.renderTasks();
                this.renderPagination(data.pagination);
            }
        } catch (e) {
            console.error('Erreur chargement taches:', e);
        }
    },

    // affiche les cartes de taches dans la grille
    renderTasks() {
        const container = document.getElementById('tasksContainer');
        if (!container) return;

        if (this.tasks.length === 0) {
            container.innerHTML = '<p class="empty-state">Aucune tache trouvee.</p>';
            return;
        }

        container.innerHTML = this.tasks.map(task => {
            let prioClass = 'prio-default';
            if (task.priority === 'haute') prioClass = 'prio-haute';
            else if (task.priority === 'moyenne') prioClass = 'prio-moyenne';
            else if (task.priority === 'faible') prioClass = 'prio-faible';

            let statusClass = 'status-default';
            if (task.status === 'à faire') statusClass = 'status-todo';
            else if (task.status === 'en cours') statusClass = 'status-progress';
            else if (task.status === 'terminé') statusClass = 'status-done';

            return `
            <div class="task-card ${prioClass}">
                <div class="task-top">
                    <h3 class="task-title">${this.esc(task.title)}</h3>
                    <span class="cat-badge" style="background:${task.color || '#94a3b8'}">
                        ${this.esc(task.category_name || 'Aucune')}
                    </span>
                </div>
                <p class="task-desc">${this.esc(task.description)}</p>
                <div class="task-tags">
                    <span class="tag ${statusClass}">${task.status}</span>
                    <span class="tag tag-neutral">${task.priority}</span>
                    <span class="tag tag-date">${task.due_date}</span>
                </div>
                <div class="task-actions">
                    <button onclick="app.showEditForm(${task.id})" class="btn-edit">Modifier</button>
                    <button onclick="app.confirmDelete(${task.id})" class="btn-delete">Supprimer</button>
                </div>
            </div>`;
        }).join('');
    },

    // affiche la pagination
    renderPagination(pg) {
        const container = document.getElementById('pagination');
        if (!container || pg.totalPages <= 1) {
            if (container) container.innerHTML = '';
            return;
        }

        let html = '<ul class="pagination mb-0">';
        html += `<li class="page-item ${pg.page <= 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="app.goToPage(${pg.page - 1}); return false;">Precedent</a>
        </li>`;

        for (let i = 1; i <= pg.totalPages; i++) {
            html += `<li class="page-item ${i === pg.page ? 'active' : ''}">
                <a class="page-link" href="#" onclick="app.goToPage(${i}); return false;">${i}</a>
            </li>`;
        }

        html += `<li class="page-item ${!pg.hasNextPage ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="app.goToPage(${pg.page + 1}); return false;">Suivant</a>
        </li>`;

        html += '</ul>';
        container.innerHTML = html;
    },

    goToPage(page) {
        this.currentPage = page;
        this.loadTasks();
        window.scrollTo(0, 0);
    },

    resetFilters() {
        this.filters = { status: null, category_id: null, priority: null, search: '' };
        this.currentPage = 1;
        ['searchInput', 'statusFilter', 'categoryFilter', 'priorityFilter'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        this.loadTasks();
    },

    // formulaires creation / modification
    showCreateForm() {
        document.getElementById('modalTitle').textContent = 'Nouvelle tache';
        document.getElementById('modalBody').innerHTML = `
            <form onsubmit="app.createTask(event)">
                <div class="mb-3">
                    <label class="form-label">Titre</label>
                    <input type="text" id="formTitle" class="form-control" required maxlength="255">
                </div>
                <div class="mb-3">
                    <label class="form-label">Description</label>
                    <textarea id="formDescription" class="form-control" rows="3" required></textarea>
                </div>
                <div class="mb-3">
                    <label class="form-label">Date d'echeance</label>
                    <input type="date" id="formDueDate" class="form-control" required>
                </div>
                <div class="mb-3">
                    <label class="form-label">Categorie</label>
                    <select id="formCategory" class="form-select">
                        <option value="">Sans categorie</option>
                        ${this.categories.map(c => `<option value="${c.id}">${this.esc(c.name)}</option>`).join('')}
                    </select>
                </div>
                <div class="mb-3">
                    <label class="form-label">Priorite</label>
                    <select id="formPriority" class="form-select">
                        <option value="moyenne">Moyenne</option>
                        <option value="faible">Faible</option>
                        <option value="haute">Haute</option>
                    </select>
                </div>
                <button type="submit" class="btn btn-primary w-100 mt-2">Creer</button>
            </form>`;
        new bootstrap.Modal(document.getElementById('taskModal')).show();
    },

    async createTask(event) {
        event.preventDefault();
        const body = {
            title: document.getElementById('formTitle').value,
            description: document.getElementById('formDescription').value,
            due_date: document.getElementById('formDueDate').value,
            category_id: document.getElementById('formCategory').value || null,
            priority: document.getElementById('formPriority').value
        };
        try {
            const res = await fetch('./tasks/create.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (res.ok) { this.closeModal(); this.loadTasks(); }
            else { const d = await res.json(); alert(d.error || d.errors?.join(', ') || 'Erreur'); }
        } catch (e) { alert('Erreur reseau'); }
    },

    showEditForm(taskId) {
        const task = this.tasks.find(t => t.id == taskId);
        if (!task) return;

        document.getElementById('modalTitle').textContent = 'Modifier la tache';
        document.getElementById('modalBody').innerHTML = `
            <form onsubmit="app.updateTask(event, ${taskId})">
                <div class="mb-3">
                    <label class="form-label">Titre</label>
                    <input type="text" id="formTitle" class="form-control" value="${this.esc(task.title)}" required maxlength="255">
                </div>
                <div class="mb-3">
                    <label class="form-label">Description</label>
                    <textarea id="formDescription" class="form-control" rows="3" required>${this.esc(task.description)}</textarea>
                </div>
                <div class="mb-3">
                    <label class="form-label">Date d'echeance</label>
                    <input type="date" id="formDueDate" class="form-control" value="${task.due_date}" required>
                </div>
                <div class="mb-3">
                    <label class="form-label">Categorie</label>
                    <select id="formCategory" class="form-select">
                        <option value="">Sans categorie</option>
                        ${this.categories.map(c =>
                            `<option value="${c.id}" ${c.id == task.category_id ? 'selected' : ''}>${this.esc(c.name)}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="mb-3">
                    <label class="form-label">Priorite</label>
                    <select id="formPriority" class="form-select">
                        <option value="faible" ${task.priority === 'faible' ? 'selected' : ''}>Faible</option>
                        <option value="moyenne" ${task.priority === 'moyenne' ? 'selected' : ''}>Moyenne</option>
                        <option value="haute" ${task.priority === 'haute' ? 'selected' : ''}>Haute</option>
                    </select>
                </div>
                <div class="mb-3">
                    <label class="form-label">Statut</label>
                    <select id="formStatus" class="form-select">
                        <option value="à faire" ${task.status === 'à faire' ? 'selected' : ''}>A faire</option>
                        <option value="en cours" ${task.status === 'en cours' ? 'selected' : ''}>En cours</option>
                        <option value="terminé" ${task.status === 'terminé' ? 'selected' : ''}>Termine</option>
                    </select>
                </div>
                <button type="submit" class="btn btn-primary w-100 mt-2">Enregistrer</button>
            </form>`;
        new bootstrap.Modal(document.getElementById('taskModal')).show();
    },

    async updateTask(event, taskId) {
        event.preventDefault();
        const body = {
            id: taskId,
            title: document.getElementById('formTitle').value,
            description: document.getElementById('formDescription').value,
            due_date: document.getElementById('formDueDate').value,
            category_id: document.getElementById('formCategory').value || null,
            priority: document.getElementById('formPriority').value,
            status: document.getElementById('formStatus').value
        };
        try {
            const res = await fetch('./tasks/update.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (res.ok) { this.closeModal(); this.loadTasks(); }
            else { const d = await res.json(); alert(d.error || 'Erreur'); }
        } catch (e) { alert('Erreur reseau'); }
    },

    confirmDelete(taskId) {
        if (confirm('Supprimer cette tache ?')) this.deleteTask(taskId);
    },

    async deleteTask(taskId) {
        try {
            const res = await fetch('./tasks/delete.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: taskId })
            });
            if (res.ok) this.loadTasks();
            else { const d = await res.json(); alert(d.error || 'Erreur'); }
        } catch (e) { alert('Erreur reseau'); }
    },

    async logout() {
        await fetch('./logout.php');
        this.currentUser = null;
        this.checkAuth();
    },

    closeModal() {
        const el = document.getElementById('taskModal');
        const m = bootstrap.Modal.getInstance(el);
        if (m) m.hide();
    },

    esc(text) {
        if (!text) return '';
        const d = document.createElement('div');
        d.textContent = String(text);
        return d.innerHTML;
    }
};

document.addEventListener('DOMContentLoaded', () => app.init());
