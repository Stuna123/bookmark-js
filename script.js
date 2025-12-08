import { initializeApp } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, deleteDoc, updateDoc, doc, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDo5JVMZHSOgQKl9g3xS77YKXAHVVnG_UA",
    authDomain: "bookmark-f152e.firebaseapp.com",
    projectId: "bookmark-f152e",
    storageBucket: "bookmark-f152e.firebasestorage.app",
    messagingSenderId: "281860869024",
    appId: "1:281860869024:web:d47e42abae028c801472c5"
};


// === Initialisation ===
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const colRef = collection(db, "bookmarks");

// Sélecteurs principaux
const categoryList = document.querySelector(".category-list");
const categorySpan = document.querySelectorAll(".category-list span");
const cards = document.querySelector(".cards");
const addForm = document.querySelector(".add");
const searchInput = document.querySelector("#search");
const linkInput = document.querySelector("#link");

// le bouton principal
const bookmarkBtn = document.querySelector("#bookmark"); 

// Mode sombre/clair
const themeToggle = document.querySelector("#theme-toggle");

// Variable pour savoir si on est en mode édition
let editMode = false;
let editId = null;

// Changement de couleur
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");

    // Changer l'icone selon le thème
    const icon = themeToggle.querySelector("i");
    document.body.classList.contains("dark-mode") ? icon.classList.replace("bi-moon", "bi-sun") : icon.classList.replace("bi-sun", "bi-moon")
    //if(document.body.classList.contains("dark-mode")) {
    //    icon.classList.replace("bi-moon", "bi-sun");
    //} else {

    //}
})

// Ajouter ou Mettre à jour un bookmark
addForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const link = addForm.link.value;
    const title = addForm.title.value;
    const category = addForm.category.value;

    // Vérification regex    
    const urlRegex = /^(https?:\/\/)([\w.-]+\.[a-zA-Z]{2,})(\/.*)?$/;

    if(!urlRegex.test(link)) {
        alert("Please, write a valid URL, it must start with http:// or https://");
        return;
    }

    // Cas 1 : Mode ajout normal
    if (!editMode) {
        await addDoc(colRef, {
            link,
            title,
            category,
            createdAt: serverTimestamp()
        });

        bookmarkBtn.classList.remove("update");

    } else {
        // Cas 2 : Mode édition
        const docRef = doc(db, "bookmarks", editId);
        await updateDoc(docRef, {
            link,
            title,
            category,
            updatedAt: serverTimestamp()
        });

        // Reset mode
        editMode = false;
        editId = null;
        bookmarkBtn.value = "Bookmark";
        bookmarkBtn.classList.remove("update");
    }

    // Réinitialiser le formulaire et recharger les cartes
    addForm.reset();
    showCard();
});

// Suppression / Édition
cards.addEventListener("click", async (event) => {
    // Supprimer un bookmark
    if (event.target.classList.contains("delete")) {
        const id = event.target.dataset.id;
        const deleteRef = doc(db, "bookmarks", id);
        await deleteDoc(deleteRef);
        event.target.closest(".card").remove();
    }

    // Modifier un bookmark
    if (event.target.classList.contains("edit")) {
        const id = event.target.dataset.id;

        // Si on clique à nouveau sur "Modifier" alors qu'on est déjà en mode édition
        if(editMode && editId === id) {
            // Annuler le mode edition
            editMode = false;
            editId = null;
            addForm.reset();
            bookmarkBtn.value = "Bookmark";
            bookmarkBtn.classList.remove("update");

            return;
        }
        
        //const docRef = doc(db, "bookmarks", id);

        // Charger les données depuis Firestore
        const snapshot = await getDocs(query(colRef, where("__name__", "==", id)));
        snapshot.forEach((document) => {
            const data = document.data();
            // Remplir le formulaire avec les anciennes valeurs
            addForm.link.value = data.link;
            addForm.title.value = data.title;
            addForm.category.value = data.category;

            // Passer en mode édition
            editMode = true;
            editId = id;
            bookmarkBtn.value = "Update";
            bookmarkBtn.classList.add("update");

            addForm.scrollIntoView({behavior: "smooth", block:"start"})
            
        });
    }
});

// Template HTML d'une carte
function generateTemplateHTML(response, id) {
    return `
    <div class="card">
        <p class="title">${response.title}</p>
        <div class="sub-information">
            <p>
                <span class="category ${response.category}">
                    ${response.category[0].toUpperCase()}${response.category.slice(1)}
                </span>
            </p>
            <a href="${response.link}" target="_blank">
                <i class="bi bi-box-arrow-up-right website"></i>
            </a>
            <a href="https://www.google.com/search?q=${response.title}" target="_blank">
                <i class="bi bi-google search"></i>
            </a>
            <!-- ✏️ Nouveau bouton Modifier -->
            <span><i class="bi bi-pencil edit" data-id="${id}"></i></span>
            <span><i class="bi bi-trash delete" data-id="${id}"></i></span>
        </div>
    </div>`;
}

// Afficher toutes les cartes
function showCard() {
    cards.innerHTML = "";
    getDocs(colRef)
        .then(data => {
            data.docs.forEach(document => {
                cards.innerHTML += generateTemplateHTML(document.data(), document.id);
            });
        })
        .catch(error => console.log(error));
}
showCard();

// Filtrer par catégorie
function filterCards(category) {
    if (category === "all") {
        showCard();
    } else {
        const qRef = query(colRef, where("category", "==", category));
        cards.innerHTML = "";
        getDocs(qRef)
            .then(data => {
                data.docs.forEach(document => {
                    cards.innerHTML += generateTemplateHTML(document.data(), document.id);
                });
            })
            .catch(error => console.log(error));
    }
}

// Gestion du clic sur les boutons de catégorie
categoryList.addEventListener("click", event => {
    if (event.target.tagName === "SPAN") {
        filterCards(event.target.innerText.toLowerCase());
        categorySpan.forEach(span => span.classList.remove("active"));
        event.target.classList.add("active");
    }
});

// Recherche dynamique
searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase().trim();
    const allCards = document.querySelectorAll(".card");

    allCards.forEach(card => {
        const title = card.querySelector(".title").innerText.toLowerCase();
        card.style.display = title.includes(query) ? "block" : "none";
    });
});

// Examiner l'url entrer par l'utilisateur
linkInput.addEventListener("invalid", () => {
    linkInput.setCustomValidity("Write a valid URL like http:// or https://");
});

linkInput.addEventListener("input", () => {
    linkInput.setCustomValidity("");
})
