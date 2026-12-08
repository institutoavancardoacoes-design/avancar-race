"use strict";

// ==========================================
// AVANÇAR MOUSE ARENA
// CONEXÃO SUPABASE
// ==========================================

const arenaSupabase = window.supabase.createClient(

    "https://mnbustwmlhvkfukkubud.supabase.co",

    "sb_publishable_EaKFf_FKw3XDL7w4nqXX7g_nIXZF3O2",

    {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        }
    }

);

// ==========================================
// ESTADO DO MULTIPLAYER
// ==========================================

const arenaOnline = {

    usuario: null,
    professor: false,
    aluno: null,

    salaId: null,
    codigo: null,
    modalidade: null,

    partidaId: null,
    jogadorPosicao: null,

    ehHost: false,

    canal: null,
    intervaloSala: null,
    intervaloPartida: null,

    conectado: false,
    pontosVitoria: 10

};

// ==========================================
// CONSULTAR AUTENTICAÇÃO
// ==========================================

async function arenaVerificarAutenticacao() {

    try {

        const {
            data: { session },
            error
        } = await arenaSupabase.auth.getSession();

        if (error) {
            throw error;
        }

        if (!session) {

            arenaOnline.usuario = null;
            arenaOnline.professor = false;
            arenaOnline.conectado = false;

            return false;

        }

        const {
            data: { user },
            error: erroUsuario
        } = await arenaSupabase.auth.getUser();

        if (erroUsuario || !user) {

            throw erroUsuario ||
                new Error("Usuário não identificado.");

        }

        arenaOnline.usuario = user;
        arenaOnline.conectado = true;

        return true;

    } catch (error) {

        arenaOnline.usuario = null;
        arenaOnline.professor = false;
        arenaOnline.conectado = false;

        console.error(
            "MOUSE ARENA — Erro de autenticação:",
            error.message
        );

        return false;

    }

}
// ==========================================
// VERIFICAR PERMISSÃO DO PROFESSOR
// ==========================================

async function arenaVerificarProfessor() {

    arenaOnline.professor = false;

    if (
        !arenaOnline.usuario ||
        arenaOnline.usuario.is_anonymous
    ) {

        return false;

    }

    try {

        const { data, error } =
            await arenaSupabase.rpc("eh_professor");

        if (error) {
            throw error;
        }

        arenaOnline.professor = data === true;

        return arenaOnline.professor;

    } catch (error) {

        console.error(
            "MOUSE ARENA — Erro de permissão:",
            error.message
        );

        return false;

    }

}

// ==========================================
// INICIALIZAR SISTEMA ONLINE
// ==========================================

async function arenaInicializarOnline() {

    const botaoProfessor =
        document.getElementById("teacherArenaButton");

    if (botaoProfessor) {

        botaoProfessor.hidden = true;
        botaoProfessor.style.display = "none";

    }

    const autenticado =
        await arenaVerificarAutenticacao();

    if (!autenticado) {

        console.log(
            "MOUSE ARENA — Treinamento offline disponível."
        );

        return;

    }

    const professor =
        await arenaVerificarProfessor();

    if (professor && botaoProfessor) {

        botaoProfessor.hidden = false;
        botaoProfessor.style.removeProperty("display");

    }

    console.log(
        "MOUSE ARENA — Sistema online conectado."
    );

    console.log(
        "MOUSE ARENA — Professor:",
        professor
    );

}

// ==========================================
// INICIAR AO CARREGAR A PÁGINA
// ==========================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        arenaInicializarOnline
    );

} else {

    arenaInicializarOnline();

}
// ==========================================
// NAVEGAÇÃO DO SISTEMA MULTIPLAYER
// ==========================================

function arenaMostrarTela(telaId) {

    const tela = document.getElementById(telaId);

    if (!tela) {

        console.error("Tela não encontrada:", telaId);

        return;

    }

    document.querySelectorAll(".screen")
        .forEach(screen => {

            screen.classList.remove("active");

        });

    tela.classList.add("active");

    window.scrollTo(0, 0);

}

// ==========================================
// ABRIR MULTIPLAYER
// ==========================================

document.getElementById("multiplayerButton")
    .addEventListener("click", () => {

        document.getElementById("joinRoomTitle")
            .textContent = "ENTRAR NA SALA";

        arenaMostrarTela("joinRoomScreen");

    });

// ==========================================
// ABRIR COMPETIÇÃO
// ==========================================

document.getElementById("competitionButton")
    .addEventListener("click", () => {

        document.getElementById("joinRoomTitle")
            .textContent = "ENTRAR NA COMPETIÇÃO";

        arenaMostrarTela("joinRoomScreen");

    });

// ==========================================
// ABRIR PAINEL DO PROFESSOR
// ==========================================

