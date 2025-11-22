import { signOut } from "firebase/auth";
import { auth } from "./firebaseConfig.js";

export function logout() {
    document.getElementById("app").innerHTML = `
        <div style="
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            font-size: 24px;
        ">
            Cerrando sesión...
        </div>
    `;

    signOut(auth)
        .then(() => {
            window.location.href = "login.html"; 
        })
        .catch((error) => {
            console.error("Error al cerrar sesión:", error);
            document.getElementById("app").innerHTML = `
                <div style="color: red; text-align: center; margin-top: 50px;">
                    Error al cerrar sesión: ${error.message}
                </div>
            `;
        });
}
