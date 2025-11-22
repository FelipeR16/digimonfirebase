// componentes/perfil.js
import { auth } from '../firebaseConfig.js';
import { db } from '../firebaseConfig.js';
import { doc, getDoc, updateDoc } from "firebase/firestore";

export default async function mostrarPerfil() {
    const app = document.getElementById("app");
    app.innerHTML = `
        <h2>Perfil del Usuario</h2>

        <div>
            <label>Nombre</label>
            <input id="perfilNombre" type="text" class="input"/>
        </div>

        <div>
            <label>Fecha de nacimiento</label>
            <input id="perfilFecha" type="date" class="input"/>
        </div>

        <div>
            <label>Teléfono</label>
            <input id="perfilTelefono" type="text" class="input"/>
        </div>

        <button id="btnActualizarPerfil">Guardar cambios</button>

        <p id="perfilCargando">Cargando datos...</p>
    `;

    const uid = auth.currentUser?.uid;
    if (!uid) {
        app.innerHTML = "<p>No hay usuario autenticado.</p>";
        return;
    }

    const nombreInput = document.getElementById("perfilNombre");
    const fechaInput = document.getElementById("perfilFecha");
    const telefonoInput = document.getElementById("perfilTelefono");
    const cargando = document.getElementById("perfilCargando");
    const btnActualizar = document.getElementById("btnActualizarPerfil");

    try {
        const docRef = doc(db, "usuarios", uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            nombreInput.value = data.nombre || "";
            fechaInput.value = data.fecha || "";
            telefonoInput.value = data.telefono || "";
        } else {
            cargando.innerText = "Usuario no encontrado";
        }
    } catch (error) {
        console.error(error);
        cargando.innerText = "Error al cargar datos";
    }

    cargando.style.display = "none";

    btnActualizar.addEventListener("click", async () => {
        try {
            const docRef = doc(db, "usuarios", uid);
            await updateDoc(docRef, {
                nombre: nombreInput.value,
                fecha: fechaInput.value,
                telefono: telefonoInput.value,
            });

            alert("Datos actualizados correctamente");
        } catch (error) {
            console.error(error);
            alert("Error al actualizar");
        }
    });
}
