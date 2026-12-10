"use strict";

// ==========================================
// AVANÇAR MOUSE ARENA
// CONEXÃO SUPABASE
// ==========================================

const arenaSupabase = supabaseClient;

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

    const linkDesempenho =
        document.getElementById("arenaDesempenhoLink");

    const linkVoltar =
        document.getElementById("arenaVoltarLink");

    if (botaoProfessor) {
        botaoProfessor.hidden = true;
        botaoProfessor.style.display = "none";
    }

    try {

        const autenticado =
            await arenaVerificarAutenticacao();

        if (
            !autenticado ||
            !arenaOnline.usuario ||
            arenaOnline.usuario.is_anonymous
        ) {
            window.location.replace("login.html");
            return;
        }

        // VERIFICAR PROFESSOR

        const professor =
            await arenaVerificarProfessor();

        if (professor) {

            if (botaoProfessor) {
                botaoProfessor.hidden = false;
                botaoProfessor.style.removeProperty("display");
            }

            if (linkVoltar) {
                linkVoltar.href = "professor.html";
                linkVoltar.textContent = "← Painel do professor";
            }

            arenaMostrarTela("teacherArenaScreen");

            document.body.style.visibility = "visible";

            await arenaCarregarTurmasProfessor();
            await arenaCarregarSalasProfessor();

            return;
        }

        // VERIFICAR CONTA DO ALUNO

        if (
            arenaOnline.usuario.app_metadata?.tipo_conta !== "aluno"
        ) {
            window.location.replace("login.html");
            return;
        }

        const { data: aluno, error } =
            await arenaSupabase
                .from("alunos")
                .select("id,nome,matricula,turma_id,ativo,status")
                .eq("usuario_id", arenaOnline.usuario.id)
                .maybeSingle();

        if (error) throw error;

        if (
            !aluno ||
            aluno.ativo !== true ||
            aluno.status !== "aprovado"
        ) {

            await arenaSupabase.auth.signOut({
                scope: "local"
            });

            window.location.replace("login.html");

            return;
        }

        // IDENTIFICAR ALUNO AUTOMATICAMENTE
// Criar ou recuperar o perfil individual do Mouse Arena

const {
    data: perfilArena,
    error: erroPerfilArena
} = await arenaSupabase.rpc(
    "mouse_arena_criar_perfil"
);

if (erroPerfilArena) {
    throw erroPerfilArena;
}

if (!perfilArena) {
    throw new Error("Perfil do Mouse Arena não encontrado.");
}

arenaOnline.perfil = perfilArena;
// Sincronizar progresso individual

arenaUniqueWins = Number(
    perfilArena.adversarios_derrotados || 0
);

// Recuperar a raquete equipada

arenaSelectedRacket =
    perfilArena.raquete_id || "green";

// Atualizar a interface

arenaApplyRacket(
    player,
    arenaSelectedRacket
);

arenaUpdateEquippedRacket();

arenaRenderRackets();

console.log(
    "MOUSE ARENA — Perfil carregado:",
    perfilArena
);
        arenaOnline.aluno = aluno;

        if (linkDesempenho) {
            linkDesempenho.hidden = false;
        }

        document.getElementById("playerOneName")
            .textContent = aluno.nome;

        // LIBERAR ACESSO AO JOGO

        document.body.style.visibility = "visible";

        console.log(
            "MOUSE ARENA — Aluno autenticado:",
            aluno.nome
        );

    } catch (error) {

        console.error(
            "MOUSE ARENA — Erro de autenticação:",
            error
        );

        window.location.replace("login.html");

    }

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
// ==========================================
// ENTRADA DO ALUNO NA SALA
// ==========================================

async function arenaEntrarSala() {

    const botao =
        document.getElementById("joinArenaRoomButton");

    const feedback =
        document.getElementById("joinRoomFeedback");

    const campo =
        document.getElementById("arenaRoomCode");

    const codigo =
        campo.value.trim().toUpperCase();

    campo.value = codigo;
    const campoCodinome =
    document.getElementById("arenaCodinome");

const codinome = campoCodinome.value
    .trim()
    .replace(/\s+/g, " ");

if (
    codinome.length < 3 ||
    codinome.length > 20 ||
    !/^[\p{L}\p{N} _-]+$/u.test(codinome)
) {
    feedback.textContent =
        "Escolha um codinome válido de 3 a 20 caracteres.";

    campoCodinome.focus();

    return;
}

    feedback.textContent = "";

    if (!codigo) {

        feedback.textContent =
            "Informe o código da sala.";

        campo.focus();

        return;
    }

    botao.disabled = true;

    botao.textContent = "CONECTANDO...";

    try {
// Restaurar a raquete autorizada para partidas online

const raqueteAutorizada =
    arenaOnline.perfil?.raquete_id || "green";

arenaSelectedRacket = raqueteAutorizada;

arenaApplyRacket(player, raqueteAutorizada);

arenaUpdateEquippedRacket();
        const autenticado =
            await arenaVerificarAutenticacao();

        if (!autenticado) {

            throw new Error(
                "Faça login como aluno para participar."
            );
        }

        const { data, error } =
            await arenaSupabase.rpc(
                "arena_entrar_sala",
{
    p_codigo: codigo,
    p_codinome: codinome
}
            );

        if (error) {
            throw error;
        }

        if (!data?.sucesso || !data.sala_id) {

            throw new Error(
                data?.mensagem ||
                "Não foi possível entrar na sala."
            );
        }

        // SALVAR DADOS DO PARTICIPANTE

        arenaOnline.salaId = data.sala_id;

        arenaOnline.codigo = data.codigo;

        arenaOnline.modalidade = data.modalidade;

        arenaOnline.pontosVitoria =
            data.pontos_vitoria;

        arenaOnline.aluno = {

    id: data.aluno_id,
    nome: data.aluno_nome,
    codinome: data.codinome,
    participanteId: data.participante_id

};

        // ATUALIZAR SALA DE ESPERA

        document.getElementById("waitingRoomCode")
            .textContent = data.codigo;

        document.getElementById("waitingRoomMode")
            .textContent =
                data.modalidade === "competicao"
                    ? "COMPETIÇÃO"
                    : "MULTIPLAYER";

        document.getElementById("waitingRoomStatus")
            .textContent =
                data.status.toUpperCase();

        document.getElementById("waitingRoomCount")
            .textContent = "Carregando...";

        document.getElementById("waitingRoomParticipants")
            .textContent = "Carregando participantes...";

        document.getElementById("waitingRoomFeedback")
            .textContent = data.mensagem;

        document.getElementById("arenaOpponentCard")
            .hidden = true;

        arenaMostrarTela("waitingRoomScreen");

    } catch (error) {

        feedback.textContent =
            error.message || "Erro ao entrar na sala.";

        console.error(
            "MOUSE ARENA — Erro ao entrar:",
            error
        );

    } finally {

        botao.disabled = false;

        botao.textContent = "ENTRAR NA ARENA";

    }

}

