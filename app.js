// ===================== NAVEGACIÓN =====================
// Muestra el panel con id dado y oculta los demás.
function mostrar(id) {
  // quitar "activo" de todos los paneles
  document.querySelectorAll(".panel")
    .forEach(p => p.classList.remove("activo"));

  // añadir "activo" al panel seleccionado
  document.getElementById(id).classList.add("activo");
}


// ===================== LOTERÍA =====================
// Simula tarjetas: por cada casilla se genera U~Uniform(0,1)
// y se asigna un valor según intervalos iguales.
function ejecutarLoteria() {
    const NUM_INTENTOS = Number(document.getElementById("numIntentos").value); // cuántas tarjetas
    const NUM_FILAS = Number(document.getElementById("numFilas").value);     // filas por tarjeta
    const OPCIONES_CASILLA = document.getElementById("opciones").value.split(",").map(Number); // valores posibles

    const salida = document.getElementById("outLoteria");
    salida.innerHTML = "";

    const n = OPCIONES_CASILLA.length; // cantidad de opciones
    const division = 1 / n;            // ancho de cada intervalo en [0,1]

    // mostrar la partición del intervalo [0,1]
    let html = `<h3>📊 División del rango [0,1]</h3>
                <table>
                  <tr><th>Desde</th><th>Hasta</th><th>Valor</th></tr>`;
    for (let i = 0; i < n; i++) {
        html += `<tr><td>${(i*division).toFixed(3)}</td>
                 <td>${((i+1)*division).toFixed(3)}</td>
                 <td class="tag">${OPCIONES_CASILLA[i]}</td></tr>`;
    }
    html += `</table>`;

    // rasparCasilla: genera U y devuelve el valor de la casilla según el intervalo
    function rasparCasilla() {
        const U = Math.random(); // uniforme [0,1)
        let valor;
        for (let i = 0; i < n; i++) {
            if (U >= i*division && U < (i+1)*division) {
                valor = OPCIONES_CASILLA[i];
                break;
            }
        }
        return {U, valor};
    }

    let totalGanancia = 0; // acumulador de ganancias

    // simular cada tarjeta
    for (let t=1; t<=NUM_INTENTOS; t++) {
        let filas = []; // valores obtenidos en las filas de la tarjeta
        let tablaDetalle = `<div class="card"><h3>🎟 Tarjeta ${t}</h3>
                            <table><tr><th>Fila</th><th>U</th><th>Valor</th></tr>`;
        for (let f = 1; f <= NUM_FILAS; f++) {
            const r = rasparCasilla(); // {U, valor}
            filas.push(r.valor);
            tablaDetalle += `<tr><td>${f}</td><td>${r.U.toFixed(6)}</td><td>${r.valor}</td></tr>`;
        }
        tablaDetalle += `</table>`;

        // regla: si todas las filas son iguales, la ganancia es ese valor; si no, 0
        let ganancia = 0;
        if (filas.every(v=>v===filas[0])) ganancia = filas[0];
        totalGanancia += ganancia;

        tablaDetalle += `<p>Filas: <span class="tag">${filas.join(", ")}</span>
                         → Ganancia: <b>$${ganancia.toFixed(2)}</b></p></div>`;
        html += tablaDetalle;
    }

    const promedio = totalGanancia / NUM_INTENTOS; // ganancia promedio por tarjeta
    html += `<div class="resumen">
             <h3>✅ RESUMEN FINAL</h3>
             <p><b>Intentos:</b> ${NUM_INTENTOS}</p>
             <p><b>Filas:</b> ${NUM_FILAS}</p>
             <p><b>Opciones:</b> ${OPCIONES_CASILLA.join(", ")}</p>
             <hr>
             <p><b>Ganancia Total:</b> $${totalGanancia.toFixed(2)}</p>
             <p><b>Ganancia Promedio:</b> $${promedio.toFixed(2)}</p>
             </div>`;

    salida.innerHTML = html;
}

// eliminar la fila del botón pulsado
function eliminarFila(btn) {
  const fila = btn.closest("tr");
  fila.remove();
}

