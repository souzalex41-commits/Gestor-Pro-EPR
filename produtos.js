document.addEventListener('DOMContentLoaded', () => {
    auth.checkAuth();
    router.initSidebar();
    produtosModule.init();
});

const produtosModule = {
    produtos: [],
    termoBusca: '',
    
    init() {
        this.produtos = dataManager.get('produtos');
        this.renderTable();
        
        document.getElementById('produtoForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProduto();
        });
    },

    filtrar() {
        this.termoBusca = document.getElementById('buscaProduto').value.toLowerCase();
        this.renderTable();
    },

    getStatusEstoque(qtd) {
        if (qtd <= 10) return "vermelho";
        if (qtd <= 19) return "amarelo";
        return "verde";
    },

    formatarData(data) {
        if (!data) return "";
        const d = new Date(data);
        // Ajuste para fuso horário local
        d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
        const dia = String(d.getDate()).padStart(2, '0');
        const mes = String(d.getMonth() + 1).padStart(2, '0');
        const ano = d.getFullYear();
        return `${dia}/${mes}/${ano}`;
    },

    // Função auxiliar para reverter a data formatada para o input type="date"
    reverterData(dataFormatada) {
        if (!dataFormatada) return "";
        const partes = dataFormatada.split('/');
        if (partes.length === 3) {
            return `${partes[2]}-${partes[1]}-${partes[0]}`;
        }
        return "";
    },

    renderTable() {
        const tbody = document.getElementById('produtosTableBody');
        tbody.innerHTML = '';
        
        let listaFiltrada = this.produtos;
        if (this.termoBusca) {
            listaFiltrada = this.produtos.filter(p => 
                p.nome && p.nome.toLowerCase().includes(this.termoBusca)
            );
        }

        // Organização: Ativos primeiro
        const ativos = listaFiltrada.filter(p => p.ativo !== false);
        const inativos = listaFiltrada.filter(p => p.ativo === false);
        const ordenado = [...ativos, ...inativos];

        if (ordenado.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center">Nenhum produto encontrado</td></tr>';
            return;
        }

        ordenado.forEach(produto => {
            const estoqueNum = Number(produto.estoque);
            const statusClass = this.getStatusEstoque(estoqueNum);
            const statusText = produto.ativo === false ? "Inativo" : (estoqueNum <= 0 ? "Sem Estoque" : "Em Estoque");
            const finalStatusClass = produto.ativo === false ? "inativo" : statusClass;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="${produto.ativo === false ? 'inativo' : ''}">${produto.nome}</td>
                <td class="${produto.ativo === false ? 'inativo' : ''}">${utils.formatCurrency(produto.preco)}</td>
                <td class="${produto.ativo === false ? 'inativo' : ''}">${produto.estoque}</td>
                <td class="${produto.ativo === false ? 'inativo' : ''}">${produto.validade || '-'}</td>
                <td class="${finalStatusClass}">${statusText}</td>
                <td class="actions">
                    <button class="btn btn-primary btn-sm" onclick="produtosModule.editProduto('${produto.id}')">Editar</button>
                    ${produto.ativo !== false ? `<button class="btn btn-danger btn-sm" onclick="produtosModule.excluir('${produto.id}')">Excluir</button>` : ''}
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    openModal() {
        document.getElementById('produtoForm').reset();
        document.getElementById('produtoId').value = '';
        document.getElementById('modalTitle').textContent = 'Novo Produto';
        document.getElementById('produtoModal').classList.add('active');
    },

    closeModal() {
        document.getElementById('produtoModal').classList.remove('active');
    },

    gerarNovoId(lista) {
        return lista.length > 0 ? Math.max(...lista.map(i => parseInt(i.id) || 0)) + 1 : 1;
    },

    saveProduto() {
        const id = document.getElementById('produtoId').value;
        const nome = document.getElementById('produto-nome').value.trim();
        const preco = parseFloat(document.getElementById('produto-preco').value);
        const estoque = parseInt(document.getElementById('produto-estoque').value);
        const validadeInput = document.getElementById('produto-validade').value;
        
        if (!nome || isNaN(preco) || isNaN(estoque)) {
            ui.toast("Preencha todos os campos obrigatórios corretamente.", "warning");
            return;
        }

        // Regra de duplicidade (nome)
        const duplicado = this.produtos.find(p => 
            p.id.toString() !== id && p.nome.toLowerCase() === nome.toLowerCase()
        );

        if (duplicado) {
            if (duplicado.ativo === false) {
                ui.confirmar("Produto inativo encontrado com este nome. Deseja ativar e atualizar?", (ativar) => {
                    if (ativar) {
                        if (!id && utils.getLimite && this.produtos.filter(p => p.ativo !== false).length >= utils.getLimite("produtos")) {
                            ui.toast("Limite do plano atingido para produtos ativos.", "error");
                            return;
                        }
                        duplicado.ativo = true;
                        duplicado.preco = preco;
                        duplicado.estoque = estoque;
                        duplicado.validade = this.formatarData(validadeInput);
                        
                        dataManager.save('produtos', this.produtos);
                        this.renderTable();
                        this.closeModal();
                        ui.toast("Produto ativado com sucesso.", "success");
                    }
                });
                return;
            } else {
                ui.toast("Já existe um produto ativo cadastrado com este Nome.", "error");
                return;
            }
        }

        if (id) {
            const index = this.produtos.findIndex(p => p.id.toString() === id);
            if (index !== -1) {
                this.produtos[index] = { 
                    ...this.produtos[index],
                    nome, 
                    preco, 
                    estoque,
                    validade: this.formatarData(validadeInput)
                };
                ui.toast("Produto atualizado com sucesso.", "success");
            }
        } else {
            if (utils.getLimite && this.produtos.filter(p => p.ativo !== false).length >= utils.getLimite("produtos")) {
                ui.toast("Limite do plano atingido para produtos.", "error");
                return;
            }
            const novoProduto = {
                id: this.gerarNovoId(this.produtos).toString(),
                nome,
                preco,
                estoque,
                validade: this.formatarData(validadeInput),
                ativo: true
            };
            this.produtos.push(novoProduto);
            ui.toast("Produto cadastrado com sucesso.", "success");
        }

        dataManager.save('produtos', this.produtos);
        this.renderTable();
        this.closeModal();
    },

    editProduto(id) {
        const produto = this.produtos.find(p => p.id.toString() === id.toString());
        if (produto) {
            document.getElementById('produtoId').value = produto.id;
            document.getElementById('produto-nome').value = produto.nome || '';
            document.getElementById('produto-preco').value = produto.preco || '';
            document.getElementById('produto-estoque').value = produto.estoque || '';
            document.getElementById('produto-validade').value = this.reverterData(produto.validade) || '';
            
            document.getElementById('modalTitle').textContent = 'Editar Produto';
            document.getElementById('produtoModal').classList.add('active');
        }
    },

    excluir(id) {
        ui.confirmar("Deseja excluir este produto permanentemente?", (confirmar) => {
            if (!confirmar) return;

            const index = this.produtos.findIndex(p => p.id.toString() === id.toString());
            if (index !== -1) {
                this.produtos.splice(index, 1);
                dataManager.save("produtos", this.produtos);
                this.renderTable();
                ui.toast("Produto excluído com sucesso.", "success");
            }
        });
    }
};
