document.addEventListener("DOMContentLoaded", () => {
  // Referencias al DOM: Filtros y catálogo
  const buscadorInput = document.getElementById("buscador-cubiculos");
  const filtroCapacidadSelect = document.getElementById("filtro-capacidad");
  const btnLimpiarFiltro = document.getElementById("btn-limpiar-filtro");
  const btnResetVacio = document.getElementById("btn-reset-vacio");
  const estadoResultados = document.getElementById("estado-resultados");
  const gridCubiculos = document.getElementById("grid-cubiculos");
  const mensajeSinResultados = document.getElementById("mensaje-sin-resultados");
  const tarjetasCubiculos = Array.from(document.querySelectorAll(".cubicle-card"));
  const botonesSeleccionar = Array.from(document.querySelectorAll(".btn-select-cubicle"));

  // Referencias al DOM: Formulario y confirmación
  const formReserva = document.getElementById("form-reserva");
  const inputCodigo = document.getElementById("codigo-estudiante");
  const inputCorreo = document.getElementById("correo-institucional");
  const selectCubiculo = document.getElementById("cubiculo-seleccionado");
  const selectHorario = document.getElementById("horario-reserva");

  const errorCodigo = document.getElementById("error-codigo");
  const errorCorreo = document.getElementById("error-correo");
  const errorCubiculo = document.getElementById("error-cubiculo");
  const errorHorario = document.getElementById("error-horario");

  const cajaConfirmacion = document.getElementById("caja-confirmacion");
  const resumenReserva = document.getElementById("resumen-reserva");
  const btnCancelarReserva = document.getElementById("btn-cancelar-reserva");

  // Referencias al DOM: Modal Normas de uso
  const enlaceNormas = document.getElementById("enlace-normas");
  const modalNormas = document.getElementById("modal-normas");
  const btnCerrarNormas = document.getElementById("btn-cerrar-normas");
  const btnEntendidoNormas = document.getElementById("btn-entendido-normas");

  // Estado de reserva activa en la sesión
  let reservaActiva = null;

  // Normaliza texto (sin tildes y en minúsculas) para búsquedas tolerantes
  function normalizarTexto(texto) {
    return texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .trim();
  }

  // 1. Filtrado en tiempo real por texto y capacidad
  function filtrarCubiculos() {
    const termino = normalizarTexto(buscadorInput.value);
    const capacidadElegida = filtroCapacidadSelect.value;
    let visibles = 0;

    tarjetasCubiculos.forEach((tarjeta) => {
      const capacidadTarjeta = tarjeta.dataset.capacidad;
      const textoTarjeta = normalizarTexto(tarjeta.textContent);

      const coincideTexto = termino === "" || textoTarjeta.includes(termino);
      const coincideCapacidad =
        capacidadElegida === "Todos" || capacidadTarjeta === capacidadElegida;

      if (coincideTexto && coincideCapacidad) {
        tarjeta.hidden = false;
        visibles += 1;
      } else {
        tarjeta.hidden = true;
      }
    });

    estadoResultados.textContent = `Mostrando ${visibles} de ${tarjetasCubiculos.length} cubículos`;

    if (visibles === 0) {
      gridCubiculos.hidden = true;
      mensajeSinResultados.hidden = false;
    } else {
      gridCubiculos.hidden = false;
      mensajeSinResultados.hidden = true;
    }
  }

  // Restablecer filtros (Heurística: Control y libertad del usuario)
  function limpiarFiltros() {
    buscadorInput.value = "";
    filtroCapacidadSelect.value = "Todos";
    filtrarCubiculos();
    buscadorInput.focus();
  }

  // Resaltar visualmente la tarjeta que coincide con el cubículo seleccionado
  function sincronizarTarjetaSeleccionada(idCubiculo) {
    tarjetasCubiculos.forEach((tarjeta) => {
      const esSeleccionada =
        tarjeta.dataset.id === idCubiculo && tarjeta.dataset.estado === "disponible";
      tarjeta.classList.toggle("is-selected", esSeleccionada);

      const boton = tarjeta.querySelector(".btn-select-cubicle");
      if (boton && !boton.disabled) {
        boton.setAttribute("aria-pressed", esSeleccionada ? "true" : "false");
        boton.textContent = esSeleccionada ? "✓ Cubículo seleccionado" : "Seleccionar cubículo";
      }
    });
  }

  // Seleccionar cubículo desde tarjeta disponible
  botonesSeleccionar.forEach((boton) => {
    boton.addEventListener("click", () => {
      const idCubiculo = boton.dataset.cubicleId;
      const tarjeta = boton.closest(".cubicle-card");

      if (!tarjeta || tarjeta.dataset.estado !== "disponible") {
        return;
      }

      selectCubiculo.value = idCubiculo;
      limpiarErrorCampo(selectCubiculo, errorCubiculo);
      sincronizarTarjetaSeleccionada(idCubiculo);

      // Desplazar suavemente al formulario y enfocar el primer campo vacío
      document.getElementById("nueva-reserva").scrollIntoView({ behavior: "smooth" });
      if (!inputCodigo.value.trim()) {
        inputCodigo.focus({ preventScroll: true });
      } else if (!inputCorreo.value.trim()) {
        inputCorreo.focus({ preventScroll: true });
      } else {
        selectHorario.focus({ preventScroll: true });
      }
    });
  });

  // Sincronizar también si el usuario cambia el <select> del formulario manualmente
  selectCubiculo.addEventListener("change", () => {
    sincronizarTarjetaSeleccionada(selectCubiculo.value);
    if (selectCubiculo.value) {
      limpiarErrorCampo(selectCubiculo, errorCubiculo);
    }
  });

  // 2. Utilidades de validación y recuperación de errores (Heurística de Nielsen)
  function mostrarErrorCampo(campo, contenedorError, mensaje) {
    campo.classList.add("is-invalid");
    campo.setAttribute("aria-invalid", "true");
    contenedorError.textContent = mensaje;
  }

  function limpiarErrorCampo(campo, contenedorError) {
    campo.classList.remove("is-invalid");
    campo.removeAttribute("aria-invalid");
    contenedorError.textContent = "";
  }

  function esCorreoInstitucionalValido(correo) {
    // Valida estructura de correo electrónico institucional universitario
    const patronCorreo = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return patronCorreo.test(correo.trim());
  }

  function validarFormulario() {
    let primerCampoInvalido = null;

    const codigo = inputCodigo.value.trim();
    const correo = inputCorreo.value.trim();
    const cubiculo = selectCubiculo.value;
    const horario = selectHorario.value;

    // Validar código de estudiante
    if (!codigo) {
      mostrarErrorCampo(
        inputCodigo,
        errorCodigo,
        "Ingresa tu código de estudiante para continuar."
      );
      primerCampoInvalido = primerCampoInvalido || inputCodigo;
    } else if (codigo.length < 5) {
      mostrarErrorCampo(
        inputCodigo,
        errorCodigo,
        "El código de estudiante debe tener al menos 5 caracteres (ej. U202415890)."
      );
      primerCampoInvalido = primerCampoInvalido || inputCodigo;
    } else {
      limpiarErrorCampo(inputCodigo, errorCodigo);
    }

    // Validar correo institucional
    if (!correo) {
      mostrarErrorCampo(
        inputCorreo,
        errorCorreo,
        "Ingresa tu correo institucional universitario."
      );
      primerCampoInvalido = primerCampoInvalido || inputCorreo;
    } else if (!esCorreoInstitucionalValido(correo)) {
      mostrarErrorCampo(
        inputCorreo,
        errorCorreo,
        "Ingresa un correo válido (ejemplo: u202415890@universidad.edu.pe)."
      );
      primerCampoInvalido = primerCampoInvalido || inputCorreo;
    } else {
      limpiarErrorCampo(inputCorreo, errorCorreo);
    }

    // Validar cubículo seleccionado
    if (!cubiculo) {
      mostrarErrorCampo(
        selectCubiculo,
        errorCubiculo,
        "Selecciona un cubículo disponible de la lista o desde las tarjetas."
      );
      primerCampoInvalido = primerCampoInvalido || selectCubiculo;
    } else {
      limpiarErrorCampo(selectCubiculo, errorCubiculo);
    }

    // Validar horario
    if (!horario) {
      mostrarErrorCampo(
        selectHorario,
        errorHorario,
        "Selecciona un bloque horario para tu reserva."
      );
      primerCampoInvalido = primerCampoInvalido || selectHorario;
    } else {
      limpiarErrorCampo(selectHorario, errorHorario);
    }

    if (primerCampoInvalido) {
      primerCampoInvalido.focus();
      return false;
    }

    return true;
  }

  // Limpiar errores mientras el usuario corrige cada campo
  inputCodigo.addEventListener("input", () => {
    if (inputCodigo.value.trim().length >= 5) {
      limpiarErrorCampo(inputCodigo, errorCodigo);
    }
  });

  inputCorreo.addEventListener("input", () => {
    if (esCorreoInstitucionalValido(inputCorreo.value)) {
      limpiarErrorCampo(inputCorreo, errorCorreo);
    }
  });

  selectHorario.addEventListener("change", () => {
    if (selectHorario.value) {
      limpiarErrorCampo(selectHorario, errorHorario);
    }
  });

  // 3. Actualizar estado visual del cubículo en tiempo real (Disponible <-> Ocupado)
  function actualizarEstadoCubiculo(idCubiculo, nuevoEstado) {
    const tarjeta = tarjetasCubiculos.find((t) => t.dataset.id === idCubiculo);
    const opcionSelect = Array.from(selectCubiculo.options).find(
      (opt) => opt.value === idCubiculo
    );

    if (!tarjeta) return;

    const badge = tarjeta.querySelector(".status-badge");
    const boton = tarjeta.querySelector(".btn-select-cubicle");

    if (nuevoEstado === "ocupado") {
      tarjeta.dataset.estado = "ocupado";
      tarjeta.classList.add("is-occupied");
      tarjeta.classList.remove("is-selected");

      if (badge) {
        badge.className = "status-badge status-occupied";
        badge.setAttribute("aria-label", "Estado: Ocupado");
        badge.innerHTML = '<span aria-hidden="true">🔴</span> Ocupado';
      }

      if (boton) {
        boton.disabled = true;
        boton.setAttribute("aria-disabled", "true");
        boton.removeAttribute("aria-pressed");
        boton.textContent = "Seleccionar cubículo";
      }

      if (opcionSelect) {
        opcionSelect.disabled = true;
      }
    } else {
      tarjeta.dataset.estado = "disponible";
      tarjeta.classList.remove("is-occupied", "is-selected");

      if (badge) {
        badge.className = "status-badge status-available";
        badge.setAttribute("aria-label", "Estado: Disponible");
        badge.innerHTML = '<span aria-hidden="true">🟢</span> Disponible';
      }

      if (boton) {
        boton.disabled = false;
        boton.setAttribute("aria-disabled", "false");
        boton.setAttribute("aria-pressed", "false");
        boton.textContent = "Seleccionar cubículo";
      }

      if (opcionSelect) {
        opcionSelect.disabled = false;
      }
    }
  }

  // Envío del formulario de reserva
  formReserva.addEventListener("submit", (evento) => {
    evento.preventDefault();

    if (!validarFormulario()) {
      return;
    }

    // Si existía una reserva previa activa, liberar ese cubículo primero
    if (reservaActiva && reservaActiva.cubiculo) {
      actualizarEstadoCubiculo(reservaActiva.cubiculo, "disponible");
    }

    const codigo = inputCodigo.value.trim().toUpperCase();
    const correo = inputCorreo.value.trim();
    const cubiculo = selectCubiculo.value;
    const horario = selectHorario.value;
    const codigoComprobante = `BR-${Math.floor(1000 + Math.random() * 9000)}`;

    reservaActiva = {
      comprobante: codigoComprobante,
      codigo,
      correo,
      cubiculo,
      horario
    };

    // Marcar el cubículo como ocupado en tiempo real
    actualizarEstadoCubiculo(cubiculo, "ocupado");

    // Construir resumen seguro en la caja verde de confirmación
    resumenReserva.innerHTML = `
      <div><dt>Código de reserva:</dt><dd>${reservaActiva.comprobante}</dd></div>
      <div><dt>Estudiante:</dt><dd>${reservaActiva.codigo}</dd></div>
      <div><dt>Correo:</dt><dd>${reservaActiva.correo}</dd></div>
      <div><dt>Cubículo:</dt><dd>Cubículo ${reservaActiva.cubiculo}</dd></div>
      <div><dt>Horario:</dt><dd>${reservaActiva.horario}</dd></div>
    `;

    formReserva.reset();
    sincronizarTarjetaSeleccionada("");
    cajaConfirmacion.hidden = false;
    cajaConfirmacion.focus();
  });

  // Cancelar reserva activa (Heurística: Control y libertad)
  btnCancelarReserva.addEventListener("click", () => {
    if (reservaActiva && reservaActiva.cubiculo) {
      actualizarEstadoCubiculo(reservaActiva.cubiculo, "disponible");
    }

    reservaActiva = null;
    cajaConfirmacion.hidden = true;
    resumenReserva.innerHTML = "";
    buscadorInput.focus();
  });

  // Eventos de filtrado
  buscadorInput.addEventListener("input", filtrarCubiculos);
  filtroCapacidadSelect.addEventListener("change", filtrarCubiculos);
  btnLimpiarFiltro.addEventListener("click", limpiarFiltros);
  btnResetVacio.addEventListener("click", limpiarFiltros);

  // Modal accesible de Normas de uso
  if (enlaceNormas && modalNormas) {
    enlaceNormas.addEventListener("click", (evento) => {
      evento.preventDefault();
      if (typeof modalNormas.showModal === "function") {
        modalNormas.showModal();
      }
    });

    const cerrarModal = () => {
      if (modalNormas.open) {
        modalNormas.close();
        enlaceNormas.focus();
      }
    };

    btnCerrarNormas.addEventListener("click", cerrarModal);
    btnEntendidoNormas.addEventListener("click", cerrarModal);

    modalNormas.addEventListener("click", (evento) => {
      if (evento.target === modalNormas) {
        cerrarModal();
      }
    });
  }
});
