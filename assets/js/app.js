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
    _escHandler: null,

    // point d'entrée
    init() {
        this.checkAuth();
    },

    // vérifie si l'utilisateur est connecté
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
                <div class="auth-logo">
                    <i class="fa-solid fa-layer-group"></i>
                </div>
                <h3 class="auth-title">Gestionnaire de Taches</h3>
                <p class="auth-subtitle">Connectez-vous pour continuer</p>

                <div id="loginForm">
                    <div class="mb-4">
                        <input type="email" id="loginEmail" class="form-control form-control-icon" placeholder="Email" required>
                        <i class="fa-solid fa-envelope input-icon"></i>
                    </div>
                    <div class="mb-4">
                        <input type="password" id="loginPassword" class="form-control form-control-icon" placeholder="Mot de passe" required>
                        <i class="fa-solid fa-lock input-icon"></i>
                    </div>
                    <button onclick="app.login()" class="btn-primary">
                        <i class="fa-solid fa-right-to-bracket mr-2"></i>Se connecter
                    </button>
                    <p class="auth-link">
                        Pas encore inscrit ? <a href="#" onclick="app.toggleAuthForm(); return false;">Créer un compte</a>
                    </p>
                    <div id="loginError" class="alert-error hidden"></div>
                </div>

                <div id="registerForm" class="hidden">
                    <div class="mb-4">
                        <input type="email" id="registerEmail" class="form-control form-control-icon" placeholder="Email" required>
                        <i class="fa-solid fa-envelope input-icon"></i>
                    </div>
                    <div class="mb-4">
                        <input type="password" id="registerPassword" class="form-control form-control-icon" placeholder="Mot de passe (min 6 caracteres)" required>
                        <i class="fa-solid fa-lock input-icon"></i>
                    </div>
                    <div class="mb-4">
                        <input type="password" id="registerConfirm" class="form-control form-control-icon" placeholder="Confirmer le mot de passe" required>
                        <i class="fa-solid fa-shield-halved input-icon"></i>
                    </div>
                    <button onclick="app.register()" class="btn-primary">
                        <i class="fa-solid fa-user-plus mr-2"></i>S'inscrire
                    </button>
                    <p class="auth-link">
                        Déja inscrit ? <a href="#" onclick="app.toggleAuthForm(); return false;">Se connecter</a>
                    </p>
                    <div id="registerError" class="alert-error hidden"></div>
                </div>
            </div>
        </div>`;
    },

    // bascule entre login et inscription
    toggleAuthForm() {
        document.getElementById('loginForm').classList.toggle('hidden');
        document.getElementById('registerForm').classList.toggle('hidden');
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

    // affiche une erreur dans un élément donné
    showError(id, msg) {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = msg;
            el.classList.remove('hidden');
        }
    },

    // construit la page principale après connexion
    showMainApp() {
        const catOptions = this.categories.map(c =>
            `<option value="${c.id}">${this.esc(c.name)}</option>`
        ).join('');

       document.body.innerHTML = `
<nav class="top-bar">
    <div class="top-bar-inner">
        <span class="top-bar-brand">
            <i class="fa-solid fa-layer-group mr-2"></i>Gestionnaire de tâches
        </span>
        <div class="top-bar-right">
            <span class="top-bar-email">
                <i class="fa-solid fa-circle-user mr-1 opacity-60"></i>${this.esc(this.currentUser.email)}
            </span>
            <button onclick="app.logout()" class="btn-logout">
                <i class="fa-solid fa-right-from-bracket mr-1"></i>Déconnexion
            </button>
        </div>
    </div>
</nav>

<main class="main-content">
    <div class="filters-bar">
        <div class="input-icon-wrap">
            <i class="fa-solid fa-magnifying-glass input-icon-left"></i>
            <input type="text" id="searchInput" class="form-control has-icon-left" placeholder="Rechercher...">
        </div>
        <select id="statusFilter" class="form-select">
            <option value="">Statut</option>
            <option value="à faire">À faire</option>
            <option value="en cours">En cours</option>
            <option value="terminé">Terminé</option>
        </select>
        <select id="categoryFilter" class="form-select">
            <option value="">Catégorie</option>
            ${catOptions}
        </select>
        <select id="priorityFilter" class="form-select">
            <option value="">Priorité</option>
            <option value="haute">Haute</option>
            <option value="moyenne">Moyenne</option>
            <option value="faible">Faible</option>
        </select>
        <button onclick="app.resetFilters()" class="btn-reset">
            <i class="fa-solid fa-rotate-left mr-1"></i>Réinitialiser
        </button>
    </div>

    <div class="toolbar">
        <button onclick="app.showCreateForm()" class="btn-add">
            <i class="fa-solid fa-plus"></i>Nouvelle tâche
        </button>
    </div>

    <div id="tasksContainer"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
    </div>

    <nav id="pagination" class="flex justify-center mt-4"></nav>