// agregar fila en la tabla de demanda (inputs: demanda, prob)
function agregarFila() {
  const tbody = document.querySelector("#tablaDemanda tbody");
  const fila = document.createElement("tr");
  fila.innerHTML = `
    <td><input type="number" value="0" style="width: 350px;"></td>
    <td><input type="number" step="0.01" value="0.00" style="width: 250px;"></td>
    <td><button onclick="eliminarFila(this)">X</button></td>
  `;
  tbody.appendChild(fila);
}

// lee la tabla de demanda y devuelve [{demanda, prob}, ...]
// lanza error si la suma de probabilidades > 1
function leerTablaDemanda() {
  const filas = document.querySelectorAll("#tablaDemanda tbody tr");
  let demandaProb = [];
  let suma = 0;
  filas.forEach(f => {
    const inputs = f.querySelectorAll("input");
    const demanda = parseInt(inputs[0].value);   // demanda (int)
    const prob = parseFloat(inputs[1].value);    // probabilidad (float)
    suma += prob;
    demandaProb.push({ demanda, prob });
  });
  if (suma > 1) throw "La suma de probabilidades no puede exceder 1";
  return demandaProb;
}

// construirIntervalos: convierte probabilidades en intervalos acumulados [min,max)
function construirIntervalos(demandaProb) {
  let acumulado = 0;
  return demandaProb.map(d => {
    const min = acumulado;
    acumulado += d.prob;
    return { demanda: d.demanda, min, max: acumulado };
  });
}

