import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getAuth, signInWithEmailAndPassword, signOut,
  onAuthStateChanged, createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
  getFirestore, collection, addDoc, getDocs, 
  deleteDoc, doc, query, where, updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ✅ TOUTES les variables DOM déclarées ici, avant tout le reste
const buttons = document.querySelectorAll(".navbtn");
const addBtn = document.getElementById('addBtn');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const loginSection = document.getElementById("login-section");
const appSection = document.getElementById("app-section");

const firebaseConfig = {
  apiKey: "AIzaSyCqPh8sru3AQNDCY5jHSq_R3X2fZq3rQBA",
  authDomain: "my-app-8c91d.firebaseapp.com",
  projectId: "my-app-8c91d",
  storageBucket: "my-app-8c91d.firebasestorage.app",
  messagingSenderId: "290454830243",
  appId: "1:290454830243:web:09db95ca35ede0535c5316"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  if (user) {
    loginSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    loadTasksFromFirebase();
  } else {
    loginSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    taskList.innerHTML = "";
  }
});

function createTaskRow(text, isCompleted = false, id = null) {
    const row = document.createElement('tr');
    row.className = "border-b border-gray-100 hover:bg-gray-50 transition";
    const badgeContent = isCompleted ? `<span>✓</span> Complétée` : "En cours";
    const badgeColor = isCompleted ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700";
    const textDecoration = isCompleted ? "line-through text-gray-400" : "";

    row.innerHTML = `
        <td class="p-4 text-gray-800 task-text">
            <span class="${textDecoration}">${text}</span>
        </td>
        <td class="p-4 text-center">
            <span class="status-badge px-3 py-1 text-xs font-medium ${badgeColor} rounded-full cursor-pointer select-none">
                ${badgeContent}
            </span>
        </td>
        <td class="p-4 text-right flex justify-end gap-2">
            <button class="edit-btn text-blue-500 hover:text-blue-700 font-medium transition cursor-pointer">Modifier</button>
            <button class="delete-btn text-red-500 hover:text-red-700 font-medium transition cursor-pointer px-4">Supprimer</button>
        </td>`;

    const badge = row.querySelector('.status-badge');
    const deleteBtn = row.querySelector('.delete-btn');
    const editBtn = row.querySelector('.edit-btn');
    const taskTd = row.querySelector('.task-text');

    badge.addEventListener('click', async () => {
        if (id) await updateDoc(doc(db, "tasks", id), { completed: !isCompleted });
        loadTasksFromFirebase();
    });

    deleteBtn.addEventListener('click', async () => {
        if (id) await deleteDoc(doc(db, "tasks", id));
        loadTasksFromFirebase();
    });

    editBtn.addEventListener('click', async () => {
        if (editBtn.innerText === "Modifier") {
            const currentText = taskTd.querySelector('span')?.innerText || "";
            taskTd.innerHTML = `<input type="text" class="edit-input border-b-2 border-blue-500 outline-none w-full bg-transparent" value="${currentText}">`;
            const inputField = taskTd.querySelector('.edit-input');
            inputField.focus();
            inputField.addEventListener('keypress', (e) => { if (e.key === 'Enter') editBtn.click(); });
            editBtn.innerText = "Enregistrer";
            editBtn.classList.replace("text-blue-500", "text-green-600");
        } else {
            const newText = taskTd.querySelector('.edit-input')?.value.trim();
            if (newText && id) {
                await updateDoc(doc(db, "tasks", id), { text: newText });
                loadTasksFromFirebase();
            }
        }
    });

    taskList.appendChild(row);
}

buttons.forEach(button => {
    button.classList.add("hover:bg-blue-500", "hover:text-white");
    button.addEventListener("click", () => {
        buttons.forEach(btn => btn.classList.remove("bg-blue-500", "text-white", "active"));
        button.classList.add("bg-blue-500", "text-white", "active");
        const filterValue = button.innerText.trim();
        taskList.querySelectorAll('tr').forEach(row => {
            const badge = row.querySelector('.status-badge').innerText;
            if (filterValue === 'Toutes') row.style.display = "";
            else if (filterValue === 'Complétées') row.style.display = badge.includes("Complétée") ? "" : "none";
            else if (filterValue === 'En cours') row.style.display = badge === "En cours" ? "" : "none";
        });
    });
});

addBtn.addEventListener('click', async () => {
    const taskText = taskInput.value.trim();
    if (!currentUser) { console.warn("Aucun utilisateur connecté."); return; }
    if (taskText !== "") {
        await addDoc(collection(db, "tasks"), {
            text: taskText,
            completed: false,
            userId: currentUser.uid
        });
        taskInput.value = "";
        loadTasksFromFirebase();
    }
});

taskInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addBtn.click(); });

async function loadTasksFromFirebase() {
    taskList.innerHTML = "";
    if (!currentUser) return;
    const q = query(collection(db, "tasks"), where("userId", "==", currentUser.uid));
    const snapshot = await getDocs(q);
    snapshot.forEach(docSnap => {
        const data = docSnap.data();
        createTaskRow(data.text, data.completed, docSnap.id);
    });
}

document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        document.getElementById("message").innerText = error.message;
    }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await signOut(auth);
});

document.getElementById("signupBtn").addEventListener("click", async () => {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    try {
        await createUserWithEmailAndPassword(auth, email, password);
        document.getElementById("message").innerText = "Compte créé avec succès !";
    } catch (error) {
        document.getElementById("message").innerText = error.message;
    }
});