// ==========================================
// ATIVAR BOTÃO DE ENTRADA
// ==========================================

document.getElementById("joinArenaRoomButton")
    .addEventListener("click", arenaEntrarSala);

// ==========================================
// ENTRAR PRESSIONANDO ENTER
// ==========================================

document.getElementById("arenaRoomCode")
    .addEventListener("keydown", event => {

        if (
            event.key === "Enter" &&
            !document.getElementById("joinArenaRoomButton").disabled
        ) {

            event.preventDefault();

            arenaEntrarSala();

        }

    });
    // ==========================================
// ATUALIZAR INFORMAÇÕES DA SALA
// ==========================================

async function arenaAtualizarSala() {

    const salaId = arenaOnline.salaId;

    if (!salaId) return;

    const professor = document
        .getElementById("teacherRoomScreen")
        .classList.contains("active");

    const aluno = document
        .getElementById("waitingRoomScreen")
        .classList.contains("active");

    if (!professor && !aluno) return;

    const prefixo = professor
        ? "teacherRoom"
        : "waitingRoom";

    try {

        const { data, error } =
            await arenaSupabase.rpc(
                "arena_consultar_sala",
                {
                    p_sala_id: salaId
                }
            );

        if (error) throw error;

        if (!data?.sucesso) return;

        if (arenaOnline.salaId !== salaId) return;

        if (!document
            .getElementById(prefixo + "Screen")
            .classList.contains("active")) return;

        const participantes =
            data.participantes || [];

        document.getElementById(prefixo + "Count")
            .textContent =
                `${data.total_participantes}/${data.limite}`;

        document.getElementById(prefixo + "Status")
            .textContent =
                data.status.replaceAll("_", " ").toUpperCase();

        const lista = document.getElementById(
            prefixo + "Participants"
        );

        lista.replaceChildren();

        if (participantes.length === 0) {

            lista.textContent =
                "Aguardando participantes...";

        }

        participantes.forEach((participante, index) => {

            const linha =
                document.createElement("div");

            linha.className = "arena-room-row";

            const nome =
                document.createElement("strong");

            nome.textContent =
                `${index + 1}. ${participante.nome}`;

            const status =
                document.createElement("span");

            status.textContent =
                participante.status
                    .replaceAll("_", " ")
                    .toUpperCase();

            linha.append(nome, status);

            lista.appendChild(linha);

        });

        if (professor) {

            document.getElementById(
                "teacherStartRoomButton"
            ).disabled = !(
                data.status === "aguardando" &&
                participantes.length >= 2
            );

        }

    } catch (error) {

        console.error(
            "MOUSE ARENA — Atualização da sala:",
            error.message
        );

    }

}

// ==========================================
// MONITORAMENTO AUTOMÁTICO DA SALA
// ==========================================

let arenaAtualizandoSala = false;

arenaOnline.intervaloSala = setInterval(async () => {

    if (arenaAtualizandoSala) return;

    arenaAtualizandoSala = true;

    try {

        await arenaAtualizarSala();

    } finally {

        arenaAtualizandoSala = false;

    }

}, 2000);
// ==========================================
// COMANDOS DO PROFESSOR
// ==========================================

let arenaExecutandoComando = false;

async function arenaComandoProfessor(
    funcao,
    parametros = {}
) {

    if (!arenaOnline.salaId) return;

    if (arenaExecutandoComando) return;

    const feedback =
        document.getElementById("teacherRoomFeedback");

    const salaId = arenaOnline.salaId;

    arenaExecutandoComando = true;

    feedback.textContent = "Processando...";

    try {

        const { data, error } =
            await arenaSupabase.rpc(funcao, {

                p_sala_id: salaId,

                ...parametros

            });

        if (error) throw error;

        if (!data?.sucesso) {

            throw new Error(
                data?.mensagem ||
                "Não foi possível executar o comando."
            );

        }

        if (arenaOnline.salaId !== salaId) return;

        feedback.textContent =
            data.mensagem || "Comando executado!";

        if (data.rodada) {

            document.getElementById("teacherRoomRound")
                .textContent =
                    String(data.rodada).padStart(2, "0");

        }

        await arenaAtualizarSala();

    } catch (error) {

        feedback.textContent =
            "Erro: " + error.message;

        console.error(
            "MOUSE ARENA — Comando:",
            error
        );

    } finally {

        arenaExecutandoComando = false;

    }

}

// ==========================================
// SORTEAR ADVERSÁRIOS
// ==========================================

document.getElementById("teacherStartRoomButton")
    .addEventListener("click", () => {

        arenaComandoProfessor("arena_iniciar_sala");

    });

// ==========================================
// INICIAR PARTIDAS
// ==========================================

