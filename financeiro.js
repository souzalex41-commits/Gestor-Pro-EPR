document.addEventListener('DOMContentLoaded', () => {
    auth.checkAuth();
    router.initSidebar();
    financeiroModule.init();
});

const financeiroModule = {
    transacoes: [],
    
    init() {
        this.transacoes = dataManager.get('financeiro');
        this.calcular();
        this.renderTable();
        
        document.getElementById('transacaoForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.salvar();
        });
    },

    gerarNovoId(lista) {
        return lista.length > 0 ? Math.max(...lista.map(i => parseInt(i.id) || 0)) + 1 : 1;
    },

    salvar() {
        const lista = dataManager.get("financeiro");

        const novo = {
            id: this.gerarNovoId(lista).toString(),
            tipo: document.getElementById("fin-tipo").value,
            descricao: document.getElementById("fin-descricao").value,
            valor: parseFloat(document.getElementById("fin-valor").value),
            data: document.getElementById("fin-data").value,
            status: document.getElementById("fin-status").value,
            ativo: true
        };

        lista.push(novo);
        dataManager.save("financeiro", lista);

        this.transacoes = lista;
        this.calcular();
        this.renderTable();
        this.closeModal();
    },

    calcular() {
        const lista = dataManager.get("financeiro");

        let entrada = 0;
        let saida = 0;
        let pagar = 0;
        let receber = 0;

        lista.forEach(f => {
            if (f.ativo === false) return; // Ignore inativos

            if(f.status === "confirmado") {
                if(f.tipo === "entrada") entrada += Number(f.valor);
                if(f.tipo === "saida") saida += Number(f.valor);
            }

            if(f.status === "aguardando") {
                if(f.tipo === "saida") pagar += Number(f.valor);
                if(f.tipo === "entrada") receber += Number(f.valor);
            }
            
            // Tratamento para registros antigos (sem status)
            if (!f.status) {
                 if(f.tipo === "entrada") entrada += Number(f.valor);
                 if(f.tipo === "saida") saida += Number(f.valor);
            }
        });

        document.getElementById("fin-entrada").innerText = utils.formatCurrency(entrada);
        document.getElementById("fin-saida").innerText = utils.formatCurrency(saida);
        document.getElementById("fin-saldo").innerText = utils.formatCurrency(entrada - saida);
        document.getElementById("fin-pagar").innerText = utils.formatCurrency(pagar);
        document.getElementById("fin-receber").innerText = utils.formatCurrency(receber);
    },

    formatarData(data) {
        if (!data) return "-";
        if (data.includes('T')) {
            const d = new Date(data);
            return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        }
        const partes = data.split('-');
        if (partes.length === 3) {
            return `${partes[2]}/${partes[1]}/${partes[0]}`;
        }
        return data;
    },

    renderTable() {
        const tbody = document.getElementById('financeiroTableBody');
        tbody.innerHTML = '';
        
        if (this.transacoes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center">Nenhuma transação registrada</td></tr>';
            return;
        }

        // Sort by date descending
        const sorted = [...this.transacoes].sort((a, b) => {
            const dateA = a.data ? new Date(a.data) : new Date(0);
            const dateB = b.data ? new Date(b.data) : new Date(0);
            return dateB - dateA;
        });

        sorted.forEach(t => {
            const isEntrada = t.tipo === 'entrada';
            const tipoText = isEntrada ? 'Entrada' : 'Saída';
            const valorColor = isEntrada ? 'var(--success)' : 'var(--danger)';
            
            let statusClass = t.status || 'confirmado'; // fallback para antigos
            let statusText = t.status ? t.status.charAt(0).toUpperCase() + t.status.slice(1) : 'Confirmado';
            
            if (t.ativo === false) {
                statusClass = '';
                statusText = 'Inativo';
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="${t.ativo === false ? 'inativo' : ''}">${t.id || '-'}</td>
                <td class="${t.ativo === false ? 'inativo' : ''}">${tipoText}</td>
                <td class="${t.ativo === false ? 'inativo' : ''}">${t.descricao}</td>
                <td class="${t.ativo === false ? 'inativo' : ''}" style="color: ${t.ativo !== false ? valorColor : 'inherit'}; font-weight: 500;">${utils.formatCurrency(t.valor)}</td>
                <td class="${t.ativo === false ? 'inativo' : ''}">${this.formatarData(t.data)}</td>
                <td><span class="${statusClass}">${statusText}</span></td>
                <td class="actions">
                    ${t.ativo !== false && statusClass === 'aguardando' ? `<button class="btn btn-success btn-sm" onclick="financeiroModule.confirmarTransacao('${t.id}')">Confirmar</button>` : ''}
                    ${t.ativo !== false ? `<button class="btn btn-danger btn-sm" onclick="financeiroModule.excluir('${t.id}')">Excluir</button>` : ''}
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    confirmarTransacao(id) {
        ui.confirmar("Deseja confirmar esta transação?", (confirmar) => {
            if(!confirmar) return;

            const lista = dataManager.get("financeiro");
            const item = lista.find(i => i.id.toString() === id.toString());

            if (item) {
                item.status = "confirmado";
                dataManager.save("financeiro", lista);
                this.transacoes = lista;
                this.calcular();
                this.renderTable();
                ui.toast("Transação confirmada com sucesso.", "success");
            }
        });
    },

    openModal() {
        document.getElementById('transacaoForm').reset();
        
        // Set today's date as default
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('fin-data').value = today;
        
        document.getElementById('transacaoModal').classList.add('active');
    },

    closeModal() {
        document.getElementById('transacaoModal').classList.remove('active');
    },

    excluir(id) {
        ui.confirmar("Deseja excluir?", (confirmar) => {
            if(!confirmar) return;

            const lista = dataManager.get("financeiro");
            const item = lista.find(i => i.id.toString() === id.toString());

            if (item) {
                item.ativo = false;
                dataManager.save("financeiro", lista);
                this.transacoes = lista;
                this.calcular();
                this.renderTable();
                ui.toast("Transação excluída com sucesso.", "success");
            }
        });
    }
};
