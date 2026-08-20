const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-results");

const wishlistNavButton = document.getElementById("wishlist-nav-button");

let wishlist = [];


// ============================================================
// SEARCH
// ============================================================

searchForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const query = searchInput.value.trim();

    if (!query) {
        return;
    }

    searchResults.innerHTML = "<p>Searching...</p>";

    try {
        const response = await fetch(
            `https://api.scryfall.com/cards/search?q=${encodeURIComponent(query)}`
        );

        if (!response.ok) {
            throw new Error("No cards found.");
        }

        const data = await response.json();

        displayCards(data.data);

    } catch (error) {
        console.error(error);

        searchResults.innerHTML = `
            <p>No cards found.</p>
        `;
    }
});


// ============================================================
// DISPLAY SEARCH RESULTS
// ============================================================

async function displayCards(cards) {
    searchResults.innerHTML = "";

    const resultsGrid = document.createElement("div");
    resultsGrid.classList.add("search-results-grid");

    searchResults.appendChild(resultsGrid);

    for (const card of cards) {



        let displayCard = card;

        // If Scryfall returned an Alchemy card,
        // look up the normal version instead
        if (card.name.startsWith("A-")) {

            const normalName = card.name.substring(2);

            try {
                const response = await fetch(
                    `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(normalName)}`
                );

                if (response.ok) {
                    displayCard = await response.json();
                }

            } catch (error) {
                console.error(
                    "Could not find normal version:",
                    error
                );
            }
        }

        const cardElement = document.createElement("div");

        cardElement.classList.add("card-result");

        cardElement.innerHTML = `
            <img
                src="${getCardImage(displayCard, 0)}"
                alt="${displayCard.name}"
            >

            <div>
                <h2>${displayCard.name}</h2>

                <p>${displayCard.set_name}</p>

                <p>${displayCard.mana_cost || ""}</p>
            </div>
        `;

        cardElement.addEventListener("click", () => {
            showPrintings(displayCard);
        });

        resultsGrid.appendChild(cardElement);

    }
}


// ============================================================
// SHOW PRINTINGS
// ============================================================

async function showPrintings(card) {

    searchResults.innerHTML = "<p>Loading printings...</p>";

    try {

        // Remove A- from Alchemy card names
        const baseName = card.name.startsWith("A-")
            ? card.name.substring(2)
            : card.name;

        // Look up the non-Alchemy version
        const response = await fetch(
            `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(baseName)}`
        );

        if (!response.ok) {
            throw new Error(
                "Could not find non-Alchemy version."
            );
        }

        const normalCard = await response.json();

        // Get printings from the non-Alchemy card
        const printsResponse = await fetch(
            normalCard.prints_search_uri
        );

        if (!printsResponse.ok) {
            throw new Error(
                "Could not find printings."
            );
        }

        const data = await printsResponse.json();

        displayPrintings(data.data);

    } catch (error) {

        console.error(error);

        searchResults.innerHTML = `
            <p>Could not load printings.</p>
        `;
    }
}


// ============================================================
// DISPLAY PRINTINGS
// ============================================================

function displayPrintings(printings) {
    searchResults.innerHTML = "";

    const title = document.createElement("h2");
    title.textContent = `${printings[0].name} Printings`;

    searchResults.appendChild(title);

    const resultsGrid = document.createElement("div");
    resultsGrid.classList.add("search-results-grid");

    searchResults.appendChild(resultsGrid);

    printings.forEach(printing => {


        const cardElement = document.createElement("div");

        cardElement.classList.add("card-result");


        // Check if this is a double-sided card
        const hasTwoFaces =
            printing.card_faces &&
            printing.card_faces.length >= 2;


        cardElement.innerHTML = `

            <div class="card-image-container">

                <img
                    class="card-image"
                    src="${getCardImage(printing, 0)}"
                    alt="${printing.name}"
                >

                ${
                    hasTwoFaces
                        ? `
                            <button
                                class="flip-button"
                                type="button"
                                aria-label="Flip card"
                            >
                                <span class="material-symbols-outlined">
                                    flip_to_back
                                </span>
                            </button>
                        `
                        : ""
                }

            </div>


            <div>

                <h2>${printing.set_name}</h2>


                ${
                    printing.finishes?.includes("foil")
                        ? `
                            <label>

                                <input
                                    type="checkbox"
                                    class="foil-checkbox"
                                >

                                Foil

                            </label>
                        `
                        : ""
                }


                <button
                    class="wishlist-button"
                    type="button"
                >

                    <span class="material-symbols-outlined">
                        add
                    </span>

                </button>

            </div>

        `;


        // ====================================================
        // FLIP DOUBLE-SIDED CARD
        // ====================================================

        if (hasTwoFaces) {

            const flipButton =
                cardElement.querySelector(".flip-button");

            const cardImage =
                cardElement.querySelector(".card-image");

            let currentFace = 0;


            flipButton.addEventListener("click", (event) => {

                // Prevent the click from doing anything else
                event.stopPropagation();

                currentFace =
                    currentFace === 0 ? 1 : 0;


                cardImage.src =
                    getCardImage(
                        printing,
                        currentFace
                    );


                const icon =
                    flipButton.querySelector("span");


                if (currentFace === 0) {

                    icon.textContent =
                        "flip_to_back";

                } else {

                    icon.textContent =
                        "flip_to_front";

                }

            });

        }


        // ====================================================
        // WISHLIST BUTTON
        // ====================================================

        const wishlistButton =
            cardElement.querySelector(
                ".wishlist-button"
            );


        wishlistButton.addEventListener(
            "click",
            (event) => {

                // Prevent unwanted click behavior
                event.stopPropagation();


                wishlistButton.classList.toggle(
                    "selected"
                );


                if (
                    wishlistButton.classList.contains(
                        "selected"
                    )
                ) {

                    // Change + to check
                    wishlistButton
                        .querySelector("span")
                        .textContent = "check";


                    const foilCheckbox =
                        cardElement.querySelector(
                            ".foil-checkbox"
                        );


                    wishlist.push({

                        id: printing.id,

                        name: printing.name,

                        set_name: printing.set_name,

                        set: printing.set,

                        collector_number:
                            printing.collector_number,

                        image:
                            getCardImage(
                                printing,
                                0
                            ),

                        foil:
                            foilCheckbox
                                ? foilCheckbox.checked
                                : false,

                        quantity: 1

                    });


                } else {

                    // Change check back to +
                    wishlistButton
                        .querySelector("span")
                        .textContent = "add";


                    // Remove this exact printing
                    wishlist =
                        wishlist.filter(
                            item =>
                                item.id !== printing.id
                        );

                }

            }
        );


        resultsGrid.appendChild(cardElement);


    });
}