</main>

<div id="taskModal" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4">
    <div class="absolute inset-0 bg-black/40" onclick="app.closeModal()"></div>
    <div class="relative modal-content w-full max-w-md overflow-y-auto" style="max-height:90vh">
        <div class="modal-header">
            <h5 class="modal-title" id="modalTitle"></h5>
            <button type="button" onclick="app.closeModal()" class="modal-close-btn">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
        <div class="modal-body" id="modalBody"></div>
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

    // charge les catégories depuis le serveur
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
        container.innerHTML = `
            <div class="col-span-full flex flex-col items-center justify-center py-20 text-gray-400">
                <i class="fa-solid fa-inbox text-5xl mb-4 opacity-40"></i>
                <p class="text-base font-medium">Aucune tâche trouvée</p>
                <p class="text-sm mt-1 opacity-70">Créez une tâche ou modifiez vos filtres</p>
            </div>`;
        return;
    }

    container.innerHTML = this.tasks.map(task => {

        const borderColor =
            task.priority === 'haute' ? 'border-red-500' :
            task.priority === 'moyenne' ? 'border-yellow-500' :
            'border-green-500';

        const statusColor =
            task.status === 'à faire' ? 'bg-red-100 text-red-600' :
            task.status === 'en cours' ? 'bg-yellow-100 text-yellow-600' :
            'bg-green-100 text-green-600';

        return `
        <div class="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all p-6 border-l-4 ${borderColor} flex flex-col gap-3">

            <div class="flex justify-between items-start gap-3">
                <h3 class="font-semibold text-gray-800 min-w-0 break-words" style="overflow-wrap:anywhere">
                    ${this.esc(task.title)}
                </h3>
                <span class="text-xs font-semibold px-3 py-1 rounded-full text-white"
                      style="background:${this.esc(task.color || '#64748b')}">
                    ${this.esc(task.category_name || 'Aucune')}
                </span>
            </div>

            <p class="text-sm text-gray-500 break-words line-clamp-2">
                ${this.esc(task.description)}
            </p>

            <div class="flex flex-wrap gap-2 text-xs">
                <span class="px-3 py-1 rounded-full ${statusColor}">
                    ${this.esc(task.status)}
                </span>
                <span class="px-3 py-1 rounded-full bg-gray-100 text-gray-600">
                    <i class="fa-solid fa-flag mr-1 text-xs opacity-70"></i>${this.esc(task.priority)}
                </span>
                <span class="px-3 py-1 rounded-full bg-blue-100 text-blue-600">
                    <i class="fa-solid fa-calendar-days mr-1 text-xs opacity-70"></i>${this.esc(task.due_date)}
                </span>
            </div>

            <div class="flex gap-3 mt-auto pt-2">
                <button onclick="app.showEditForm(${task.id})"
                        class="flex-1 bg-blue-50 text-blue-600 font-semibold py-2 rounded-full hover:bg-blue-100 transition text-sm">
                    <i class="fa-solid fa-pen mr-1 text-xs"></i>Modifier
                </button>
                <button onclick="app.confirmDelete(${task.id})"
                        class="flex-1 bg-red-50 text-red-600 font-semibold py-2 rounded-full hover:bg-red-100 transition text-sm">
                    <i class="fa-solid fa-trash mr-1 text-xs"></i>Supprimer
                </button>
            </div>

        </div>`;
    }).join('');
},

    // affiche la pagination avec ellipsis pour les grandes listes
    renderPagination(pg) {
        const container = document.getElementById('pagination');
        if (!container || pg.totalPages <= 1) {
            if (container) container.innerHTML = '';
            return;
        }

        const { page, totalPages } = pg;

        // Construit l'ensemble des numéros à afficher :
        // toujours page 1 et dernière, + page courante ± 2
        const visible = new Set([1, totalPages]);
        for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) {
            visible.add(i);
        }
        const sorted = [...visible].sort((a, b) => a - b);

        let html = '<div class="flex items-center gap-1">';

        // Bouton précédent
        html += `<a class="page-btn ${page <= 1 ? 'disabled' : ''}" href="#" onclick="app.goToPage(${page - 1}); return false;">
            <i class="fa-solid fa-chevron-left"></i>
        </a>`;

        // Numéros avec ellipsis là où il y a un saut
        let prev = null;
        for (const p of sorted) {
            if (prev !== null && p - prev > 1) {
                html += `<span class="page-ellipsis">…</span>`;
            }
            html += `<a class="page-btn ${p === page ? 'active' : ''}" href="#" onclick="app.goToPage(${p}); return false;">${p}</a>`;
            prev = p;
        }

        // Bouton suivant
        html += `<a class="page-btn ${!pg.hasNextPage ? 'disabled' : ''}" href="#" onclick="app.goToPage(${page + 1}); return false;">
            <i class="fa-solid fa-chevron-right"></i>
        </a>`;

        html += '</div>';
        container.innerHTML = html;
    },

    goToPage(page) {
    if (page < 1) return;
    this.currentPage = page;
    this.loadTasks();
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
        document.getElementById('modalTitle').innerHTML = '<i class="fa-solid fa-plus mr-2 text-blue-500"></i>Nouvelle tache';
        document.getElementById('modalBody').innerHTML = `
            <form onsubmit="app.createTask(event)">
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-heading mr-1 opacity-60"></i>Titre</label>
                    <input type="text" id="formTitle" class="form-control" required maxlength="255">
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-align-left mr-1 opacity-60"></i>Description</label>
                    <textarea id="formDescription" class="form-control" rows="3" required></textarea>
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-calendar-days mr-1 opacity-60"></i>Date d'echeance</label>
                    <input type="date" id="formDueDate" class="form-control" required>
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-tag mr-1 opacity-60"></i>Categorie</label>
                    <select id="formCategory" class="form-select">
                        <option value="">Sans categorie</option>
                        ${this.categories.map(c => `<option value="${c.id}">${this.esc(c.name)}</option>`).join('')}
                    </select>
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-flag mr-1 opacity-60"></i>Priorite</label>
                    <select id="formPriority" class="form-select">
                        <option value="moyenne">Moyenne</option>
                        <option value="faible">Faible</option>
                        <option value="haute">Haute</option>
                    </select>
                </div>
                <button type="submit" class="btn-primary mt-2">
                    <i class="fa-solid fa-plus mr-2"></i>Creer la tache
                </button>
            </form>`;
        this.showModal();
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

        document.getElementById('modalTitle').innerHTML = '<i class="fa-solid fa-pen mr-2 text-blue-500"></i>Modifier la tache';
        document.getElementById('modalBody').innerHTML = `
            <form onsubmit="app.updateTask(event, ${taskId})">
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-heading mr-1 opacity-60"></i>Titre</label>
                    <input type="text" id="formTitle" class="form-control" value="${this.esc(task.title)}" required maxlength="255">
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-align-left mr-1 opacity-60"></i>Description</label>
                    <textarea id="formDescription" class="form-control" rows="3" required>${this.esc(task.description)}</textarea>
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-calendar-days mr-1 opacity-60"></i>Date d'echeance</label>
                    <input type="date" id="formDueDate" class="form-control" value="${task.due_date}" required>
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-tag mr-1 opacity-60"></i>Categorie</label>
                    <select id="formCategory" class="form-select">
                        <option value="">Sans categorie</option>
                        ${this.categories.map(c =>
                            `<option value="${c.id}" ${c.id == task.category_id ? 'selected' : ''}>${this.esc(c.name)}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-flag mr-1 opacity-60"></i>Priorite</label>
                    <select id="formPriority" class="form-select">
                        <option value="faible" ${task.priority === 'faible' ? 'selected' : ''}>Faible</option>
                        <option value="moyenne" ${task.priority === 'moyenne' ? 'selected' : ''}>Moyenne</option>
                        <option value="haute" ${task.priority === 'haute' ? 'selected' : ''}>Haute</option>
                    </select>
                </div>
                <div class="mb-4">
                    <label class="form-label"><i class="fa-solid fa-circle-dot mr-1 opacity-60"></i>Statut</label>
                    <select id="formStatus" class="form-select">
                        <option value="à faire" ${task.status === 'à faire' ? 'selected' : ''}>A faire</option>
                        <option value="en cours" ${task.status === 'en cours' ? 'selected' : ''}>En cours</option>
                        <option value="terminé" ${task.status === 'terminé' ? 'selected' : ''}>Termine</option>
                    </select>
                </div>
                <button type="submit" class="btn-primary mt-2">
                    <i class="fa-solid fa-floppy-disk mr-2"></i>Enregistrer
                </button>
            </form>`;
        this.showModal();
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

    // ouvre le modal custom
    showModal() {
        const modal = document.getElementById('taskModal');
        if (!modal) return;
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        this._escHandler = (e) => { if (e.key === 'Escape') this.closeModal(); };
        document.addEventListener('keydown', this._escHandler);
    },

    // ferme le modal custom
    closeModal() {
        const modal = document.getElementById('taskModal');
        if (!modal) return;
        modal.classList.add('hidden');
        document.body.style.overflow = '';
        if (this._escHandler) {
            document.removeEventListener('keydown', this._escHandler);
            this._escHandler = null;
        }
    },

    esc(text) {
        if (!text) return '';
        const d = document.createElement('div');
        d.textContent = String(text);
        return d.innerHTML;
    }
};

document.addEventListener('DOMContentLoaded', () => app.init());
