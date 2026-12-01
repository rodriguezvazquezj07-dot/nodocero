import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInWithPopup,
    GoogleAuthProvider,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    sendEmailVerification,
    onAuthStateChanged, 
    signOut 
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    setDoc, 
    getDoc, 
    updateDoc, 
    onSnapshot, 
    arrayUnion, 
    arrayRemove,
    deleteDoc 
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAYZZkXyYcRZde6m-pLxItt2YVB9OXmkF8",
    authDomain: "nodocero-c34ea.firebaseapp.com",
    projectId: "nodocero-c34ea",
    storageBucket: "nodocero-c34ea.firebasestorage.app",
    messagingSenderId: "182877414987",
    appId: "1:182877414987:web:cdcd37135895de4a178fce",
    measurementId: "G-C5R7TR4V7G"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

let isSignUpMode = false;
let currentUser = null;
let currentRoomId = null;
let isHost = false;
let unsubscribeRoom = null;

const authModeTitle = document.getElementById('auth-mode-title');
const authEmailInput = document.getElementById('auth-email');
const authPasswordInput = document.getElementById('auth-password');
const rememberMeContainer = document.getElementById('remember-me-container');
const rememberMeCheckbox = document.getElementById('remember-me-checkbox');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const googleLoginBtn = document.getElementById('google-login-btn');
const authToggleBtn = document.getElementById('auth-toggle-btn');
const authError = document.getElementById('auth-error');

const loginScreen = document.getElementById('login-screen');
const gameDashboard = document.getElementById('game-dashboard');
const userDisplayEmail = document.getElementById('user-display-email');
const logoutBtn = document.getElementById('logout-btn');

// Vistas de Salas
const roomMenuView = document.getElementById('room-menu-view');
const roomJoinView = document.getElementById('room-join-view');
const roomLobbyView = document.getElementById('room-lobby-view');

const createRoomBtn = document.getElementById('create-room-btn');
const joinRoomMenuBtn = document.getElementById('join-room-menu-btn');
const roomJoinBackBtn = document.getElementById('room-join-back-btn');
const roomConnectBtn = document.getElementById('room-connect-btn');
const roomLeaveBtn = document.getElementById('room-leave-btn');
const roomStartBtn = document.getElementById('room-start-btn');
const roomIdInput = document.getElementById('room-id-input');
const roomJoinError = document.getElementById('room-join-error');
const activeRoomId = document.getElementById('active-room-id');
const roomRoleIndicator = document.getElementById('room-role-indicator');
const playerCount = document.getElementById('player-count');
const playersContainer = document.getElementById('players-container');

// Cambiar entre vistas de sala
function switchRoomView(viewName) {
    roomMenuView.classList.remove('active');
    roomJoinView.classList.remove('active');
    roomLobbyView.classList.remove('active');

    if (viewName === 'menu') roomMenuView.classList.add('active');
    if (viewName === 'join') roomJoinView.classList.add('active');
    if (viewName === 'lobby') roomLobbyView.classList.add('active');
}

// Alternar modo Login / Registro
authToggleBtn.addEventListener('click', () => {
    isSignUpMode = !isSignUpMode;
    authError.textContent = '';
    if (isSignUpMode) {
        authModeTitle.textContent = 'Crear Cuenta';
        authSubmitBtn.textContent = 'Registrarse';
        authToggleBtn.textContent = '¿Ya tienes cuenta? Iniciar Sesión';
        rememberMeContainer.style.display = 'none';
    } else {
        authModeTitle.textContent = 'Iniciar Sesión';
        authSubmitBtn.textContent = 'Entrar';
        authToggleBtn.textContent = '¿No tienes cuenta? Crear cuenta';
        rememberMeContainer.style.display = 'flex';
    }
});