document.getElementById("teacherArenaButton")
    .addEventListener("click", async () => {

        const autenticado =
            await arenaVerificarAutenticacao();

        if (!autenticado) {
            return;
        }

        const autorizado =
            await arenaVerificarProfessor();

        if (!autorizado) {
            return;
        }

        arenaMostrarTela("teacherArenaScreen");

await arenaCarregarTurmasProfessor();

await arenaCarregarSalasProfessor();

    });

// ==========================================
// BOTÕES DE RETORNO
// ==========================================

document.getElementById("backFromJoinButton")
    .addEventListener("click", () => {

        arenaMostrarTela("mainMenu");

    });

document.getElementById("backFromTeacherButton")
    .addEventListener("click", () => {

        arenaMostrarTela("mainMenu");

    });

document.getElementById("backFromTeacherRoomButton")
    .addEventListener("click", async () => {

        arenaMostrarTela("teacherArenaScreen");

        await arenaCarregarSalasProfessor();

    });

document.getElementById("championBackButton")
    .addEventListener("click", () => {

        arenaMostrarTela("mainMenu");

    });
    // ==========================================
// CARREGAR TURMAS DO PROFESSOR
// ==========================================

async function arenaCarregarTurmasProfessor() {

    const select =
        document.getElementById("teacherArenaClass");

    const feedback =
        document.getElementById("teacherArenaFeedback");

    select.disabled = true;

    select.innerHTML =
        '<option value="">Carregando turmas...</option>';

    feedback.textContent = "";

    try {

        const { data, error } =
            await arenaSupabase.rpc("arena_listar_turmas");

        if (error) {
            throw error;
        }

        select.innerHTML =
            '<option value="">Selecione uma turma</option>';

        const turmas = Array.isArray(data) ? data : [];

        if (turmas.length === 0) {

            feedback.textContent =
                "Nenhuma turma vinculada ao professor.";

            return;

        }

        turmas.forEach(turma => {

            const option =
                document.createElement("option");

            option.value = turma.id;

            option.textContent = [

                turma.nome,
                turma.dia_semana,
                turma.horario

            ].filter(Boolean).join(" — ");

            select.appendChild(option);

        });

        feedback.textContent =
            `${turmas.length} turma(s) disponível(is).`;

    } catch (error) {

        select.innerHTML =
            '<option value="">Erro ao carregar turmas</option>';

        feedback.textContent =
            "Não foi possível carregar as turmas.";

        console.error(
            "MOUSE ARENA — Erro nas turmas:",
            error.message
        );

    } finally {

        select.disabled = false;

    }

}
// ==========================================
// CRIAR SALA MULTIPLAYER
// ==========================================

async function arenaCriarSala() {

    const botao =
        document.getElementById("createArenaRoomButton");

    const feedback =
        document.getElementById("teacherArenaFeedback");

    const turmaId =
        document.getElementById("teacherArenaClass").value;

    const modalidade =
        document.getElementById("teacherArenaMode").value;

    const limite =
        Number(document.getElementById("teacherArenaLimit").value);

    const pontos =
        Number(document.getElementById("teacherArenaPoints").value);

    // VALIDAR DADOS

    if (!turmaId) {

        feedback.textContent = "Selecione uma turma.";

        return;

    }

    if (!Number.isInteger(limite) || limite < 2 || limite > 50) {

        feedback.textContent =
            "Informe um limite entre 2 e 50 participantes.";

        return;

    }

    if (![5, 10, 15, 20].includes(pontos)) {

        feedback.textContent = "Pontuação inválida.";

        return;

    }

    botao.disabled = true;

    botao.textContent = "CRIANDO SALA...";

    feedback.textContent = "";

    try {

        const { data, error } =
            await arenaSupabase.rpc("arena_criar_sala", {

                p_turma_id: turmaId,

                p_modalidade: modalidade,

                p_limite: limite,

                p_pontos: pontos

            });

        if (error) {
            throw error;
        }

        if (!data?.sucesso || !data.sala_id || !data.codigo) {

            throw new Error(
                data?.mensagem || "Não foi possível criar a sala."
            );

        }

        // SALVAR INFORMAÇÕES DA SALA

        arenaOnline.salaId = data.sala_id;

        arenaOnline.codigo = data.codigo;

        arenaOnline.modalidade = modalidade;

        arenaOnline.pontosVitoria = pontos;

        // ATUALIZAR PAINEL

        document.getElementById("teacherRoomCode")
            .textContent = data.codigo;

        document.getElementById("teacherRoomCount")
            .textContent = `0/${limite}`;

        document.getElementById("teacherRoomMode")
            .textContent =
                modalidade === "competicao"
                    ? "COMPETIÇÃO"
                    : "MULTIPLAYER";

        document.getElementById("teacherRoomRound")
            .textContent = "01";

        document.getElementById("teacherRoomStatus")
            .textContent = "AGUARDANDO";

        document.getElementById("teacherRoomFeedback")
            .textContent = "Sala criada com sucesso!";

        // ABRIR CENTRAL DE COMANDO

        arenaMostrarTela("teacherRoomScreen");

    } catch (error) {

        feedback.textContent =
            "Erro: " + error.message;

        console.error(
            "MOUSE ARENA — Erro ao criar sala:",
            error
        );

    } finally {

        botao.disabled = false;

        botao.textContent = "+ CRIAR SALA";

    }

}

