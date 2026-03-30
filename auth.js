const auth = {
    login() {
        const email = document.getElementById("login-email").value;
        const senha = document.getElementById("login-senha").value;

        const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

        const user = usuarios.find(u => u.email === email && u.senha === senha);

        if(!user) {
            ui.toast("Usuário ou senha inválidos", "error");
            return;
        }

        localStorage.setItem("usuario_logado", JSON.stringify(user));

        window.location.href = "dashboard.html";
    },

    validarSenha(senha) {
        if(!/^\d{6,}$/.test(senha)) return false;
        if(/(\d)\1{2,}/.test(senha)) return false;
        if("1234567890".includes(senha)) return false;
        return true;
    },

    cadastrar() {
        const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

        const novo = {
            id: usuarios.length + 1,
            empresa: document.getElementById("cad-empresa").value,
            empresa_id: utils.generateId(),
            nome: document.getElementById("cad-nome").value,
            email: document.getElementById("cad-email").value,
            senha: document.getElementById("cad-senha").value,
            plano: "basico",
            permissoes: "admin"
        };

        const existeEmpresa = usuarios.find(u => u.empresa === novo.empresa);
        if(existeEmpresa){
            ui.toast("Empresa já cadastrada", "error");
            return;
        }

        const existe = usuarios.find(u => u.email === novo.email);
        if(existe) {
            ui.toast("Email já cadastrado", "error");
            return;
        }

        if(!this.validarSenha(novo.senha)) {
            ui.toast("Senha fraca! Use apenas números (mínimo 6), sem sequências ou repetições.", "error");
            return;
        }

        usuarios.push(novo);
        localStorage.setItem("usuarios", JSON.stringify(usuarios));

        ui.toast("Conta criada com sucesso", "success");
        this.abrirLogin();
    },

    logout() {
        localStorage.removeItem("usuario_logado");
        location.reload();
    },

    checkAuth() {
        const userStr = localStorage.getItem("usuario_logado");
        if (!userStr) {
            document.body.innerHTML = "<h2>Faça login</h2>";
            window.location.href = "login.html";
            return null;
        }
        
        const user = JSON.parse(userStr);
        
        // Controle de acesso aos módulos
        const path = window.location.pathname;
        if (user.permissoes === 'vendedor') {
            const allowedPaths = ['pdv.html', 'pedidos.html', 'login.html', 'index.html'];
            const isAllowed = allowedPaths.some(p => path.includes(p));
            
            if (!isAllowed && !path.endsWith('/')) {
                ui.toast("Acesso negado. Redirecionando para PDV.", "error");
                setTimeout(() => {
                    window.location.href = "pdv.html";
                }, 1500);
                return null;
            }
        }
        
        return user;
    },

    abrirCadastro() {
        document.getElementById("box-login").style.display = "none";
        document.getElementById("box-cadastro").style.display = "block";
    },

    abrirLogin() {
        document.getElementById("box-cadastro").style.display = "none";
        document.getElementById("box-login").style.display = "block";
    }
};
