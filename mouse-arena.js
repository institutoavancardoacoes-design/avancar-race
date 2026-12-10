"use strict";

// =============================================
// AVANÇAR MOUSE ARENA 2.0
// TABLE TENNIS 3D
// =============================================

const canvas = document.getElementById("gameCanvas");

const mainMenu = document.getElementById("mainMenu");
const gameScreen = document.getElementById("gameScreen");

const soloButton = document.getElementById("soloButton");
const startButton = document.getElementById("startButton");
const exitButton = document.getElementById("exitButton");
const pauseButton = document.getElementById("pauseButton");

const overlay = document.getElementById("gameOverlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");

// =============================================
// CONFIGURAÇÕES
// =============================================

const TABLE_WIDTH = 5;
const TABLE_LENGTH = 9;
const TABLE_HEIGHT = 2;
const NET_HEIGHT = 0.55;

const BALL_RADIUS = 0.12;
let WIN_SCORE = 10;

// =============================================
// CONFIGURAÇÃO DO MULTIPLAYER
// =============================================

const arenaMultiplayer = {

    ativo: false,

    host: false,

    posicao: 0,

    partidaId: null,

    canal: null,

    conectado: false,

    ultimoEnvio: 0,

    adversario: {

        x: 0,

        y: 2.7,

        z: -4.8

    }

};
const GRAVITY = 12;

const clamp = (v, min, max) =>
    Math.max(min, Math.min(max, v));

let running = false;
let paused = false;
let finished = false;


let playerScore = 0;
let computerScore = 0;
let hits = 0;
let elapsedTime = 0;

let serveDelay = 0;
let lastTime = 0;

let lastHitter = "computer";
let bounced = false;

let targetX = 0;
let targetY = 2.7;
let targetZ = 4.8;
let paddleVelocityZ = 0;
let previousPlayerZ = 4.8;
let previousPlayerX = 0;
let previousPlayerY = 2.7;
let paddleVelocityX = 0;
let paddleVelocityY = 0;
// =============================================
// SISTEMA DE PODERES ESPECIAIS
// =============================================
// ==========================================
// MOUSE ARENA — CATÁLOGO DE RAQUETES
// ==========================================

const ARENA_RACKETS = [

    // RAQUETES CLÁSSICAS

    { id: "green", name: "Classic Green", color: 0x22c55e, power: null },
    { id: "blue", name: "Royal Blue", color: 0x2563eb, power: null },
    { id: "red", name: "Red Force", color: 0xdc2626, power: null },
    { id: "black", name: "Black Edition", color: 0x111111, power: null },
    { id: "white", name: "White Edition", color: 0xffffff, power: null },
    { id: "gold", name: "Golden Elite", color: 0xd4af37, power: null },
    { id: "purple", name: "Purple Royal", color: 0x9333ea, power: null },
    { id: "orange", name: "Orange Impact", color: 0xf97316, power: null },
    { id: "pink", name: "Pink Style", color: 0xec4899, power: null },
    { id: "silver", name: "Silver Premium", color: 0xc0c0c0, power: null },

    // RAQUETES ESPECIAIS

    { id: "inferno", name: "Inferno", color: 0xff4500, power: "fogo" },
    { id: "thunder", name: "Thunder", color: 0xffdd00, power: "raio" },
    { id: "frost", name: "Frost", color: 0x67e8f9, power: "gelo" },
    { id: "hurricane", name: "Hurricane", color: 0x94a3b8, power: "vento" },
    { id: "shadow", name: "Shadow", color: 0x301050, power: "escuridao" },
    { id: "solar", name: "Solar", color: 0xffe066, power: "luz" },
    { id: "magnetic", name: "Magnetic", color: 0x6366f1, power: "magnetismo" },
    { id: "crystal", name: "Crystal", color: 0x38bdf8, power: "cristal" },
    { id: "meteor", name: "Meteor", color: 0xb91c1c, power: "meteoro" },
    { id: "gravity", name: "Gravity", color: 0x581c87, power: "gravidade" }

];

// RAQUETE EQUIPADA INICIALMENTE

let arenaSelectedRacket = "green";

// REQUISITO PARA DESBLOQUEIO ONLINE

const ARENA_UNLOCK_WINS = 10;

// CONSULTAR RAQUETE EQUIPADA

function arenaGetSelectedRacket() {

    return ARENA_RACKETS.find(
        racket => racket.id === arenaSelectedRacket
    ) || ARENA_RACKETS[0];

}
const POWER_MAX = 100;

let powerEnergy = 0;
let fireArmed = false;
let fireActive = false;

let defenseActive = false;
let defenseUntil = 0;

let enemyFireArmed = false;
let enemyDefenseActive = false;
let enemyDefenseUntil = 0;

let enemyEnergy = 0;

const POWER_GAIN = 20;
const FIRE_SPEED = 17;
const DEFENSE_DURATION = 1200;

let powerAlertTimer = null;

function showPowerAlert(message, color = "#ffffff") {

    const alert = document.getElementById("powerAlert");

    if (!alert) return;

    clearTimeout(powerAlertTimer);

    alert.textContent = message;
    alert.style.color = color;
    alert.classList.add("visible");

    powerAlertTimer = setTimeout(() => {

        alert.classList.remove("visible");

    }, 1500);

}

function updatePowerBar() {
        const equippedRacket = ARENA_RACKETS.find(
        racket => racket.id === arenaSelectedRacket
    );

    const powerPanel = document.getElementById(
        "arenaPowerPanel"
    );

    if (powerPanel) {

        powerPanel.style.display =
            equippedRacket?.power ? "" : "none";

    }

    const bar = document.getElementById("powerFill");
    const label = document.getElementById("powerValue");

    if (bar) {

        bar.style.width = powerEnergy + "%";

    }

    if (label) {

        label.textContent = powerEnergy >= POWER_MAX
            ? "PODER DISPONÍVEL!"
            : powerEnergy + "%";

    }

}

canvas.addEventListener("contextmenu", event => {

    event.preventDefault();

});

// =============================================
// CONTROLE DOS PODERES PELO TECLADO
// =============================================

// =============================================
// CONTROLE DOS PODERES PELO MOUSE
// =============================================

canvas.addEventListener("pointerdown", event => {

   if (!running || paused || finished) return;
   const selectedRacket = ARENA_RACKETS.find(
    racket => racket.id === arenaSelectedRacket
);

if (!selectedRacket || !selectedRacket.power) {
    return;
}
if (updateArenaReplay()) {

    updateCrowd();

    updateArenaFlags();

    renderer.render(scene, camera);

    return;

}

    event.preventDefault();
    // CONTROLE DOS PODERES MULTIPLAYER

if (
    arenaMultiplayer.ativo &&
    !arenaMultiplayer.host
) {

    if (event.button === 0) {

        arenaEnviarPoder("ataque");

    }

    if (event.button === 2) {

        arenaEnviarPoder("defesa");

    }

    return;

}

    // BOTÃO ESQUERDO — FIRE SMASH

    if (event.button === 0) {

        if (powerEnergy < POWER_MAX || fireArmed) return;

        powerEnergy = 0;
        fireArmed = true;

        showPowerAlert(
            "🔥 CORTADA DE FOGO PREPARADA!",
            "#ff8c00"
        );

        playSound(550, 0.15, 0.12, "triangle");

        updatePowerBar();

    }

    // BOTÃO DIREITO — POWER DEFENSE

    if (event.button === 2) {

        if (
            !fireActive ||
            lastHitter !== "computer" ||
            defenseActive
        ) return;

        defenseActive = true;

        defenseUntil =
            performance.now() + DEFENSE_DURATION;

        showPowerAlert(
            "🛡️ DEFESA ESPECIAL ATIVADA!",
            "#38bdf8"
        );

        playSound(750, 0.20, 0.12, "triangle");

    }

});

// =============================================
// CENA 3D
// =============================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x527c65);

scene.fog = new THREE.Fog(
    0x527c65,
    30,
    80
);

const camera = new THREE.PerspectiveCamera(
    65,
    2,
    0.1,
    100
);

camera.position.set(0, 6.5, 10.5);
camera.lookAt(0, 2.1, -1.0);

const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: false,
powerPreference: "high-performance"
});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 0.85)
);

renderer.shadowMap.enabled = false;

renderer.shadowMap.type =
    THREE.PCFShadowMap;

renderer.outputColorSpace =
    THREE.SRGBColorSpace;

// =============================================
// ILUMINAÇÃO
// =============================================

const ambientLight = new THREE.HemisphereLight(
    0xffffff,
    0x183c24,
    2
);

scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(
    0xffffff,
    3
);

mainLight.position.set(-5, 12, 7);

mainLight.castShadow = true;

mainLight.shadow.mapSize.set(512, 512);

mainLight.shadow.camera.left = -12;
mainLight.shadow.camera.right = 12;
mainLight.shadow.camera.top = 12;
mainLight.shadow.camera.bottom = -12;

mainLight.shadow.normalBias = 0.03;

scene.add(mainLight);

// =============================================
// CRIAR OBJETOS
// =============================================

function createBox(
    width,
    height,
    depth,
    color,
    x,
    y,
    z
) {

    const geometry = new THREE.BoxGeometry(
        width,
        height,
        depth
    );

    const material = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.65
    });

    const mesh = new THREE.Mesh(
        geometry,
        material
    );

    mesh.position.set(x, y, z);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);

    return mesh;

}

// =============================================
// PISO DO GINÁSIO
// =============================================

createBox(
    60,
    0.2,
    60,
    0x8b6846,
    0,
    -0.1,
    0
);

const grid = new THREE.GridHelper(
    60,
    30,
    0x28543b,
    0x214630
);

grid.position.y = 0.01;

scene.add(grid);
// =============================================
// GINÁSIO ESPORTIVO AVANÇAR
// =============================================

// Parede principal

createBox(
    28, 10, 0.4,
    0x183b2b,
    0, 5, -13
);

// Paredes laterais

for (const side of [-1, 1]) {

    createBox(
        0.4, 10, 30,
        0x214b36,
        side * 14, 5, 0
    );

}

// Faixas decorativas

createBox(
    28, 0.3, 0.1,
    0x22c55e,
    0, 6.5, -12.7
);

createBox(
    28, 0.1, 0.1,
    0xffffff,
    0, 6.1, -12.7
);

// =============================================
// ARQUIBANCADAS
// =============================================

for (const side of [-1, 1]) {

    for (let row = 0; row < 5; row++) {

        const x = side * (6.5 + row * 1.1);
        const height = 0.5 + row * 0.65;

        // Estrutura

        createBox(
            1.1,
            height,
            18,
            0x253b34,
            x,
            height / 2,
            -2
        );

        // Assentos

        for (let seat = 0; seat < 20; seat++) {

            const z = -10.5 + seat * 0.9;

            createBox(
                0.8, 0.15, 0.7,
                row % 2 === 0
                    ? 0x15803d
                    : 0x166534,
                x,
                height + 0.08,
                z
            );

            createBox(
                0.12, 0.5, 0.7,
                0x22c55e,
                x + side * 0.35,
                height + 0.35,
                z
            );

        }

    }

}

// =============================================
// PILARES ESTRUTURAIS
// =============================================

for (const x of [-12, -6, 6, 12]) {

    createBox(
        0.5, 10, 0.5,
        0x385c49,
        x, 5, -12.5
    );

}

// =============================================
// PAINEL INSTITUCIONAL
// =============================================

const bannerCanvas = document.createElement("canvas");

bannerCanvas.width = 2048;
bannerCanvas.height = 512;

const bannerCtx = bannerCanvas.getContext("2d");

bannerCtx.fillStyle = "#092719";
bannerCtx.fillRect(0, 0, 2048, 512);

bannerCtx.strokeStyle = "#22c55e";
bannerCtx.lineWidth = 14;
bannerCtx.strokeRect(15, 15, 2018, 482);

bannerCtx.textAlign = "center";

bannerCtx.fillStyle = "#ffffff";
bannerCtx.font = "bold 145px Arial";

bannerCtx.fillText(
    "AVANÇAR",
    1024,
    210
);

bannerCtx.fillStyle = "#4ade80";
bannerCtx.font = "bold 75px Arial";

bannerCtx.fillText(
    "MOUSE ARENA",
    1024,
    325
);

bannerCtx.fillStyle = "#ffffff";
bannerCtx.font = "35px Arial";

bannerCtx.fillText(
    "PRECISÃO • VELOCIDADE • CONTROLE",
    1024,
    420
);

const bannerTexture = new THREE.CanvasTexture(
    bannerCanvas
);

bannerTexture.colorSpace = THREE.SRGBColorSpace;

const banner = new THREE.Mesh(

    new THREE.PlaneGeometry(11, 2.75),

    new THREE.MeshBasicMaterial({
        map: bannerTexture
    })

);

banner.position.set(0, 5, -12.4);

scene.add(banner);

// =============================================
// ILUMINAÇÃO ESPORTIVA
// =============================================

for (const x of [-5, 5]) {

    for (const z of [-7, 0, 7]) {

        const lamp = new THREE.Mesh(

            new THREE.BoxGeometry(
                3.5, 0.15, 0.65
            ),

            new THREE.MeshBasicMaterial({
                color: 0xffffff
            })

        );

        lamp.position.set(x, 8, z);

        scene.add(lamp);

    }

}

// =============================================
// LINHAS ESPORTIVAS DO PISO
// =============================================

