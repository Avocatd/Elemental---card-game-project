document.addEventListener("DOMContentLoaded", function () {
    function getCardInfo(matchID, playerID) {
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function () {
            if (this.readyState == 4 && this.status == 200) {
                var cardData = JSON.parse(this.responseText);
                console.log(cardData);
                displayCards(cardData);
            }
        };
        xhttp.open("GET", "/getPlayerCardsId/match/" + matchID + "/player/" + playerID, true);
        xhttp.send();
    }

    function displayCards(cardData) {
        const cardContainer = document.getElementById('card');
        cardContainer.innerHTML = ""; // Clear previous content

        cardData.forEach(element => {
            const cardElement = document.createElement('button');
            cardElement.classList.add('card-item');
            cardElement.textContent = element.element_name + "/" + element.card_number;
            cardElement.addEventListener('click', function () {
                PlayCard(element.card_id);
            });
            cardContainer.appendChild(cardElement);
        });
    }

    function PlayCard(cardID) {
        profile(function (playerinfo) {
            var matchID = document.getElementById("matchID").innerText;
            console.log("Match ID:", matchID); // Log matchID to check its value
            match(matchID, function (matchData) {
                var playerID = playerinfo.player_id;
    
                var xhttp = new XMLHttpRequest();
                xhttp.onreadystatechange = function () {
                    if (this.readyState == 4 && this.status == 200) {
                        console.log("Card played successfully:", this.responseText);

                        fetchRoundAndTurnInfo(matchID);
                        checkPlayerTurn(matchID, playerID);
                    } else {
                        console.error("Error playing card:", this.statusText);
                        fetchRoundAndTurnInfo(matchID);
                        checkPlayerTurn(matchID, playerID);
                    }
                };
    
                xhttp.open("PUT", "/playCard/match/" + matchID + "/matchplayer/" + playerID, true);
                xhttp.setRequestHeader("Content-Type", "application/json");
                xhttp.send(JSON.stringify({ cardID: cardID }));
            });
        });
    }
    

    // Expose getCardInfo to be callable from game.js
    window.getCardInfo = getCardInfo;
});