document.getElementById("teacherStartMatchesButton")
    .addEventListener("click", () => {

        arenaComandoProfessor("arena_iniciar_partidas");

    });

// ==========================================
// PRÓXIMA RODADA
// ==========================================

document.getElementById("teacherNextRoundButton")
    .addEventListener("click", () => {

        arenaComandoProfessor("arena_avancar_rodada");

    });

// ==========================================
// ENCERRAR SALA
// ==========================================

document.getElementById("teacherFinishRoomButton")
    .addEventListener("click", () => {

        if (!confirm("Deseja encerrar esta sala?")) {
            return;
        }

        arenaComandoProfessor(
            "arena_encerrar_sala",
            {
                p_cancelar: false
            }
        );

    });

// ==========================================
// CANCELAR SALA
// ==========================================

document.getElementById("teacherCancelRoomButton")
    .addEventListener("click", () => {

        if (!confirm("Deseja cancelar esta sala?")) {
            return;
        }

        arenaComandoProfessor(
            "arena_encerrar_sala",
            {
                p_cancelar: true
            }
        );

    });
    // ==========================================
// ATUALIZAR CONFRONTOS E RANKING
// ==========================================

async function arenaAtualizarPainelProfessor() {

    if (!arenaOnline.salaId) return;

    if (arenaExecutandoComando) return;

    const tela =
        document.getElementById("teacherRoomScreen");

    if (!tela.classList.contains("active")) return;

    const salaId = arenaOnline.salaId;

    try {

        const [consultaSala, consultaPartidas] =
            await Promise.all([

                arenaSupabase.rpc(
                    "arena_consultar_sala",
                    {
                        p_sala_id: salaId
                    }
                ),

                arenaSupabase.rpc(
                    "arena_consultar_partidas",
                    {
                        p_sala_id: salaId
                    }
                )

            ]);

        if (consultaSala.error)
            throw consultaSala.error;

        if (consultaPartidas.error)
            throw consultaPartidas.error;

        if (arenaOnline.salaId !== salaId) return;

        if (!tela.classList.contains("active")) return;

        if (arenaExecutandoComando) return;

        const sala = consultaSala.data;

        const partidas =
            consultaPartidas.data.partidas || [];

        const participantes =
            sala.participantes || [];

        const rodada = Math.max(
            1,
            ...partidas.map(p => Number(p.rodada))
        );

        const partidasRodada =
            partidas.filter(
                p => Number(p.rodada) === rodada
            );

        const aguardando =
            partidasRodada.some(
                p => p.status === "aguardando"
            );

        const emAndamento =
            partidas.some(
                p => ["em_andamento", "pausada"]
                    .includes(p.status)
            );

        const rodadaFinalizada =
            partidasRodada.length > 0 &&
            partidasRodada.every(
                p => p.status === "finalizada" &&
                     p.vencedor_id
            );

        const salaAtiva =
            sala.status === "em_andamento";

        // ATUALIZAR RODADA

        document.getElementById("teacherRoomRound")
            .textContent =
                String(rodada).padStart(2, "0");

        // LIBERAR COMANDOS

        document.getElementById("teacherStartRoomButton")
            .disabled = !(
                sala.status === "aguardando" &&
                participantes.length >= 2
            );

        document.getElementById("teacherStartMatchesButton")
            .disabled = !(
                salaAtiva &&
                aguardando &&
                !emAndamento
            );

        document.getElementById("teacherNextRoundButton")
            .disabled = !(
                salaAtiva &&
                sala.modalidade === "competicao" &&
                rodadaFinalizada
            );

        document.getElementById("teacherFinishRoomButton")
            .disabled = !(
                salaAtiva &&
                sala.modalidade === "multiplayer" &&
                partidas.length > 0 &&
                partidas.every(
                    p => p.status === "finalizada"
                )
            );

        document.getElementById("teacherCancelRoomButton")
            .disabled = ![
                "aguardando",
                "em_andamento"
            ].includes(sala.status);

        // EXIBIR CONFRONTOS

        const listaPartidas =
            document.getElementById("teacherRoomMatches");

        listaPartidas.replaceChildren();

        if (!partidasRodada.length) {

            listaPartidas.textContent =
                "Aguardando sorteio dos adversários.";

        }

        partidasRodada.forEach(partida => {

            const card =
                document.createElement("div");

            card.className = "arena-room-row";
if (partida.status === "pausada") {

    const botaoResolver =
        document.createElement("button");

    botaoResolver.type = "button";

    botaoResolver.textContent =
        "⚖️ Resolver resultado";

    botaoResolver.style.background = "#dc2626";

    botaoResolver.style.color = "#ffffff";

    botaoResolver.style.padding = "8px 12px";

    botaoResolver.style.borderRadius = "8px";

    botaoResolver.style.border = "none";

    botaoResolver.style.cursor = "pointer";

    botaoResolver.addEventListener("click", () => {

        arenaResolverResultado(partida.id);

    });

    card.appendChild(botaoResolver);

}
            const confronto =
                document.createElement("strong");

            confronto.textContent =
                `${partida.jogador_1_nome} ` +
                `${partida.pontos_jogador_1 || 0} × ` +
                `${partida.pontos_jogador_2 || 0} ` +
                `${partida.jogador_2_nome}`;

            const status =
                document.createElement("span");

            status.textContent =
                partida.status
                    .replaceAll("_", " ")
                    .toUpperCase();

            card.append(confronto, status);

            listaPartidas.appendChild(card);

        });

        // EXIBIR RANKING

        const ranking =
            document.getElementById("teacherRoomRanking");

        ranking.replaceChildren();

        const classificados =
            [...participantes].sort((a, b) =>

                b.pontos - a.pontos ||
                b.vitorias - a.vitorias

            );

        if (!classificados.length) {

            ranking.textContent =
                "Aguardando participantes.";

        }

        classificados.forEach((aluno, index) => {

            const linha =
                document.createElement("div");

            linha.className = "arena-room-row";

            const nome =
                document.createElement("strong");

            const medalha =
                ["🥇", "🥈", "🥉"][index] ||
                `${index + 1}º`;

            nome.textContent =
                `${medalha} ${aluno.nome}`;

            const desempenho =
                document.createElement("span");

            desempenho.textContent =
                `${aluno.pontos} PTS | ` +
                `${aluno.vitorias} V | ` +
                `${aluno.derrotas} D`;

            linha.append(nome, desempenho);

            ranking.appendChild(linha);

        });

    } catch (error) {

        console.error(
            "MOUSE ARENA — Painel do professor:",
            error
        );

    }

}

