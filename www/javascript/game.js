document.addEventListener("DOMContentLoaded", function () {
    var matchTurnInfo = document.getElementById("turnNumber");
    var matchRoundInfo = document.getElementById("roundNumber");

    var matchId = document.getElementById("matchID");
    var playerId = document.getElementById("playerID");

    var turnIndicator = document.getElementById("turn-indicator");

    if (!matchTurnInfo || !matchRoundInfo)
        console.log("Opsi Dopsi. Something is null.");
    if (!matchId || !playerId)
        console.log("Opsi Dopsi. Something is null.");

    matchInfo(function(matchID, playerID) {
        // Ensure this callback is invoked for cardRequests.js to use
        if (typeof getCardInfo === 'function') {
            getCardInfo(matchID, playerID);
        }
        checkPlayerTurn(matchID, playerID);
    });

    function matchInfo(callback) {
        profile(function (playerID) {
            var matchData = [];
            var xhttp = new XMLHttpRequest();
            xhttp.onreadystatechange = function () {
                if (this.readyState == 4 && this.status == 200) {
                    var data = xhttp.responseText;
                    matchData = JSON.parse(data);
                    console.log("%cplayerRequests matchData below: ", "color: yellow");
                    console.log(matchData[0]);
                    for (var i = 0; i < matchData.length; i++) {
                        if (playerID.player_id === matchData[i].match_player1_id || playerID.player_id === matchData[i].match_player2_id) {
                            var matchID = matchData[i].match_id;
                            matchId.innerHTML = matchID;
                            playerId.innerHTML = playerID.player_username;
                            fetchRoundAndTurnInfo(matchID);
                            callback(matchID, playerID.player_id);
                            break;
                        }
                    }
                }
            };
            xhttp.open("GET", "/match");
            xhttp.send();
        });
    }

    function fetchRoundAndTurnInfo(matchID) {
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function () {
            if (this.readyState == 4 && this.status == 200) {
                var data = xhttp.responseText;
                var roundTurnData = JSON.parse(data);
                console.log("fetchRoundAndTurnInfo roundTurnData below:");
                console.log(roundTurnData);

                var index = roundTurnData.length - 1;
                if (index < 0 || index >= roundTurnData.length) {
                    console.log("Opsi Dopsi. Invalid index.");
                    return;
                }

                var lastElement = roundTurnData[index];
                console.log("fetchRoundAndTurnInfo lastElement below:");
                console.log(lastElement);

                matchTurnInfo.innerHTML = lastElement.turn_id ? lastElement.turn_id : "Invalid";
                matchRoundInfo.innerHTML = lastElement.turn_round_number ? lastElement.turn_round_number : "Invalid";
            }
        };
        xhttp.open("GET", "/getCurrentRoundAndTurnInfo/match/" + matchID);
        xhttp.send();
    }

    function checkPlayerTurn(matchID, playerID) {
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function () {
            if (this.readyState == 4 && this.status == 200) {
                var response = JSON.parse(this.responseText);
                if (response.isTurn) {
                    turnIndicator.style.display = 'block';
                } else {
                    turnIndicator.style.display = 'none';
                }
            }
        };
        xhttp.open("GET", "/isPlayerTurn?matchID=" + matchID + "&playerID=" + playerID, true);
        xhttp.send();
    }
});