// ===================== TIENDA =====================
// Simula ingresos diarios por alquiler según la tabla de demanda.
function ejecutarTienda() {
  const diasSim = Number(document.getElementById("numDias").value); // días a simular
  const salida = document.getElementById("outTienda");

  // leer probabilidades desde la UI
  let demandaProb;
  try {
    demandaProb = leerTablaDemanda();
  } catch (e) {
    salida.innerHTML = "<p style='color:red'>" + e + "</p>";
    return;
  }

  // parámetros económicos (hardcodeados)
  const precioRenta = 3;
  const valorReventaPorCopia = 5;
  const costoCompraPorCopia = 25;

  // tabla de probabilidades con acumulado
  let acumulado = 0;
  const tablaProb = demandaProb.map(d => {
    acumulado += d.prob;
    return { demanda: d.demanda, prob: d.prob, acumulado: acumulado };
  });

  // demanda máxima para columnas dinámicas (1..maxCopia)
  const maxCopia = Math.max(...tablaProb.map(d => d.demanda));

  // construir HTML de salida (probabilidades, asignación y simulación diaria)
  let html = `<h3>Tabla de probabilidades y acumulados</h3>
              <table border="1">
                <tr><th>Demanda</th><th>Probabilidad</th><th>Acumulado</th></tr>`;
  tablaProb.forEach(t => {
    html += `<tr>
               <td>${t.demanda}</td>
               <td>${t.prob.toFixed(2)}</td>
               <td>${t.acumulado.toFixed(2)}</td>
             </tr>`;
  });
  html += `</table><br>`;

  // regla de asignación: muestra demandas y acumulados
  html += `<h3>Regla de asignación</h3>
           <table border="1">
             <tr><th>Demanda</th>`;
  tablaProb.forEach(t => html += `<td>${t.demanda}</td>`);  
  html += `</tr><tr><th>Acumulado</th>`;
  tablaProb.forEach(t => html += `<td>${t.acumulado.toFixed(2)}</td>`);  
  html += `</tr></table><br>`;

  // intervalos U -> demanda
  html += `<h3>Intervalos de números uniformes</h3>
           <table border="1">
             <tr><th>Intervalo U</th><th>Demanda diaria asociada</th></tr>`;
  let inicio = 0;
  tablaProb.forEach(t => {
    html += `<tr>
               <td>[${inicio.toFixed(2)} - ${t.acumulado.toFixed(2)}]</td>
               <td>${t.demanda}</td>
             </tr>`;
    inicio = t.acumulado;
  });
  html += `</table><br>`;

  // simulación diaria: generar U, mapear a demanda y calcular ingresos por copia
  html += `<h3>Simulación diaria</h3>
           <table border="1">
             <tr>
               <th>Día</th>
               <th>#Aleatorio Uniforme</th>
               <th>Demanda</th>`;
  for (let c = 1; c <= maxCopia; c++) html += `<th>${c} Copia${c>1?'s':''}</th>`;
  html += `</tr>`;

  let ingresosTotalesPorCopia = Array(maxCopia).fill(0); // suma de ingresos por copia
  const ingresosDiaArr = [];

  for (let dia = 1; dia <= diasSim; dia++) {
    const U = Math.random(); // U para determinar demanda del día
    let demandaDiaria;
    for (let t of tablaProb) {
      if (U <= t.acumulado) {
        demandaDiaria = t.demanda;
        break;
      }
    }

    // ingresosDia[i] = ingreso generado por la i-ésima "copia"
    const ingresosDia = Array.from({length: maxCopia}, (_, i) => 
      Math.min(demandaDiaria, i+1) * precioRenta
    );

    ingresosTotalesPorCopia = ingresosTotalesPorCopia.map((v, i) => v + ingresosDia[i]);
    ingresosDiaArr.push({dia, demanda: demandaDiaria, ingresosDia});

    html += `<tr>
               <td>${dia}</td>
               <td>${U.toFixed(6)}</td>
               <td>${demandaDiaria}</td>`;
    ingresosDia.forEach(val => html += `<td>${val.toFixed(2)}</td>`);
    html += `</tr>`;
  }

  // fila final con ingreso mensual total (suma por copia)
  html += `<tr style="font-weight:bold; background-color:#000;">
             <td colspan="3">Ingreso Mensual</td>`;
  ingresosTotalesPorCopia.forEach(v => html += `<td>${v.toFixed(2)}</td>`);
  html += `</tr></table><br>`;

  // tabla de ganancias esperadas: por cada c copias calcula costo, ingreso esperado y ganancia
  html += `<h3>Ganancias esperadas según First-Run Videos</h3>
           <table border="1">
             <tr>
               <th>Número de Copias</th>
               <th>Costo de Compra ($)</th>
               <th>Ingreso Día Esperado ($)</th>
               <th>Ingreso Mes Esperado ($)</th>
               <th>Valor de Reventa ($)</th>
               <th>Ganancia Esperada ($)</th>
             </tr>`;

  for (let c = 0; c <= maxCopia; c++) {
    const costoCompra = c * costoCompraPorCopia;
    const valorReventa = c * valorReventaPorCopia;
    const ingresoDiaEsperado = tablaProb.reduce((sum, d) => sum + Math.min(d.demanda, c) * precioRenta * d.prob, 0);
    const ingresoMesEsperado = ingresoDiaEsperado * diasSim;
    const gananciaEsperada = ingresoMesEsperado + valorReventa - costoCompra;

    html += `<tr>
               <td>${c}</td>
               <td>${costoCompra.toFixed(2)}</td>
               <td>${ingresoDiaEsperado.toFixed(2)}</td>
               <td>${ingresoMesEsperado.toFixed(2)}</td>
               <td>${valorReventa.toFixed(2)}</td>
               <td>${gananciaEsperada.toFixed(2)}</td>
             </tr>`;
  }

  html += `</table>`;
  salida.innerHTML = html;
}