// ==========================================
// MONITORAR PAINEL DO PROFESSOR
// ==========================================

let arenaAtualizandoPainel = false;

setInterval(async () => {

    if (arenaAtualizandoPainel) return;

    arenaAtualizandoPainel = true;

    try {

        await arenaAtualizarPainelProfessor();

    } finally {

        arenaAtualizandoPainel = false;

    }

}, 2000);
// ==========================================
// IDENTIFICAR ADVERSÁRIO DO ALUNO
// ==========================================

async function arenaConsultarAdversario() {

    if (!arenaOnline.salaId) return;

    const tela = document.getElementById(
        "waitingRoomScreen"
    );

    if (!tela.classList.contains("active")) return;

    const salaId = arenaOnline.salaId;

    try {

        const { data, error } =
            await arenaSupabase.rpc(
                "arena_consultar_partidas",
                {
                    p_sala_id: salaId
                }
            );

        if (error) throw error;

        if (!data?.sucesso) return;

        if (arenaOnline.salaId !== salaId) return;

        if (!tela.classList.contains("active")) return;

        const partidas = data.partidas || [];

        const partida = partidas
            .filter(p =>
                ["aguardando", "em_andamento", "pausada"]
                    .includes(p.status)
            )
            .sort((a, b) => b.rodada - a.rodada)[0];

        const card = document.getElementById(
            "arenaOpponentCard"
        );

        const titulo = document.getElementById(
            "arenaWaitingTitle"
        );

        const descricao = document.getElementById(
            "arenaWaitingDescription"
        );

        if (["finalizada", "cancelada"]
            .includes(data.status_sala)) {

            card.hidden = true;

            titulo.textContent = "SALA ENCERRADA";

            descricao.textContent =
                "A sessão foi encerrada.";

            return;

        }

        if (!partida) {

            card.hidden = true;

            arenaOnline.partidaId = null;

            titulo.textContent =
                "AGUARDANDO CONFRONTO";

            descricao.textContent =
                "Aguarde as instruções do professor.";

            return;

        }

        const alunoId = data.aluno_id;

        const jogadorUm =
            partida.jogador_1_id === alunoId;

        const adversario = jogadorUm
            ? partida.jogador_2_nome
            : partida.jogador_1_nome;

        arenaOnline.partidaId = partida.id;

        arenaOnline.jogadorPosicao =
            jogadorUm ? 1 : 2;

        arenaOnline.ehHost = jogadorUm;

        arenaOnline.pontosVitoria =
            data.pontos_vitoria;

        card.hidden = false;

        document.getElementById("arenaOpponentName")
            .textContent = adversario;

        document.getElementById("arenaOpponentMessage")
            .textContent =
                `RODADA ${partida.rodada} — ` +
                `${partida.fase.toUpperCase()}`;

        if (partida.status === "aguardando") {

            titulo.textContent =
                "ADVERSÁRIO DEFINIDO!";

            descricao.textContent =
                "Aguarde o professor iniciar a partida.";

        }

        if (partida.status === "em_andamento") {
                if (partida.iniciada_em) {

        arenaProgramarInicio(
            partida.iniciada_em
        );

    }

            const segundos = Math.max(
                0,
                Math.ceil(
                    (
                        new Date(partida.iniciada_em)
                            .getTime() - Date.now()
                    ) / 1000
                )
            );

            titulo.textContent = segundos > 0
                ? `COMEÇANDO EM ${segundos}...`
                : "PARTIDA LIBERADA!";

            descricao.textContent =
                "Prepare-se para o confronto!";

        }

        if (partida.status === "pausada") {

            titulo.textContent = "PARTIDA PAUSADA";

            descricao.textContent =
                "Aguarde a retomada da partida.";

        }

    } catch (error) {

        console.error(
            "MOUSE ARENA — Adversário:",
            error
        );

    }

}

// ==========================================
// MONITORAR CONFRONTOS DO ALUNO
// ==========================================

let arenaConsultandoAdversario = false;

setInterval(async () => {

    if (arenaConsultandoAdversario) return;

    arenaConsultandoAdversario = true;

    try {

        await arenaConsultarAdversario();

    } finally {

        arenaConsultandoAdversario = false;

    }

}, 1000);
// ==========================================
// MOUSE ARENA — CONEXÃO REALTIME
// ==========================================