// ==========================================
// ATIVAR BOTÃO CRIAR SALA
// ==========================================

document.getElementById("createArenaRoomButton")
    .addEventListener("click", arenaCriarSala);
    // ==========================================
// COPIAR CÓDIGO DA SALA
// ==========================================

document.getElementById("copyArenaCodeButton")
    .addEventListener("click", async () => {

        const botao =
            document.getElementById("copyArenaCodeButton");

        const feedback =
            document.getElementById("teacherRoomFeedback");

        if (!arenaOnline.codigo) {

            feedback.textContent =
                "Nenhum código disponível.";

            return;

        }

        try {

            await navigator.clipboard.writeText(
                arenaOnline.codigo
            );

            botao.textContent = "✓ CÓDIGO COPIADO";

            feedback.textContent =
                "Código copiado com sucesso!";

            setTimeout(() => {

                botao.textContent = "📋 COPIAR CÓDIGO";

            }, 2000);

        } catch (error) {

            feedback.textContent =
                "Copie o código manualmente.";

        }

    });
    // ==========================================
// LISTAR SALAS DO PROFESSOR
// ==========================================

async function arenaCarregarSalasProfessor() {

    const lista =
        document.getElementById("teacherArenaRooms");

    lista.innerHTML = "<p>Carregando salas...</p>";

    try {

        const { data, error } =
            await arenaSupabase.rpc(
                "arena_listar_salas_professor"
            );

        if (error) {
            throw error;
        }

        const salas = Array.isArray(data) ? data : [];

        lista.replaceChildren();

        if (salas.length === 0) {

            lista.innerHTML =
                "<p>Nenhuma sala criada.</p>";

            return;

        }

        salas.forEach(sala => {

            const card =
                document.createElement("div");

            card.className = "arena-room-row";

            const info =
                document.createElement("div");

            const codigo =
                document.createElement("strong");

            codigo.textContent = sala.codigo;

            const turma =
                document.createElement("p");

            turma.textContent =
                "Turma: " + sala.turma_nome;

            const modalidade =
                document.createElement("p");

            modalidade.textContent =
                sala.modalidade === "competicao"
                    ? "🏆 COMPETIÇÃO"
                    : "⚔️ MULTIPLAYER";

            const participantes =
                document.createElement("p");

            participantes.textContent =
                `Participantes: ${sala.total_participantes}/${sala.limite}`;

            const status =
                document.createElement("p");

            status.textContent =
                "Situação: " +
                sala.status.replaceAll("_", " ").toUpperCase();

            const botao =
                document.createElement("button");

            botao.className = "arena-secondary-button";

            botao.type = "button";

            botao.textContent = "ABRIR SALA";

            botao.addEventListener("click", () => {

                arenaAbrirSalaProfessor(sala);

            });

            info.append(
                codigo,
                turma,
                modalidade,
                participantes,
                status
            );

            card.append(info, botao);

            lista.appendChild(card);

        });

    } catch (error) {

        lista.textContent =
            "Erro ao carregar salas: " + error.message;

        console.error(error);

    }

}

// ==========================================
// RECUPERAR SALA EXISTENTE
// ==========================================

function arenaAbrirSalaProfessor(sala) {

    arenaOnline.salaId = sala.id;

    arenaOnline.codigo = sala.codigo;

    arenaOnline.modalidade = sala.modalidade;

    arenaOnline.pontosVitoria = sala.pontos_vitoria;

    document.getElementById("teacherRoomCode")
        .textContent = sala.codigo;

    document.getElementById("teacherRoomCount")
        .textContent =
            `${sala.total_participantes}/${sala.limite}`;

    document.getElementById("teacherRoomMode")
        .textContent =
            sala.modalidade === "competicao"
                ? "COMPETIÇÃO"
                : "MULTIPLAYER";

    document.getElementById("teacherRoomRound")
        .textContent =
            String(sala.rodada_atual).padStart(2, "0");

    document.getElementById("teacherRoomStatus")
        .textContent =
            sala.status.replaceAll("_", " ").toUpperCase();

    document.getElementById("teacherRoomFeedback")
        .textContent = "Sala recuperada com sucesso!";

    document.getElementById("teacherRoomParticipants")
        .textContent = "Aguardando atualização...";

    document.getElementById("teacherRoomMatches")
        .textContent = "Aguardando atualização...";

    document.getElementById("teacherRoomRanking")
        .textContent = "Aguardando atualização...";

    arenaMostrarTela("teacherRoomScreen");

}