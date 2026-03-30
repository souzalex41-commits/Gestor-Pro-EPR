document.addEventListener('DOMContentLoaded', () => {
    auth.checkAuth();
    router.initSidebar();
    adminModule.init();
});

const adminModule = {
    init() {
        this.carregarConfig();
        this.carregarPlano();
        this.listarUsuarios();
    },

    // 1. RELATÓRIOS
    relatorioVendas() {
        const pedidos = dataManager.get("pedidos");
        const concluidos = pedidos.filter(p => p.status === 'Concluído' || p.status === 'concluido').length;
        ui.toast(`Relatório de Vendas:\nTotal de pedidos registrados: ${pedidos.length}\nPedidos concluídos: ${concluidos}`, "success");
    },

    relatorioProdutos() {
        const produtos = dataManager.get("produtos");
        const ativos = produtos.filter(p => p.ativo !== false).length;
        ui.toast(`Relatório de Produtos:\nTotal de produtos cadastrados: ${produtos.length}\nProdutos ativos: ${ativos}`, "success");
    },

    relatorioClientes() {
        const clientes = dataManager.get("clientes");
        const ativos = clientes.filter(c => c.ativo !== false).length;
        ui.toast(`Relatório de Clientes:\nTotal de clientes cadastrados: ${clientes.length}\nClientes ativos: ${ativos}`, "success");
    },

    relatorioFinanceiro() {
        const financeiro = dataManager.get("financeiro");
        const entradas = financeiro.filter(f => f.tipo === 'entrada' && f.ativo !== false).length;
        const saidas = financeiro.filter(f => f.tipo === 'saida' && f.ativo !== false).length;
        ui.toast(`Relatório Financeiro:\nTotal de registros: ${financeiro.length}\nEntradas: ${entradas}\nSaídas: ${saidas}`, "success");
    },

    // 2. CONFIGURAÇÕES GERAIS
    carregarConfig() {
        const user = JSON.parse(localStorage.getItem("usuario_logado"));
        if (!user || !user.empresa_id) return;

        const configStr = localStorage.getItem("empresa_config");
        if (configStr) {
            try {
                const configs = JSON.parse(configStr);
                const config = configs[user.empresa_id] || {};
                document.getElementById("empresa-nome").value = config.nome || "";
                document.getElementById("empresa-contato").value = config.contato || "";
                document.getElementById("empresa-endereco").value = config.endereco || "";
            } catch (e) {
                console.error("Erro ao carregar configurações", e);
            }
        }
    },

    salvarConfig() {
        const user = JSON.parse(localStorage.getItem("usuario_logado"));
        if (!user || !user.empresa_id) return;

        const config = {
            nome: document.getElementById("empresa-nome").value,
            contato: document.getElementById("empresa-contato").value,
            endereco: document.getElementById("empresa-endereco").value
        };

        const configStr = localStorage.getItem("empresa_config");
        let configs = {};
        if (configStr) {
            try {
                configs = JSON.parse(configStr);
            } catch(e) {}
        }
        
        configs[user.empresa_id] = config;
        localStorage.setItem("empresa_config", JSON.stringify(configs));
        ui.toast("Configurações salvas com sucesso!", "success");
    },

    // 3. PLANOS DO SISTEMA
    carregarPlano() {
        const user = JSON.parse(localStorage.getItem("usuario_logado"));
        if (!user || !user.empresa_id) return;

        const planosEmpresas = JSON.parse(localStorage.getItem("planos_empresas")) || {};
        const plano = planosEmpresas[user.empresa_id] || "basico";
        
        const selectPlano = document.getElementById("plano");
        if (selectPlano) {
            selectPlano.value = plano;
        }
    },

    salvarPlano() {
        const user = JSON.parse(localStorage.getItem("usuario_logado"));
        if (!user || !user.empresa_id) return;

        const plano = document.getElementById("plano").value;
        const planosEmpresas = JSON.parse(localStorage.getItem("planos_empresas")) || {};
        
        planosEmpresas[user.empresa_id] = plano;
        localStorage.setItem("planos_empresas", JSON.stringify(planosEmpresas));
        
        ui.toast(`Plano atualizado para: ${plano.toUpperCase()}`, "success");
    },

    // 5. USUÁRIOS
    listarUsuarios() {
        const currentUser = JSON.parse(localStorage.getItem("usuario_logado"));
        if (!currentUser || !currentUser.empresa_id) return;

        const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
        const usuariosEmpresa = usuarios.filter(u => u.empresa_id === currentUser.empresa_id);

        const tbody = document.getElementById('usuariosTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (usuariosEmpresa.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">Nenhum usuário encontrado</td></tr>';
            return;
        }

        usuariosEmpresa.forEach(user => {
            const statusClass = user.ativo !== false ? "ativo" : "inativo";
            const statusText = user.ativo !== false ? "Ativo" : "Inativo";
            const trClass = user.ativo !== false ? "" : "inativo";
            
            const isCurrentUser = user.email === currentUser.email;

            const tr = document.createElement('tr');
            if(trClass) tr.classList.add(trClass);

            tr.innerHTML = `
                <td>${user.nome || user.username}</td>
                <td>${user.email}</td>
                <td><span class="badge ${user.permissoes === 'admin' ? 'verde' : 'amarelo'}">${user.permissoes || 'admin'}</span></td>
                <td class="${statusClass}">${statusText}</td>
                <td class="actions">
                    <button class="btn btn-primary btn-sm" onclick="adminModule.editarUsuario('${user.email}')" ${user.ativo === false ? 'disabled' : ''}>Editar</button>
                    ${!isCurrentUser ? `
                        ${user.ativo !== false 
                            ? `<button class="btn btn-danger btn-sm" onclick="adminModule.excluirUsuario('${user.email}')">Desativar</button>` 
                            : `<button class="btn btn-success btn-sm" onclick="adminModule.ativarUsuario('${user.email}')">Ativar</button>`}
                    ` : '<span style="font-size: 0.8em; color: gray;">Você</span>'}
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    abrirModalUsuario() {
        document.getElementById('usuarioForm').reset();
        document.getElementById('usuarioId').value = '';
        document.getElementById('modalUsuarioTitle').textContent = 'Novo Usuário';
        document.getElementById('usuarioEmail').disabled = false;
        document.getElementById('usuarioSenha').required = true;
        document.getElementById('usuarioModal').classList.add('active');
    },

    fecharModalUsuario() {
        document.getElementById('usuarioModal').classList.remove('active');
    },

    salvarUsuario() {
        const id = document.getElementById('usuarioId').value;
        const nome = document.getElementById('usuarioNome').value.trim();
        const email = document.getElementById('usuarioEmail').value.trim();
        const senha = document.getElementById('usuarioSenha').value;
        const permissao = document.getElementById('usuarioPermissao').value;

        const currentUser = JSON.parse(localStorage.getItem("usuario_logado"));
        if (!currentUser || !currentUser.empresa_id) return;

        let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

        if (id) {
            // Edit
            const index = usuarios.findIndex(u => u.email === id && u.empresa_id === currentUser.empresa_id);
            if (index !== -1) {
                usuarios[index].nome = nome;
                usuarios[index].permissoes = permissao;
                if (senha) {
                    if (!auth.validarSenha(senha)) {
                        ui.toast("Senha fraca! Use apenas números (mínimo 6), sem sequências ou repetições.", "error");
                        return;
                    }
                    usuarios[index].senha = senha;
                }
                ui.toast("Usuário atualizado com sucesso", "success");
            }
        } else {
            // Create
            if (usuarios.some(u => u.email === email)) {
                ui.toast("Este email já está cadastrado", "error");
                return;
            }
            if (!auth.validarSenha(senha)) {
                ui.toast("Senha fraca! Use apenas números (mínimo 6), sem sequências ou repetições.", "error");
                return;
            }

            usuarios.push({
                id: utils.generateId(),
                nome: nome,
                email: email,
                senha: senha,
                empresa: currentUser.empresa,
                empresa_id: currentUser.empresa_id,
                permissoes: permissao,
                ativo: true
            });
            ui.toast("Usuário criado com sucesso", "success");
        }

        localStorage.setItem("usuarios", JSON.stringify(usuarios));
        this.fecharModalUsuario();
        this.listarUsuarios();
    },

    editarUsuario(email) {
        const currentUser = JSON.parse(localStorage.getItem("usuario_logado"));
        const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
        const user = usuarios.find(u => u.email === email && u.empresa_id === currentUser.empresa_id);
        
        if (user) {
            document.getElementById('usuarioId').value = user.email;
            document.getElementById('usuarioNome').value = user.nome || user.username;
            document.getElementById('usuarioEmail').value = user.email;
            document.getElementById('usuarioEmail').disabled = true;
            document.getElementById('usuarioPermissao').value = user.permissoes || 'admin';
            document.getElementById('usuarioSenha').required = false;
            
            document.getElementById('modalUsuarioTitle').textContent = 'Editar Usuário';
            document.getElementById('usuarioModal').classList.add('active');
        }
    },

    excluirUsuario(email) {
        ui.confirmar("Deseja desativar este usuário?", (res) => {
            if (res) {
                const currentUser = JSON.parse(localStorage.getItem("usuario_logado"));
                let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
                const index = usuarios.findIndex(u => u.email === email && u.empresa_id === currentUser.empresa_id);
                
                if (index !== -1) {
                    usuarios[index].ativo = false;
                    localStorage.setItem("usuarios", JSON.stringify(usuarios));
                    this.listarUsuarios();
                    ui.toast("Usuário desativado", "success");
                }
            }
        });
    },

    ativarUsuario(email) {
        ui.confirmar("Deseja ativar este usuário?", (res) => {
            if (res) {
                const currentUser = JSON.parse(localStorage.getItem("usuario_logado"));
                let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
                const index = usuarios.findIndex(u => u.email === email && u.empresa_id === currentUser.empresa_id);
                
                if (index !== -1) {
                    usuarios[index].ativo = true;
                    localStorage.setItem("usuarios", JSON.stringify(usuarios));
                    this.listarUsuarios();
                    ui.toast("Usuário ativado", "success");
                }
            }
        });
    }
};
