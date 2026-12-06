//Service worker

if('serviceWorker' in navigator){
    console.log('Puedes usar los serviceWorker del navegador');

    // updateViaCache 'none': el navegador siempre busca el sw.js nuevo
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
                            .then(res => {
                                console.log('serviceWorker cargado correctamente', res);
                                res.update(); // revisa si hay versión nueva en cada carga
                            })
                            .catch(err => console.log('serviceWorker no se ha podido registrar', err))

    // Cuando un service worker nuevo toma el control, recarga una vez para mostrar los cambios
    let recargado = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (recargado) { return; }
        recargado = true;
        window.location.reload();
    });

}else{
    console.log('No puedes usar los serviceWorker del navegador');
}

//Scroll suavizado
$(document).ready(function(){

    $("#menu a").click(function(e){
        var destino = $($(this).attr('href'));
        if(!destino.length){ return; }
        e.preventDefault();

        $("html, body").animate({
            scrollTop: destino.offset().top
        });
    });
});