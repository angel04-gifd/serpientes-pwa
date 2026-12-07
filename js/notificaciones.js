// Notificaciones push: "Se publicó un nuevo video"
// 1. El botón "Activar notificaciones" pide permiso al usuario.
// 2. Con la llave pública VAPID del servidor, el service worker crea la suscripción.
// 3. La suscripción se guarda en el servidor (POST API_URL/suscripcion).
// 4. Cuando alguien sube un video, el servidor manda la notificación a todos
//    los suscritos y sw.js la muestra (evento "push"), aunque la app esté cerrada.

(function () {
    const boton = document.getElementById('btn-notificaciones');
    const estado = document.getElementById('notif-estado');
    if (!boton) { return; }

    function mostrar(texto, tipo) {
        estado.textContent = texto;
        estado.className = tipo || '';
    }

    // La llave VAPID viene en base64 "url safe"; pushManager la necesita en bytes
    function base64ABytes(base64) {
        const relleno = '='.repeat((4 - base64.length % 4) % 4);
        const b64 = (base64 + relleno).replace(/-/g, '+').replace(/_/g, '/');
        const crudo = atob(b64);
        return Uint8Array.from([...crudo].map(c => c.charCodeAt(0)));
    }

    const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const instalada = window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
    const soporta = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

    function botonActivado() {
        boton.innerHTML = '<i class="fa-solid fa-circle-check"></i> Notificaciones activadas';
        boton.classList.add('activado');
    }

    async function revisarEstado() {
        if (!soporta) {
            boton.disabled = true;
            if (esIOS && !instalada) {
                mostrar('En iPhone: toca Compartir → "Agregar a pantalla de inicio" y abre la app desde ahí para activar las notificaciones.', 'info');
            } else {
                mostrar('Este navegador no permite notificaciones push.', 'error');
            }
            return;
        }
        if (Notification.permission === 'denied') {
            mostrar('Las notificaciones están bloqueadas. Actívalas en los permisos del sitio.', 'error');
            return;
        }
        const registro = await navigator.serviceWorker.ready;
        const sub = await registro.pushManager.getSubscription();
        if (sub && Notification.permission === 'granted') {
            botonActivado();
            guardarSuscripcion(sub);   // por si el servidor la borró, se vuelve a guardar
        }
    }

    async function guardarSuscripcion(sub) {
        const respuesta = await fetch(API_URL + '/suscripcion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(sub)
        });
        const datos = await respuesta.json();
        if (!datos.ok) { throw new Error(datos.mensaje); }
        return datos;
    }

    boton.addEventListener('click', async function () {
        boton.disabled = true;
        mostrar('Activando...', 'info');
        try {
            const permiso = await Notification.requestPermission();
            if (permiso !== 'granted') {
                mostrar('No diste permiso para las notificaciones.', 'error');
                boton.disabled = false;
                return;
            }

            const registro = await navigator.serviceWorker.ready;
            let sub = await registro.pushManager.getSubscription();
            if (!sub) {
                const clave = await fetch(API_URL + '/clave').then(r => r.json());
                sub = await registro.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: base64ABytes(clave.publicKey)
                });
            }

            await guardarSuscripcion(sub);
            botonActivado();
            mostrar('Listo. Te avisaremos cuando se publique un video nuevo.', 'ok');
        } catch (err) {
            console.error('Error al activar notificaciones:', err);
            mostrar('No se pudieron activar las notificaciones. Intenta de nuevo.', 'error');
        }
        boton.disabled = false;
    });

    revisarEstado();
})();