async function arenaConectarPartida(partidaId) {

    if (!partidaId) return false;

    try {

        const { data, error } =
            await arenaSupabase.rpc(
                "arena_identificar_jogador",
                {
                    p_partida_id: partidaId
                }
            );

        if (error) throw error;

        if (!data?.sucesso) {

            throw new Error(
                data?.mensagem ||
                "Jogador não autorizado."
            );

        }

        if (arenaOnline.canal) {

            await arenaSupabase.removeChannel(
                arenaOnline.canal
            );

        }

        arenaOnline.conectado = false;

        arenaOnline.partidaId = partidaId;
        arenaOnline.jogadorPosicao = data.posicao;
        arenaOnline.ehHost = data.eh_host;

        arenaMultiplayer.partidaId = partidaId;
        arenaMultiplayer.posicao = data.posicao;
        arenaMultiplayer.host = data.eh_host;
        arenaMultiplayer.conectado = false;

        const canal = arenaSupabase.channel(
            data.canal,
            {
                config: {

                    private: true,

                    broadcast: {
                        self: false,
                        ack: false
                    },

                    presence: {
                        key: String(data.aluno_id)
                    }

                }
            }
        );

        arenaOnline.canal = canal;
        arenaMultiplayer.canal = canal;
        // RECEBER MOVIMENTOS DO ADVERSÁRIO

        canal.on(
            "broadcast",
            {
                event: "movimento"
            },
            ({ payload }) => {

                if (arenaOnline.canal !== canal) return;

                if (!payload) return;

                if (
                    payload.partidaId !== partidaId ||
                    payload.posicao !== (data.posicao === 1 ? 2 : 1)
                ) return;

                const { x, y, z } = payload;

                if (![x, y, z].every(Number.isFinite)) return;

                arenaMultiplayer.adversario.x =
                    clamp(-x, -3.2, 3.2);

                arenaMultiplayer.adversario.y =
                    clamp(y, 2.25, 4);

                arenaMultiplayer.adversario.z =
                    clamp(-z, -5.2, -2.8);

            }
        );
                // RECEBER ESTADO DA PARTIDA

        canal.on(
            "broadcast",
            {
                event: "estado_partida"
            },
            ({ payload }) => {

                if (arenaOnline.canal !== canal) return;

                if (!arenaMultiplayer.ativo) return;

                if (arenaMultiplayer.host) return;

                if (!payload) return;

                if (payload.partidaId !== partidaId) return;

                const { bola, velocidade, placar } = payload;

                if (!bola || !velocidade || !placar) return;

                if (![

                    bola.x,
                    bola.y,
                    bola.z,
                    velocidade.x,
                    velocidade.y,
                    velocidade.z,
                    placar.jogador1,
                    placar.jogador2

                ].every(Number.isFinite)) return;

                // SINCRONIZAR BOLA

                arenaBolaAlvo.set(
    -bola.x,
    bola.y,
    -bola.z
);

if (!arenaBolaAlvoAtiva) {
    ball.position.copy(arenaBolaAlvo);
    arenaBolaAlvoAtiva = true;
}

                // SINCRONIZAR VELOCIDADE

                velocity.set(
                    -velocidade.x,
                    velocidade.y,
                    -velocidade.z
                );

                // SINCRONIZAR PLACAR

                playerScore = placar.jogador2;

                computerScore = placar.jogador1;

                document.getElementById("playerOneScore")
                    .textContent = playerScore;

                document.getElementById("playerTwoScore")
                    .textContent = computerScore;

                // SINCRONIZAR ESTATÍSTICAS

                hits = Number(payload.rebatidas) || 0;

                elapsedTime = Number(payload.tempo) || 0;

                // SINCRONIZAR EFEITOS

                fireActive = payload.fogo === true;
                // SINCRONIZAR ENERGIA E ATAQUE

powerEnergy = clamp(
    Number(payload.energiaJogador2) || 0,
    0,
    POWER_MAX
);

enemyEnergy = clamp(
    Number(payload.energiaJogador1) || 0,
    0,
    POWER_MAX
);

fireArmed = payload.ataqueJogador2 === true;

enemyFireArmed = payload.ataqueJogador1 === true;
// SINCRONIZAR ESCUDOS DE DEFESA

defenseActive =
    payload.defesaJogador2 === true;

enemyDefenseActive =
    payload.defesaJogador1 === true;

defenseUntil =
    performance.now() +
    Math.max(0, Number(payload.tempoDefesa2) || 0);

enemyDefenseUntil =
    performance.now() +
    Math.max(0, Number(payload.tempoDefesa1) || 0);

updatePowerEffects();

updatePowerBar();

                lastHitter =
                    payload.ultimoRebatedor === "player"
                        ? "computer"
                        : "player";

                // SINCRONIZAR SITUAÇÃO

                paused = payload.pausada === true;

                // FINALIZAR PARTIDA DO SEGUNDO JOGADOR

if (payload.finalizada === true && !finished) {

    finishMatch();

    startButton.disabled = true;

    startButton.textContent =
        "AGUARDANDO RESULTADO";

    overlayMessage.textContent =
        `Placar final: ${playerScore} x ${computerScore}`;

}

                updateStadiumScoreboard();

            }
        );
        // RECEBER PODERES DO ADVERSÁRIO

canal.on(
    "broadcast",
    {
        event: "poder"
    },
    ({ payload }) => {

        if (arenaOnline.canal !== canal) return;

        if (!arenaMultiplayer.ativo) return;

        if (!arenaMultiplayer.host) return;

        if (!running || paused || finished) return;

        if (!payload) return;

        if (payload.partidaId !== partidaId) return;

        if (payload.posicao !== 2) return;

        // ATAQUE DE FOGO

        if (payload.tipo === "ataque") {

            if (enemyEnergy < POWER_MAX) return;

            if (enemyFireArmed) return;

            enemyEnergy = 0;

            enemyFireArmed = true;

            console.log(
                "MOUSE ARENA — Ataque adversário preparado."
            );

        }
// DEFESA ESPECIAL DO ADVERSÁRIO

if (payload.tipo === "defesa") {

    if (!fireActive) return;

    if (lastHitter !== "player") return;

    if (enemyDefenseActive) return;

    enemyDefenseActive = true;

    enemyDefenseUntil =
        performance.now() + DEFENSE_DURATION;

    console.log(
        "MOUSE ARENA — Defesa adversária ativada."
    );

}
    }
);
        canal.subscribe(status => {

            if (arenaOnline.canal !== canal) return;

            console.log(
                "MOUSE ARENA — REALTIME:",
                status
            );

            const conectado =
                status === "SUBSCRIBED";

            arenaOnline.conectado = conectado;
            arenaMultiplayer.conectado = conectado;

        });

        return true;

    } catch (error) {

        console.error(
            "MOUSE ARENA — Conexão:",
            error
        );

        return false;

    }

}
// ==========================================
// TRANSMITIR MOVIMENTOS DA RAQUETE
// ==========================================