for (const side of [-1, 1]) {

    createBox(
        0.06, 0.015, 18,
        0xffffff,
        side * 4.5, 0.025, 0
    );

    createBox(
        9, 0.015, 0.06,
        0xffffff,
        0, 0.025, side * 9
    );

}

// =============================================
// MESA DE PING PONG
// =============================================

createBox(
    TABLE_WIDTH,
    0.22,
    TABLE_LENGTH,
    0x078ba8,
    0,
    TABLE_HEIGHT - 0.11,
    0
);
// ==========================================
// SUPERFÍCIE ELEMENTAL DA MESA
// ==========================================

const arenaElementalSurface = new THREE.Mesh(

    new THREE.PlaneGeometry(
        TABLE_WIDTH - 0.04,
        TABLE_LENGTH - 0.04
    ),

    new THREE.MeshStandardMaterial({

        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.6,

        transparent: true,
        opacity: 0,

        metalness: 0.4,
        roughness: 0.15,

        depthWrite: false

    })

);

arenaElementalSurface.rotation.x = -Math.PI / 2;

arenaElementalSurface.position.set(
    0,
    TABLE_HEIGHT + 0.008,
    0
);

arenaElementalSurface.visible = false;

scene.add(arenaElementalSurface);
// ==========================================
// FROST — RACHADURAS DE GELO
// ==========================================

const arenaIceCracks = new THREE.Group();

const iceCrackMaterial = new THREE.LineBasicMaterial({

    color: 0xffffff,
    transparent: true,
    opacity: 0.85

});

for (let i = 0; i < 45; i++) {

    const points = [];

    let x = (Math.random() - 0.5) * TABLE_WIDTH;
    let z = (Math.random() - 0.5) * TABLE_LENGTH;

    for (let j = 0; j < 6; j++) {

        points.push(
            new THREE.Vector3(
                x,
                TABLE_HEIGHT + 0.025,
                z
            )
        );

        x += (Math.random() - 0.5) * 0.65;
        z += (Math.random() - 0.5) * 0.85;

        x = Math.max(
            -TABLE_WIDTH / 2 + 0.04,
            Math.min(TABLE_WIDTH / 2 - 0.04, x)
        );

        z = Math.max(
            -TABLE_LENGTH / 2 + 0.04,
            Math.min(TABLE_LENGTH / 2 - 0.04, z)
        );

    }

    const geometry =
        new THREE.BufferGeometry().setFromPoints(points);

    const crack = new THREE.Line(
        geometry,
        iceCrackMaterial
    );

    arenaIceCracks.add(crack);

}

arenaIceCracks.visible = false;

scene.add(arenaIceCracks);
// ==========================================
// FROST — EXPLOSÃO DE CRISTAIS
// ==========================================

const arenaIceExplosion = new THREE.Group();

const iceExplosionGeometry =
    new THREE.OctahedronGeometry(0.09, 0);

const iceExplosionMaterial =
    new THREE.MeshBasicMaterial({

        color: 0xcffafe,
        transparent: true,
        opacity: 1,
        depthWrite: false

    });

for (let i = 0; i < 60; i++) {

    const shard = new THREE.Mesh(
        iceExplosionGeometry,
        iceExplosionMaterial
    );

    shard.userData.direction = new THREE.Vector3(

        (Math.random() - 0.5) * 5,
        Math.random() * 3 + 1,
        (Math.random() - 0.5) * 7

    );

    shard.scale.set(0.7, 1.8, 0.7);

    arenaIceExplosion.add(shard);

}

arenaIceExplosion.visible = false;

scene.add(arenaIceExplosion);
// ==========================================
// FROST — NÉVOA CONGELANTE
// ==========================================

const arenaIceFog = new THREE.Group();

const fogCanvas = document.createElement("canvas");

fogCanvas.width = 128;
fogCanvas.height = 128;

const fogContext = fogCanvas.getContext("2d");

const fogGradient = fogContext.createRadialGradient(
    64, 64, 0,
    64, 64, 64
);

fogGradient.addColorStop(0, "rgba(255,255,255,0.8)");
fogGradient.addColorStop(0.4, "rgba(165,243,252,0.4)");
fogGradient.addColorStop(1, "rgba(165,243,252,0)");

fogContext.fillStyle = fogGradient;

fogContext.fillRect(0, 0, 128, 128);

const fogTexture = new THREE.CanvasTexture(fogCanvas);

const iceFogMaterial = new THREE.SpriteMaterial({

    map: fogTexture,
    color: 0xcffafe,
    transparent: true,
    opacity: 0.35,
    depthWrite: false

});

for (let i = 0; i < 24; i++) {

    const fog = new THREE.Sprite(iceFogMaterial);

    fog.scale.set(1.8, 0.65, 1);

    fog.userData.baseX =
        (Math.random() - 0.5) * TABLE_WIDTH * 0.85;

    fog.userData.baseZ =
        (Math.random() - 0.5) * TABLE_LENGTH * 0.85;

    arenaIceFog.add(fog);

}

arenaIceFog.visible = false;

scene.add(arenaIceFog);

let arenaIceExplosionStart = -Infinity;

const arenaIceExplosionOrigin = new THREE.Vector3();

// CONTROLE DO EFEITO ELEMENTAL

let arenaElementalUntil = 0;

let arenaElementalPower = null;

let arenaSpecialWasActive = false;
// Estrutura inferior

createBox(
    TABLE_WIDTH - 0.1,
    0.25,
    TABLE_LENGTH - 0.1,
    0x182522,
    0,
    TABLE_HEIGHT - 0.35,
    0
);

// Pés da mesa

for (const x of [-1.9, 1.9]) {

    for (const z of [-3.6, 3.6]) {

        createBox(
            0.18,
            1.7,
            0.18,
            0x253b34,
            x,
            0.85,
            z
        );

    }

}

// =============================================
// LINHAS BRANCAS DA MESA
// =============================================

const lineY = TABLE_HEIGHT + 0.012;

// Linha lateral esquerda

createBox(
    0.06, 0.015, TABLE_LENGTH,
    0xffffff,
    -TABLE_WIDTH / 2 + 0.05,
    lineY, 0
);

// Linha lateral direita

createBox(
    0.06, 0.015, TABLE_LENGTH,
    0xffffff,
    TABLE_WIDTH / 2 - 0.05,
    lineY, 0
);

// Linha frontal

createBox(
    TABLE_WIDTH, 0.015, 0.06,
    0xffffff,
    0, lineY,
    TABLE_LENGTH / 2 - 0.05
);

// Linha traseira

createBox(
    TABLE_WIDTH, 0.015, 0.06,
    0xffffff,
    0, lineY,
    -TABLE_LENGTH / 2 + 0.05
);

// Linha central

createBox(
    0.035, 0.015, TABLE_LENGTH,
    0xffffff,
    0, lineY, 0
);

// =============================================
// REDE
// =============================================

const netMaterial = new THREE.MeshStandardMaterial({
    color: 0x152c26,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false
});

const net = new THREE.Mesh(

    new THREE.PlaneGeometry(
        TABLE_WIDTH + 0.4,
        NET_HEIGHT
    ),

    netMaterial

);

net.position.set(
    0,
    TABLE_HEIGHT + NET_HEIGHT / 2,
    0
);

scene.add(net);

// Malha da rede

const netLines = [];

for (let x = -2.7; x <= 2.71; x += 0.09) {

    netLines.push(
        x, TABLE_HEIGHT, 0.01,
        x, TABLE_HEIGHT + NET_HEIGHT, 0.01
    );

}

for (let y = 0; y <= NET_HEIGHT; y += 0.07) {

    netLines.push(
        -2.7, TABLE_HEIGHT + y, 0.01,
        2.7, TABLE_HEIGHT + y, 0.01
    );

}

const netGeometry = new THREE.BufferGeometry();

netGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(netLines, 3)
);

scene.add(
    new THREE.LineSegments(
        netGeometry,
        new THREE.LineBasicMaterial({
            color: 0x253d34,
            transparent: true,
            opacity: 0.65
        })
    )
);

// Faixa branca superior

createBox(
    TABLE_WIDTH + 0.4,
    0.055,
    0.045,
    0xffffff,
    0,
    TABLE_HEIGHT + NET_HEIGHT,
    0
);

// Postes

for (const x of [-2.7, 2.7]) {

    createBox(
        0.09,
        NET_HEIGHT + 0.12,
        0.09,
        0x202a25,
        x,
        TABLE_HEIGHT + NET_HEIGHT / 2,
        0
    );

}

// =============================================
// RAQUETES TRIDIMENSIONAIS
// =============================================

function createPaddle(color) {

    const group = new THREE.Group();

    // Base de madeira

    const wood = new THREE.Mesh(

        new THREE.CylinderGeometry(
            0.57,
            0.57,
            0.09,
            48
        ),

        new THREE.MeshStandardMaterial({
            color: 0xc49a6c
        })

    );

    wood.rotation.x = Math.PI / 2;
    wood.scale.z = 1.12;

    group.add(wood);

    // Revestimento da raquete

    for (const side of [-1, 1]) {

        const rubber = new THREE.Mesh(

            new THREE.CylinderGeometry(
                0.55,
                0.55,
                0.025,
                48
            ),

            new THREE.MeshStandardMaterial({
                color: color,
                roughness: 0.85
            })

        );

        rubber.rotation.x = Math.PI / 2;
        rubber.scale.z = 1.12;

        rubber.position.z = side * 0.055;
rubber.userData.isRacketSurface = true;
        group.add(rubber);

    }

    // Cabo

    const handle = new THREE.Mesh(

        new THREE.BoxGeometry(
            0.24,
            0.65,
            0.15
        ),

        new THREE.MeshStandardMaterial({
            color: 0xd5a66b
        })

    );

    handle.position.y = -0.82;
handle.userData.isRacketHandle = true;
    group.add(handle);

    group.traverse(object => {

        if (object.isMesh) {

            object.castShadow = true;
            object.receiveShadow = true;

        }

    });
// GRUPO DE EFEITOS ELEMENTAIS

const elementalEffects = new THREE.Group();

elementalEffects.name = "elementalEffects";

group.add(elementalEffects);

group.userData.elementalEffects = elementalEffects;

group.userData.racketId = null;
    scene.add(group);

    return group;

}
// ==========================================
// PERSONALIZAÇÃO DAS RAQUETES 3D
// ==========================================
// ==========================================
// FROST — EFEITOS PERMANENTES DE GELO
// ==========================================
// INFERNO — EFEITOS PERMANENTES DE FOGO

