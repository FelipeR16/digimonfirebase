// componentes/original.js
import { db, auth } from "../firebaseConfig.js";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ-:.' ".split("");
const MAX_ATTEMPTS = 5;

export default function mostrarOriginal() {
    const app = document.getElementById("app");
    app.innerHTML = `
        <div class="juego-container">
            <h2>Adivina el Digimon</h2>

            <p id="stats">Cargando estadísticas...</p>

            <div id="digimonInfo" class="oculto">
                <p>ID: <span id="digimonId"></span></p>
                <img id="digimonImg" class="digimon-img"/>
            </div>

            <div id="wordContainer" class="word-container"></div>
            <div id="keyboard" class="keyboard"></div>

            <p id="attempts"></p>
            <p id="gameMessage" class="mensaje"></p>

            <button id="restartBtn" class="oculto">Jugar otra vez</button>
        </div>
    `;

    //===============================
    // ESTADOS
    //===============================

    let uid = null;
    let digimonName = "";
    let digimonImage = "";
    let digimonIndex = "";
    let guessedLetters = [];
    let wrongGuesses = 0;
    let userWin = 0;
    let userLose = 0;
    let gameOver = false;
    let gameWon = false;

    //===============================
    // CARGA USUARIO
    //===============================

    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            app.innerHTML = "<p>No estás autenticado.</p>";
            return;
        }

        uid = user.uid;
        await cargarEstadisticas();
        await obtenerDigimonRandom();
        renderKeyboard();
    });

    //===============================
    // ESTADÍSTICAS FIRESTORE
    //===============================

    async function cargarEstadisticas() {
        const ref = doc(db, "usuarios", uid);
        const snap = await getDoc(ref);

        if (!snap.exists()) {
            await setDoc(ref, { ganados: 0, perdidos: 0 });
        } else {
            const data = snap.data();
            userWin = data.ganados || 0;
            userLose = data.perdidos || 0;
        }

        document.getElementById("stats").innerText =
            `Ganados: ${userWin} | Perdidos: ${userLose}`;
    }

    async function guardarResultado(acierto) {
        const fecha = new Date().toISOString();

        const data = {
            uid,
            digimon: digimonName,
            aciertos: acierto ? 1 : 0,
            errores: acierto ? 0 : 1,
            fecha
        };

        await setDoc(doc(db, "resultados", `${uid}_${fecha}`), data);

        await updateDoc(doc(db, "usuarios", uid), {
            ganados: acierto ? userWin + 1 : userWin,
            perdidos: !acierto ? userLose + 1 : userLose
        });

        if (acierto) userWin++;
        else userLose++;

        document.getElementById("stats").innerText =
            `Ganados: ${userWin} | Perdidos: ${userLose}`;
    }

    //===============================
    // OBTENER DIGIMON
    //===============================

    async function obtenerDigimonRandom() {
        const res = await fetch("https://digimon-api.vercel.app/api/digimon");
        const data = await res.json();

        const index = Math.floor(Math.random() * data.length);
        const d = data[index];

        digimonName = d.name.toUpperCase();
        digimonImage = d.img;
        digimonIndex = index + 1;

        document.getElementById("digimonId").innerText = digimonIndex;
        document.getElementById("digimonImg").src = digimonImage;
        document.getElementById("digimonInfo").classList.remove("oculto");

        renderWord();
        renderAttempts();
    }

    //===============================
    // DIBUJAR PALABRA
    //===============================

    function renderWord() {
        const cont = document.getElementById("wordContainer");
        cont.innerHTML = "";

        digimonName.split("").forEach((letter) => {
            const span = document.createElement("span");
            span.className = "letter";

            if (guessedLetters.includes(letter) || gameOver || gameWon)
                span.innerText = letter;
            else
                span.innerText = "_";

            cont.appendChild(span);
        });
    }

    //===============================
    // TECLADO
    //===============================

    function renderKeyboard() {
        const keyboard = document.getElementById("keyboard");
        keyboard.innerHTML = "";

        ALPHABET.forEach((letter) => {
            const btn = document.createElement("button");
            btn.className = guessedLetters.includes(letter)
                ? "key key-disabled"
                : "key";

            btn.innerText = letter;

            btn.onclick = () => manejarLetra(letter);

            keyboard.appendChild(btn);
        });
    }

    //===============================
    // MANEJAR LETRA
    //===============================

    async function manejarLetra(letter) {
        if (guessedLetters.includes(letter) || gameOver || gameWon) return;

        guessedLetters.push(letter);

        if (!digimonName.includes(letter)) {
            wrongGuesses++;

            if (wrongGuesses >= MAX_ATTEMPTS) {
                gameOver = true;
                document.getElementById("gameMessage").innerText =
                    `💀 ¡Perdiste! Era: ${digimonName}`;
                await guardarResultado(false);
                mostrarBotonReiniciar();
            }
        } else {
            const todasCorrectas = digimonName
                .split("")
                .every((l) => guessedLetters.includes(l));

            if (todasCorrectas) {
                gameWon = true;
                document.getElementById("gameMessage").innerText =
                    `🎉 ¡Ganaste!`;
                await guardarResultado(true);
                mostrarBotonReiniciar();
            }
        }

        renderWord();
        renderKeyboard();
        renderAttempts();
    }

    //===============================
    // INTENTOS
    //===============================

    function renderAttempts() {
        document.getElementById("attempts").innerText =
            `Fallos: ${wrongGuesses} / ${MAX_ATTEMPTS}`;
    }

    //===============================
    // REINICIAR
    //===============================

    function mostrarBotonReiniciar() {
        document.getElementById("restartBtn").classList.remove("oculto");
        document.getElementById("restartBtn").onclick = reiniciarJuego;
    }

    async function reiniciarJuego() {
        guessedLetters = [];
        wrongGuesses = 0;
        gameOver = false;
        gameWon = false;

        document.getElementById("gameMessage").innerText = "";
        document.getElementById("restartBtn").classList.add("oculto");

        await obtenerDigimonRandom();
        renderKeyboard();
    }
}