// Autenticación por Correo y Contraseña
authSubmitBtn.addEventListener('click', async () => {
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;
    authError.textContent = '';

    if (!email || !password) {
        authError.textContent = 'Completa todos los campos.';
        return;
    }

    try {
        const persistence = rememberMeCheckbox.checked ? browserLocalPersistence : browserSessionPersistence;
        await setPersistence(auth, persistence);

        if (isSignUpMode) {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await sendEmailVerification(userCredential.user);
            authError.style.color = '#38bdf8';
            authError.textContent = 'Cuenta creada. Revisa tu correo (noreply@nodocero-studios.com) para verificarla.';
            await signOut(auth);
        } else {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            if (!user.emailVerified) {
                authError.style.color = '#ef4444';
                authError.textContent = 'Debes verificar tu correo electrónico antes de entrar.';
                await signOut(auth);
                return;
            }
        }
    } catch (error) {
        authError.style.color = '#ef4444';
        switch (error.code) {
            case 'auth/invalid-email':
                authError.textContent = 'Correo electrónico inválido.';
                break;
            case 'auth/user-not-found':
            case 'auth/wrong-password':
            case 'auth/invalid-credential':
                authError.textContent = 'Credenciales incorrectas.';
                break;
            case 'auth/email-already-in-use':
                authError.textContent = 'El correo ya está registrado.';
                break;
            case 'auth/weak-password':
                authError.textContent = 'La contraseña debe tener al menos 6 caracteres.';
                break;
            default:
                authError.textContent = error.message;
                break;
        }
    }
});

// Autenticación con Google
googleLoginBtn.addEventListener('click', async () => {
    authError.textContent = '';
    try {
        await setPersistence(auth, browserLocalPersistence);
        await signInWithPopup(auth, googleProvider);
    } catch (error) {
        if (error.code !== 'auth/popup-closed-by-user') {
            authError.style.color = '#ef4444';
            authError.textContent = error.message;
        }
    }
});

// Observador de Estado de Sesión
onAuthStateChanged(auth, (user) => {
    if (user) {
        if (!user.emailVerified && user.providerData[0]?.providerId === 'password') {
            signOut(auth);
            return;
        }
        currentUser = user;
        loginScreen.style.display = 'none';
        gameDashboard.style.display = 'flex';
        userDisplayEmail.textContent = user.email || user.displayName || 'Usuario';
        switchRoomView('menu');
    } else {
        if (currentRoomId) leaveRoomSilently();
        currentUser = null;
        loginScreen.style.display = 'flex';
        gameDashboard.style.display = 'none';
        authEmailInput.value = '';
        authPasswordInput.value = '';
        authError.textContent = '';
    }
});

// Crear Sala P2P
createRoomBtn.addEventListener('click', async () => {
    if (!currentUser) return;
    try {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const roomRef = doc(db, "rooms", roomId);
        
        const playerData = {
            uid: currentUser.uid,
            email: currentUser.email || 'Anónimo'
        };

        await setDoc(roomRef, {
            id: roomId,
            host: currentUser.uid,
            players: [playerData],
            createdAt: Date.now(),
            status: 'waiting'
        });

        currentRoomId = roomId;
        isHost = true;
        listenToRoom(roomId);
        switchRoomView('lobby');
    } catch (error) {
        console.error("Error al crear sala:", error);
        alert("No se pudo crear la sala.");
    }
});

// Botón Menú Unirse a Sala
joinRoomMenuBtn.addEventListener('click', () => {
    roomIdInput.value = '';
    roomJoinError.textContent = '';
    switchRoomView('join');
});

// Volver al Menú
roomJoinBackBtn.addEventListener('click', () => {
    switchRoomView('menu');
});

// Conectarse a Sala Existente por ID
roomConnectBtn.addEventListener('click', async () => {
    const roomId = roomIdInput.value.trim().toUpperCase();
    roomJoinError.textContent = '';

    if (!roomId || roomId.length < 4) {
        roomJoinError.textContent = 'Introduce un ID de sala válido.';
        return;
    }

    try {
        const roomRef = doc(db, "rooms", roomId);
        const roomSnap = await getDoc(roomRef);

        if (!roomSnap.exists()) {
            roomJoinError.textContent = 'La sala no existe.';
            return;
        }

        const roomData = roomSnap.data();
        if (roomData.players.length >= 10) {
            roomJoinError.textContent = 'La sala está llena (máximo 10 usuarios).';
            return;
        }

        const playerData = {
            uid: currentUser.uid,
            email: currentUser.email || 'Anónimo'
        };

        if (!roomData.players.some(p => p.uid === currentUser.uid)) {
            await updateDoc(roomRef, {
                players: arrayUnion(playerData)
            });
        }

        currentRoomId = roomId;
        isHost = (roomData.host === currentUser.uid);
        listenToRoom(roomId);
        switchRoomView('lobby');
    } catch (error) {
        console.error("Error al unirse a sala:", error);
        roomJoinError.textContent = 'Error al conectar con la sala.';
    }
});

