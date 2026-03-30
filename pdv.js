document.addEventListener('DOMContentLoaded', () => {
    auth.checkAuth();
    router.initSidebar();
    pdvModule.init();

    document.addEventListener("keydown", (e) => {
        if(e.key === "F2") {
            e.preventDefault();
            pdvModule.finalizarVenda();
        }
        if(e.key === "Escape") {
            e.preventDefault();
            pdvModule.cancelarVenda();
        }
    });
});

const pdvModule = {
    carrinho: [],
    
    init() {
        this.loadClientes();
        this.loadProdutos();
        this.renderCarrinho();
    },

    loadClientes() {
        const clientes = api.get('clientes');
        const select = document.getElementById('pdvCliente');
        clientes.forEach(c => {
            const option = document.createElement('option');
            option.value = c.id;
            option.textContent = c.nome;
            select.appendChild(option);
        });
    },

    loadProdutos() {
        const produtos = api.get('produtos');
        const select = document.getElementById('pdvProduto');
        produtos.forEach(p => {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = `${p.nome} - ${utils.formatCurrency(p.preco)}`;
            option.dataset.preco = p.preco;
            option.dataset.nome = p.nome;
            select.appendChild(option);
        });
    },

    adicionarAoCarrinho() {
        const selectProduto = document.getElementById('pdvProduto');
        const inputQuantidade = document.getElementById('pdvQuantidade');
        
        const produtoId = selectProduto.value;
        const quantidade = parseInt(inputQuantidade.value);

        if (!produtoId) {
            ui.toast('Selecione um produto.', 'warning');
            return;
        }
        if (quantidade <= 0 || isNaN(quantidade)) {
            ui.toast('Quantidade inválida.', 'error');
            return;
        }

        const option = selectProduto.options[selectProduto.selectedIndex];
        const nome = option.dataset.nome;
        const preco = parseFloat(option.dataset.preco);

        const itemExistente = this.carrinho.find(item => item.produtoId === produtoId);
        if (itemExistente) {
            itemExistente.quantidade += quantidade;
            itemExistente.subtotal = itemExistente.quantidade * itemExistente.preco;
        } else {
            this.carrinho.push({
                id: Date.now().toString(),
                produtoId,
                nome,
                preco,
                quantidade,
                subtotal: preco * quantidade
            });
        }

        selectProduto.value = '';
        inputQuantidade.value = '1';

        this.renderCarrinho();
    },

    removerDoCarrinho(id) {
        this.carrinho = this.carrinho.filter(item => item.id !== id);
        this.renderCarrinho();
    },

    renderCarrinho() {
        const tbody = document.getElementById('carrinhoBody');
        tbody.innerHTML = '';
        
        let total = 0;

        this.carrinho.forEach((item, index) => {
            total += item.subtotal;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.nome}</td>
                <td>${item.quantidade}</td>
                <td>${utils.formatCurrency(item.preco)}</td>
                <td>${utils.formatCurrency(item.subtotal)}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="pdvModule.removerItem(${index})">Remover</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        document.getElementById('pdvTotalValor').textContent = utils.formatCurrency(total);
    },

    removerItem(index) {
        this.carrinho.splice(index, 1);
        this.renderCarrinho();
    },

    cancelarVenda() {
        if (this.carrinho.length === 0) return;
        
        ui.confirmar("Cancelar venda?", (res) => {
            if(res) {
                this.carrinho = [];
                this.renderCarrinho();
                ui.toast("Venda cancelada", "warning");
            }
        });
    },

    getTotal() {
        return this.carrinho.reduce((acc, item) => acc + item.subtotal, 0);
    },

    finalizarVenda() {
        if (this.carrinho.length === 0) {
            ui.toast('O carrinho está vazio.', 'warning');
            return;
        }

        this.abrirComprovante();
    },

    abrirComprovante() {
        const data = new Date().toLocaleString('pt-BR');
        const user = JSON.parse(localStorage.getItem("usuario_logado")) || {};
        const configs = JSON.parse(localStorage.getItem("empresa_config")) || {};
        const config = user.empresa_id ? (configs[user.empresa_id] || {}) : configs;

        const nomeEmpresa = config.nome || user.empresa || "GESTOR PRO ERP";
        const enderecoEmpresa = config.endereco || "Endereço não cadastrado";
        const contatoEmpresa = config.contato || "Contato não cadastrado";
        const nomeUsuario = user.nome || user.username || "Usuário";

        let itens = this.carrinho.map(p => `
            <tr>
                <td>${p.nome}</td>
                <td>${p.quantidade}</td>
                <td>R$ ${(p.quantidade * p.preco).toFixed(2)}</td>
            </tr>
        `).join('');

        const total = this.getTotal();

        const html = `
            <div class="comprovante" style="text-align: center; font-family: monospace; max-width: 300px; margin: 0 auto;">
                <h2 style="margin-bottom: 5px;">${nomeEmpresa}</h2>
                <p style="margin: 0; font-size: 12px;">${enderecoEmpresa}</p>
                <p style="margin: 0; font-size: 12px;">${contatoEmpresa}</p>
                <hr style="border-top: 1px dashed #ccc; margin: 10px 0;">
                <p style="margin: 0; font-size: 12px; text-align: left;">Op: ${nomeUsuario}</p>
                <p style="margin: 0; font-size: 12px; text-align: left;">Data: ${data}</p>
                <hr style="border-top: 1px dashed #ccc; margin: 10px 0;">

                <table style="width: 100%; text-align: left; font-size: 12px;">
                    <thead>
                        <tr>
                            <th>Produto</th>
                            <th>Qtd</th>
                            <th>R$</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itens}
                    </tbody>
                </table>

                <hr style="border-top: 1px dashed #ccc; margin: 10px 0;">
                <h3 style="text-align: right; margin: 0;">Total: R$ ${total.toFixed(2)}</h3>
                <hr style="border-top: 1px dashed #ccc; margin: 10px 0;">

                <div class="comprovante-actions" style="display: flex; flex-direction: column; gap: 10px; margin-top: 20px;">
                    <button class="btn btn-primary" onclick="pdvModule.pagamento('pix')">PIX</button>
                    <button class="btn btn-success" onclick="pdvModule.pagamentoDinheiro()">Dinheiro</button>
                    <button class="btn btn-danger" onclick="document.getElementById('modalComprovante').classList.remove('active')">Voltar</button>
                </div>
            </div>
        `;

        const modal = document.getElementById("modalComprovante");
        document.getElementById("modalComprovanteContent").innerHTML = html;
        modal.classList.add('active');
    },

    pagamento(tipo) {
        if(tipo === 'pix') {
            ui.confirmar("Confirmar pagamento via PIX?", (ok) => {
                if(ok) {
                    this.finalizarVendaCompleta('PIX');
                }
            });
        }
    },

    pagamentoDinheiro() {
        const total = this.getTotal();
        const html = `
            <div style="text-align: center;">
                <h3>Pagamento em Dinheiro</h3>
                <p>Total a pagar: <strong>R$ ${total.toFixed(2)}</strong></p>
                <div class="form-group" style="margin-top: 15px;">
                    <label for="valorPago">Valor Recebido (R$):</label>
                    <input type="number" id="valorPago" class="form-control" step="0.01" min="${total}" style="text-align: center; font-size: 1.2em;">
                </div>
                <div id="trocoDisplay" style="margin-top: 15px; font-size: 1.2em; font-weight: bold; color: var(--success); display: none;">
                    Troco: R$ <span>0.00</span>
                </div>
                <div style="display: flex; gap: 10px; margin-top: 20px; justify-content: center;">
                    <button class="btn btn-success" id="btnConfirmarDinheiro">Confirmar</button>
                    <button class="btn btn-danger" onclick="pdvModule.abrirComprovante()">Voltar</button>
                </div>
            </div>
        `;

        document.getElementById("modalComprovanteContent").innerHTML = html;
        
        const inputValor = document.getElementById("valorPago");
        const trocoDisplay = document.getElementById("trocoDisplay");
        const trocoSpan = trocoDisplay.querySelector("span");
        const btnConfirmar = document.getElementById("btnConfirmarDinheiro");

        inputValor.focus();

        inputValor.addEventListener("input", (e) => {
            const pago = parseFloat(e.target.value);
            if (!isNaN(pago) && pago >= total) {
                const troco = pago - total;
                trocoSpan.textContent = troco.toFixed(2);
                trocoDisplay.style.display = "block";
            } else {
                trocoDisplay.style.display = "none";
            }
        });

        btnConfirmar.addEventListener("click", () => {
            const pago = parseFloat(inputValor.value);
            if (isNaN(pago) || pago < total) {
                ui.toast("Valor insuficiente ou inválido", "error");
                return;
            }
            
            ui.confirmar("Confirmar pagamento?", (ok) => {
                if(ok) {
                    this.finalizarVendaCompleta('Dinheiro');
                }
            });
        });
    },

    finalizarVendaCompleta(formaPagamento) {
        const selectCliente = document.getElementById('pdvCliente');
        const clienteId = selectCliente.value;
        const clienteNome = clienteId ? selectCliente.options[selectCliente.selectedIndex].text : 'Consumidor Final';
        
        const total = this.getTotal();
        const dataAtual = new Date().toISOString().split('T')[0];

        // 1. Registrar Pedido
        const novoPedido = {
            id: Date.now().toString(),
            cliente: clienteNome,
            data: dataAtual,
            total: total,
            status: 'concluido',
            pagamento: formaPagamento,
            itens: [...this.carrinho]
        };
        const pedidos = api.get('pedidos');
        pedidos.push(novoPedido);
        api.save('pedidos', pedidos);

        // 2. Registrar no Financeiro
        const novaTransacao = {
            id: Date.now().toString() + '_fin',
            descricao: `Venda PDV (${formaPagamento}) - ${clienteNome}`,
            valor: total,
            tipo: 'entrada',
            data: dataAtual,
            status: 'confirmado',
            ativo: true
        };
        const financeiro = api.get('financeiro');
        financeiro.push(novaTransacao);
        api.save('financeiro', financeiro);

        ui.toast("Venda finalizada com sucesso!", "success");
        
        document.getElementById('modalComprovante').classList.remove('active');
        this.carrinho = [];
        if(selectCliente) selectCliente.value = '';
        this.renderCarrinho();
    }
};
