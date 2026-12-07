// Sección "Subir un video" -> API (js/config.js) -> base de datos
// 1. Al abrir la página carga los videos guardados (GET API_URL/videos).
// 2. Al presionar "Subir" guarda el video (POST API_URL/videos),
//    lo publica debajo de los demás videos y el servidor envía la
//    notificación "Se publicó un video" a los celulares suscritos.

(function () {
    const form = document.getElementById('video-form');
    if (!form) { return; }

    const contenedor = document.querySelector('#videos .container');
    const boton = document.getElementById('vf-subir');
    const estado = document.getElementById('vf-estado');

    function mostrar(texto, tipo) {
        estado.textContent = texto;
        estado.className = tipo;
    }

    // Convierte el link que pega el usuario en algo que se pueda ver en la página.
    // Acepta YouTube (normal, youtu.be, shorts), Vimeo, Google Drive
    // y archivos de video directos (.mp4, .webm, .ogg).
    function convertirLink(link) {
        let url;
        try { url = new URL(link); } catch (e) { return null; }

        const host = url.hostname.replace(/^www\.|^m\./, '');
        let id = null;

        if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
            if (url.pathname === '/watch') {
                id = url.searchParams.get('v');
            } else {
                const partes = url.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{6,})/);
                if (partes) { id = partes[2]; }
            }
        } else if (host === 'youtu.be') {
            id = url.pathname.slice(1).split('/')[0];
        }
        if (id && /^[\w-]{6,}$/.test(id)) {
            return { tipo: 'iframe', src: 'https://www.youtube.com/embed/' + id };
        }

        if (host === 'vimeo.com' || host === 'player.vimeo.com') {
            const v = url.pathname.match(/(\d{5,})/);
            if (v) { return { tipo: 'iframe', src: 'https://player.vimeo.com/video/' + v[1] }; }
        }

        if (host === 'drive.google.com') {
            const d = url.pathname.match(/\/file\/d\/([\w-]+)/);
            if (d) { return { tipo: 'iframe', src: 'https://drive.google.com/file/d/' + d[1] + '/preview' }; }
        }

        if (/\.(mp4|webm|ogg)$/i.test(url.pathname)) {
            return { tipo: 'video', src: url.href };
        }

        return null;
    }

    // Crea la tarjeta igual que las de los videos que ya están en el HTML
    function crearTarjeta(video) {
        const vista = convertirLink(video.link);
        const tarjeta = document.createElement('div');
        tarjeta.className = 'video-item video-subido';

        if (vista && vista.tipo === 'iframe') {
            const iframe = document.createElement('iframe');
            iframe.src = vista.src;
            iframe.title = 'Video subido';
            iframe.loading = 'lazy';
            iframe.allowFullscreen = true;
            tarjeta.appendChild(iframe);
        } else if (vista && vista.tipo === 'video') {
            const reproductor = document.createElement('video');
            reproductor.src = vista.src;
            reproductor.controls = true;
            reproductor.preload = 'metadata';
            tarjeta.appendChild(reproductor);
        } else {
            const enlace = document.createElement('a');
            enlace.href = video.link;
            enlace.target = '_blank';
            enlace.rel = 'noopener';
            enlace.textContent = 'Ver video';
            tarjeta.appendChild(enlace);
        }

        const texto = document.createElement('p');
        texto.textContent = video.descripcion;   // textContent: no se puede meter HTML
        tarjeta.appendChild(texto);
        return tarjeta;
    }

    // Publica la tarjeta debajo del último video (antes del salto de fila y del formulario)
    const salto = contenedor.querySelector('.salto-fila') || form;
    function publicar(video) {
        const tarjeta = crearTarjeta(video);
        contenedor.insertBefore(tarjeta, salto);
        return tarjeta;
    }

    // ---------- 1. Cargar los videos guardados ----------
    async function cargarVideos() {
        try {
            const respuesta = await fetch(API_URL + '/videos', { cache: 'no-store' });
            const datos = await respuesta.json();
            if (datos.ok) {
                datos.videos.forEach(publicar);
            }
        } catch (err) {
            console.error('No se pudieron cargar los videos subidos:', err);
        }
    }

    // ---------- 2. Subir un video ----------
    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        const link = form.link.value.trim();
        const descripcion = form.descripcion.value.trim();

        // Validación básica en el navegador
        if (!convertirLink(link)) {
            return mostrar('Pega un link de YouTube, Vimeo, Google Drive o un archivo .mp4.', 'error');
        }
        if (descripcion.length < 3) {
            return mostrar('Escribe una descripción del video.', 'error');
        }

        boton.disabled = true;
        mostrar('Subiendo...', 'info');

        try {
            const respuesta = await fetch(API_URL + '/videos', {
                method: 'POST',
                body: new FormData(form)
            });
            const datos = await respuesta.json();

            if (datos.ok) {
                const tarjeta = publicar(datos.video);
                mostrar(datos.mensaje, 'ok');
                form.reset();
                tarjeta.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else {
                mostrar(datos.mensaje, 'error');
            }
        } catch (err) {
            console.error('Error al subir el video:', err);
            mostrar('No se pudo subir el video. Revisa tu conexión a internet.', 'error');
        }

        boton.disabled = false;
    });

    cargarVideos();
})();
