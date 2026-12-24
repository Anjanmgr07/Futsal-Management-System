document.querySelectorAll('[data-dialog]').forEach((trigger) => {
    const dialog = document.getElementById(trigger.dataset.dialog);
    if (!dialog) return;

    trigger.addEventListener('click', () => dialog.showModal());
    dialog.querySelector('.dialog-close')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });
});

document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        if (!window.confirm(form.dataset.confirm)) event.preventDefault();
    });
});

document.querySelectorAll('.booking-form[data-availability-url]').forEach((form) => {
    const start = form.querySelector('[name="starts_at"]');
    const duration = form.querySelector('[name="duration"]');
    const venueId = form.querySelector('[name="venue_id"]');
    const submit = form.querySelector('[type="submit"]');
    const status = form.nextElementSibling;
    let requestId = 0;

    const checkAvailability = async () => {
        const currentRequest = ++requestId;
        if (!start.value) {
            form.dataset.available = '';
            status.textContent = '';
            submit.disabled = false;
            return;
        }

        form.dataset.available = 'checking';
        status.textContent = 'Checking availability…';
        submit.disabled = true;
        const params = new URLSearchParams({
            venue_id: venueId.value,
            starts_at: start.value,
            duration: duration.value,
        });

        try {
            const response = await fetch(`${form.dataset.availabilityUrl}?${params}`, {
                headers: { Accept: 'application/json' },
                cache: 'no-store',
            });
            const result = await response.json();
            if (currentRequest !== requestId) return;
            if (!response.ok) throw new Error(result.message || 'Availability check failed.');
            form.dataset.available = result.available ? 'true' : 'false';
            status.textContent = result.message;
            submit.disabled = !result.available;
        } catch {
            if (currentRequest !== requestId) return;
            form.dataset.available = 'false';
            status.textContent = 'Availability could not be checked. Try again.';
            submit.disabled = true;
        }
    };

    start.addEventListener('input', checkAvailability);
    start.addEventListener('change', checkAvailability);
    duration.addEventListener('change', checkAvailability);
    form.addEventListener('submit', (event) => {
        if (form.dataset.available !== 'true') {
            event.preventDefault();
            checkAvailability();
        }
    });
    window.setInterval(() => {
        if (!document.hidden && start.value) checkAvailability();
    }, 30000);
});