function arenaEnviarMovimento() {

    if (!arenaMultiplayer.ativo) return;

    if (!arenaMultiplayer.conectado) return;

    if (!arenaMultiplayer.canal) return;

    if (!arenaMultiplayer.partidaId) return;

    if (!running || paused || finished) return;

    const agora = performance.now();

    if (agora - arenaMultiplayer.ultimoEnvio < 50) {
        return;
    }

    arenaMultiplayer.ultimoEnvio = agora;

    arenaMultiplayer.canal.send({

        type: "broadcast",

        event: "movimento",

        payload: {

            partidaId: arenaMultiplayer.partidaId,

            posicao: arenaMultiplayer.posicao,

            x: player.position.x,

            y: player.position.y,

            z: player.position.z

        }

    }).catch(error => {

        console.error(
            "MOUSE ARENA — Movimento:",
            error
        );

    });

}

// ==========================================
// TRANSMISSÃO CONTÍNUA
// ==========================================

setInterval(arenaEnviarMovimento, 66);
// ==========================================
// SINCRONIZAR BOLA E PLACAR
// ==========================================

let arenaUltimoEnvioEstado = 0;

function arenaEnviarEstado() {

    if (!arenaMultiplayer.ativo) return;

    if (!arenaMultiplayer.host) return;

    if (!arenaMultiplayer.conectado) return;

    if (!arenaMultiplayer.canal) return;

    if (!arenaMultiplayer.partidaId) return;

    if (!running && !finished) return;

    const agora = performance.now();

    if (agora - arenaUltimoEnvioEstado < 50) return;

    arenaUltimoEnvioEstado = agora;

    arenaMultiplayer.canal.send({

        type: "broadcast",

        event: "estado_partida",

        payload: {

            partidaId: arenaMultiplayer.partidaId,

            bola: {

                x: ball.position.x,
                y: ball.position.y,
                z: ball.position.z

            },

            velocidade: {

                x: velocity.x,
                y: velocity.y,
                z: velocity.z

            },

            placar: {

                jogador1: playerScore,
                jogador2: computerScore

            },

            rebatidas: hits,

            tempo: elapsedTime,

            fogo: fireActive,
            energiaJogador1: powerEnergy,

energiaJogador2: enemyEnergy,

ataqueJogador1: fireArmed,

ataqueJogador2: enemyFireArmed,
defesaJogador1: defenseActive,

defesaJogador2: enemyDefenseActive,

tempoDefesa1: Math.max(
    0,
    defenseUntil - performance.now()
),

tempoDefesa2: Math.max(
    0,
    enemyDefenseUntil - performance.now()
),

            ultimoRebatedor: lastHitter,

            pausada: paused,

            finalizada: finished

        }

    }).catch(error => {

        console.error(
            "MOUSE ARENA — Estado:",
            error
        );

    });

}

// ==========================================
// TRANSMISSÃO DO ESTADO DA PARTIDA
// ==========================================

setInterval(arenaEnviarEstado, 66);
// ==========================================
// CONEXÃO AUTOMÁTICA DOS JOGADORES
// ==========================================

let arenaConectandoPartida = false;

async function arenaConexaoAutomatica() {

    if (arenaConectandoPartida) return;

    if (!arenaOnline.salaId) return;

    if (!arenaOnline.partidaId) return;

    const tela = document.getElementById(
        "waitingRoomScreen"
    );

    if (!tela.classList.contains("active")) return;

    if (
        arenaMultiplayer.partidaId ===
        arenaOnline.partidaId &&
        arenaMultiplayer.conectado
    ) return;

    if (
    arenaMultiplayer.partidaId ===
    arenaOnline.partidaId &&
    arenaMultiplayer.canal
) {

    const estado = arenaMultiplayer.canal.state;

    if (
        estado === "joining" ||
        estado === "joined"
    ) return;

}

    arenaConectandoPartida = true;

    try {

        const sucesso = await arenaConectarPartida(
            arenaOnline.partidaId
        );

        if (!sucesso) return;

        console.log(
            "MOUSE ARENA — Canal preparado."
        );

    } catch (error) {

        console.error(
            "MOUSE ARENA — Conexão automática:",
            error
        );

    } finally {

        arenaConectandoPartida = false;

    }

}

// ==========================================
// MONITORAR CONEXÃO AUTOMÁTICA
// ==========================================

setInterval(arenaConexaoAutomatica, 1500);
// ==========================================
// PREPARAR PARTIDA MULTIPLAYER
// ==========================================

function arenaPrepararPartidaOnline() {

    if (!arenaMultiplayer.conectado) return false;

    if (!arenaOnline.partidaId) return false;

    if (
        arenaMultiplayer.partidaId !==
        arenaOnline.partidaId
    ) return false;

    if (arenaMultiplayer.ativo) return false;

    arenaMultiplayer.ativo = true;

    WIN_SCORE = Number(
        arenaOnline.pontosVitoria
    ) || 10;

    arenaMostrarTela("gameScreen");

    prepareMatch();

    document.getElementById("gameMode").textContent =
        arenaOnline.modalidade === "competicao"
            ? "COMPETIÇÃO"
            : "MULTIPLAYER";

    document.getElementById("playerOneName").textContent =
        arenaOnline.aluno?.nome || "Você";

    document.getElementById("playerTwoName").textContent =
        document.getElementById("arenaOpponentName")
            .textContent || "Adversário";

    pauseButton.disabled = true;

    startButton.disabled = true;

    overlayTitle.textContent =
        "PREPARANDO PARTIDA";

    overlayMessage.textContent =
        "Aguarde o início do confronto.";

    startButton.textContent =
        "AGUARDANDO";

    overlay.classList.remove("hidden");

    resizeArena();

    return true;

}
// ==========================================
// INICIAR PARTIDA ONLINE
// ==========================================

