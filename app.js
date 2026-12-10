const API_KEY = "56da819e4bbdf1f937311aebd441f8bc"; // <-- Pega aquí tu clave de API-Football
const ZONA_HORARIA = "America/Bogota";

const contenedor = document.getElementById("matches-container");

// Enlaces específicos por ID de partido (ej. 1653979 = Atletico Nacional vs Once Caldas)
const LINKS_POR_PARTIDO = {
    1653979: [
        { nombre: "Opción 1 (Nacional)", calidad: "1080p", url: "https://www.youtube.com/watch?v=O1wG7rP6jjc" },
        { nombre: "Opción 2 (Nacional)", calidad: "720p", url: "https://www.youtube.com/watch?v=O1wG7rP6jjc" }
    ]
};

// Enlaces por liga o por defecto
const CANALES_POR_LIGA = {
    "UEFA Champions League": [
        { nombre: "Opción 1", calidad: "1080p", url: "https://TU-LINK-CHAMPIONS-1.com" },
        { nombre: "Opción 2", calidad: "720p", url: "https://TU-LINK-CHAMPIONS-2.com" }
    ],
    "Liga BetPlay": [
        { nombre: "Win Sports+ (Opción 1)", calidad: "1080p", url: "https://TU-LINK-BETPLAY-1.com" }
    ]
};

const CANALES_POR_DEFECTO = [
    { nombre: "Señal Principal", calidad: "720p", url: "https://TU-LINK-GENERAL-1.com" },
    { nombre: "Señal Alterna", calidad: "480p", url: "https://TU-LINK-GENERAL-2.com" }
];

function obtenerCanales(item) {
    const idPartido = item.fixture?.id;
    if (idPartido && LINKS_POR_PARTIDO[idPartido]) {
        return LINKS_POR_PARTIDO[idPartido];
    }

    const liga = item.league?.name || "";
    return CANALES_POR_LIGA[liga] || CANALES_POR_DEFECTO;
}

function obtenerFechaHoy() {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

async function cargarPartidos() {
    const fecha = obtenerFechaHoy();
    const cacheKey = `partidos_v2_${fecha}`;
    const cacheGuardado = localStorage.getItem(cacheKey);

    if (cacheGuardado) {
        const { timestamp, partidos } = JSON.parse(cacheGuardado);
        const treintaMinutos = 30 * 60 * 1000;
        if (Date.now() - timestamp < treintaMinutos) {
            renderizarPartidos(partidos);
            return;
        }
    }

    contenedor.innerHTML = `<div style="padding: 24px; text-align: center; color: #64748B;">Cargando partidos del día...</div>`;

    try {
        const respuesta = await fetch(`https://v3.football.api-sports.io/fixtures?date=${fecha}&timezone=${ZONA_HORARIA}`, {
            method: "GET",
            headers: {
                "x-apisports-key": API_KEY
            }
        });

        const datos = await respuesta.json();

        if (datos.errors && Object.keys(datos.errors).length > 0) {
            contenedor.innerHTML = `<div style="padding: 24px; text-align: center; color: #DC2626;">Error de API: revisa tu API Key o el límite diario.</div>`;
            return;
        }

        // Priorizar Colombia y ligas/torneos principales arriba de la lista
        const prioridadLigas = [239, 240, 241, 2, 3, 13, 11, 39, 140, 135, 78, 61, 71, 128, 262];

        const partidosOrdenados = [...datos.response].sort((a, b) => {
            const esColA = a.league?.country === "Colombia" ? 0 : 1;
            const esColB = b.league?.country === "Colombia" ? 0 : 1;
            if (esColA !== esColB) return esColA - esColB;

            const prioA = prioridadLigas.indexOf(a.league?.id);
            const prioB = prioridadLigas.indexOf(b.league?.id);
            const valA = prioA === -1 ? 999 : prioA;
            const valB = prioB === -1 ? 999 : prioB;
            return valA - valB;
        });

        const lista = partidosOrdenados.slice(0, 30);

        localStorage.setItem(cacheKey, JSON.stringify({
            timestamp: Date.now(),
            partidos: lista
        }));

        renderizarPartidos(lista);

    } catch (error) {
        console.error("Error al llamar a fetch():", error);
        contenedor.innerHTML = `<div style="padding: 24px; text-align: center; color: #DC2626;">No se pudo conectar con la API.</div>`;
    }
}

function renderizarPartidos(listaPartidos) {
    contenedor.innerHTML = "";

    if (!listaPartidos || listaPartidos.length === 0) {
        contenedor.innerHTML = `<div style="padding: 24px; text-align: center; color: #64748B;">No hay partidos registrados para esta fecha.</div>`;
        return;
    }

    listaPartidos.forEach((item, index) => {
        const fechaPartido = new Date(item.fixture.date);
        const hora = fechaPartido.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

        const liga = item.league.name;
        const local = item.teams.home.name;
        const escudoLocal = item.teams.home.logo;
        const visitante = item.teams.away.name;
        const escudoVisitante = item.teams.away.logo;

        const canales = obtenerCanales(item);
        const botonesCanales = canales.map(c => `
            <a href="${c.url}" target="_blank" rel="noopener noreferrer" class="channel-link">
                ▶ ${c.nombre} <span class="quality-tag">${c.calidad}</span>
            </a>
        `).join("");

        contenedor.innerHTML += `
            <div class="match-item">
                <div class="match-row">
                    <div class="time-box">
                        ${hora}
                        <span>Hora Local</span>
                    </div>

                    <div class="match-info">
                        <div class="league-name">${liga}</div>
                        <div class="teams">
                            <div class="team">
                                <img src="${escudoLocal}" alt="${local}" loading="lazy">
                                <span>${local}</span>
                            </div>
                            <span class="vs-badge">VS</span>
                            <div class="team">
                                <img src="${escudoVisitante}" alt="${visitante}" loading="lazy">
                                <span>${visitante}</span>
                            </div>
                        </div>
                    </div>

                    <div class="actions">
                        <button class="btn-channels" onclick="toggleCanales(${index})">Canales ▼</button>
                        <a href="${canales[0].url}" target="_blank" rel="noopener noreferrer" class="btn-watch">Ver en Vivo</a>
                    </div>
                </div>

                <div class="channels-panel" id="panel-${index}">
                    <div class="channels-title">CANALES Y ENLACES DISPONIBLES:</div>
                    <div class="channel-tags">
                        ${botonesCanales}
                    </div>
                </div>
            </div>
        `;
    });
}

function toggleCanales(id) {
    const panel = document.getElementById(`panel-${id}`);
    panel.classList.toggle("open");
}

cargarPartidos();