function arenaCreateInfernoEffects(paddle) {

    const effects = paddle.userData.elementalEffects;

    if (!effects) return;

    const geometry = new THREE.PlaneGeometry(2.1, 2.4);

    const material = new THREE.ShaderMaterial({

        uniforms: {
            uTime: { value: 0 }
        },

        vertexShader: `
            varying vec2 vUv;

            void main() {
                vUv = uv;

                gl_Position = projectionMatrix *
                    modelViewMatrix *
                    vec4(position, 1.0);
            }
        `,

        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;

            void main() {

                vec2 p = vUv * 2.0 - 1.0;

                float t = uTime * 3.0;

                p.x += sin(p.y * 9.0 - t) * 0.06;

                float radius = length(
                    vec2(p.x, p.y * 1.2)
                );

                float angle = atan(p.y, p.x);

                float wave =
                    sin(angle * 13.0 + t) * 0.06 +
                    sin(angle * 21.0 - t * 1.5) * 0.04;

                float outer = 0.78 + wave;

                float flame =
                    (1.0 - smoothstep(outer - 0.15, outer, radius)) *
                    smoothstep(0.48, 0.58, radius);

                float flicker =
                    0.8 + sin(t * 2.0 + angle * 8.0) * 0.2;

                vec3 red = vec3(1.0, 0.08, 0.0);
                vec3 yellow = vec3(1.0, 0.85, 0.12);

                vec3 color = mix(
                    red,
                    yellow,
                    clamp(flame * flicker, 0.0, 1.0)
                );

                gl_FragColor = vec4(
                    color,
                    flame * flicker
                );
            }
        `,

        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending

    });

    const flames = new THREE.Mesh(
        geometry,
        material
    );

    flames.position.z = 0.09;

    flames.onBeforeRender = function () {

        material.uniforms.uTime.value =
            performance.now() * 0.001;

    };

    effects.add(flames);
    // BRASAS ANIMADAS DA INFERNO

const emberGeometry = new THREE.SphereGeometry(
    0.025, 6, 6
);

for (let i = 0; i < 30; i++) {

    const emberMaterial = new THREE.MeshBasicMaterial({

        color: i % 2 === 0
            ? 0xff6600
            : 0xffdd55,

        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending

    });

    const ember = new THREE.Mesh(
        emberGeometry,
        emberMaterial
    );

    const offset = Math.random();
    const originX = (Math.random() - 0.5) * 1.2;
    const speed = 0.5 + Math.random() * 0.7;

    ember.onBeforeRender = function () {

        const time = performance.now() * 0.001;

        const life = (time * speed + offset) % 1;

        ember.position.set(

            originX + Math.sin(time * 3 + i) * 0.15,

            -0.4 + life * 1.8,

            0.15

        );

        ember.material.opacity = 1 - life;

        ember.scale.setScalar(
            1 - life * 0.7
        );

    };

    effects.add(ember);

}

}
function arenaCreateFrostEffects(paddle) {

    const effects = paddle.userData.elementalEffects;

    if (!effects) return;

    // MATERIAL DOS CRISTAIS

    const iceMaterial = new THREE.MeshStandardMaterial({

        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.9,
        metalness: 0.35,
        roughness: 0.15,
        transparent: true,
        opacity: 0.9

    });

    // CRISTAIS AO REDOR DA RAQUETE

    const iceGeometry =
        new THREE.OctahedronGeometry(0.11, 0);

    for (let i = 0; i < 12; i++) {

        const crystal = new THREE.Mesh(
            iceGeometry,
            iceMaterial
        );

        const angle = (i / 12) * Math.PI * 2;

        crystal.position.set(

            Math.cos(angle) * 0.65,
            Math.sin(angle) * 0.72,
            0

        );

        crystal.scale.set(0.65, 1.6, 0.65);

        crystal.rotation.z =
            angle - Math.PI / 2;

        effects.add(crystal);

    }

    // ANEL DE ENERGIA CONGELANTE

    const iceRing = new THREE.Mesh(

        new THREE.TorusGeometry(
            0.72,
            0.018,
            8,
            48
        ),

        new THREE.MeshBasicMaterial({

            color: 0xa5f3fc,
            transparent: true,
            opacity: 0.65

        })

    );

    effects.add(iceRing);

}
function arenaApplyRacket(paddle, racketId) {

    const racket = ARENA_RACKETS.find(
        item => item.id === racketId
    );

    if (!paddle || !racket) return;

    paddle.userData.racketId = racket.id;
    // NOMES DOS PODERES ELEMENTAIS

if (paddle === player) {

    const powerNames = {

        inferno: ["🔥 Fire Smash", "🔥 Fire Shield"],

        thunder: ["⚡ Thunder Strike", "⚡ Electric Shield"],

        frost: ["❄️ Ice Smash", "❄️ Frozen Shield"],

        hurricane: ["🌪️ Tornado Smash", "🌪️ Wind Shield"],

        shadow: ["🌑 Dark Strike", "🌑 Shadow Shield"],

        solar: ["☀️ Solar Blast", "☀️ Solar Shield"],

        magnetic: ["🧲 Magnetic Pulse", "🧲 Magnetic Field"],

        crystal: ["💎 Crystal Smash", "💎 Crystal Shield"],

        meteor: ["☄️ Meteor Impact", "☄️ Meteor Shield"],

        gravity: ["🟣 Gravity Crush", "🟣 Gravity Field"]

    };

    const names = powerNames[racket.id] || ["", ""];

    const attackName = document.getElementById(
        "arenaAttackName"
    );

    const defenseName = document.getElementById(
        "arenaDefenseName"
    );

    if (attackName) {
        attackName.textContent = names[0];
    }

    if (defenseName) {
        defenseName.textContent = names[1];
    }

    const panel = document.getElementById(
        "arenaPowerPanel"
    );

    if (panel) {
        panel.style.display = racket.power ? "" : "none";
    }

}
    // LIMPAR EFEITOS DA RAQUETE ANTERIOR

const effects = paddle.userData.elementalEffects;

if (effects) {

    const geometries = new Set();
    const materials = new Set();

    effects.traverse(object => {

        if (object.geometry) {
            geometries.add(object.geometry);
        }

        if (object.material) {
            materials.add(object.material);
        }

    });

    effects.clear();

    geometries.forEach(item => item.dispose());
    materials.forEach(item => item.dispose());

    effects.rotation.set(0, 0, 0);

}

// APLICAR EFEITOS ELEMENTAIS

if (racket.power === "gelo") {

    arenaCreateFrostEffects(paddle);

} else if (racket.power === "fogo") {

    arenaCreateInfernoEffects(paddle);

}

    const special = racket.power !== null;

    paddle.traverse(object => {

        if (object.userData.isRacketSurface) {

            object.material.color.setHex(racket.color);

            object.material.emissive.setHex(
                special ? racket.color : 0x000000
            );

            object.material.emissiveIntensity =
                special ? 0.65 : 0;

            object.material.metalness =
                special ? 0.65 : 0.1;

            object.material.roughness =
                special ? 0.25 : 0.75;

            object.material.needsUpdate = true;

        }

        if (object.userData.isRacketHandle) {

            object.material.color.setHex(
                special ? 0x171717 : 0xd5a66b
            );

            object.material.needsUpdate = true;

        }

    });

}
const player = createPaddle(0x22c55e);

player.position.set(0, 2.7, 4.8);
player.rotation.z = -0.15;

const computer = createPaddle(0x2563eb);

computer.position.set(0, 2.7, -4.8);

// =============================================
// BOLA 3D
// =============================================

const ball = new THREE.Mesh(

    new THREE.SphereGeometry(
        BALL_RADIUS,
        32,
        24
    ),

    new THREE.MeshStandardMaterial({
        color: 0xffe44d,
        roughness: 0.4
    })

);

ball.castShadow = true;

scene.add(ball);

const velocity = new THREE.Vector3();
// =============================================
// EFEITOS ESPECIAIS — FIRE SMASH
// =============================================

const fireAura = new THREE.Mesh(

    new THREE.SphereGeometry(0.24, 24, 24),

    new THREE.MeshBasicMaterial({
        color: 0xff4500,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    })

);

fireAura.visible = false;

ball.add(fireAura);

// Iluminação da bola de fogo

const fireLight = new THREE.PointLight(
    0xff5500,
    4,
    5
);

fireLight.visible = false;

ball.add(fireLight);

// Partículas de fogo

const fireParticles = [];

for (let i = 0; i < 20; i++) {

    const particle = new THREE.Mesh(

        new THREE.SphereGeometry(0.06, 8, 8),

        new THREE.MeshBasicMaterial({
            color: i % 2 === 0
                ? 0xff4500
                : 0xffcc00,
            transparent: true,
            opacity: 0,
            depthWrite: false
        })

    );

    particle.visible = false;

    scene.add(particle);

    fireParticles.push(particle);

}

// =============================================
// ESCUDO DE ENERGIA
// =============================================

function createPowerShield(paddle) {

    const shield = new THREE.Mesh(

        new THREE.SphereGeometry(1.1, 32, 24),

        new THREE.MeshBasicMaterial({
            color: 0x00ccff,
            transparent: true,
            opacity: 0.25,
            wireframe: true,
            depthWrite: false
        })

    );

    shield.visible = false;

    paddle.add(shield);

    return shield;

}

const playerShield = createPowerShield(player);
const enemyShield = createPowerShield(computer);

// =============================================
// ATUALIZAR EFEITOS ESPECIAIS
// =============================================
// ==========================================
// ANIMAÇÃO PERMANENTE DAS RAQUETES ELEMENTAIS
// ==========================================

function arenaUpdateElementalEffects(now) {

    [player, computer].forEach(paddle => {

        const effects = paddle.userData.elementalEffects;

        if (!effects) return;

        const racket = ARENA_RACKETS.find(
            item => item.id === paddle.userData.racketId
        );

        if (!racket || !racket.power) return;

        // FROST — GELO

        if (racket.power === "gelo") {

            effects.rotation.z = now * 0.001;

            effects.children.forEach((crystal, i) => {

                if (i >= 12) return;

                const angle =
                    (i / 12) * Math.PI * 2;

                const radius =
                    0.68 + Math.sin(now * 0.003 + i) * 0.07;

                crystal.position.x =
                    Math.cos(angle) * radius;

                crystal.position.y =
                    Math.sin(angle) * radius;

                crystal.position.z =
                    Math.sin(now * 0.002 + i) * 0.12;

                crystal.rotation.y = now * 0.002 + i;

                crystal.material.emissiveIntensity =
                    0.8 + Math.sin(now * 0.004) * 0.3;

            });

        }

    });

}
function updatePowerEffects() {

    const now = performance.now();
    arenaUpdateElementalEffects(now);
// IDENTIFICAR A RAQUETE RESPONSÁVEL PELO ATAQUE

const attackingPaddle =
    lastHitter === "player" ? player : computer;

const attackingRacket = ARENA_RACKETS.find(
    racket => racket.id === attackingPaddle.userData.racketId
);

const elementalColor =
    attackingRacket && attackingRacket.power
        ? attackingRacket.color
        : 0xff6600;
    fireAura.visible = fireActive;
    fireLight.visible = fireActive;

    if (fireActive) {

        fireAura.scale.setScalar(
            1 + Math.sin(now * 0.02) * 0.2
        );

        ball.material.color.setHex(elementalColor);
        fireAura.material.color.setHex(elementalColor);

fireLight.color.setHex(elementalColor);

    } else {

        ball.material.color.setHex(0xffe44d);

    }

    // ==========================================
// RASTRO ELEMENTAL DA BOLA
// ==========================================
// ==========================================
// TRANSFORMAÇÃO ELEMENTAL DA MESA
// ==========================================

if (fireActive && !arenaSpecialWasActive) {

    if (attackingRacket && attackingRacket.power) {

        arenaElementalPower = attackingRacket.power;

        arenaElementalUntil = now + 3000;
        if (attackingRacket.power === "gelo") {

    arenaIceExplosionStart = now;

    arenaIceExplosionOrigin.copy(ball.position);

}

        arenaElementalSurface.material.color.setHex(
            elementalColor
        );

        arenaElementalSurface.material.emissive.setHex(
            elementalColor
        );

    }

}

arenaSpecialWasActive = fireActive;

if (now < arenaElementalUntil && running && !finished) {

    const remaining =
        (arenaElementalUntil - now) / 3000;

    arenaElementalSurface.visible = true;

    arenaElementalSurface.material.opacity =
        Math.min(0.85, remaining * 2);

    arenaElementalSurface.material.emissiveIntensity =
        0.8 + Math.sin(now * 0.008) * 0.3;

    if (arenaElementalPower === "gelo") {

        arenaElementalSurface.material.color.setHex(
            0xcffafe
        );

        arenaElementalSurface.material.emissive.setHex(
            0x67e8f9
        );

        arenaElementalSurface.material.roughness = 0.08;

    } else {

        arenaElementalSurface.material.roughness = 0.25;

    }

} else {

    arenaElementalSurface.visible = false;

    arenaElementalSurface.material.opacity = 0;

    arenaElementalPower = null;

}
// EXIBIR RACHADURAS DURANTE O ICE SMASH

arenaIceCracks.visible =
    arenaElementalSurface.visible &&
    arenaElementalPower === "gelo";

if (arenaIceCracks.visible) {

    iceCrackMaterial.opacity =
        arenaElementalSurface.material.opacity *
        (0.85 + Math.sin(now * 0.006) * 0.15);

}
// ANIMAR EXPLOSÃO DE CRISTAIS

const iceExplosionTime =
    (now - arenaIceExplosionStart) / 1000;

arenaIceExplosion.visible =
    iceExplosionTime >= 0 &&
    iceExplosionTime < 1.5 &&
    running &&
    !paused &&
    !finished;

if (arenaIceExplosion.visible) {

    iceExplosionMaterial.opacity =
        1 - iceExplosionTime / 1.5;

    arenaIceExplosion.children.forEach((shard, i) => {

        shard.position.copy(arenaIceExplosionOrigin);

        shard.position.addScaledVector(

            shard.userData.direction,
            iceExplosionTime

        );

        shard.position.y -=
            1.5 * iceExplosionTime * iceExplosionTime;

        shard.position.y = Math.max(
            TABLE_HEIGHT + 0.03,
            shard.position.y
        );

        shard.rotation.x = iceExplosionTime * 5 + i;

        shard.rotation.z = iceExplosionTime * 4 + i;

    });

}
// ANIMAR NÉVOA CONGELANTE

arenaIceFog.visible =
    arenaElementalSurface.visible &&
    arenaElementalPower === "gelo";

if (arenaIceFog.visible) {

    iceFogMaterial.opacity =
        arenaElementalSurface.material.opacity * 0.45;

    arenaIceFog.children.forEach((fog, i) => {

        fog.position.set(

            fog.userData.baseX +
                Math.sin(now * 0.001 + i) * 0.3,

            TABLE_HEIGHT + 0.18 +
                Math.sin(now * 0.002 + i) * 0.08,

            fog.userData.baseZ +
                Math.cos(now * 0.001 + i) * 0.3

        );

    });

}
const hasElement = Boolean(
    attackingRacket && attackingRacket.power
);

const isIce = attackingRacket?.power === "gelo";

const showTrail =
    running && !paused && !finished &&
    (hasElement || fireActive);

fireParticles.forEach((particle, i) => {

    particle.visible = showTrail;

    if (!showTrail) return;

    const intensity = fireActive ? 2.5 : 1;

    const distance = i * 0.045 * intensity;

    const spread = fireActive ? 0.65 : 0.22;

    particle.position.copy(ball.position);

    particle.position.x +=
        Math.sin(now * 0.008 + i) * spread;

    particle.position.y +=
        Math.cos(now * 0.006 + i) * spread;

    particle.position.z -=
        Math.sign(velocity.z) * distance;

    // COR DO ELEMENTO

    if (isIce) {

        particle.material.color.setHex(
            i % 3 === 0
                ? 0xffffff
                : 0x67e8f9
        );

    } else {

        particle.material.color.setHex(
            elementalColor
        );

    }

    // TRANSPARÊNCIA DO RASTRO

    particle.material.opacity =
        (1 - i / fireParticles.length) *
        (fireActive ? 1 : 0.65);

    // TAMANHO DAS PARTÍCULAS

    particle.scale.setScalar(

        (0.6 + Math.sin(now * 0.005 + i) * 0.3)
        * intensity

    );

    particle.rotation.x = now * 0.002 + i;

    particle.rotation.z = now * 0.003 + i;

});

    if (now >= defenseUntil) {

        defenseActive = false;

    }

    if (now >= enemyDefenseUntil) {

        enemyDefenseActive = false;

    }

    playerShield.visible = defenseActive;
    enemyShield.visible = enemyDefenseActive;

    playerShield.rotation.y += 0.03;
    enemyShield.rotation.y += 0.03;

}
// =============================================
// MOTOR DE ÁUDIO — AVANÇAR MOUSE ARENA
// =============================================

let audioContext = null;

function initializeAudio() {
    return;

    const AudioEngine =
        window.AudioContext ||
        window.webkitAudioContext;

    if (!AudioEngine) return;

    if (!audioContext) {

        audioContext = new AudioEngine();

    }

    if (audioContext.state === "suspended") {

        audioContext.resume().catch(() => {});

    }

}

function playSound(frequency, duration, volume, type = "sine") {
    if (arenaMuted) return;

volume *= arenaVolume.effects;

    if (!audioContext ||
        audioContext.state !== "running") return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const now = audioContext.currentTime;

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        frequency,
        now
    );

    gain.gain.setValueAtTime(
        volume,
        now
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + duration);

}

function paddleSound() {

    playSound(420, 0.08, 0.15, "triangle");

}

function bounceSound() {

    playSound(650, 0.05, 0.10, "sine");

}

function netSound() {

    playSound(110, 0.15, 0.08, "triangle");

}

function pointSound(victory) {

    if (victory) {

        playSound(880, 0.18, 0.12);

        setTimeout(() => {

            playSound(1100, 0.20, 0.12);

        }, 100);

    } else {

        playSound(220, 0.25, 0.10);

    }

}

startButton.addEventListener(
    "click",
    initializeAudio
);

// =============================================
// CONTROLE DO MOUSE
// =============================================

// =============================================
// CONTROLE IMERSIVO — POINTER LOCK
// =============================================

const MOUSE_SENSITIVITY_X = 0.012;
const MOUSE_SENSITIVITY_Z = 0.008;

// Capturar o mouse

function lockArenaMouse() {

    if (document.pointerLockElement !== canvas) {

        canvas.requestPointerLock();

    }

}

// Capturar ao clicar na arena

canvas.addEventListener("click", () => {

    if (!running || paused || finished) return;

    lockArenaMouse();

});

// Movimento relativo do mouse

document.addEventListener("mousemove", event => {

    if (!running || paused || finished) return;

    if (document.pointerLockElement !== canvas) return;

    targetX = clamp(
        targetX + event.movementX * MOUSE_SENSITIVITY_X,
        -3.2,
        3.2
    );

    targetZ = clamp(
        targetZ + event.movementY * MOUSE_SENSITIVITY_Z,
        2.8,
        5.2
    );

});

// Liberar o mouse ao sair da partida

exitButton.addEventListener("click", () => {

    if (document.pointerLockElement === canvas) {

        document.exitPointerLock();

    }

});

// =============================================
// REINICIAR BOLA
// =============================================

function resetBall() {
    slowMotionUntil = 0;
        fireActive = false;
    fireArmed = false;

    defenseActive = false;
    enemyDefenseActive = false;

    defenseUntil = 0;
    enemyDefenseUntil = 0;

    updatePowerEffects();
    updatePowerBar();

    ball.position.set(
        (Math.random() - 0.5) * 1.5,
        3.2,
        -4.1
    );

    velocity.set(
        (Math.random() - 0.5) * 1.8,
        3.6,
        7
    );

    lastHitter = "computer";

    bounced = false;

    serveDelay = 1;

}

// =============================================
// ADVERSÁRIO AUTOMÁTICO
// =============================================
// =============================================
// NÍVEIS DE DIFICULDADE
// =============================================

const difficultySettings = {

    beginner: {
        name: "Iniciante",
        speed: 2.0,
        maxSpeed: 3.0,
        verticalSpeed: 2.5,
        error: 0.85,
        fireChance: 0.10,
        defenseChance: 0.10
    },

    intermediate: {
        name: "Intermediário",
        speed: 3.5,
        maxSpeed: 6.0,
        verticalSpeed: 5.0,
        error: 0.35,
        fireChance: 0.30,
        defenseChance: 0.30
    },

    advanced: {
        name: "Avançado",
        speed: 5.0,
        maxSpeed: 7.5,
        verticalSpeed: 6.5,
        error: 0.20,
        fireChance: 0.55,
        defenseChance: 0.50
    },

    professional: {
        name: "Profissional",
        speed: 6.5,
        maxSpeed: 9.0,
        verticalSpeed: 8.0,
        error: 0.10,
        fireChance: 0.75,
        defenseChance: 0.70
    },

    legendary: {
        name: "Lendário",
        speed: 8.0,
        maxSpeed: 12.0,
        verticalSpeed: 10.0,
        error: 0.03,
        fireChance: 0.95,
        defenseChance: 0.90
    }

};

let currentDifficulty =
    difficultySettings.intermediate;

const arenaDifficulty =
    document.getElementById("arenaDifficulty");

arenaDifficulty.addEventListener("change", () => {

    currentDifficulty =
        difficultySettings[arenaDifficulty.value] ||
        difficultySettings.intermediate;

});
let aiReactionTimer = 0;
let aiTargetX = 0;
let aiTargetY = 2.7;
let aiPreviousDirection = 0;

const aiReactionTimes = {
    Iniciante: 0.45,
    Intermediário: 0.25,
    Avançado: 0.14,
    Profissional: 0.07,
    Lendário: 0.025
};

function updateComputer(dt) {
        // CONTROLE DO ADVERSÁRIO ONLINE

    if (arenaMultiplayer.ativo) {

        const remoto = arenaMultiplayer.adversario;

        const suavidade = Math.min(1, dt * 18);

        computer.position.x +=
            (remoto.x - computer.position.x) *
            suavidade;

        computer.position.y +=
            (remoto.y - computer.position.y) *
            suavidade;

        computer.position.z +=
            (remoto.z - computer.position.z) *
            suavidade;

        return;

    }

    const config = currentDifficulty;

    const reactionTime =
        aiReactionTimes[config.name] || 0.25;

    const speed = Math.min(
        config.speed + hits * 0.035,
        config.maxSpeed
    );

    const direction = Math.sign(velocity.z);

    if (direction !== aiPreviousDirection) {

        aiReactionTimer = reactionTime;
        aiPreviousDirection = direction;

    }

    aiReactionTimer -= dt;

    if (aiReactionTimer <= 0) {

        aiReactionTimer = reactionTime;

        if (velocity.z < 0) {

            const errorX =
                (Math.random() * 2 - 1) *
                config.error;

            const errorY =
                (Math.random() * 2 - 1) *
                config.error * 0.4;

            aiTargetX = clamp(
                ball.position.x + errorX,
                -2.8,
                2.8
            );

            aiTargetY = clamp(
                ball.position.y + errorY,
                2.25,
                4
            );

        } else {

            aiTargetX = 0;
            aiTargetY = 2.7;

        }

    }

    computer.position.x += clamp(
        aiTargetX - computer.position.x,
        -speed * dt,
        speed * dt
    );

    computer.position.y += clamp(
        aiTargetY - computer.position.y,
        -config.verticalSpeed * dt,
        config.verticalSpeed * dt
    );

}

// =============================================
// REBATIDAS
// =============================================
// =============================================
// NARRAÇÃO E TORCIDA — AVANÇAR MOUSE ARENA
// =============================================

let lastVoiceTime = -Infinity;

const arenaPhrases = {

    encouragement: [
        "Vamos! Você consegue!",
        "Pra cima!",
        "Não desista!",
        "Mostre sua habilidade!",
        "Vamos, campeão!",
        "Acredite na vitória!",
        "Concentração e velocidade!"
    ],

    fire: [
        "Que cortada espetacular!",
        "Ataque de fogo!",
        "Que potência!"
    ],

    defense: [
        "Defesa impressionante!",
        "Que reflexo!",
        "Defesa perfeita!"
    ],

    point: [
        "Excelente jogada!",
        "Que ponto incrível!",
        "Sensacional!",
        "A torcida vai à loucura!"
    ],

    victory: [
        "Temos um campeão!",
        "Uma vitória espetacular!",
        "Parabéns, campeão do Avançar!"
    ]

};

function arenaSpeak(category, priority = false) {

    if ("speechSynthesis" in window) {

        speechSynthesis.cancel();

    }

}
// =============================================
// PÚBLICO 3D — AVANÇAR MOUSE ARENA
// =============================================

const crowd = [];

let crowdCelebrationUntil = 0;

const crowdColors = [
    0x15803d,
    0x22c55e,
    0xffffff,
    0x1e293b,
    0x2563eb,
    0xf59e0b,
    0xdc2626
];

const skinColors = [
    0xf1c27d,
    0xe0ac69,
    0xc68642,
    0x8d5524,
    0xffdbac
];

// Geometrias compartilhadas para melhor desempenho

const crowdHeadGeometry =
    new THREE.SphereGeometry(0.13, 8, 6);

const crowdBodyGeometry =
    new THREE.BoxGeometry(0.30, 0.38, 0.22);

const crowdArmGeometry =
    new THREE.BoxGeometry(0.09, 0.32, 0.09);

function createSpectator(x, y, z, side) {

    const person = new THREE.Group();

    const shirtColor = crowdColors[
        Math.floor(Math.random() * crowdColors.length)
    ];

    const skinColor = skinColors[
        Math.floor(Math.random() * skinColors.length)
    ];

    const shirtMaterial =
        new THREE.MeshStandardMaterial({
            color: shirtColor
        });

    const skinMaterial =
        new THREE.MeshStandardMaterial({
            color: skinColor
        });

    // Corpo

    const body = new THREE.Mesh(
        crowdBodyGeometry,
        shirtMaterial
    );

    body.position.y = 0.20;

    person.add(body);

    // Cabeça

    const head = new THREE.Mesh(
        crowdHeadGeometry,
        skinMaterial
    );

    head.position.y = 0.53;

    person.add(head);

    // Braços

    const leftArm = new THREE.Mesh(
        crowdArmGeometry,
        shirtMaterial
    );

    leftArm.position.set(-0.21, 0.20, 0);

    person.add(leftArm);

    const rightArm = new THREE.Mesh(
        crowdArmGeometry,
        shirtMaterial
    );

    rightArm.position.set(0.21, 0.20, 0);

    person.add(rightArm);

    // Posicionamento

    person.position.set(x, y, z);

    person.rotation.y =
        side === -1
            ? Math.PI / 2
            : -Math.PI / 2;

    scene.add(person);

    crowd.push({
        person,
        leftArm,
        rightArm,
        baseY: y,
        phase: Math.random() * Math.PI * 2
    });

}

// Preencher os dois lados da arena

function createArenaCrowd() {

    // Limpar espectadores anteriores

    crowd.forEach(spectator => {

        scene.remove(spectator.person);

    });

    crowd.length = 0;

    // Ocupar todos os assentos existentes

    for (const side of [-1, 1]) {

        for (let row = 0; row < 5; row++) {

            const x = side * (6.5 + row * 1.1);

            const height = 0.5 + row * 0.65;

            for (let seat = 0; seat < 20; seat += 2) {

                const z = -10.5 + seat * 0.9;

                const y = height + 0.155;

                createSpectator(x, y, z, side);

            }

        }

    }

}

// EXECUTAR A CRIAÇÃO DO PÚBLICO

createArenaCrowd();

// =============================================
// ANIMAÇÃO DA TORCIDA
// =============================================

function celebrateCrowd(duration = 2500) {

    crowdCelebrationUntil =
        performance.now() + duration;

}
// =============================================
// OLA DA TORCIDA
// =============================================

let crowdWaveStart = 0;
let crowdWaveUntil = 0;
let nextCrowdWave = 0;

function updateCrowdWave() {

    const now = performance.now();

    if (now >= nextCrowdWave) {

        crowdWaveStart = now;
        crowdWaveUntil = now + 4500;
        nextCrowdWave = now + 15000;

    }

    if (now >= crowdWaveUntil) return;

    const progress =
        (now - crowdWaveStart) / 4500;

    const wavePosition =
        -12 + progress * 24;

    crowd.forEach(spectator => {

        const distance = Math.abs(
            spectator.person.position.z -
            wavePosition
        );

        if (distance < 2.2) {

            const strength = Math.cos(
                distance / 2.2 * Math.PI / 2
            );

            spectator.person.position.y =
                spectator.baseY + strength * 0.35;

            spectator.leftArm.rotation.z =
                -2.8 * strength;

            spectator.rightArm.rotation.z =
                2.8 * strength;

        }

    });

}
let lastCrowdUpdate = 0;
function updateCrowd() {
    const crowdNow = performance.now();

if (crowdNow - lastCrowdUpdate < 50) return;

lastCrowdUpdate = crowdNow;

    const now = performance.now();

    const celebrating =
        now < crowdCelebrationUntil;

    const time = now * 0.004;

    crowd.forEach(spectator => {

        const movement = Math.sin(
            time + spectator.phase
        );

        if (celebrating) {

            spectator.person.position.y =
                spectator.baseY +
                Math.abs(movement) * 0.22;

            spectator.leftArm.rotation.z =
                -2.5 + movement * 0.35;

            spectator.rightArm.rotation.z =
                2.5 - movement * 0.35;

        } else {

            spectator.person.position.y =
                spectator.baseY +
                movement * 0.015;

            spectator.leftArm.rotation.z =
                -0.15 + movement * 0.05;

            spectator.rightArm.rotation.z =
                0.15 - movement * 0.05;

        }

    });

}
// =============================================
// BALÕES DE FALA DA TORCIDA
// =============================================

let activeCrowdBubble = null;
let crowdBubbleUntil = 0;
let nextCrowdPhrase = 0;

const crowdPhrases = [

    "VAI, CAMPEÃO!",
    "PRA CIMA!",
    "BOAAAA!",
    "VAMOS, AVANÇAR!",
    "VOCÊ CONSEGUE!",
    "NÃO DESISTA!",
    "QUE JOGADA!",
    "VAI COM TUDO!",
    "ISSO!",
    "BORA VENCER!",
    "ACREDITA!",
    "VAMOS! VAMOS!"

];

function removeCrowdBubble() {

    if (!activeCrowdBubble) return;

    activeCrowdBubble.removeFromParent();

    activeCrowdBubble.material.map.dispose();
    activeCrowdBubble.material.dispose();

    activeCrowdBubble = null;

}

function showCrowdBubble() {

    if (!crowd.length) return;

    removeCrowdBubble();

    const spectator = crowd[
        Math.floor(Math.random() * crowd.length)
    ];

    const phrase = crowdPhrases[
        Math.floor(Math.random() * crowdPhrases.length)
    ];

    const textureCanvas =
        document.createElement("canvas");

    textureCanvas.width = 512;
    textureCanvas.height = 128;

    const ctx = textureCanvas.getContext("2d");

    // Fundo do balão

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 90, 20);
    ctx.fill();

    // Ponta do balão

    ctx.beginPath();
    ctx.moveTo(235, 95);
    ctx.lineTo(256, 120);
    ctx.lineTo(277, 95);
    ctx.closePath();
    ctx.fill();

    // Texto

    ctx.fillStyle = "#123b28";
    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(phrase, 256, 53, 470);

    const texture =
        new THREE.CanvasTexture(textureCanvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.SpriteMaterial({

        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false

    });

    const bubble = new THREE.Sprite(material);

    bubble.scale.set(2.5, 0.625, 1);

    bubble.position.set(0, 1.15, 0);

    bubble.renderOrder = 100;

    spectator.person.add(bubble);

    activeCrowdBubble = bubble;

    crowdBubbleUntil = performance.now() + 2800;

}

function updateCrowdBubbles() {

    const now = performance.now();

    if (
        activeCrowdBubble &&
        now >= crowdBubbleUntil
    ) {

        removeCrowdBubble();

    }

    if (now >= nextCrowdPhrase) {

        showCrowdBubble();

        nextCrowdPhrase =
            now + 3500 + Math.random() * 2500;

    }

}
// =============================================
// SISTEMA DE ÁUDIO — AVANÇAR MOUSE ARENA
// =============================================

const arenaAudio = {

    crowd: new Audio("audio-arena/crowd.mp3"),

    cheer: new Audio("audio-arena/cheer.mp3"),

    applause: new Audio("audio-arena/applause.mp3"),

    whistle: new Audio("audio-arena/whistle.mp3"),

    music: new Audio("audio-arena/music.mp3"),

    victory: new Audio("audio-arena/victory.mp3")

};

// =============================================
// CONFIGURAÇÃO DE VOLUME
// =============================================

arenaAudio.crowd.volume = 0.35;
arenaAudio.cheer.volume = 0.65;
arenaAudio.applause.volume = 0.55;
arenaAudio.whistle.volume = 0.30;
arenaAudio.music.volume = 0.18;
arenaAudio.victory.volume = 0.75;

// Reprodução contínua

arenaAudio.crowd.loop = true;
arenaAudio.music.loop = true;

// Preparar os arquivos

Object.values(arenaAudio).forEach(audio => {

    audio.preload = "none";

});

// =============================================
// REPRODUZIR EFEITO SONORO
// =============================================

function playArenaAudio(name) {
    return;

    const audio = arenaAudio[name];

    if (!audio) return;

    audio.currentTime = 0;

    audio.play().catch(error => {

        console.warn("Áudio da arena:", name, error);

    });

}

// =============================================
// INICIAR ATMOSFERA DO CAMPEONATO
// =============================================

function startArenaAudio() {
    return;

    arenaAudio.crowd.play().catch(console.warn);

    arenaAudio.music.play().catch(console.warn);

}

// =============================================
// PAUSAR ÁUDIOS
// =============================================

function pauseArenaAudio() {

    Object.values(arenaAudio).forEach(audio => {

        audio.pause();

    });

}

// =============================================
// ENCERRAR ÁUDIOS
// =============================================

function stopArenaAudio() {

    Object.values(arenaAudio).forEach(audio => {

        audio.pause();

        audio.currentTime = 0;

    });

}

// =============================================
// INTENSIDADE DINÂMICA DA TORCIDA
// =============================================
// =============================================
// CONFIGURAÇÕES DE ÁUDIO
// =============================================

const musicVolumeInput =
    document.getElementById("musicVolume");

const crowdVolumeInput =
    document.getElementById("crowdVolume");

const effectsVolumeInput =
    document.getElementById("effectsVolume");

const muteArenaButton =
    document.getElementById("muteArenaButton");

let arenaMuted = false;

let arenaVolume = {
    music: 0.18,
    crowd: 0.35,
    effects: 0.70
};

try {

    const savedVolume = JSON.parse(
        localStorage.getItem("avancarArenaVolume")
    );

    if (savedVolume) {

        arenaVolume = {
            ...arenaVolume,
            ...savedVolume
        };

    }

} catch (error) {

    console.warn("Configuração de áudio indisponível.");

}

musicVolumeInput.value = arenaVolume.music * 100;
crowdVolumeInput.value = arenaVolume.crowd * 100;
effectsVolumeInput.value = arenaVolume.effects * 100;

function applyArenaVolume() {

    const multiplier = arenaMuted ? 0 : 1;

    arenaAudio.music.volume =
        arenaVolume.music * multiplier;

    arenaAudio.crowd.volume =
        arenaVolume.crowd * multiplier;

    arenaAudio.cheer.volume =
        arenaVolume.crowd * multiplier;

    arenaAudio.applause.volume =
        arenaVolume.crowd * multiplier;

    arenaAudio.whistle.volume =
        arenaVolume.effects * multiplier;

    arenaAudio.victory.volume =
        arenaVolume.effects * multiplier;

}

function saveArenaVolume() {

    try {

        localStorage.setItem(
            "avancarArenaVolume",
            JSON.stringify(arenaVolume)
        );

    } catch (error) {

        console.warn("Não foi possível salvar o volume.");

    }

}

musicVolumeInput.addEventListener("input", () => {

    arenaVolume.music =
        Number(musicVolumeInput.value) / 100;

    applyArenaVolume();
    saveArenaVolume();

});

crowdVolumeInput.addEventListener("input", () => {

    arenaVolume.crowd =
        Number(crowdVolumeInput.value) / 100;

    applyArenaVolume();
    saveArenaVolume();

});

effectsVolumeInput.addEventListener("input", () => {

    arenaVolume.effects =
        Number(effectsVolumeInput.value) / 100;

    applyArenaVolume();
    saveArenaVolume();

});

muteArenaButton.addEventListener("click", () => {

    arenaMuted = !arenaMuted;

    muteArenaButton.textContent = arenaMuted
        ? "🔇 Ativar som"
        : "🔊 Silenciar";

    applyArenaVolume();

});

applyArenaVolume();
function updateArenaAudio() {

    const intensity = Math.min(hits / 40, 1);

    const multiplier = arenaMuted ? 0 : 1;

    arenaAudio.crowd.volume = Math.min(
        1,
        arenaVolume.crowd *
        (0.8 + intensity * 0.5)
    ) * multiplier;

    arenaAudio.music.volume = Math.min(
        1,
        arenaVolume.music *
        (0.85 + intensity * 0.3)
    ) * multiplier;

}
// =============================================
// CÂMERA DINÂMICA — CHAMPIONSHIP EDITION
// =============================================

const cameraBasePosition = camera.position.clone();

let cameraShakeUntil = 0;
let cameraShakeDuration = 0;
let cameraShakeIntensity = 0;

function shakeCamera(intensity = 0.10, duration = 350) {

    cameraShakeIntensity = intensity;
    cameraShakeDuration = duration;

    cameraShakeUntil =
        performance.now() + duration;

}

function updateDynamicCamera() {

    const remaining =
        cameraShakeUntil - performance.now();

    camera.position.copy(cameraBasePosition);

    if (remaining > 0) {

        const strength =
            cameraShakeIntensity *
            (remaining / cameraShakeDuration);

        camera.position.x +=
            (Math.random() - 0.5) * strength;

        camera.position.y +=
            (Math.random() - 0.5) * strength;

        camera.position.z +=
            (Math.random() - 0.5) * strength;

    }

    camera.lookAt(0, 2.1, -1.0);

}
// =============================================
// SLOW MOTION — CHAMPIONSHIP EDITION
// =============================================

let slowMotionUntil = 0;

const SLOW_MOTION_FACTOR = 1.0;

function activateSlowMotion(duration = 650) {

    slowMotionUntil =
        performance.now() + duration;

}

function getGameTimeScale() {

    if (performance.now() < slowMotionUntil) {

        return SLOW_MOTION_FACTOR;

    }

    return 1;

}
// =============================================
// TELÃO ELETRÔNICO — AVANÇAR MOUSE ARENA
// =============================================

const scoreboardCanvas = document.createElement("canvas");

scoreboardCanvas.width = 1024;
scoreboardCanvas.height = 384;

const scoreboardCtx = scoreboardCanvas.getContext("2d");

const scoreboardTexture =
    new THREE.CanvasTexture(scoreboardCanvas);

scoreboardTexture.colorSpace = THREE.SRGBColorSpace;

const scoreboardMaterial =
    new THREE.MeshBasicMaterial({
        map: scoreboardTexture
    });

const stadiumScoreboard = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 2.25),
    scoreboardMaterial
);

stadiumScoreboard.position.set(0, 7.8, -11);

scene.add(stadiumScoreboard);

// =============================================
// ATUALIZAR PLACAR ELETRÔNICO
// =============================================
let lastStadiumScore = "";
function updateStadiumScoreboard() {
const currentScore =
    `${playerScore}-${computerScore}`;

if (currentScore === lastStadiumScore) return;

lastStadiumScore = currentScore;
    const ctx = scoreboardCtx;

    // Fundo

    ctx.fillStyle = "#07140e";
    ctx.fillRect(0, 0, 1024, 384);

    // Moldura verde

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 1012, 372);

    ctx.textAlign = "center";

    // Título

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 38px Arial";

    ctx.fillText(
        "AVANÇAR CHAMPIONSHIP",
        512,
        65
    );

    // Jogador

    ctx.fillStyle = "#22c55e";
    ctx.font = "bold 32px Arial";
    ctx.fillText("JOGADOR", 256, 130);

    // Computador

    ctx.fillStyle = "#60a5fa";
    ctx.fillText("ADVERSÁRIO", 768, 130);

    // Pontuação

    ctx.font = "bold 140px monospace";

    ctx.fillStyle = "#22c55e";
    ctx.fillText(playerScore, 256, 275);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(":", 512, 265);

    ctx.fillStyle = "#60a5fa";
    ctx.fillText(computerScore, 768, 275);

    // Rodapé

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 25px Arial";

    ctx.fillText(
        "PRECISÃO • VELOCIDADE • CONTROLE",
        512,
        345
    );

    scoreboardTexture.needsUpdate = true;

}
// =============================================
// BANDEIRAS ANIMADAS DO INSTITUTO AVANÇAR
// =============================================

const arenaFlags = [];

const flagCanvas = document.createElement("canvas");

flagCanvas.width = 512;
flagCanvas.height = 256;

const flagCtx = flagCanvas.getContext("2d");

// Fundo verde institucional

flagCtx.fillStyle = "#14532d";
flagCtx.fillRect(0, 0, 512, 256);

// Faixas brancas

flagCtx.fillStyle = "#ffffff";
flagCtx.fillRect(0, 15, 512, 12);
flagCtx.fillRect(0, 229, 512, 12);

// Nome do Instituto

flagCtx.textAlign = "center";
flagCtx.fillStyle = "#ffffff";
flagCtx.font = "bold 80px Arial";
flagCtx.fillText("AVANÇAR", 256, 135);

flagCtx.font = "bold 25px Arial";
flagCtx.fillText("CHAMPIONSHIP", 256, 180);

const flagTexture =
    new THREE.CanvasTexture(flagCanvas);

flagTexture.colorSpace = THREE.SRGBColorSpace;

const flagMaterial =
    new THREE.MeshStandardMaterial({
        map: flagTexture,
        side: THREE.DoubleSide,
        roughness: 0.8
    });

function createArenaFlag(x, y, z) {

    const group = new THREE.Group();

    // Mastro

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.035, 0.035, 2.5, 8
        ),
        new THREE.MeshStandardMaterial({
            color: 0xd1d5db,
            metalness: 0.7
        })
    );

    pole.position.y = 1.25;

    group.add(pole);

    // Tecido da bandeira

    const geometry =
        new THREE.PlaneGeometry(
            1.8, 0.9, 12, 6
        );

    geometry.translate(0.9, 0, 0);

    const flag = new THREE.Mesh(
        geometry,
        flagMaterial
    );

    flag.position.y = 1.95;

    group.add(flag);

    group.position.set(x, y, z);

    scene.add(group);

    arenaFlags.push({
        flag,
        original: geometry.attributes.position.array.slice(),
        phase: Math.random() * Math.PI * 2
    });

}

// Posicionar bandeiras nos dois lados

for (const side of [-1, 1]) {

    for (const z of [-9, -4, 1, 6]) {

        createArenaFlag(
            side * 10.9,
            3.3,
            z
        );

    }

}

// =============================================
// ANIMAÇÃO DO TECIDO
// =============================================
let lastFlagUpdate = 0;
function updateArenaFlags() {
    const now = performance.now();

if (now - lastFlagUpdate < 50) return;

lastFlagUpdate = now;

    const time = performance.now() * 0.004;

    arenaFlags.forEach(item => {

        const positions =
            item.flag.geometry.attributes.position;

        for (let i = 0; i < positions.count; i++) {

            const x = item.original[i * 3];

            const wave = Math.sin(
                x * 4 - time + item.phase
            );

            positions.setZ(
                i,
                wave * x * 0.15
            );

        }

        positions.needsUpdate = true;

        item.flag.geometry.computeVertexNormals();

    });

}
// =============================================
// ILUMINAÇÃO ESPORTIVA DINÂMICA
// =============================================

const stadiumLights = [];

let stadiumLightUntil = 0;

const stadiumLightColor = new THREE.Color(0xffffff);

for (const side of [-1, 1]) {

    for (const z of [-7, 0, 7]) {

        const light = new THREE.SpotLight(
            0xffffff,
            35,
            30,
            Math.PI / 5,
            0.65,
            2
        );

        light.position.set(
            side * 8,
            10,
            z
        );

        light.target.position.set(
            0,
            2,
            z * 0.4
        );

        light.castShadow = false;

        scene.add(light);
        scene.add(light.target);

        stadiumLights.push(light);

    }

}

// =============================================
// EFEITOS LUMINOSOS ESPECIAIS
// =============================================

function flashStadiumLights(color, duration = 600) {

    stadiumLightColor.setHex(color);

    stadiumLightUntil =
        performance.now() + duration;

}

function updateStadiumLights() {

    const active =
        performance.now() < stadiumLightUntil;

    stadiumLights.forEach(light => {

        light.color.setHex(
            active
                ? stadiumLightColor.getHex()
                : 0xffffff
        );

        light.intensity = active ? 65 : 35;

    });

}
// =============================================
// CONTAGEM REGRESSIVA DO CAMPEONATO
// =============================================

let countdownUntil = 0;
let lastCountdownNumber = -1;

function startArenaCountdown() {

    countdownUntil = performance.now() + 3000;

    lastCountdownNumber = -1;

}

function updateArenaCountdown() {

    if (!countdownUntil) return false;

    const remaining = Math.ceil(
        (countdownUntil - performance.now()) / 1000
    );

    if (remaining <= 0) {

        countdownUntil = 0;

        showPowerAlert("🏓 JÁ!", "#22c55e");

        playSound(1100, 0.35, 0.20, "triangle");

        playArenaAudio("cheer");

        celebrateCrowd(2000);

        return false;

    }

    if (remaining !== lastCountdownNumber) {

        lastCountdownNumber = remaining;

        showPowerAlert(
            String(remaining),
            "#ffffff"
        );

        playSound(440, 0.15, 0.15, "sine");

    }

    return true;

}
// =============================================
// SISTEMA DE REPLAY — AVANÇAR CHAMPIONSHIP
// =============================================

const replayFrames = [];

const REPLAY_DURATION = 3000;
const REPLAY_INTERVAL = 33;

let lastReplayCapture = 0;

let replayActive = false;
let replayStartTime = 0;
let replayPlaybackFrames = [];
let replaySavedState = null;

function captureReplayFrame() {

    if (replayActive) return;

    const now = performance.now();

    if (now - lastReplayCapture < REPLAY_INTERVAL) return;

    lastReplayCapture = now;

    replayFrames.push({

        time: now,

        ball: ball.position.clone(),

        player: player.position.clone(),

        computer: computer.position.clone(),

        playerRotation: player.rotation.z,

        fire: fireActive,

        defense: defenseActive,

        enemyDefense: enemyDefenseActive

    });

    while (
        replayFrames.length &&
        now - replayFrames[0].time > REPLAY_DURATION
    ) {

        replayFrames.shift();

    }

}

function startArenaReplay() {

    if (replayFrames.length < 15) return;

    replayPlaybackFrames = replayFrames.slice();

    replaySavedState = {

        ball: ball.position.clone(),

        player: player.position.clone(),

        computer: computer.position.clone(),

        playerRotation: player.rotation.z,

        fire: fireActive,

        defense: defenseActive,

        enemyDefense: enemyDefenseActive

    };

    replayActive = true;

    replayStartTime = performance.now();

    showPowerAlert(
        "🎥 REPLAY — MELHOR JOGADA",
        "#facc15"
    );

}

function stopArenaReplay() {

    if (replaySavedState) {

        ball.position.copy(replaySavedState.ball);

        player.position.copy(replaySavedState.player);

        computer.position.copy(replaySavedState.computer);

        player.rotation.z =
            replaySavedState.playerRotation;

        fireActive = replaySavedState.fire;

        defenseActive = replaySavedState.defense;

        enemyDefenseActive =
            replaySavedState.enemyDefense;

    }

    replayActive = false;

    replaySavedState = null;

    replayPlaybackFrames = [];

    replayFrames.length = 0;

}

function updateArenaReplay() {

    if (!replayActive) return false;

    const elapsed =
        (performance.now() - replayStartTime) * 0.5;

    const firstTime = replayPlaybackFrames[0].time;

    const index = replayPlaybackFrames.findIndex(
        frame => frame.time - firstTime >= elapsed
    );

    if (index === -1) {

        stopArenaReplay();

        return false;

    }

    const frame = replayPlaybackFrames[index];

    ball.position.copy(frame.ball);

    player.position.copy(frame.player);

    computer.position.copy(frame.computer);

    player.rotation.z = frame.playerRotation;

    fireAura.visible = frame.fire;

    fireLight.visible = frame.fire;

    ball.material.color.setHex(
        frame.fire ? 0xff6600 : 0xffe44d
    );

    playerShield.visible = frame.defense;

    enemyShield.visible = frame.enemyDefense;

    return true;

}
function hitBall(paddle, direction) {

    paddleSound();

    const isPlayer = direction === -1;

    const wasFire = fireActive;

    const protectedHit = wasFire && (
        isPlayer
            ? defenseActive
            : enemyDefenseActive
    );

    // Bloquear cortada de fogo

    if (wasFire && !protectedHit) {

        scorePoint(lastHitter);
        return;

    }

    if (protectedHit) {
        flashStadiumLights(0x38bdf8, 500);
        shakeCamera(0.12, 300);
        playArenaAudio("applause");
playArenaAudio("whistle");
        celebrateCrowd(2000);
            arenaSpeak("defense", true);

        showPowerAlert(
            "🛡️ DEFESA PERFEITA!",
            "#38bdf8"
        );

        playSound(950, 0.25, 0.15, "triangle");

    }

    fireActive = false;
    defenseActive = false;
    enemyDefenseActive = false;

    const impact = clamp(
        ball.position.x - paddle.position.x,
        -0.65,
        0.65
    );

    // POTÊNCIA DINÂMICA DA REBATIDA

const swingSpeed = isPlayer
    ? Math.max(0, -paddleVelocityZ) * 1.8
      + Math.abs(paddleVelocityX) * 0.25
    : 0;

const swingPower = clamp(
    swingSpeed * 0.35,
    0,
    7
);

let speed = clamp(
    7.5 + hits * 0.08 + swingPower,
    7.5,
    16
);

    let specialAttack = false;

    // =====================================
    // PODER DO JOGADOR
    // =====================================

    if (isPlayer) {

        hits++;

        lastHitter = "player";

        const selectedRacket = ARENA_RACKETS.find(
    racket => racket.id === arenaSelectedRacket
);

if (!selectedRacket || !selectedRacket.power) {

    powerEnergy = 0;
    fireArmed = false;

} else if (fireArmed) {

    specialAttack = true;
    fireArmed = false;

} else {

    powerEnergy = Math.min(
        POWER_MAX,
        powerEnergy + POWER_GAIN
    );

}

    } else {

        // =================================
        // PODER DO COMPUTADOR
        // =================================

        lastHitter = "computer";

       if (arenaMultiplayer.ativo) {

    // ADVERSÁRIO HUMANO

    if (enemyFireArmed) {

        specialAttack = true;

        enemyFireArmed = false;

    } else {

        enemyEnergy = Math.min(
            POWER_MAX,
            enemyEnergy + POWER_GAIN
        );

    }

} else {

    // ADVERSÁRIO CONTROLADO PELA IA

    enemyEnergy = Math.min(
        POWER_MAX,
        enemyEnergy + POWER_GAIN
    );

    if (
        enemyEnergy >= POWER_MAX &&
        Math.random() < currentDifficulty.fireChance
    ) {

        specialAttack = true;

        enemyEnergy = 0;

    }

}

    }

    // =====================================
    // ATIVAR CORTADA DE FOGO
    // =====================================

    if (specialAttack) {
        flashStadiumLights(0xff4500, 600);
        shakeCamera(0.18, 450);
        playArenaAudio("cheer");
        celebrateCrowd(1800);
            arenaSpeak("fire", true);

        fireActive = true;
        speed = FIRE_SPEED;

        playSound(180, 0.35, 0.20, "sawtooth");

        if (isPlayer) {

            showPowerAlert(
                "🔥 FIRE SMASH!",
                "#ff6600"
            );

            // Chance de defesa do computador

            if (Math.random() < currentDifficulty.defenseChance) {

                enemyDefenseActive = true;

                enemyDefenseUntil =
                    performance.now() + 1500;

            }

           } else {

            activateSlowMotion(650);

            showPowerAlert(
                "⚠️ BOLA DE FOGO! CLIQUE DIREITO!",
                "#ff4500"
            );

        }

    }

    ball.position.z =
    paddle.position.z + direction * 0.2;

    // Calcular trajetória até o lado adversário

    const landingZ = direction * 3.4;

    // DIRECIONAMENTO DINÂMICO

const swingDirection = isPlayer
    ? clamp(paddleVelocityX * 0.045, -0.8, 0.8)
    : 0;

const landingX = clamp(
    impact * 3.2 + swingDirection,
    -2.2,
    2.2
);

    const flightTime =
        Math.abs(
            landingZ - ball.position.z
        ) / speed;

    velocity.z = direction * speed;

    velocity.x =
        (landingX - ball.position.x) /
        flightTime;

    velocity.y = (

        TABLE_HEIGHT +
        BALL_RADIUS -
        ball.position.y +

        0.5 * GRAVITY *
        flightTime * flightTime

    ) / flightTime;

    // Garantir altura suficiente sobre a rede

    const netTime =
        Math.abs(ball.position.z) / speed;

    const minimumVerticalSpeed = (

        TABLE_HEIGHT +
        NET_HEIGHT +
        BALL_RADIUS +
        0.15 -
        ball.position.y +

        0.5 * GRAVITY *
        netTime * netTime

    ) / netTime;

    velocity.y = Math.max(
        velocity.y,
        minimumVerticalSpeed
    );

    bounced = false;

    updatePowerBar();

}

// =============================================
// PONTUAÇÃO
// =============================================

function scorePoint(winner) {
    const shouldReplay =
    fireActive &&
    winner === "player" &&
    lastHitter === "player";
    if (winner === "player") {

    playArenaAudio("cheer");

} else {

    playArenaAudio("applause");

}
    celebrateCrowd(2500);
        if (winner === "player") {

        arenaSpeak("point");

    } else {

        arenaSpeak("encouragement");

    }
        pointSound(winner === "player");

    if (winner === "player") {

        playerScore++;

    } else {

        computerScore++;

    }

    updateStats();

    if (
        playerScore >= WIN_SCORE ||
        computerScore >= WIN_SCORE
    ) {

        finishMatch();

  } else {

    resetBall();

    if (shouldReplay) {

        startArenaReplay();

    } else {

        replayFrames.length = 0;

    }

}

}

function opponentOf(name) {

    return name === "player"
        ? "computer"
        : "player";

}

// =============================================
// FÍSICA DA BOLA
// =============================================

function updateBall(dt) {
        // FÍSICA CENTRALIZADA NO HOST

    if (
        arenaMultiplayer.ativo &&
        !arenaMultiplayer.host
    ) {

        return;

    }

    const previousX = ball.position.x;
const previousY = ball.position.y;
const previousZ = ball.position.z;

    velocity.y -= GRAVITY * dt;

    ball.position.addScaledVector(
        velocity,
        dt
    );

    const p = ball.position;

    // Colisão com a rede

    if (
        previousZ * p.z <= 0 &&
        Math.abs(p.x) <= 2.7 &&
        p.y - BALL_RADIUS <
            TABLE_HEIGHT + NET_HEIGHT
    ) {

        netSound();
scorePoint(opponentOf(lastHitter));
return;

    }

    // Quique sobre a mesa

    const insideTable =

        Math.abs(p.x) <= TABLE_WIDTH / 2 &&

        Math.abs(p.z) <= TABLE_LENGTH / 2;

    if (
        insideTable &&
        previousY >= TABLE_HEIGHT + BALL_RADIUS &&
        p.y <= TABLE_HEIGHT + BALL_RADIUS &&
        velocity.y < 0
    ) {

        const correctSide =
            lastHitter === "player"
                ? p.z < 0
                : p.z > 0;

        if (!correctSide) {

            scorePoint(opponentOf(lastHitter));
            return;

        }

        if (bounced) {

            scorePoint(lastHitter);
            return;

        }

        bounced = true;
        bounceSound();

        p.y = TABLE_HEIGHT + BALL_RADIUS;

        velocity.y = Math.max(
            3.2,
            Math.abs(velocity.y) * 0.78
        );

    }

// =============================================
// COLISÃO CONTÍNUA COM AS RAQUETES
// =============================================

const activePaddle =
    velocity.z > 0 ? player : computer;

const isPlayer = activePaddle === player;

const paddleZ = activePaddle.position.z;

const oldPaddleZ = isPlayer
    ? previousPlayerZ
    : paddleZ;

const collisionOffset =
    Math.sign(velocity.z) * (BALL_RADIUS + 0.065);

const collisionZ = paddleZ - collisionOffset;

const oldCollisionZ =
    oldPaddleZ - collisionOffset;

// DISTÂNCIA RELATIVA ENTRE BOLA E RAQUETE

const previousDistance =
    previousZ - oldCollisionZ;

const currentDistance =
    p.z - collisionZ;

const crossedPaddle = isPlayer
    ? previousDistance < 0 && currentDistance >= 0
    : previousDistance > 0 && currentDistance <= 0;

if (crossedPaddle && bounced) {

    const fraction = clamp(
        -previousDistance /
        (currentDistance - previousDistance),
        0,
        1
    );

    // Ponto exato do contato

    const impactX =
        previousX + (p.x - previousX) * fraction;

    const impactY =
        previousY + (p.y - previousY) * fraction;

    const contactPaddleX = isPlayer
    ? previousPlayerX +
      (player.position.x - previousPlayerX) * fraction
    : activePaddle.position.x;

const contactPaddleY = isPlayer
    ? previousPlayerY +
      (player.position.y - previousPlayerY) * fraction
    : activePaddle.position.y;

const dx = impactX - contactPaddleX;
const dy = impactY - contactPaddleY;

    const shieldActive = isPlayer
        ? defenseActive
        : enemyDefenseActive;

    const radiusX = shieldActive ? 1.4 : 0.70;
    const radiusY = shieldActive ? 1.4 : 0.76;

    const contact =
        (dx * dx) / (radiusX * radiusX) +
        (dy * dy) / (radiusY * radiusY);

    if (contact <= 1) {

        // Posicionar a bola no ponto de impacto

        const impactZ =
    previousZ + (p.z - previousZ) * fraction;

p.set(impactX, impactY, impactZ);

        // Executar a rebatida

        hitBall(activePaddle, isPlayer ? -1 : 1);

        // Completar o deslocamento restante

        const remainingTime = dt * (1 - fraction);

        p.addScaledVector(velocity, remainingTime);

        return;
    }
}

    // Bola fora da mesa

    if (
        Math.abs(p.z) > 7 ||
        Math.abs(p.x) > 6 ||
        p.y < 0.3
    ) {

        scorePoint(
            bounced
                ? lastHitter
                : opponentOf(lastHitter)
        );

    }

}

// =============================================
// ESTATÍSTICAS
// =============================================

function updateStats() {
    updateStadiumScoreboard();

    document.getElementById(
        "playerOneScore"
    ).textContent = playerScore;

    document.getElementById(
        "playerTwoScore"
    ).textContent = computerScore;

    document.getElementById(
        "hitCount"
    ).textContent = hits;

    document.getElementById(
        "ballSpeed"
    ).textContent =
        Math.round(velocity.length() * 3.6) + " km/h";

    document.getElementById(
    "difficulty"
).textContent = currentDifficulty.name;

    const minutes = Math.floor(elapsedTime / 60);
    const seconds = Math.floor(elapsedTime % 60);

    document.getElementById(
        "matchTime"
    ).textContent =

        String(minutes).padStart(2, "0") +

        ":" +

        String(seconds).padStart(2, "0");

}

// =============================================
// AJUSTAR TAMANHO DA ARENA
// =============================================
// =============================================
// SISTEMA DE TELA CHEIA
// =============================================

const fullscreenButton =
    document.getElementById("fullscreenButton");

fullscreenButton.addEventListener("click", async () => {

    try {

        if (!document.fullscreenElement) {

            await gameScreen.requestFullscreen();

        } else {

            await document.exitFullscreen();

        }

    } catch (error) {

        console.error("Erro na tela cheia:", error);

    }

});

document.addEventListener("fullscreenchange", () => {

    const active =
        document.fullscreenElement === gameScreen;

    document.body.classList.toggle(
        "arena-fullscreen",
        active
    );

    fullscreenButton.textContent = active
        ? "⛶ Sair da tela cheia"
        : "⛶ Tela cheia";

    requestAnimationFrame(resizeArena);

});
function resizeArena() {

    // Permitir que o CSS controle as dimensões

    canvas.style.height = "";

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (width <= 0 || height <= 0) return;

    // Ajustar a resolução do motor 3D

    renderer.setSize(width, height, false);

    // Ajustar a proporção da câmera

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.render(scene, camera);

}

window.addEventListener("resize", resizeArena);
document.addEventListener("fullscreenchange", () => {

    requestAnimationFrame(resizeArena);

});

// =============================================
// ANIMAÇÃO PRINCIPAL
// =============================================
// INTERPOLAÇÃO MULTIPLAYER

const arenaBolaAlvo = new THREE.Vector3();

let arenaBolaAlvoAtiva = false;
function animate(timestamp) {

    requestAnimationFrame(animate);

    const dt = lastTime

        ? Math.min(
            (timestamp - lastTime) / 1000,
            0.033
        )

        : 0;

    lastTime = timestamp;

    if (!running || paused || finished) return;
if (updateArenaCountdown()) {

    updateCrowd();

    updateArenaFlags();

    updateStadiumLights();

    renderer.render(scene, camera);

    return;

}
    elapsedTime += dt;
    updateCrowd();
    updateCrowdWave();
    updateArenaFlags();
    updateStadiumLights();
    updateArenaAudio();
    updateCrowdBubbles();
    updateDynamicCamera();
        if (elapsedTime > 5) {

        arenaSpeak("encouragement");

    }
    updatePowerEffects();

    // CONTROLE RESPONSIVO DA RAQUETE
previousPlayerX = player.position.x;
previousPlayerY = player.position.y;
previousPlayerZ = player.position.z;
const paddleResponse = 1 - Math.exp(-55 * dt);

const paddleDeltaX = targetX - player.position.x;
// AJUSTE AUTOMÁTICO DA ALTURA

// ALTURA SEGURA DA RAQUETE

const minimumPaddleHeight =
    TABLE_HEIGHT + 1.20;

targetY = velocity.z > 0
    ? clamp(
        ball.position.y,
        minimumPaddleHeight,
        4.2
    )
    : minimumPaddleHeight;

const paddleDeltaY = targetY - player.position.y;
const paddleDeltaZ = targetZ - player.position.z;
// VELOCIDADE REAL DA RAQUETE

const safeDt = Math.max(dt, 0.001);

const instantVelocityX =
    paddleDeltaX * paddleResponse / safeDt;

const instantVelocityY =
    paddleDeltaY * paddleResponse / safeDt;

const velocitySmoothing =
    1 - Math.exp(-25 * dt);

paddleVelocityX +=
    (instantVelocityX - paddleVelocityX) *
    velocitySmoothing;

paddleVelocityY +=
    (instantVelocityY - paddleVelocityY) *
    velocitySmoothing;

player.position.x += paddleDeltaX * paddleResponse;
player.position.y += paddleDeltaY * paddleResponse;
// IMPEDIR QUE A RAQUETE ATRAVESSE A MESA

player.position.y = Math.max(
    player.position.y,
    TABLE_HEIGHT + 1.20
);
// MOVIMENTO DE ATAQUE E DEFESA

const previousPaddleZ = player.position.z;

player.position.z +=
    paddleDeltaZ * paddleResponse;

paddleVelocityZ =
    (player.position.z - previousPaddleZ) /
    Math.max(dt, 0.001);

// Inclinação natural durante o movimento

const targetRotation = clamp(
    -0.15 - paddleDeltaX * 0.22,
    -0.50,
    0.35
);

player.rotation.z +=
    (targetRotation - player.rotation.z) *
    (1 - Math.exp(-20 * dt));

    updateComputer(dt);

// SUAVIZAÇÃO DA BOLA MULTIPLAYER

if (
    arenaMultiplayer.ativo &&
    !arenaMultiplayer.host &&
    arenaBolaAlvoAtiva
) {
    const suavizacao = 1 - Math.exp(-25 * dt);

    ball.position.lerp(
        arenaBolaAlvo,
        suavizacao
    );
}

captureReplayFrame();

    if (serveDelay > 0) {

        serveDelay -= dt;

    } else {

        // Subdivisões para melhorar as colisões.

        const steps = 4;

        for (let i = 0; i < steps; i++) {

            if (!running || serveDelay > 0) break;

            updateBall(
    (dt * getGameTimeScale()) / steps
);

        }

    }

    updateStats();

    renderer.render(scene, camera);

}

// =============================================
// PREPARAR PARTIDA
// =============================================

function prepareMatch() {
    arenaBolaAlvoAtiva = false;
arenaBolaAlvo.set(0, 0, 0);
    currentDifficulty =
    difficultySettings[arenaDifficulty.value] ||
    difficultySettings.intermediate;

document.getElementById("difficulty").textContent =
    currentDifficulty.name;
    stopArenaReplay();

lastReplayCapture = 0;
    countdownUntil = 0;
lastCountdownNumber = -1;
    clearVictoryCelebration();
    cameraShakeUntil = 0;

updateDynamicCamera();
        powerEnergy = 0;
enemyEnergy = 0;

fireArmed = false;
enemyFireArmed = false;

fireActive = false;

defenseActive = false;
enemyDefenseActive = false;

defenseUntil = 0;
enemyDefenseUntil = 0;

arenaMultiplayer.ultimoEnvio = 0;

arenaMultiplayer.adversario.x = 0;
arenaMultiplayer.adversario.y = 2.7;
arenaMultiplayer.adversario.z = -4.8;

    document.getElementById("powerAlert")
        ?.classList.remove("visible");

    updatePowerBar();

    running = false;
    paused = false;
    finished = false;

    playerScore = 0;
    computerScore = 0;

    hits = 0;
    elapsedTime = 0;

    targetX = 0;
    targetY = 2.7;
targetZ = 4.8;

paddleVelocityX = 0;
paddleVelocityY = 0;
paddleVelocityZ = 0;

player.position.set(0, 2.7, 4.8);
    computer.position.set(0, 2.7, -4.8);

    resetBall();

    updateStats();

    pauseButton.disabled = true;
    pauseButton.textContent = "Pausar";

    resizeArena();

}

// =============================================
// FINALIZAR PARTIDA
// =============================================
// =============================================
// COMEMORAÇÃO DE VITÓRIA
// =============================================

const confettiParticles = [];

let victoryUntil = 0;

const victoryColors = [
    0x22c55e,
    0xffffff,
    0xffd700,
    0x15803d
];

const confettiGeometry =
    new THREE.PlaneGeometry(0.12, 0.18);

const confettiMaterials = victoryColors.map(color =>
    new THREE.MeshBasicMaterial({
        color: color,
        side: THREE.DoubleSide
    })
);

function clearVictoryCelebration() {

    confettiParticles.forEach(particle => {

        scene.remove(particle);

    });

    confettiParticles.length = 0;

    victoryUntil = 0;

    mainLight.color.setHex(0xffffff);

}

function startVictoryCelebration() {

    clearVictoryCelebration();

    victoryUntil = performance.now() + 6000;

    mainLight.color.setHex(0xffd580);

    for (let i = 0; i < 180; i++) {

        const particle = new THREE.Mesh(
            confettiGeometry,
            confettiMaterials[i % victoryColors.length]
        );

        particle.position.set(
            (Math.random() - 0.5) * 18,
            5 + Math.random() * 5,
            (Math.random() - 0.5) * 18
        );

        particle.userData.speed =
            0.8 + Math.random() * 2;

        particle.userData.phase =
            Math.random() * Math.PI * 2;

        scene.add(particle);

        confettiParticles.push(particle);

    }

}

function updateVictoryCelebration(dt) {

    if (!victoryUntil) return;

    if (performance.now() >= victoryUntil) {

        clearVictoryCelebration();

        return;

    }

    confettiParticles.forEach(particle => {

        particle.position.y -=
            particle.userData.speed * dt;

        particle.position.x += Math.sin(
            performance.now() * 0.003 +
            particle.userData.phase
        ) * dt * 0.4;

        particle.rotation.x += dt * 3;

        particle.rotation.z += dt * 2;

        if (particle.position.y < 0) {

            particle.position.y = 9;

        }

    });

}
function finishMatch() {
    stopArenaAudio();

if (playerScore >= WIN_SCORE) {

    playArenaAudio("victory");
    startVictoryCelebration();
    flashStadiumLights(0xffd700, 6000);

} else {

    playArenaAudio("applause");

}
    celebrateCrowd(6000);
        if (playerScore >= WIN_SCORE) {

        arenaSpeak("victory", true);

    } else {

        arenaSpeak("encouragement", true);

    }

    running = false;
    finished = true;
    paused = false;

    pauseButton.disabled = true;

    overlayTitle.textContent =
        playerScore >= WIN_SCORE
            ? "🏆 VOCÊ VENCEU!"
            : "FIM DE PARTIDA";

    overlayMessage.textContent =
        `Placar final: ${playerScore} x ${computerScore}`;

    startButton.textContent = "JOGAR NOVAMENTE";

    overlay.classList.remove("hidden");

}

// =============================================
// ABRIR TREINAMENTO
// =============================================
// ==========================================
// NAVEGAÇÃO — GALERIA DE RAQUETES
// ==========================================

const racketGalleryScreen =
    document.getElementById("racketGalleryScreen");

const racketGalleryButton =
    document.getElementById("racketGalleryButton");

const backFromRacketsButton =
    document.getElementById("backFromRacketsButton");
// ==========================================
// CARREGAR CATÁLOGO DE RAQUETES
// ==========================================

let arenaUniqueWins = 0;
// ==========================================
// ATUALIZAR RAQUETE EQUIPADA
// ==========================================
// ==========================================
// NOMES DOS PODERES ELEMENTAIS
// ==========================================

function arenaUpdatePowerNames() {

    const racket = arenaGetSelectedRacket();

    const powers = {

        inferno: ["🔥 Fire Smash", "🔥 Fire Shield"],

        thunder: ["⚡ Thunder Strike", "⚡ Electric Shield"],

        frost: ["❄️ Ice Smash", "🧊 Ice Shield"],

        hurricane: ["🌪️ Wind Strike", "🌪️ Wind Shield"],

        shadow: ["🌑 Shadow Ball", "🌑 Shadow Shield"],

        solar: ["☀️ Solar Blast", "☀️ Solar Shield"],

        magnetic: ["🧲 Magnetic Curve", "🧲 Magnetic Shield"],

        crystal: ["💎 Crystal Strike", "💎 Crystal Shield"],

        meteor: ["☄️ Meteor Impact", "☄️ Meteor Shield"],

        gravity: ["🌌 Gravity Ball", "🌌 Gravity Shield"]

    };

    const names = powers[racket.name.toLowerCase()] ||
        ["Sem ataque especial", "Sem defesa especial"];

    const attack = document.getElementById("arenaAttackName");

    const defense = document.getElementById("arenaDefenseName");

    if (attack) attack.textContent = names[0];

    if (defense) defense.textContent = names[1];

}
function arenaUpdateEquippedRacket() {
arenaUpdatePowerNames();
    const racket = arenaGetSelectedRacket();

    document.getElementById(
        "equippedRacketName"
    ).textContent = racket.name;

    document.getElementById(
        "equippedRacketPower"
    ).textContent = racket.power
        ? "⚡ Poder: " + racket.power.toUpperCase()
        : "Raquete clássica";

    const preview = document.getElementById(
        "equippedRacketPreview"
    );

    const color =
        "#" + racket.color.toString(16).padStart(6, "0");

    preview.innerHTML = `

        <div class="equipped-racket-model
            ${racket.power ? "special" : ""}">

            <div class="racket-preview
                power-${racket.power || "classico"}">

                <div class="racket-aura"></div>

                <div class="racket-particles"></div>

                <div style="
                    width: 75px;
                    height: 90px;
                    background: ${color};
                    border: 4px solid #cbd5e1;
                    border-radius: 50% 50% 40% 40%;
                    position: relative;
                    box-shadow: 0 0 20px ${color}88;
                    z-index: 2;
                ">

                    <div style="
                        position: absolute;
                        width: 20px;
                        height: 35px;
                        background: #8b5e3c;
                        bottom: -30px;
                        left: 50%;
                        transform: translateX(-50%);
                        border-radius: 4px;
                    "></div>

                </div>

            </div>

        </div>

    `;

    const panel = preview.closest(
        ".equipped-racket-panel"
    );

    if (panel) {

        panel.style.borderColor = color;

        panel.style.background = `
            radial-gradient(
                ellipse at center,
                ${color}33,
                #0f172a 75%
            )
        `;

        panel.style.boxShadow =
            "0 0 25px " + color + "33";

    }

}
function arenaRenderRackets() {

    const classicGrid =
        document.getElementById("classicRacketsGrid");

    const specialGrid =
        document.getElementById("specialRacketsGrid");

    classicGrid.innerHTML = "";
    specialGrid.innerHTML = "";

    ARENA_RACKETS.forEach(racket => {

        const special = racket.power !== null;

        const locked =
    special && arenaUniqueWins < ARENA_UNLOCK_WINS;

const trainingOnly = locked;

        const selected =
            racket.id === arenaSelectedRacket;

        const color =
            "#" + racket.color.toString(16).padStart(6, "0");

        const card = document.createElement("div");

        card.className = "racket-card";
card.dataset.racket = racket.id;

card.dataset.power = racket.power || "classico";
        if (special) card.classList.add("special");

        if (locked) card.classList.add("locked");

        if (selected) card.classList.add("selected");

        card.innerHTML = `

           <div class="racket-preview power-${racket.power || "classico"}">

    <div class="racket-aura"></div>

    <div class="racket-particles"></div>

                <div style="
                    width: 75px;
                    height: 90px;
                    background: ${color};
                    border-radius: 50% 50% 40% 40%;
                    border: 4px solid #cbd5e1;
                    position: relative;
                    box-shadow: 0 0 20px ${color}55;
                ">

                    <div style="
                        position: absolute;
                        width: 20px;
                        height: 35px;
                        background: #8b5e3c;
                        bottom: -30px;
                        left: 50%;
                        transform: translateX(-50%);
                        border-radius: 4px;
                    "></div>

                </div>

            </div>

            <h3>${racket.name}</h3>

            <p>
                ${special
                    ? "⚡ " + racket.power.toUpperCase()
                    : "Raquete clássica"}
            </p>

            <button
                type="button"
                class="racket-equip-button"
                ${selected ? "disabled" : ""}
            >

                ${selected
    ? "✓ EQUIPADA"
    : locked
        ? "EQUIPAR PARA TREINO"
        : "EQUIPAR"}

            </button>

        `;
// EQUIPAR RAQUETE SELECIONADA

const equipButton =
    card.querySelector(".racket-equip-button");

equipButton.addEventListener("click", async () => {

    const feedback = document.getElementById(
        "racketGalleryFeedback"
    );

    equipButton.disabled = true;

    try {

        // Raquetes bloqueadas: somente treinamento

        if (locked) {

            arenaSelectedRacket = racket.id;

            arenaApplyRacket(player, racket.id);

            arenaUpdateEquippedRacket();

            arenaRenderRackets();

            feedback.textContent =
                "⚠️ " + racket.name +
                " equipada somente para treinamento.";

            return;
        }

        // Salvar raquete autorizada no Supabase

        const { data, error } = await supabaseClient.rpc(
            "mouse_arena_equipar_raquete",
            {
                p_raquete_id: racket.id
            }
        );

        if (error) {
            throw error;
        }

        if (!data?.sucesso) {
            throw new Error("Não foi possível equipar a raquete.");
        }

        // Atualizar equipamento permanente

        arenaOnline.perfil.raquete_id = data.raquete_id;

        arenaSelectedRacket = data.raquete_id;

        arenaApplyRacket(player, arenaSelectedRacket);

        arenaUpdateEquippedRacket();

        arenaRenderRackets();

        feedback.textContent =
            "✓ " + racket.name +
            " equipada e salva com sucesso!";

    } catch (error) {

        console.error("Erro ao equipar raquete:", error);

        feedback.textContent =
            "❌ " + (error.message || "Erro ao salvar raquete.");

    } finally {

        equipButton.disabled = false;

    }

});
        if (special) {

            specialGrid.appendChild(card);

        } else {

            classicGrid.appendChild(card);

        }

    });

}
// ABRIR GALERIA

racketGalleryButton.addEventListener("click", () => {

    mainMenu.classList.remove("active");

    racketGalleryScreen.classList.add("active");
    arenaRenderRackets();
arenaUpdateEquippedRacket();
});

// VOLTAR AO MENU PRINCIPAL

backFromRacketsButton.addEventListener("click", () => {

    racketGalleryScreen.classList.remove("active");

    mainMenu.classList.add("active");

});
soloButton.addEventListener("click", () => {
        arenaMultiplayer.ativo = false;

    WIN_SCORE = 10;

    startButton.disabled = false;

    mainMenu.classList.remove("active");

    gameScreen.classList.add("active");

    prepareMatch();
    arenaApplyRacket(player, arenaSelectedRacket);

    overlayTitle.textContent =
        "TABLE TENNIS 3D";

    overlayMessage.textContent =
        "Movimente o mouse para controlar a raquete e rebater a bola.";

    startButton.textContent = "INICIAR PARTIDA";

    overlay.classList.remove("hidden");

});

// =============================================
// INICIAR OU CONTINUAR
// =============================================
if (elapsedTime === 0) {

    startArenaCountdown();

}
startButton.addEventListener("click", () => {

    if (arenaMultiplayer.ativo) return;

    if (!paused) {

        prepareMatch();

    }

    paused = false;
    running = true;
    startArenaAudio();

    pauseButton.disabled = false;

    pauseButton.textContent = "Pausar";

    overlay.classList.add("hidden");

});

// =============================================
// PAUSAR
// =============================================

function pauseMatch() {
        if (arenaMultiplayer.ativo) return;
    pauseArenaAudio();

    if (!running || finished || paused) return;

    paused = true;

    overlayTitle.textContent =
        "PARTIDA PAUSADA";

    overlayMessage.textContent =
        "Clique para continuar.";

    startButton.textContent = "CONTINUAR";

    pauseButton.textContent = "Continuar";

    overlay.classList.remove("hidden");

}

pauseButton.addEventListener("click", () => {
        if (arenaMultiplayer.ativo) return;

    if (paused) {

        paused = false;

        pauseButton.textContent = "Pausar";

        overlay.classList.add("hidden");

    } else {

        pauseMatch();

    }

});

document.addEventListener(
    "visibilitychange",
    () => {

        if (document.hidden) {

            pauseMatch();

        }

    }
);

// =============================================
// SAIR
// =============================================

exitButton.addEventListener("click", () => {
        if (arenaMultiplayer.ativo) {

        if (!finished) {

            alert(
                "Aguarde o encerramento da partida online."
            );

        } else {

            alert(
                "Aguarde a confirmação do resultado."
            );

        }

        return;

    }
    if ("speechSynthesis" in window) {

        speechSynthesis.cancel();

    }
    stopArenaReplay();
    stopArenaAudio();
    running = false;
    paused = false;

    gameScreen.classList.remove("active");

    mainMenu.classList.add("active");

});

// =============================================
// INICIALIZAÇÃO
// =============================================

prepareMatch();

requestAnimationFrame(animate);
// =============================================
// MONITOR DE DESEMPENHO — AVANÇAR MOUSE ARENA
// =============================================

const fpsMonitor = document.createElement("div");

fpsMonitor.style.cssText = `
    position: absolute;
    top: 12px;
    right: 12px;
    background: rgba(0, 0, 0, 0.75);
    color: #22c55e;
    padding: 8px 12px;
    border-radius: 6px;
    font-family: monospace;
    font-size: 13px;
    font-weight: bold;
    z-index: 100;
    pointer-events: none;
`;

fpsMonitor.textContent = "FPS: --";

canvas.parentElement.style.position = "relative";
canvas.parentElement.appendChild(fpsMonitor);

let fpsFrames = 0;
let fpsLastUpdate = performance.now();

function monitorArenaFPS(now) {

    fpsFrames++;

    const elapsed = now - fpsLastUpdate;

    if (elapsed >= 1000) {

        const fps = Math.round(
            fpsFrames * 1000 / elapsed
        );

        fpsMonitor.textContent = `FPS: ${fps}`;

        fpsMonitor.style.color =
            fps >= 55 ? "#22c55e" :
            fps >= 30 ? "#facc15" :
            "#ef4444";

        fpsFrames = 0;
        fpsLastUpdate = now;
    }

    requestAnimationFrame(monitorArenaFPS);
}

requestAnimationFrame(monitorArenaFPS);
// =============================================
// TELA CHEIA AUTOMÁTICA
// =============================================

startButton.addEventListener("click", async () => {

    if (!document.fullscreenElement) {

        try {

            await gameScreen.requestFullscreen();

        } catch (error) {

            console.warn(
                "Não foi possível ativar a tela cheia.",
                error
            );

        }

    }

});

exitButton.addEventListener("click", () => {

    if (document.fullscreenElement) {

        document.exitFullscreen().catch(console.warn);

    }

});