// ============================================================
// DISPLAY WISHLIST
// ============================================================

function displayWishlist() {
    searchResults.innerHTML = "";

    const title = document.createElement("h2");
    title.textContent = "My Wishlist";
    searchResults.appendChild(title);


    // Buttons
    const wishlistActions = document.createElement("div");
    wishlistActions.classList.add("wishlist-actions");


    const downloadButton = document.createElement("button");
    downloadButton.id = "download-wishlist-button";
    downloadButton.type = "button";

    downloadButton.innerHTML = `
        <span class="material-symbols-outlined">
            download
        </span>
        Download Text
    `;

    downloadButton.addEventListener("click", () => {
        downloadWishlist();
    });

    wishlistActions.appendChild(downloadButton);


    const pdfButton = document.createElement("button");
    pdfButton.id = "pdf-wishlist-button";
    pdfButton.type = "button";

    pdfButton.innerHTML = `
        <span class="material-symbols-outlined">
            picture_as_pdf
        </span>
        Save as PDF
    `;

    pdfButton.addEventListener("click", () => {
        window.print();
    });

    wishlistActions.appendChild(pdfButton);


    searchResults.appendChild(wishlistActions);


    // Empty wishlist
    if (wishlist.length === 0) {
        const message = document.createElement("p");
        message.textContent = "Your wishlist is empty.";

        searchResults.appendChild(message);

        return;
    }


    // Card grid
    const wishlistGrid = document.createElement("div");
    wishlistGrid.classList.add("wishlist-grid");


    wishlist.forEach(card => {

        const cardElement = document.createElement("div");

        cardElement.classList.add(
            "card-result",
            "wishlist-card"
        );


        cardElement.innerHTML = `
            <img
                src="${card.image}"
                alt="${card.name}"
            >

            <div class="wishlist-card-info">

                <h2>${card.name}</h2>

                <p>
                    Set: ${card.set_name}
                </p>

                <p>
                    ${card.foil ? "Foil" : "Non-Foil"}
                </p>

                <button
                    class="remove-wishlist-button"
                    type="button"
                >
                    Remove
                </button>

            </div>
        `;


        const removeButton =
            cardElement.querySelector(
                ".remove-wishlist-button"
            );


        removeButton.addEventListener("click", () => {

            wishlist = wishlist.filter(
                item => item.id !== card.id
            );

            displayWishlist();
        });


        wishlistGrid.appendChild(cardElement);
    });


    searchResults.appendChild(wishlistGrid);
}





// ============================================================
// GO TO WISHLIST
// ============================================================

wishlistNavButton.addEventListener(
    "click",
    () => {
        displayWishlist();
    }
);


// ============================================================
// GET CARD IMAGE
// ============================================================

function getCardImage(
    card,
    faceIndex = 0
) {

    // Double-sided card
    if (
        card.card_faces?.[faceIndex]
            ?.image_uris?.normal
    ) {

        return card
            .card_faces[faceIndex]
            .image_uris
            .normal;
    }


    // Normal card
    return card.image_uris?.normal || "";
}


// ============================================================
// DOWNLOAD WISHLIST
// ============================================================

function downloadWishlist() {

    if (wishlist.length === 0) {

        alert(
            "Your wishlist is empty."
        );

        return;
    }


    const wishlistText =
        wishlist
            .map(card => {

                const quantity =
                    card.quantity || 1;


                const setCode =
                    card.set
                        ? card.set.toUpperCase()
                        : "";


                const collectorNumber =
                    card.collector_number || "";


                const foil =
                    card.foil
                        ? " *F*"
                        : "";


                return `${quantity} ${card.name} (${setCode}) ${collectorNumber}${foil}`;

            })
            .join("\n");


    const blob =
        new Blob(
            [wishlistText],
            {
                type:
                    "text/plain;charset=utf-8"
            }
        );


    const url =
        URL.createObjectURL(blob);


    const link =
        document.createElement("a");


    link.href = url;

    link.download =
        "mtg-wishlist.txt";


    document.body.appendChild(
        link
    );


    link.click();


    document.body.removeChild(
        link
    );


    URL.revokeObjectURL(
        url
    );
}
