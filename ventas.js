<script>
(function() {
    let ventas_carrito = [];
    const IVA_VAL = parseFloat("{{ config.iva_actual|default:15 }}");
    $(document).ready(function() {
        if ($.fn.DataTable.isDataTable('.tabla-ventas')) {
            $('.tabla-ventas').DataTable().destroy();
        }
        const configLimpia = {
            "language": typeof leng_es !== 'undefined' ? leng_es : {},
            "dom": "ftip",
            "pageLength": 10,
            "order": [[1, "desc"]]
        };
        let tVentas = $('.tabla-ventas').DataTable(configLimpia);
        $('button[data-bs-toggle="pill"]').on('shown.bs.tab', function (e) {
            tVentas.columns.adjust().draw();
        });
    });
    // 1. DETECTOR DE PRODUCTO
    $('#ventas_buscador_producto').on('input', function() {
        const val = $(this).val();
        const opt = $('#ventas_productos_list option').filter(function() {
            return $(this).val() === val;
        });
        if (opt.length) {
            const limpiarParaJS = (valor) => {
                if (!valor) return "0.00";
                let num = parseFloat(valor.toString().replace(',', '.'));
                return isNaN(num) ? "0.00" : num.toFixed(2);
            };
            const id = opt.attr('data-id');
            const costo = limpiarParaJS(opt.attr('data-costo'));
            const util = limpiarParaJS(opt.attr('data-utilidad'));
            const precio = limpiarParaJS(opt.attr('data-precio'));
            $('#ventas_temp_id').val(id);
            $('#ventas_temp_costo').val(costo);
            $('#ventas_temp_utilidad').val(util);
            $('#ventas_temp_precio').val(precio);
           
            $('#ventas_temp_cantidad').focus().select();
        }
    });
    // 2. SINCRONIZACIÓN DE PRECIOS
    $('#ventas_temp_costo, #ventas_temp_utilidad').on('input', function() {
        const costo = parseFloat($('#ventas_temp_costo').val().replace(',', '.')) || 0;
        const util = parseFloat($('#ventas_temp_utilidad').val().replace(',', '.')) || 0;
        if (costo > 0) {
            const nuevoPrecio = costo * (1 + (util / 100));
            $('#ventas_temp_precio').val(nuevoPrecio.toFixed(2));
        }
    });
    $('#ventas_temp_precio').on('input', function() {
        const costo = parseFloat($('#ventas_temp_costo').val().replace(',', '.')) || 0;
        const precio = parseFloat($(this).val().replace(',', '.')) || 0;
        if (costo > 0 && precio > 0) {
            const nuevaUtil = ((precio / costo) - 1) * 100;
            $('#ventas_temp_utilidad').val(nuevaUtil.toFixed(1));
        }
    });
    // 3. BOTÓN AÑADIR (CORREGIDO PARA LEER DESCUENTO)
    $('#ventas_btn_añadir').on('click', function() {
        const id = $('#ventas_temp_id').val();
        const nombre = $('#ventas_buscador_producto').val();
        const precio = parseFloat($('#ventas_temp_precio').val());
        const cant = parseInt($('#ventas_temp_cantidad').val());
        const costo = parseFloat($('#ventas_temp_costo').val()) || 0;
        const desc = parseFloat($('#ventas_temp_descuento').val()) || 0;
       
        if (!id || isNaN(precio) || cant <= 0) return alert("Producto o cantidad no válidos");
        const idx = ventas_carrito.findIndex(i => String(i.id) === String(id));
        if (idx !== -1) {
            ventas_carrito[idx].cantidad += cant;
        } else {
            ventas_carrito.push({
                id: id,
                nombre: nombre,
                precio_unitario: precio,
                precio_costo: costo,
                cantidad: cant,
                descuento: desc,
                subtotal: 0
            });
        }
       
        actualizarCarrito();
       
        $('#ventas_buscador_producto').val('').focus();
        $('#ventas_temp_id').val('');
        $('#ventas_temp_costo').val('');
        $('#ventas_temp_utilidad').val('');
        $('#ventas_temp_precio').val('');
        $('#ventas_temp_descuento').val('0');
    });
    function actualizarCarrito() {
        const tbody = $('#ventas_lista_carrito');
        tbody.empty();
        let subtotalGral = 0;
        ventas_carrito.forEach((item, index) => {
            const bruto = item.precio_unitario * item.cantidad;
            item.subtotal = Math.round((bruto - (bruto * (item.descuento / 100))) * 100) / 100;
           
            subtotalGral += item.subtotal;
            tbody.append(`<tr>
                <td class="small"><b>${item.nombre}</b></td>
                <td class="text-center">
                    <button type="button" class="btn btn-xs btn-light border" onclick="ventas_cambiarCant(${index},-1)">-</button>
                    <span class="mx-1 fw-bold">${item.cantidad}</span>
                    <button type="button" class="btn btn-xs btn-light border" onclick="ventas_cambiarCant(${index},1)">+</button>
                </td>
                <td class="small">$${item.precio_unitario.toFixed(2)}</td>
                <td class="small text-danger">
                    <button type="button" class="btn btn-xs btn-outline-danger border-0" onclick="ventas_cambiarDesc(${index},-1)">-</button>
                    <span class="fw-bold">${item.descuento}%</span>
                    <button type="button" class="btn btn-xs btn-outline-danger border-0" onclick="ventas_cambiarDesc(${index},1)">+</button>
                </td>
                <td class="fw-bold text-dark">$${item.subtotal.toFixed(2)}</td>
                <td class="text-end">
                    <button onclick="ventas_eliminar(${index})" class="btn btn-sm text-danger border-0"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`);
        });
        const subtotalFinal = Math.round(subtotalGral * 100) / 100;
        const ivaFinal = Math.round((subtotalFinal * (IVA_VAL / 100)) * 100) / 100;
        const totalVenta = Math.round((subtotalFinal + ivaFinal) * 100) / 100;
        $('#ventas_subtotal_txt').text('$ ' + subtotalFinal.toFixed(2));
        $('#ventas_iva_txt').text('$ ' + ivaFinal.toFixed(2));
        $('#ventas_total_txt').text('$ ' + totalVenta.toFixed(2));
       
        window.totalActualVenta = totalVenta;
    }
    // 5. FUNCIONES GLOBALES
    window.ventas_cambiarCant = function(idx, cambio) {
        const item = ventas_carrito[idx];
        const nueva = item.cantidad + cambio;
        if (nueva < 1) return ventas_eliminar(idx);
        item.cantidad = nueva;
        actualizarCarrito();
    };
    window.ventas_cambiarDesc = function(idx, cambio) {
        const item = ventas_carrito[idx];
        let nuevoDesc = item.descuento + cambio;
        if (nuevoDesc < 0) nuevoDesc = 0;
        if (nuevoDesc > 100) nuevoDesc = 100;
        item.descuento = nuevoDesc;
        actualizarCarrito();
    };
    window.ventas_eliminar = function(idx) {
        ventas_carrito.splice(idx, 1);
        actualizarCarrito();
    };
    window.ventas_toggleCredito = function() {
        const metodo = $('#ventas_metodo_pago').val();
        if (metodo === 'CREDITO') {
            $('#ventas_div_plazo').removeClass('d-none');
            $('#ventas_div_doc').addClass('d-none');
            $('#ventas_estado_doc').val('FACTURA');
            $('#ventas_monto_input').val(0).prop('readonly', true);
        } else {
            $('#ventas_div_plazo').addClass('d-none');
            $('#ventas_div_doc').removeClass('d-none');
            $('#ventas_monto_input').val('').prop('readonly', false);
        }
    };
    window.ventas_procesar = function() {
        if (ventas_carrito.length === 0) return alert("Carrito vacío");
       
        const formElement = document.getElementById('ventas_form_final');
        const fd = new FormData(formElement);
       
        const totalConDescuento = parseFloat(window.totalActualVenta || 0).toFixed(2);
        let montoIngresado = $('#ventas_monto_input').val()?.trim() || '';
        const metodoPago = $('#ventas_metodo_pago').val();

        // ────────────────────────────────────────────────────────────────
        // CORRECCIÓN PRINCIPAL: lógica mejorada para monto_pagado
        // ────────────────────────────────────────────────────────────────
        if (metodoPago !== 'CREDITO') {
            let montoAEnviar = totalConDescuento;

            if (montoIngresado !== '') {
                const montoEscrito = parseFloat(montoIngresado.replace(',', '.'));
                if (!isNaN(montoEscrito)) {
                    // Si el usuario escribió un monto válido y es mayor o igual al total → lo usamos
                    if (montoEscrito >= parseFloat(totalConDescuento)) {
                        montoAEnviar = montoEscrito.toFixed(2);
                    }
                    // Si escribió menos → forzamos el total (asumimos pago completo)
                    // Puedes cambiar a alert si prefieres advertir al usuario
                }
            }

            fd.set('monto_pagado', montoAEnviar);
        } else {
            // Crédito: enviamos lo que venga (normalmente 0 o abono inicial)
            const montoCredito = montoIngresado !== '' 
                ? parseFloat(montoIngresado.replace(',', '.')).toFixed(2) 
                : '0.00';
            fd.set('monto_pagado', montoCredito);
        }

        // Enviamos también el total calculado para que el backend lo tenga de referencia
        fd.append('total_calculado_frontend', totalConDescuento);

        fd.append('iva_total', (parseFloat(totalConDescuento) * (IVA_VAL / (100 + IVA_VAL))).toFixed(4));
        fd.append('productos', JSON.stringify(ventas_carrito));

        // Para depuración (puedes quitar después)
        console.log('Enviando venta:');
        console.log('→ total_calculado_frontend:', totalConDescuento);
        console.log('→ monto_pagado:', fd.get('monto_pagado'));
        console.log('→ metodo_pago:', metodoPago);
        console.log('→ productos:', ventas_carrito);

        fetch('/registrar-venta-ajax/', {
            method: 'POST',
            body: fd,
            headers: {'X-CSRFToken': $('[name=csrfmiddlewaretoken]').val()}
        }).then(r => r.json()).then(d => {
            if(d.status === 'success') {
                location.reload();
            } else {
                alert(d.message || "Error desconocido al procesar la venta");
            }
        }).catch(err => {
            console.error('Error fetch:', err);
            alert("Error de conexión al procesar la venta");
        });
    };
    window.ventas_cargarEditar = function(id) {
        fetch(`/obtener-detalle-proforma/${id}/`).then(r => r.json()).then(data => {
            if(data.status === 'success') {
                ventas_carrito = data.productos.map(p => ({
                    id: p.id, nombre: p.nombre, precio_unitario: p.precio,
                    cantidad: p.cantidad, descuento: 0, subtotal: p.subtotal
                }));
                $('#ventas_cliente_select').val(data.cliente_id || "");
                $('#ventas_edit_id').val(id);
                $('#ventas_btn_cancelar').removeClass('d-none');
                actualizarCarrito();
            }
        });
    };
    window.ventas_abono = function(id, saldo) {
        const monto = prompt(`Saldo: $${saldo}. Ingrese abono:`);
        if (monto && !isNaN(monto) && parseFloat(monto) > 0) {
            const fd = new FormData(); 
            fd.append('monto', monto);
            fetch(`/registrar-abono-ajax/${id}/`, {
                method: 'POST', 
                body: fd, 
                headers: {'X-CSRFToken': $('[name=csrfmiddlewaretoken]').val()}
            }).then(r => r.json()).then(d => { 
                if(d.status === 'success') location.reload(); 
                else alert(d.message); 
            });
        }
    };
})();
$(document).ready(function() {
    let activa = localStorage.getItem('pestaña_activa');
    if (activa) {
        let tabEl = document.querySelector(`button[data-bs-target="${activa}"]`);
        if (tabEl) {
            let tab = new bootstrap.Tab(tabEl);
            tab.show();
        }
    }
    $('button[data-bs-toggle="pill"]').on('shown.bs.tab', function (e) {
        let target = $(e.target).attr("data-bs-target");
        localStorage.setItem('pestaña_activa', target);
    });
});
</script>
