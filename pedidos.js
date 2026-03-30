document.addEventListener('DOMContentLoaded', () => {
    auth.checkAuth();
    router.initSidebar();
    pedidosModule.init();
});

const pedidosModule = {
    pedidos: [],
    itens: [],
    termoBusca: '',

    init() {
        this.pedidos = dataManager.get('pedidos');
        this.renderTable();
        
        document.getElementById('pedidoForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.salvarPedido();
        });
    },

    carregarClientes() {
        const clientes = dataManager.get("clientes").filter(c => c.ativo !== false);
        const select = document.getElementById("pedido-cliente");
        
        select.innerHTML = '<option value="">Selecione um cliente...</option>' + 
            clientes.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
    },

    carregarProdutos() {
        const produtos = dataManager.get("produtos").filter(p => p.ativo !== false);
        const select = document.getElementById("pedido-produto");
        
        select.innerHTML = '<option value="">Selecione um produto...</option>' + 
            produtos.map(p => `<option value="${p.id}">${p.nome} - R$ ${p.preco.toFixed(2)}</option>`).join('');
    },

    adicionarProduto() {
        const produtoId = document.getElementById("pedido-produto").value;
        const qtd = parseInt(document.getElementById("pedido-qtd").value);

        if (!produtoId) return ui.toast("Selecione um produto", "warning");

        const produtos = dataManager.get("produtos");
        const produto = produtos.find(p => p.id == produtoId);

        if (!produto || isNaN(qtd) || qtd <= 0) return ui.toast("Dados inválidos", "error");

        this.itens.push({
            id: produto.id,
            nome: produto.nome,
            preco: produto.preco,
            qtd: qtd
        });

        document.getElementById("pedido-produto").value = '';
        document.getElementById("pedido-qtd").value = '';
        
        this.renderItens();
    },

    renderItens() {
        const container = document.getElementById("lista-itens-pedido");

        if (this.itens.length === 0) {
            container.innerHTML = '<p style="color: #666; text-align: center; margin: 0;">Nenhum produto adicionado</p>';
        } else {
            container.innerHTML = this.itens.map((i, index) => `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 5px 0; border-bottom: 1px dashed #ccc;">
                    <span>${i.nome} | Qtd: ${i.qtd} | R$ ${(i.qtd * i.preco).toFixed(2)}</span>
                    <button type="button" class="btn btn-sm btn-danger" onclick="pedidosModule.removerItem(${index})">X</button>
                </div>
            `).join('');
        }

        this.calcularTotal();
    },

    removerItem(index) {
        this.itens.splice(index, 1);
        this.renderItens();
    },

    calcularTotal() {
        const total = this.itens.reduce((acc, i) => acc + (i.qtd * i.preco), 0);
        document.getElementById("pedido-total").innerText = total.toFixed(2);
        return total;
    },

    formatarData(data) {
        if (!data) return "";
        const d = new Date(data);
        d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
        const dia = String(d.getDate()).padStart(2, '0');
        const mes = String(d.getMonth() + 1).padStart(2, '0');
        const ano = d.getFullYear();
        return `${dia}/${mes}/${ano}`;
    },

    reverterData(dataStr) {
        if (!dataStr) return "";
        const partes = dataStr.split('/');
        if (partes.length === 3) {
            return `${partes[2]}-${partes[1]}-${partes[0]}`;
        }
        return dataStr;
    },

    gerarNovoId(lista) {
        return lista.length > 0 ? Math.max(...lista.map(i => parseInt(i.id) || 0)) + 1 : 1;
    },

    salvarPedido() {
        if(this.itens.length === 0) {
            ui.toast("Adicione produtos ao pedido", "warning");
            return;
        }

        const clienteId = document.getElementById("pedido-cliente").value;
        if (!clienteId) {
            ui.toast("Selecione um cliente", "warning");
            return;
        }

        const clientes = dataManager.get("clientes");
        const cliente = clientes.find(c => c.id == clienteId);
        const clienteNome = cliente ? cliente.nome : "Cliente Desconhecido";

        const id = document.getElementById("pedidoId").value;

        if (id) {
            const index = this.pedidos.findIndex(p => p.id.toString() === id.toString());
            if (index !== -1) {
                this.pedidos[index] = {
                    ...this.pedidos[index],
                    clienteId: clienteId,
                    cliente: clienteNome,
                    data: this.formatarData(document.getElementById("pedido-data").value),
                    entrega: this.formatarData(document.getElementById("pedido-entrega").value),
                    endereco: document.getElementById("pedido-endereco").value,
                    numero: document.getElementById("pedido-numero").value,
                    bairro: document.getElementById("pedido-bairro").value,
                    itens: this.itens,
                    total: this.calcularTotal()
                };
                ui.toast("Pedido atualizado com sucesso", "success");
            }
        } else {
            const novo = {
                id: this.gerarNovoId(this.pedidos).toString(),
                clienteId: clienteId,
                cliente: clienteNome,
                data: this.formatarData(document.getElementById("pedido-data").value),
                entrega: this.formatarData(document.getElementById("pedido-entrega").value),
                endereco: document.getElementById("pedido-endereco").value,
                numero: document.getElementById("pedido-numero").value,
                bairro: document.getElementById("pedido-bairro").value,
                itens: this.itens,
                total: this.calcularTotal(),
                status: "Aguardando",
                ativo: true
            };
            this.pedidos.push(novo);
            ui.toast("Pedido cadastrado com sucesso", "success");
        }

        dataManager.save("pedidos", this.pedidos);

        this.itens = [];
        this.renderItens();
        this.closeModal();
        this.renderTable();
    },

    editPedido(id) {
        const pedido = this.pedidos.find(p => p.id.toString() === id.toString());
        if (pedido) {
            this.carregarClientes();
            this.carregarProdutos();
            
            document.getElementById('pedidoId').value = pedido.id;
            document.getElementById('pedido-cliente').value = pedido.clienteId || '';
            document.getElementById('pedido-data').value = this.reverterData(pedido.data) || '';
            document.getElementById('pedido-entrega').value = this.reverterData(pedido.entrega) || '';
            document.getElementById('pedido-endereco').value = pedido.endereco || '';
            document.getElementById('pedido-numero').value = pedido.numero || '';
            document.getElementById('pedido-bairro').value = pedido.bairro || '';
            
            this.itens = [...pedido.itens];
            this.renderItens();
            
            document.getElementById('modalTitle').textContent = 'Editar Pedido';
            document.getElementById('pedidoModal').classList.add('active');
        }
    },

    visualizarPedido(id) {
        const pedido = this.pedidos.find(p => p.id.toString() === id.toString());
        if (pedido) {
            const itens = pedido.itens || [];
            const itensHtml = itens.map(i => `
                <div style="display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dashed #ccc;">
                    <span>${i.nome} (x${i.qtd || i.quantidade})</span>
                    <span>R$ ${((i.qtd || i.quantidade) * i.preco).toFixed(2)}</span>
                </div>
            `).join('');

            const html = `
                <div style="margin-bottom: 15px;">
                    <strong>Pedido #${pedido.id}</strong><br>
                    <strong>Cliente:</strong> ${pedido.cliente}<br>
                    <strong>Data:</strong> ${pedido.data || '-'}<br>
                    <strong>Entrega:</strong> ${pedido.entrega || '-'}<br>
                    <strong>Endereço:</strong> ${pedido.endereco || '-'}, ${pedido.numero || '-'} - ${pedido.bairro || '-'}<br>
                    <strong>Status:</strong> ${pedido.status}<br>
                </div>
                <h4 style="margin-bottom: 10px;">Itens</h4>
                <div style="margin-bottom: 15px;">
                    ${itensHtml || '<p>Nenhum item registrado.</p>'}
                </div>
                <h3 style="text-align: right;">Total: R$ ${pedido.total.toFixed(2)}</h3>
            `;
            
            document.getElementById('visualizarContent').innerHTML = html;
            document.getElementById('visualizarModal').classList.add('active');
        }
    },

    filtrar() {
        this.termoBusca = document.getElementById('buscaPedido').value.toLowerCase();
        this.renderTable();
    },

    renderTable() {
        const tbody = document.getElementById('pedidosTableBody');
        tbody.innerHTML = '';
        
        let listaFiltrada = this.pedidos;
        if (this.termoBusca) {
            listaFiltrada = this.pedidos.filter(p => 
                (p.cliente && p.cliente.toLowerCase().includes(this.termoBusca)) ||
                (p.id && p.id.toString().includes(this.termoBusca))
            );
        }

        const ativos = listaFiltrada.filter(p => p.ativo !== false);
        const inativos = listaFiltrada.filter(p => p.ativo === false);
        const ordenado = [...ativos, ...inativos];

        if (ordenado.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center">Nenhum pedido encontrado</td></tr>';
            return;
        }

        ordenado.forEach(pedido => {
            let statusBadge = '';
            if (pedido.ativo === false) {
                statusBadge = '<span class="badge" style="background: gray;">Inativo</span>';
            } else if (pedido.status === 'Aguardando' || pedido.status === 'pendente') {
                statusBadge = '<span class="badge amarelo">Aguardando</span>';
            } else if (pedido.status === 'concluido' || pedido.status === 'Concluído') {
                statusBadge = '<span class="badge verde">Concluído</span>';
            } else {
                statusBadge = `<span class="badge">${pedido.status}</span>`;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="${pedido.ativo === false ? 'inativo' : ''}">${pedido.id}</td>
                <td class="${pedido.ativo === false ? 'inativo' : ''}">${pedido.data || '-'}</td>
                <td class="${pedido.ativo === false ? 'inativo' : ''}">${pedido.cliente}</td>
                <td class="${pedido.ativo === false ? 'inativo' : ''}">${pedido.entrega || '-'}</td>
                <td class="${pedido.ativo === false ? 'inativo' : ''}">${utils.formatCurrency(pedido.total)}</td>
                <td>${statusBadge}</td>
                <td class="actions">
                    <button class="btn btn-primary btn-sm" onclick="pedidosModule.visualizarPedido('${pedido.id}')">Visualizar</button>
                    ${pedido.ativo !== false && (pedido.status === 'Aguardando' || pedido.status === 'pendente') ? `<button class="btn btn-warning btn-sm" onclick="pedidosModule.editPedido('${pedido.id}')">Editar</button>` : ''}
                    ${pedido.ativo !== false && (pedido.status === 'Aguardando' || pedido.status === 'pendente') ? `<button class="btn btn-success btn-sm" onclick="pedidosModule.concluirPedido('${pedido.id}')">Concluir</button>` : ''}
                    ${pedido.ativo !== false ? `<button class="btn btn-danger btn-sm" onclick="pedidosModule.excluir('${pedido.id}')">Excluir</button>` : ''}
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    openModal() {
        this.carregarClientes();
        this.carregarProdutos();
        this.itens = [];
        this.renderItens();
        
        document.getElementById('pedidoForm').reset();
        document.getElementById('pedidoId').value = '';
        document.getElementById('modalTitle').textContent = 'Novo Pedido';
        
        // Set today's date as default for 'data'
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('pedido-data').value = today;
        
        document.getElementById('pedidoModal').classList.add('active');
    },

    closeModal() {
        document.getElementById('pedidoModal').classList.remove('active');
    },

    concluirPedido(id) {
        ui.confirmar('Deseja marcar este pedido como Concluído? Isso irá gerar uma entrada no financeiro e atualizar o estoque.', (res) => {
            if (res) {
                const pedido = this.pedidos.find(p => p.id.toString() === id.toString());
                if (pedido) {
                    pedido.status = 'Concluído';
                    dataManager.save('pedidos', this.pedidos);
                    
                    // Atualizar estoque
                    const produtos = dataManager.get('produtos');
                    if (pedido.itens && pedido.itens.length > 0) {
                        pedido.itens.forEach(item => {
                            const produto = produtos.find(p => p.id.toString() === item.id.toString());
                            if (produto) {
                                produto.estoque = (parseInt(produto.estoque) || 0) - item.qtd;
                            }
                        });
                        dataManager.save('produtos', produtos);
                    }

                    // Registrar no financeiro
                    const financeiro = dataManager.get('financeiro');
                    financeiro.push({
                        id: this.gerarNovoId(financeiro).toString(),
                        descricao: `Venda Pedido #${pedido.id} - ${pedido.cliente}`,
                        valor: pedido.total,
                        tipo: 'entrada',
                        data: new Date().toISOString().split('T')[0]
                    });
                    dataManager.save('financeiro', financeiro);

                    this.renderTable();
                    ui.toast('Pedido concluído, estoque atualizado e registrado no financeiro!', "success");
                }
            }
        });
    },

    excluir(id) {
        ui.confirmar('Tem certeza que deseja excluir este pedido?', (res) => {
            if (res) {
                const pedido = this.pedidos.find(p => p.id.toString() === id.toString());
                if (pedido) {
                    pedido.ativo = false;
                    dataManager.save('pedidos', this.pedidos);
                    this.renderTable();
                }
            }
        });
    }
};
