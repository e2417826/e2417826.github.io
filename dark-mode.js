// Dark mode toggle with persistence
document.addEventListener('DOMContentLoaded', () => {
    const btns = document.querySelectorAll('#darkToggle');
    const saved = localStorage.getItem('darkMode');
    if (saved === 'true') document.body.classList.add('dark');

    btns.forEach(btn => {
        const isOn = document.body.classList.contains('dark');
        btn.setAttribute('aria-pressed', String(isOn));
        btn.textContent = isOn ? '☀️' : '🌙';

        btn.addEventListener('click', () => {
            const enabled = document.body.classList.toggle('dark');
            localStorage.setItem('darkMode', String(enabled));
            btn.setAttribute('aria-pressed', String(enabled));
            btn.textContent = enabled ? '☀️' : '🌙';
        });
    });
});