function arenaIniciarPartidaOnline() {

    if (!arenaMultiplayer.ativo) return;

    if (!arenaMultiplayer.conectado) return;

    if (running || finished) return;

    paused = false;

    running = true;

    lastTime = performance.now();

    countdownUntil = 0;

    lastCountdownNumber = -1;

    startArenaAudio();

    pauseButton.disabled = true;

    startButton.disabled = true;

    overlay.classList.add("hidden");

    console.log(
        "MOUSE ARENA — Partida online iniciada."
    );

}

// ==========================================
// CONTROLAR HORÁRIO DE INÍCIO
// ==========================================

let arenaInicioProgramado = null;

function arenaProgramarInicio(inicio) {

    const horario = new Date(inicio).getTime();

    if (!Number.isFinite(horario)) return;

    if (arenaInicioProgramado === horario) return;

    arenaInicioProgramado = horario;

}

setInterval(() => {

    if (arenaInicioProgramado === null) return;

    if (!arenaMultiplayer.conectado) return;

    if (!arenaMultiplayer.ativo) {

        if (!arenaPrepararPartidaOnline()) return;

    }

    const restante = Math.ceil(
        (arenaInicioProgramado - Date.now()) / 1000
    );

    if (restante > 0) {

        overlayTitle.textContent = restante;

        overlayMessage.textContent =
            "Prepare-se para o confronto!";

        return;

    }

    arenaInicioProgramado = null;

    arenaIniciarPartidaOnline();

}, 100);
// ==========================================
// REGISTRAR RESULTADO MULTIPLAYER
// ==========================================

let arenaEnviandoResultado = false;

const arenaResultadosEnviados = new Set();

async function arenaRegistrarResultado() {

    if (!arenaMultiplayer.ativo) return;

    if (!arenaMultiplayer.partidaId) return;

    if (!finished) return;

    if (arenaEnviandoResultado) return;

    const partidaId = arenaMultiplayer.partidaId;

    if (arenaResultadosEnviados.has(partidaId)) return;

    const pontos1 =
        arenaMultiplayer.posicao === 1
            ? playerScore
            : computerScore;

    const pontos2 =
        arenaMultiplayer.posicao === 1
            ? computerScore
            : playerScore;

    if (
        Math.max(pontos1, pontos2) !== WIN_SCORE ||
        pontos1 === pontos2
    ) return;

    arenaEnviandoResultado = true;

    try {

        const { data, error } = await arenaSupabase.rpc(

            "arena_confirmar_resultado",

            {
                p_partida_id: partidaId,

                p_pontos_1: pontos1,

                p_pontos_2: pontos2
            }

        );

        if (error) throw error;

        if (
            data?.sucesso ||
            data?.status === "divergencia"
        ) {

            arenaResultadosEnviados.add(partidaId);

        }

        if (arenaMultiplayer.partidaId !== partidaId) return;

        overlayMessage.textContent =
            data?.mensagem || "Resultado registrado.";

        console.log(
            "MOUSE ARENA — Resultado:",
            data
        );

    } catch (error) {

        console.error(
            "MOUSE ARENA — Erro no resultado:",
            error
        );

    } finally {

        arenaEnviandoResultado = false;

    }

}

// ==========================================
// MONITORAR FINALIZAÇÃO DA PARTIDA
// ==========================================

setInterval(arenaRegistrarResultado, 2000);
// ==========================================
// RETORNAR À SALA APÓS A PARTIDA
// ==========================================

let arenaVerificandoEncerramento = false;

async function arenaVerificarEncerramento() {

    if (!arenaMultiplayer.ativo) return;

    if (!finished) return;

    if (!arenaOnline.salaId) return;

    if (arenaVerificandoEncerramento) return;

    const partidaId = arenaMultiplayer.partidaId;

    arenaVerificandoEncerramento = true;

    try {

        const { data, error } = await arenaSupabase.rpc(

            "arena_consultar_partidas",

            {
                p_sala_id: arenaOnline.salaId
            }

        );

        if (error) throw error;

        if (arenaMultiplayer.partidaId !== partidaId) return;

        const partida = data?.partidas?.find(
            p => p.id === partidaId
        );

        if (!partida) return;

        if (partida.status === "pausada") {

            overlayMessage.textContent =
                "Resultado em revisão pelo professor.";

            return;

        }

        if (partida.status !== "finalizada") return;

        overlayMessage.textContent =
            "Resultado confirmado com sucesso!";

        await new Promise(
            resolve => setTimeout(resolve, 3000)
        );

        if (arenaMultiplayer.partidaId !== partidaId) return;

        arenaMultiplayer.ativo = false;

        running = false;

        paused = false;

        finished = false;

        arenaInicioProgramado = null;

        const canal = arenaMultiplayer.canal;

        arenaMultiplayer.conectado = false;
        arenaMultiplayer.partidaId = null;
        arenaMultiplayer.canal = null;

        arenaOnline.conectado = false;
        arenaOnline.partidaId = null;
        arenaOnline.canal = null;

        if (canal) {

            await arenaSupabase.removeChannel(canal);

        }

        arenaMostrarTela("waitingRoomScreen");

    } catch (error) {

        console.error(
            "MOUSE ARENA — Encerramento:",
            error
        );

    } finally {

        arenaVerificandoEncerramento = false;

    }

}

setInterval(arenaVerificarEncerramento, 2000);
// ==========================================
// PROFESSOR — RESOLVER RESULTADO
// ==========================================

