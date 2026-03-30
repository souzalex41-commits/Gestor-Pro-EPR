const api = {
    get(key) {
        const allData = JSON.parse(localStorage.getItem(key)) || [];
        const user = JSON.parse(localStorage.getItem("usuario_logado"));
        
        if (!user || key === 'usuarios' || key === 'empresa_config') {
            return allData;
        }
        
        return allData.filter(item => item.empresa_id === user.empresa_id);
    },
    save(key, data) {
        const user = JSON.parse(localStorage.getItem("usuario_logado"));
        
        if (!user || key === 'usuarios' || key === 'empresa_config') {
            localStorage.setItem(key, JSON.stringify(data));
            return;
        }

        const allData = JSON.parse(localStorage.getItem(key)) || [];
        const otherData = allData.filter(item => item.empresa_id !== user.empresa_id);
        
        const myData = data.map(item => ({...item, empresa_id: user.empresa_id}));
        
        localStorage.setItem(key, JSON.stringify([...otherData, ...myData]));
    },
    exportToCSV(key) {
        const data = this.get(key);
        if (data.length === 0) {
            ui.toast("Nenhum dado para exportar.", "warning");
            return;
        }
        
        const headers = Object.keys(data[0]);
        const csvRows = [];
        csvRows.push(headers.join(','));
        
        for (const row of data) {
            const values = headers.map(header => {
                const escaped = ('' + row[header]).replace(/"/g, '\\"');
                return `"${escaped}"`;
            });
            csvRows.push(values.join(','));
        }
        
        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.setAttribute('hidden', '');
        a.setAttribute('href', url);
        a.setAttribute('download', `${key}.csv`);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
};

// Compatibilidade com o código solicitado
const dataManager = api;
