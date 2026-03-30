const router = {
    navigate(path) {
        window.location.href = path;
    },
    initSidebar() {
        const currentPath = window.location.pathname.split('/').pop() || 'dashboard.html';
        const links = document.querySelectorAll('.sidebar a');
        links.forEach(link => {
            if (link.getAttribute('href') === currentPath) {
                link.classList.add('active');
            }
        });
    }
};
