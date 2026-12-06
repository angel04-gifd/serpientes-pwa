// Formulario de contacto -> API (js/config.js) -> base de datos
// Los datos se envían a API_URL/contacto, que los guarda en la tabla serpientes_contacto.

(function () {
    const form = document.getElementById('contact-form');
    if (!form) { return; }

    const boton = document.getElementById('cf-enviar');
    const estado = document.getElementById('cf-estado');

    function mostrar(texto, tipo) {
        estado.textContent = texto;
        estado.className = tipo;
    }

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        const nombre = form.nombre.value.trim();
        const email = form.email.value.trim();
        const telefono = form.telefono.value.trim();
        const asunto = form.asunto.value.trim();
        const mensaje = form.mensaje.value.trim();

        // Validación básica en el navegador
        if (nombre.length < 2) { return mostrar('Escribe tu nombre.', 'error'); }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { return mostrar('Escribe un correo válido.', 'error'); }
        if (telefono && !/^[0-9+()\-\s]{7,20}$/.test(telefono)) { return mostrar('Escribe un teléfono válido (solo números) o déjalo vacío.', 'error'); }
        if (asunto.length < 3) { return mostrar('Escribe un asunto.', 'error'); }
        if (mensaje.length < 5) { return mostrar('Escribe tu mensaje.', 'error'); }

        boton.disabled = true;
        mostrar('Enviando...', 'info');

        try {
            const respuesta = await fetch(API_URL + '/contacto', {
                method: 'POST',
                body: new FormData(form)
            });
            const datos = await respuesta.json();

            if (datos.ok) {
                mostrar(datos.mensaje, 'ok');
                form.reset();
            } else {
                mostrar(datos.mensaje, 'error');
            }
        } catch (err) {
            console.error('Error al enviar el mensaje:', err);
            mostrar('No se pudo enviar el mensaje. Revisa tu conexión a internet.', 'error');
        }

        boton.disabled = false;
    });
})();