// Escuchar cambios en la Sala en Tiempo Real
function listenToRoom(roomId) {
    if (unsubscribeRoom) unsubscribeRoom();
    const roomRef = doc(db, "rooms", roomId);

    unsubscribeRoom = onSnapshot(roomRef, (docSnap) => {
        if (!docSnap.exists()) {
            alert("La sala fue cerrada por el Host.");
            leaveRoomSilently();
            switchRoomView('menu');
            return;
        }

        const data = docSnap.data();
        isHost = (data.host === currentUser.uid);
        renderLobby(data.players, isHost, data.id);
    });
}

// Renderizar Lobby Activo
function renderLobby(players, hostStatus, roomId) {
    activeRoomId.textContent = roomId;
    roomRoleIndicator.textContent = hostStatus ? 'Rol: Host (Anfitrión)' : 'Rol: Jugador';
    playerCount.textContent = `${players.length} / 10`;
    
    if (hostStatus) {
        roomStartBtn.style.display = 'block';
    } else {
        roomStartBtn.style.display = 'none';
    }

    playersContainer.innerHTML = '';
    players.forEach((player, index) => {
        const item = document.createElement('div');
        item.className = 'player-item';
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = `${index + 1}. ${player.email}`;
        item.appendChild(nameSpan);

        playersContainer.appendChild(item);
    });
}

// Salir de la Sala
roomLeaveBtn.addEventListener('click', async () => {
    await leaveRoom();
    switchRoomView('menu');
});

async function leaveRoom() {
    if (!currentRoomId || !currentUser) return;
    try {
        const roomRef = doc(db, "rooms", currentRoomId);
        const roomSnap = await getDoc(roomRef);

        if (roomSnap.exists()) {
            const data = roomSnap.data();
            const playerData = data.players.find(p => p.uid === currentUser.uid);

            if (data.host === currentUser.uid) {
                await deleteDoc(roomRef);
            } else if (playerData) {
                await updateDoc(roomRef, {
                    players: arrayRemove(playerData)
                });
            }
        }
    } catch (error) {
        console.error("Error al salir de la sala:", error);
    } finally {
        if (unsubscribeRoom) unsubscribeRoom();
        currentRoomId = null;
        isHost = false;
    }
}

function leaveRoomSilently() {
    if (unsubscribeRoom) unsubscribeRoom();
    currentRoomId = null;
    isHost = false;
}

// Iniciar Juego (Host)
roomStartBtn.addEventListener('click', () => {
    alert('¡Iniciando partida P2P con los jugadores conectados!');
});

// Cerrar Sesión
logoutBtn.addEventListener('click', async () => {
    try {
        await leaveRoom();
        await signOut(auth);
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    }
});

// Modal de Configuración
const settingsOpenBtn = document.getElementById('settings-open-btn');
const settingsCloseBtn = document.getElementById('settings-close-btn');
const settingsModal = document.getElementById('settings-modal');

settingsOpenBtn.addEventListener('click', () => {
    settingsModal.style.display = 'flex';
});

settingsCloseBtn.addEventListener('click', () => {
    settingsModal.style.display = 'none';
});

// Verificación de Orientación
function checkOrientation() {
    const overlay = document.getElementById('orientation-overlay');
    if (window.innerHeight > window.innerWidth) {
        overlay.style.display = 'flex';
    } else {
        overlay.style.display = 'none';
    }
}

window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', checkOrientation);
window.addEventListener('DOMContentLoaded', checkOrientation);