// ==========================================================
// INVERSA NORMAL ESTÁNDAR (Aproximación Acklam)
// Devuelve z tal que P(Z <= z) = p para Z~N(0,1)
// ==========================================================
function inversaNormal(p) {

    if (p <= 0 || p >= 1)
        throw new Error("p debe estar entre 0 y 1"); // validar rango

    // coeficientes polinomiales de la aproximación
    const a1 = -3.969683028665376e+01;
    const a2 = 2.209460984245205e+02;
    const a3 = -2.759285104469687e+02;
    const a4 = 1.383577518672690e+02;
    const a5 = -3.066479806614716e+01;
    const a6 = 2.506628277459239;

    const b1 = -5.447609879822406e+01;
    const b2 = 1.615858368580409e+02;
    const b3 = -1.556989798598866e+02;
    const b4 = 6.680131188771972e+01;
    const b5 = -1.328068155288572e+01;

    const c1 = -7.784894002430293e-03;
    const c2 = -3.223964580411365e-01;
    const c3 = -2.400758277161838;
    const c4 = -2.549732539343734;
    const c5 = 4.374664141464968;
    const c6 = 2.938163982698783;

    const d1 = 7.784695709041462e-03;
    const d2 = 3.224671290700398e-01;
    const d3 = 2.445134137142996;
    const d4 = 3.754408661907416;

    const plow = 0.02425;
    const phigh = 1 - plow;
    let q, r;

    let z = 0;

    // tres regiones de aproximación: cola inferior, cola superior y zona central
    if (p < plow) {
        q = Math.sqrt(-2 * Math.log(p));
        z =
          (((((c1*q + c2)*q + c3)*q + c4)*q + c5)*q + c6) /
          ((((d1*q + d2)*q + d3)*q + d4)*q + 1);

    } else if (phigh < p) {
        q = Math.sqrt(-2 * Math.log(1 - p));
        z =
          -(((((c1*q + c2)*q + c3)*q + c4)*q + c5)*q + c6) /
           ((((d1*q + d2)*q + d3)*q + d4)*q + 1);

    } else {
        q = p - 0.5;
        r = q * q;
        z =
          (((((a1*r + a2)*r + a3)*r + a4)*r + a5)*r + a6) * q /
          (((((b1*r + b2)*r + b3)*r + b4)*r + b5)*r + 1);
    }

    return z;
}