async function arenaResolverResultado(partidaId) {

    const entrada1 = prompt(
        "Informe os pontos do jogador 1:"
    );

    if (entrada1 === null) return;

    const entrada2 = prompt(
        "Informe os pontos do jogador 2:"
    );

    if (entrada2 === null) return;

    const pontos1 = Number(entrada1);
    const pontos2 = Number(entrada2);

    if (
        entrada1.trim() === "" ||
        entrada2.trim() === "" ||
        !Number.isInteger(pontos1) ||
        !Number.isInteger(pontos2) ||
        pontos1 < 0 ||
        pontos2 < 0 ||
        pontos1 === pontos2
    ) {

        alert("Informe um placar válido.");

        return;

    }

    if (!confirm(
        `Confirmar resultado de ${pontos1} x ${pontos2}?`
    )) return;

    try {

        const { data, error } = await arenaSupabase.rpc(

            "arena_resolver_resultado",

            {
                p_partida_id: partidaId,

                p_pontos_1: pontos1,

                p_pontos_2: pontos2
            }

        );

        if (error) throw error;

        if (!data?.sucesso) {

            throw new Error(
                data?.mensagem || "Resultado não registrado."
            );

        }

        alert("Resultado definido com sucesso!");

        await arenaAtualizarPainelProfessor();

    } catch (error) {

        alert(
            error.message ||
            "Erro ao registrar resultado."
        );

    }

}
// ==========================================
// EXIBIR CAMPEÃO DA COMPETIÇÃO
// ==========================================

function arenaExibirCampeao(participantes, campeaoId) {

    if (!Array.isArray(participantes)) return;

    const ranking = [...participantes].sort(
        (a, b) =>
            Number(b.vitorias) - Number(a.vitorias) ||
            Number(b.pontos) - Number(a.pontos)
    );

    const campeao = ranking.find(
    aluno => aluno.aluno_id === campeaoId
);

if (!campeao) return;

// COLOCAR O CAMPEÃO OFICIAL EM PRIMEIRO

const indiceCampeao = ranking.indexOf(campeao);

ranking.splice(indiceCampeao, 1);

ranking.unshift(campeao);

    document.getElementById("arenaChampionName")
        .textContent = campeao.nome;

    document.getElementById("arenaChampionMatches")
        .textContent = campeao.partidas;

    document.getElementById("arenaChampionWins")
        .textContent = campeao.vitorias;

    document.getElementById("arenaChampionPoints")
        .textContent = campeao.pontos;

    const lista = document.getElementById(
        "arenaFinalRanking"
    );

    lista.replaceChildren();

    ranking.forEach((aluno, indice) => {

        const linha = document.createElement("div");

        linha.className = "arena-room-row";

        const nome = document.createElement("strong");

        const medalha =
            ["🥇", "🥈", "🥉"][indice] ||
            `${indice + 1}º`;

        nome.textContent =
            `${medalha} ${aluno.nome}`;

        const estatisticas =
            document.createElement("span");

        estatisticas.textContent =
            `${aluno.vitorias} vitórias | ` +
            `${aluno.pontos} pontos`;

        linha.append(nome, estatisticas);

        lista.appendChild(linha);

    });

    arenaMostrarTela("arenaChampionScreen");

}
// ==========================================
// MONITORAR ENCERRAMENTO DA COMPETIÇÃO
// ==========================================

let arenaVerificandoCampeao = false;

async function arenaVerificarCampeao() {

    if (!arenaOnline.salaId) return;

    if (arenaVerificandoCampeao) return;

    if (arenaMultiplayer.ativo) return;

    const tela = document.getElementById(
        "waitingRoomScreen"
    );

    if (!tela.classList.contains("active")) return;

    const salaId = arenaOnline.salaId;

    arenaVerificandoCampeao = true;

    try {

        const { data, error } = await arenaSupabase.rpc(

            "arena_consultar_sala",

            {
                p_sala_id: salaId
            }

        );

        if (error) throw error;

        if (arenaOnline.salaId !== salaId) return;

        if (!tela.classList.contains("active")) return;

        if (!data?.sucesso) return;

        if (data.modalidade !== "competicao") return;

        if (data.status !== "finalizada") return;

        if (!data.campeao_id) return;

        arenaExibirCampeao(
            data.participantes,
            data.campeao_id
        );

    } catch (error) {

        console.error(
            "MOUSE ARENA — Campeão:",
            error
        );

    } finally {

        arenaVerificandoCampeao = false;

    }

}

// ==========================================
// ATUALIZAÇÃO AUTOMÁTICA
// ==========================================

setInterval(arenaVerificarCampeao, 2000);
// ==========================================
// TRANSMITIR PODERES MULTIPLAYER
// ==========================================

let arenaUltimoPoder = 0;

async function arenaEnviarPoder(tipo) {

    if (!arenaMultiplayer.ativo) return;

    if (arenaMultiplayer.host) return;

    if (!arenaMultiplayer.conectado) return;

    if (!arenaMultiplayer.canal) return;

    if (!arenaMultiplayer.partidaId) return;

    if (!running || paused || finished) return;

    if (!["ataque", "defesa"].includes(tipo)) return;

    const agora = performance.now();

    if (agora - arenaUltimoPoder < 250) return;

    arenaUltimoPoder = agora;

    try {

        const resultado = await arenaMultiplayer.canal.send({

            type: "broadcast",

            event: "poder",

            payload: {

                partidaId: arenaMultiplayer.partidaId,

                posicao: arenaMultiplayer.posicao,

                tipo: tipo

            }

        });

        if (resultado !== "ok") {

            console.warn(
                "MOUSE ARENA — Poder não enviado:",
                resultado
            );

        }

    } catch (error) {

        console.error(
            "MOUSE ARENA — Erro ao enviar poder:",
            error
        );

    }

}