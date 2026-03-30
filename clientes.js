document.addEventListener('DOMContentLoaded', () => {
    auth.checkAuth();
    router.initSidebar();
    clientesModule.init();
});

const clientesModule = {
    clientes: [],
    termoBusca: '',
    
    init() {
        this.clientes = dataManager.get('clientes');
        this.renderTable();
        
        document.getElementById('clienteForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveCliente();
        });

        this.initMasks();
    },

    initMasks() {
        document.getElementById("cliente-telefone").addEventListener("input", function(e) {
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/^(\d{2})(\d)/g, "($1) $2");
            v = v.replace(/(\d{5})(\d)/, "$1-$2");
            e.target.value = v;
        });

        document.getElementById("cliente-cpf").addEventListener("input", function(e) {
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/(\d{3})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
            e.target.value = v;
        });
    },

    filtrar() {
        this.termoBusca = document.getElementById('buscaCliente').value.toLowerCase();
        this.renderTable();
    },

    renderTable() {
        const tbody = document.getElementById('clientesTableBody');
        tbody.innerHTML = '';
        
        // Filtro de busca
        let listaFiltrada = this.clientes;
        if (this.termoBusca) {
            listaFiltrada = this.clientes.filter(c => 
                (c.nome && c.nome.toLowerCase().includes(this.termoBusca)) ||
                (c.id && c.id.toString().includes(this.termoBusca)) ||
                (c.cpf && c.cpf.includes(this.termoBusca)) ||
                (c.telefone && c.telefone.includes(this.termoBusca))
            );
        }

        // Organização: Ativos primeiro
        const ativos = listaFiltrada.filter(c => c.ativo !== false);
        const inativos = listaFiltrada.filter(c => c.ativo === false);
        const ordenado = [...ativos, ...inativos];

        if (ordenado.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center">Nenhum cliente encontrado</td></tr>';
            return;
        }

        ordenado.forEach(cliente => {
            const statusClass = cliente.ativo !== false ? "ativo" : "inativo";
            const statusText = cliente.ativo !== false ? "Ativo" : "Inativo";
            const trClass = cliente.ativo !== false ? "" : "inativo";
            
            const tr = document.createElement('tr');
            if(trClass) tr.classList.add(trClass);
            
            tr.innerHTML = `
                <td>${cliente.id}</td>
                <td>${cliente.nome}</td>
                <td>${cliente.telefone || '-'}</td>
                <td>${cliente.cpf || '-'}</td>
                <td>${cliente.bairro || '-'}</td>
                <td class="${statusClass}">${statusText}</td>
                <td class="actions">
                    <button class="btn btn-primary btn-sm" onclick="clientesModule.editCliente('${cliente.id}')" ${cliente.ativo === false ? 'disabled' : ''}>Editar</button>
                    ${cliente.ativo !== false 
                        ? `<button class="btn btn-danger btn-sm" onclick="clientesModule.excluir('${cliente.id}')">Excluir</button>` 
                        : `<button class="btn btn-success btn-sm" onclick="clientesModule.ativar('${cliente.id}')">Ativar</button>`}
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    openModal() {
        document.getElementById('clienteForm').reset();
        document.getElementById('clienteId').value = '';
        document.getElementById('modalTitle').textContent = 'Novo Cliente';
        document.getElementById('clienteModal').classList.add('active');
    },

    closeModal() {
        document.getElementById('clienteModal').classList.remove('active');
    },

    gerarNovoId(lista) {
        return lista.length > 0 ? Math.max(...lista.map(i => parseInt(i.id) || 0)) + 1 : 1;
    },

    saveCliente() {
        const id = document.getElementById('clienteId').value;
        const nome = document.getElementById('cliente-nome').value.trim();
        const email = document.getElementById('cliente-email').value.trim();
        const telefone = document.getElementById('cliente-telefone').value.trim();
        const cpf = document.getElementById('cliente-cpf').value.trim();
        const endereco = document.getElementById('cliente-endereco').value.trim();
        const numero = document.getElementById('cliente-numero').value.trim();
        const bairro = document.getElementById('cliente-bairro').value.trim();

        if (!nome || !telefone || !endereco || !numero || !bairro) {
            ui.toast("Preencha todos os campos obrigatórios.", "warning");
            return;
        }

        // Regra de duplicidade
        const duplicado = this.clientes.find(c => 
            c.id.toString() !== id && (
                (cpf && c.cpf === cpf) || 
                (telefone && c.telefone === telefone) || 
                (nome && c.nome.toLowerCase() === nome.toLowerCase())
            )
        );

        if (duplicado) {
            if (duplicado.ativo === false) {
                ui.confirmar("Cliente inativo encontrado com estes dados. Deseja ativar?", (ativar) => {
                    if (ativar) {
                        if (!id && utils.getLimite && this.clientes.filter(c => c.ativo !== false).length >= utils.getLimite("clientes")) {
                            ui.toast("Limite do plano atingido para clientes ativos.", "error");
                            return;
                        }
                        duplicado.ativo = true;
                        // Atualiza os dados do cliente inativo com os novos dados
                        duplicado.nome = nome;
                        duplicado.email = email;
                        duplicado.telefone = telefone;
                        duplicado.cpf = cpf;
                        duplicado.endereco = endereco;
                        duplicado.numero = numero;
                        duplicado.bairro = bairro;
                        
                        dataManager.save('clientes', this.clientes);
                        this.renderTable();
                        this.closeModal();
                        ui.toast("Cliente ativado com sucesso.", "success");
                    }
                });
                return;
            } else {
                ui.toast("Já existe um cliente ativo cadastrado com este Nome, CPF ou Telefone.", "error");
                return;
            }
        }

        if (id) {
            const index = this.clientes.findIndex(c => c.id.toString() === id);
            if (index !== -1) {
                this.clientes[index] = { 
                    ...this.clientes[index],
                    nome, email, telefone, cpf, endereco, numero, bairro
                };
                ui.toast("Cliente atualizado com sucesso.", "success");
            }
        } else {
            if (utils.getLimite && this.clientes.filter(c => c.ativo !== false).length >= utils.getLimite("clientes")) {
                ui.toast("Limite do plano atingido para clientes.", "error");
                return;
            }
            const novoCliente = {
                id: this.gerarNovoId(this.clientes).toString(),
                nome,
                email,
                telefone,
                cpf,
                endereco,
                numero,
                bairro,
                ativo: true
            };
            this.clientes.push(novoCliente);
            ui.toast("Cliente cadastrado com sucesso.", "success");
        }

        dataManager.save('clientes', this.clientes);
        this.renderTable();
        this.closeModal();
    },

    editCliente(id) {
        const cliente = this.clientes.find(c => c.id.toString() === id.toString());
        if (cliente) {
            document.getElementById('clienteId').value = cliente.id;
            document.getElementById('cliente-nome').value = cliente.nome || '';
            document.getElementById('cliente-email').value = cliente.email || '';
            document.getElementById('cliente-telefone').value = cliente.telefone || '';
            document.getElementById('cliente-cpf').value = cliente.cpf || '';
            document.getElementById('cliente-endereco').value = cliente.endereco || '';
            document.getElementById('cliente-numero').value = cliente.numero || '';
            document.getElementById('cliente-bairro').value = cliente.bairro || '';
            
            document.getElementById('modalTitle').textContent = 'Editar Cliente';
            document.getElementById('clienteModal').classList.add('active');
        }
    },

    excluir(id) {
        ui.confirmar("Deseja excluir este cliente?", (confirmar) => {
            if (!confirmar) return;

            const cliente = this.clientes.find(c => c.id.toString() === id.toString());
            if (cliente) {
                cliente.ativo = false;
                dataManager.save("clientes", this.clientes);
                this.renderTable();
                ui.toast("Cliente excluído com sucesso.", "success");
            }
        });
    },

    ativar(id) {
        ui.confirmar("Deseja ativar este cliente?", (confirmar) => {
            if (!confirmar) return;

            const cliente = this.clientes.find(c => c.id.toString() === id.toString());
            if (cliente) {
                if (utils.getLimite && this.clientes.filter(c => c.ativo !== false).length >= utils.getLimite("clientes")) {
                    ui.toast("Limite do plano atingido para clientes ativos.", "error");
                    return;
                }
                cliente.ativo = true;
                dataManager.save("clientes", this.clientes);
                this.renderTable();
                ui.toast("Cliente ativado com sucesso.", "success");
            }
        });
    }
};
