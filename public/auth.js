// GOOD COMPANY — CONTROL VISUAL DE PERMISOS
(async function(){
    const mapa={
        '/':'INGRESOS_EGRESOS',
        '/index.html':'INGRESOS_EGRESOS',
        '/tareas.html':'TAREAS',
        '/produccion.html':'PRODUCCION',
        '/talleres.html':'TALLERES',
        '/pagos.html':'PAGOS',
        '/bd.html':'BD',
        '/rollos.html':'ROLLOS',
        '/ingresos_diarios.html':'INGRESOS_DIARIOS',
        '/stock-online.html':'STOCK_ONLINE',
        '/admin-usuarios.html':'SUPERADMIN'
    };

    try{
        const r=await fetch('/api/auth/me');
        if(!r.ok){
            if(location.pathname!=='/login.html'){
                location.href='/login.html?next='+encodeURIComponent(location.pathname);
            }
            return;
        }

        const data=await r.json();
        const permisos=data.usuario?.permisos||{};
        window.GC_USUARIO=data.usuario;
        const autorizado = permiso => data.usuario?.rol === 'SUPERADMIN' || (permiso !== 'SUPERADMIN' && permisos[permiso] === true);
        if(document.readyState === 'loading') await new Promise(resolve => document.addEventListener('DOMContentLoaded',resolve,{once:true}));
        const rutaBoton = el => {
            const oc=el.getAttribute('onclick')||'';
            const m=oc.match(/(?:window\.)?location\.href\s*=\s*['"]([^'"]+)['"]/);
            const destino=m ? m[1] : el.getAttribute('href');
            if(!destino) return '';
            try { const u=new URL(destino,location.href); return u.origin===location.origin ? (u.pathname==='/'?'/index.html':u.pathname) : ''; } catch { return ''; }
        };
        const aplicarPermisos = () => {
            document.querySelectorAll('a[href],button[onclick]').forEach(el=>{
                const ruta=rutaBoton(el), permiso=mapa[ruta];
                if(!permiso) return;
                if(!autorizado(permiso)) {
                    el.style.setProperty('display','none','important');
                    if(el.closest('.gc-rollos-mobile-access')) el.closest('.gc-rollos-mobile-access').style.setProperty('display','none','important');
                } else if(['gcIngresosDiarios','gcMobIngresosDiarios','gcIndexStockOnline','gcMobStockOnline'].includes(el.id)) {
                    el.style.removeProperty('display');
                }
            });
        };
        aplicarPermisos();
        const actual=location.pathname==='/'?'/index.html':location.pathname;
        const modulos=[
            ['/index.html','↕ INGRESOS / EGRESOS','#475569'],
            ['/produccion.html','🏭 PRODUCCIÓN','#7c3aed'],
            ['/tareas.html','📋 TAREAS DISPONIBLES','#0891b2'],
            ['/talleres.html','⚙ TALLERES','#2563eb'],
            ['/pagos.html','💰 PAGOS','#d97706'],
            ['/ingresos_diarios.html','INGRESOS DIARIOS','#7c3aed'],
            ['/rollos.html','🧵 ROLLOS','#0d9488'],
            ['/bd.html','📊 BD','#059669'],
            ['/stock-online.html','📦 STOCK ONLINE','#0f766e']
        ];
        // INDEX conserva su barra de escritorio y su menú móvil originales.
        if(actual!=='/index.html' && actual!=='/login.html') {
            const header=document.querySelector('header');
            const existente=document.querySelector('.gc-stock-modules');
            const destinos=new Set([...document.querySelectorAll('header a[href],header button[onclick],.gc-stock-modules a[href]')].map(rutaBoton));
            const faltantes=modulos.filter(([ruta])=>ruta!==actual && autorizado(mapa[ruta]) && !destinos.has(ruta));
            if(faltantes.length){
                const nav=existente||document.createElement('nav');
                if(!existente){
                    nav.id='gc-module-nav'; nav.setAttribute('aria-label','Módulos autorizados');
                    nav.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:8px 12px;margin:0 0 10px;';
                    if(header) header.insertAdjacentElement('afterend',nav); else document.body.prepend(nav);
                    const css=document.createElement('style'); css.textContent='@media print{#gc-module-nav{display:none!important}}'; document.head.append(css);
                }
                for(const [ruta,texto,color] of faltantes){
                    const link=document.createElement('a'); link.href=ruta; link.textContent=texto;
                    link.style.cssText='display:inline-flex;align-items:center;justify-content:center;background:'+color+';color:#fff;text-decoration:none;border-radius:8px;padding:9px 12px;font:900 12px Arial,Helvetica,sans-serif;white-space:nowrap;';
                    nav.append(link);
                }
            }
        }

        // ------------------------------------------------------------
        // CONTROL DE SESIÓN
        // Un solo control común, abajo a la izquierda.
        // Elimina controles antiguos duplicados, pero NUNCA toca el
        // botón de salida propio de BD (#btn-salir).
        // ------------------------------------------------------------
        document.querySelectorAll('body *').forEach(el=>{
            if(el.id==='btn-salir') return;

            const txt=(el.textContent||'').trim();
            const pos=getComputedStyle(el).position;

            if(
                pos==='fixed' &&
                txt.includes('SALIR') &&
                txt.includes(data.usuario?.usuario || '')
            ){
                el.remove();
            }
        });

        if(!document.getElementById('gc-session-box')){
            const caja=document.createElement('div');
            caja.id='gc-session-box';
            caja.style.cssText=
                'position:fixed;left:12px;bottom:12px;z-index:99999;'+
                'display:flex;align-items:center;gap:8px;'+
                'padding:6px 8px;border:1px solid #334155;'+
                'border-radius:9px;background:rgba(15,23,42,.97);'+
                'box-shadow:0 6px 18px rgba(0,0,0,.35);'+
                'font:800 12px Arial,Helvetica,sans-serif;color:#e2e8f0;';

            const nombre=document.createElement('span');
            nombre.textContent='👤 '+(
                data.usuario.usuario ||
                data.usuario.nombre ||
                'USUARIO'
            );

            const salir=document.createElement('button');
            salir.type='button';
            salir.textContent='🚪 SALIR';
            salir.style.cssText=
                'border:0;border-radius:7px;padding:6px 9px;'+
                'background:#991b1b;color:#fff;cursor:pointer;'+
                'font:900 11px Arial,Helvetica,sans-serif;';

            salir.addEventListener('click',async()=>{
                if(!confirm('¿Querés cerrar la sesión y cambiar de usuario?')) return;

                try{
                    await fetch('/api/auth/logout',{
                        method:'POST',
                        credentials:'same-origin'
                    });
                }catch(e){}

                location.href='/login.html';
            });

            caja.appendChild(nombre);
            caja.appendChild(salir);
            document.body.appendChild(caja);
        }

        // ------------------------------------------------------------
        // ADMINISTRAR USUARIOS — SOLO SUPERADMIN
        // ------------------------------------------------------------
        if(
            data.usuario?.rol==='SUPERADMIN' &&
            location.pathname!=='/admin-usuarios.html' &&
            !document.getElementById('gc-admin-users-box')
        ){
            const cajaAdmin=document.createElement('div');
            cajaAdmin.id='gc-admin-users-box';
            cajaAdmin.style.cssText=
                'position:fixed;right:12px;bottom:12px;z-index:99999;';

            const botonAdmin=document.createElement('button');
            botonAdmin.type='button';
            botonAdmin.textContent='⚙️ USUARIOS';
            botonAdmin.style.cssText=
                'border:0;border-radius:7px;padding:7px 10px;'+
                'background:#334155;color:#fff;cursor:pointer;'+
                'font:900 11px Arial,Helvetica,sans-serif;'+
                'box-shadow:0 6px 18px rgba(0,0,0,.35);';

            botonAdmin.onclick=()=>{
                location.href='/admin-usuarios.html';
            };

            cajaAdmin.appendChild(botonAdmin);
            document.body.appendChild(cajaAdmin);
        }


        // ------------------------------------------------------------
        // AVISO GLOBAL DE NUEVOS TALLERES PENDIENTES
        // SOLO usuarios con permiso BD reciben este aviso.
        // Al hacer clic, siempre abre PAGOS.
        // ------------------------------------------------------------
        if(permisos.BD && window.EventSource){

            // Pedimos el permiso de notificaciones al iniciar la app,
            // en lugar de esperar a que llegue el primer aviso.
            // Así el usuario con permiso BD no pierde el primer cartel.
            if('Notification' in window && Notification.permission==='default'){
                try{
                    Notification.requestPermission().catch(()=>{});
                }catch(e){}
            }

            const eventosPagos = new EventSource('/api/pagos/eventos');

            eventosPagos.addEventListener('pagos', event => {
                try{
                    const aviso = JSON.parse(event.data);
                    const nuevos = Array.isArray(aviso.nuevosTalleres)
                        ? aviso.nuevosTalleres
                        : [];

                    if(!nuevos.length || !('Notification' in window)) return;

                    const mostrar = () => {
                        const nombres = nuevos.join(', ');
                        const titulo = nuevos.length === 1
                            ? '💰 NUEVO TALLER PENDIENTE'
                            : '💰 NUEVOS TALLERES PENDIENTES';
                        const cuerpo = nuevos.length === 1
                            ? `${nombres} tiene un nuevo ingreso pendiente de pago.`
                            : `${nombres} tienen nuevos ingresos pendientes de pago.`;

                        try{
                            const notificacion = new Notification(titulo, {
                                body:cuerpo,
                                tag:'gc-nuevo-taller-pago',
                                renotify:true,
                                requireInteraction:true
                            });

                            notificacion.onclick = () => {
                                window.focus();
                                window.location.href='/pagos.html';
                                notificacion.close();
                            };
                        }catch(error){
                            console.warn('⚠️ No se pudo mostrar la notificación:',error);
                        }
                    };

                    if(Notification.permission==='granted'){
                        mostrar();
                    }else if(Notification.permission==='default'){
                        Notification.requestPermission()
                            .then(permiso=>{
                                if(permiso==='granted') mostrar();
                            })
                            .catch(()=>{});
                    }
                }catch(error){
                    console.warn('⚠️ AVISO PAGOS:',error);
                }
            });
        }

        aplicarPermisos();
    }catch(error){
        console.error('❌ AUTH UI:',error);
    }
})();
