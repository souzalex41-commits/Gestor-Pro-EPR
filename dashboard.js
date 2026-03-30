document.addEventListener('DOMContentLoaded', () => {
    auth.checkAuth();
    router.initSidebar();
    dashboardModule.init();
});

const dashboardModule = {
    init() {
        this.loadStats();
        this.initFiltros();
        
        const hoje = new Date();
        this.renderGrafico(hoje.getMonth(), hoje.getFullYear());
    },

    initFiltros() {
        const selectMes = document.getElementById('filtro-mes');
        const selectAno = document.getElementById('filtro-ano');
        
        const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
        const hoje = new Date();
        
        meses.forEach((m, i) => {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = m;
            if (i === hoje.getMonth()) option.selected = true;
            selectMes.appendChild(option);
        });
        
        const anoAtual = hoje.getFullYear();
        for (let i = anoAtual - 2; i <= anoAtual + 2; i++) {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = i;
            if (i === anoAtual) option.selected = true;
            selectAno.appendChild(option);
        }
    },

    aplicarFiltro() {
        const mes = parseInt(document.getElementById("filtro-mes").value);
        const ano = parseInt(document.getElementById("filtro-ano").value);
        this.renderGrafico(mes, ano);
    },

    gerarDiasDoMes(mes, ano) {
        const dias = new Date(ano, mes + 1, 0).getDate();
        const lista = [];
        for(let i = 1; i <= dias; i++) {
            const dia = i.toString().padStart(2, '0');
            const mesFormatado = (mes + 1).toString().padStart(2, '0');
            // Usando formato YYYY-MM-DD para compatibilidade com o sistema
            lista.push(`${ano}-${mesFormatado}-${dia}`);
        }
        return lista;
    },

    filtrarPedidos(pedidos, mes, ano) {
        return pedidos.filter(p => {
            if (!p.data) return false;
            let a, m, d;
            if (p.data.includes('-')) {
                [a, m, d] = p.data.split('-');
            } else if (p.data.includes('/')) {
                [d, m, a] = p.data.split('/');
            } else {
                return false;
            }
            return parseInt(m) - 1 === mes && parseInt(a) === ano;
        });
    },

    montarDadosGrafico(pedidos, dias) {
        return dias.map(dia => {
            const total = pedidos
                .filter(p => p.data === dia || p.data === dia.split('-').reverse().join('/'))
                .reduce((acc, p) => acc + Number(p.total || 0), 0);

            const [a, m, d] = dia.split('-');
            return {
                dia: `${d}/${m}`,
                diaNumero: d,
                valor: total
            };
        });
    },

    renderGrafico(mes, ano) {
        const container = document.getElementById('vendas-chart');
        const pedidos = api.get('pedidos');

        const dias = this.gerarDiasDoMes(mes, ano);
        const pedidosFiltrados = this.filtrarPedidos(pedidos, mes, ano);
        const dados = this.montarDadosGrafico(pedidosFiltrados, dias);

        const maxValor = Math.max(...dados.map(d => d.valor), 1);

        container.innerHTML = dados.map(d => {
            const altura = (d.valor / maxValor) * 100;
            return `
                <div class="chart-bar-wrapper">
                    <div class="chart-bar"
                         style="height: ${altura}%"
                         title="R$ ${d.valor.toFixed(2)} - Dia ${d.dia}">
                    </div>
                    <div class="chart-label">${d.diaNumero}</div>
                </div>
            `;
        }).join('');
    },

    loadStats() {
        const clientes = api.get('clientes');
        const pedidos = api.get('pedidos');
        const financeiro = api.get('financeiro');
        const produtos = api.get('produtos');

        const hoje = new Date();
        const inicioDia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime();
        const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).getTime();

        let vendasHoje = 0;
        let vendasMes = 0;
        let qtdPedidosMes = 0;
        let totalPedidosMes = 0;

        financeiro.forEach(t => {
            if (t.tipo === 'entrada') {
                const dataT = new Date(t.data).getTime();
                if (dataT >= inicioDia) vendasHoje += Number(t.valor);
                if (dataT >= inicioMes) vendasMes += Number(t.valor);
            }
        });

        pedidos.forEach(p => {
            const dataP = new Date(p.data).getTime();
            if (dataP >= inicioMes) {
                qtdPedidosMes++;
                totalPedidosMes += Number(p.total || 0);
            }
        });

        const ticketMedio = qtdPedidosMes > 0 ? totalPedidosMes / qtdPedidosMes : 0;

        document.getElementById('vendasHoje').textContent = utils.formatCurrency(vendasHoje);
        document.getElementById('vendasMes').textContent = utils.formatCurrency(vendasMes);
        document.getElementById('totalClientes').textContent = clientes.length;
        document.getElementById('pedidosMes').textContent = qtdPedidosMes;
        document.getElementById('dash-produtos').textContent = produtos.length;
        document.getElementById('dash-ticket').textContent = utils.formatCurrency(ticketMedio);
    }
};