// ===================== SIMULACIÓN DE PARADA DE AUTOBUSES =====================
// Simula llegadas de clientes (exponencial) y llegadas reales de buses (normal)
function ejecutarParada() {

    const lambda = Number(document.getElementById("lambda").value);        // tasa de llegada (λ)
    const intervaloBus = Number(document.getElementById("intervaloBus").value); // intervalo programado entre buses
    const mu = Number(document.getElementById("mu").value);               // media retraso bus
    const sigma = Number(document.getElementById("sigma").value);         // desviación retraso bus
    const tiempoSim = Number(document.getElementById("tiempoSim").value); // tiempo total simulación

    const salida = document.getElementById("outParada");

    let reloj = 0;               // tiempo actual de simulación
    let clientes = 0;            // clientes en espera
    let eventos = [];            // lista de eventos para mostrar
    let detalleBuses = [];       // detalles de cada bus generado

    //-------------------------
    // CLIENTES – Exponencial (tiempo entre llegadas)
    //-------------------------
    function tiempoInterLlegada() {
        const U = Math.random();                      // U uniforme
        const t = -Math.log(1 - U) / lambda;          // transformación a exponencial
        return { tiempo: t, U };
    }

    //-------------------------
    // BUSES – Normal usando INVERSA NORMAL
    //-------------------------
    function generarRetrasoBus(mu, sigma) {
        const U = Math.random();      // U para la inversa normal
        const Z = inversaNormal(U);   // Z ~ N(0,1)
        const retraso = mu + Z * sigma; // retraso real del bus

        return {
            U1: U.toFixed(6),
            Z: Z.toFixed(4),
            retraso: retraso.toFixed(4)
        };
    }

    //-------------------------
    // Inicialización: primer cliente y primer bus
    //-------------------------
    const c0 = tiempoInterLlegada();
    let proxCliente = reloj + c0.tiempo; // tiempo del próximo cliente

    let busProg = intervaloBus;          // hora programada primer bus
    let b0 = generarRetrasoBus(mu, sigma);
    let proxBus = busProg + Number(b0.retraso); // llegada real primer bus

    // evento inicial t=0
    eventos.push({
        Tiempo: "0.00",
        Evento: "-",
        Clientes: clientes,
        "Sig Cliente": proxCliente.toFixed(2),
        "Sig Autobús": proxBus.toFixed(2),
        U: c0.U.toFixed(4)
    });

    detalleBuses.push({
        numero: 1,
        horaProg: busProg.toFixed(2),
        U: b0.U1,
        Z: b0.Z,
        retraso: b0.retraso,
        horaLlegada: proxBus.toFixed(2)
    });

    //-------------------------
    // Loop principal de eventos (cliente vs autobús)
    //-------------------------
    let contadorBus = 1;

    while (reloj < tiempoSim) {

        // siguiente evento: llegada de cliente antes que bus
        if (proxCliente <= proxBus && proxCliente <= tiempoSim) {

            reloj = proxCliente;
            clientes++;

            const c = tiempoInterLlegada();
            proxCliente = reloj + c.tiempo;

            eventos.push({
                Tiempo: reloj.toFixed(2),
                Evento: "Cliente",
                Clientes: clientes,
                "Sig Cliente": proxCliente.toFixed(2),
                "Sig Autobús": proxBus.toFixed(2),
                U: c.U.toFixed(4)
            });

        // o bien: llega el bus antes que el siguiente cliente
        } else if (proxBus <= tiempoSim) {

            reloj = proxBus;
            clientes = 0; // el bus recoge a todos los clientes en espera
            contadorBus++;

            busProg += intervaloBus;               // hora programada siguiente bus
            let b = generarRetrasoBus(mu, sigma);  // retraso real siguiente bus
            proxBus = busProg + Number(b.retraso); // llegada real siguiente bus

            eventos.push({
                Tiempo: reloj.toFixed(2),
                Evento: "Autobús",
                Clientes: clientes,
                "Sig Cliente": proxCliente.toFixed(2),
                "Sig Autobús": proxBus.toFixed(2),
                U: b.U1
            });

            detalleBuses.push({
                numero: contadorBus,
                horaProg: busProg.toFixed(2),
                U: b.U1,
                Z: b.Z,
                retraso: b.retraso,
                horaLlegada: proxBus.toFixed(2)
            });

        } else break;
    }

    //-------------------------
    // Construir tabla de eventos para mostrar
    //-------------------------
    let html = `
        <h3>SIMULACIÓN DE EVENTOS</h3>
        <table border="1" style="border-collapse: collapse; text-align: center;">
        <tr>
            <th>Tiempo</th>
            <th>Evento</th>
            <th>Clientes</th>
            <th>Sig Cliente</th>
            <th>Sig Autobús</th>
            <th>U</th>
        </tr>`;

    eventos.forEach(e => {

        // resaltar filas de autobús
        let color = e.Evento === "Autobús"
            ? "style='background:#ffeb8a;color:black'"
            : "";

        html += `
            <tr ${color}>
                <td>${e.Tiempo}</td>
                <td>${e.Evento}</td>
                <td>${e.Clientes}</td>
                <td>${e["Sig Cliente"]}</td>
                <td>${e["Sig Autobús"]}</td>
                <td>${e.U}</td>
            </tr>`;
    });

    html += `</table>`;

    //-------------------------
    // Detalle matemático de llegadas de buses
    //-------------------------
    let detalleBusesHtml = `
    <h3>DESARROLLO MATEMÁTICO — LLEGADAS DE AUTOBUSES</h3>
    <table border="1" style="border-collapse: collapse; text-align:center;">
      <tr>
        <th>Bus</th>
        <th>Hora Programada</th>
        <th>U</th>
        <th>Z</th>
        <th>Retraso (μ + Z·σ)</th>
        <th>Hora Llegada</th>
      </tr>`;

    detalleBuses.forEach(bus => {
        detalleBusesHtml += `
      <tr>
        <td>${bus.numero}</td>
        <td>${bus.horaProg}</td>
        <td>${bus.U}</td>
        <td>${bus.Z}</td>
        <td>${bus.retraso}</td>
        <td>${bus.horaLlegada}</td>
      </tr>`;
    });

    detalleBusesHtml += `</table>`;

    // mostrar resultados
    salida.innerHTML = html + "<hr>" + detalleBusesHtml;
}
