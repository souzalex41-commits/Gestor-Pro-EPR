const utils = {
    formatCurrency(value) {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    },
    generateId() {
        return Math.random().toString(36).substr(2, 9);
    },
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR');
    },
    getLimite(tipo) {
        const user = JSON.parse(localStorage.getItem("usuario_logado"));
        let plano = "basico";
        
        if (user && user.empresa_id) {
            const planosEmpresas = JSON.parse(localStorage.getItem("planos_empresas")) || {};
            plano = planosEmpresas[user.empresa_id] || "basico";
        }

        const limites = {
            basico: { clientes: 50, produtos: 50 },
            profissional: { clientes: 200, produtos: 200 },
            premium: { clientes: Infinity, produtos: Infinity }
        };
        return limites[plano][tipo] || 0;
    }
};

const ui = {
    toast(msg, tipo = "success") {
        const container = document.getElementById("toast-container");
        if (!container) return;

        const div = document.createElement("div");
        div.className = `toast ${tipo}`;
        div.innerText = msg;

        container.appendChild(div);

        setTimeout(() => div.remove(), 3000);
    },

    confirmarCallback: null,

    confirmar(msg, callback) {
        const modalText = document.getElementById("modal-text");
        const modalConfirm = document.getElementById("modal-confirm");
        
        if (!modalText || !modalConfirm) return;

        modalText.innerText = msg;
        modalConfirm.classList.remove("hidden");
        this.confirmarCallback = callback;
    },

    confirmarResposta(res) {
        const modalConfirm = document.getElementById("modal-confirm");
        if (modalConfirm) {
            modalConfirm.classList.add("hidden");
        }

        if(this.confirmarCallback) {
            this.confirmarCallback(res);
        }
    }
};

// Global UI Functions
function toggleUserMenu() {
    const dropdown = document.getElementById('user-dropdown');
    if (dropdown) {
        dropdown.classList.toggle('hidden');
    }
}

function logout() {
    if (typeof auth !== 'undefined') {
        auth.logout();
    }
}

function abrirConfig() {
    ui.toast('Configurações em breve!', 'warning');
    toggleUserMenu();
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    const userMenu = document.querySelector('.user-menu');
    const dropdown = document.getElementById('user-dropdown');
    if (userMenu && dropdown && !userMenu.contains(e.target)) {
        dropdown.classList.add('hidden');
    }
});

// Set user name in topbar
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem("usuario_logado"));
    if (user) {
        try {
            const userNameEl = document.getElementById('nome-usuario');
            const empresaNameEl = document.getElementById('nome-empresa');
            const avatarEl = document.querySelector('.avatar');
            
            if (userNameEl) userNameEl.innerText = user.nome || user.username || "Usuário";
            if (empresaNameEl) empresaNameEl.innerText = user.empresa || "Empresa";
            
            if (avatarEl && (user.nome || user.username)) {
                avatarEl.textContent = (user.nome || user.username).charAt(0).toUpperCase();
            }
        } catch(e) {}
    }
});

// Global Shortcuts
document.addEventListener('keydown', (e) => {
    // Only apply shortcuts if not typing in an input/textarea
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        return;
    }

    if (e.altKey) {
        switch(e.key.toLowerCase()) {
            case 'd':
                e.preventDefault();
                window.location.href = 'dashboard.html';
                break;
            case 'p':
                e.preventDefault();
                window.location.href = 'pdv.html';
                break;
            case 'c':
                e.preventDefault();
                window.location.href = 'clientes.html';
                break;
            case 'o':
                e.preventDefault();
                window.location.href = 'produtos.html';
                break;
            case 'v':
                e.preventDefault();
                window.location.href = 'pedidos.html';
                break;
            case 'f':
                e.preventDefault();
                window.location.href = 'financeiro.html';
                break;
            case 'a':
                e.preventDefault();
                window.location.href = 'admin.html';
                break;
        }
    }
});
