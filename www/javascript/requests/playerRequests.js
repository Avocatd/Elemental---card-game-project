function TryToLogin() {
    var username = document.getElementById("username").value;
    var password = document.getElementById("password").value;

    var xhttp = new XMLHttpRequest();

    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            var response = JSON.parse(this.responseText);
            console.log(response);
            console.log(this.status);
            if (response.authenticated === true) {
                window.location.replace("./room.html");
            } else {
                document.getElementById("message").innerHTML = "Wrong username/password";
            }
            if (this.status == 401) {
                document.getElementById("message").innerHTML = "User not found.";
            }
        }
    };

    xhttp.open("POST", "/login", true);
    xhttp.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    xhttp.send("username=" + username + "&password=" + password);
}

function profile(callback) {
    var playerData = [];

    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            var data = xhttp.responseText;
            playerData = JSON.parse(data);
            playerinfo = playerData[0];
            console.log("%cplayerRequests profile() result below:", "color: green");
            console.log(playerinfo.player_id);
            callback(playerinfo);
        }
    };

    xhttp.open("GET", "/profile", true);
    xhttp.send();
}

function match(matchID, callback) {
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            var data = JSON.parse(xhttp.responseText);
            matchID = data.match_id;
            callback(matchID); // Pass match data to the callback function
            // return data;
        }
    };

    xhttp.open("GET", "/match/" + matchID, true);
    xhttp.send();
}

function FindMatch() {
    var matchData = [];

    profile(function (playerinfo) {
        var isInMatch;
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function () {
            if (this.readyState == 4 && this.status == 200) {
                var data = xhttp.responseText;
                matchData = JSON.parse(data);
                console.log("%cplayerRequests matchData below: ", "color: yellow");
                console.log(matchData[0]);
                if (matchData == null) {
                    //     document.getElementById("message").innerHTML = "matches null";
                    createMatch(playerinfo.player_id);
                } else {
                    // Check if player is already in a match or match_player2_id is null
                    for (var i = 0; i < matchData.length; i++) {
                        if (playerinfo.player_id === matchData[i].match_player1_id || playerinfo.player_id === matchData[i].match_player2_id) {
                            isInMatch = true;
                            break;
                        }
                        if (matchData[i].match_player2_id == null && (matchData[i].match_matchstatus_id == 1)) {
                            JoinMatch(matchData[i].match_id, playerinfo.player_id);
                            return;
                        }
                    }
                    if (isInMatch) {
                        // Player is in a match
                        window.location.replace("./game.html");
                    } else {
                        // No matches to join, create a new match
                        createMatch(playerinfo.player_id);
                    }
                }
            }
        };
        xhttp.open("GET", "/match");
        xhttp.send();
    });
}

function createMatch(playerID) {
    var xhttp = new XMLHttpRequest();

    xhttp.onreadystatechange = function () {
        if (this.readyState == 4) {
            if (this.status == 200) {
                // Request was successful, handle response here
                console.log("Match created successfully:", this.responseText);
            } else {
                // Request failed, handle error here
                console.error("Error creating match:", this.statusText);
            }
        }
    };

    xhttp.open("POST", "/createMatch");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(JSON.stringify({ playerID: playerID }));
}

function JoinMatch(matchID, playerID) {
    var xhttp = new XMLHttpRequest();

    xhttp.onreadystatechange = function () {
        if (this.readyState == 4) {
            if (this.status == 200) {
                // Request was successful, handle response here
                console.log("Joined Match successfully:", this.responseText);
            } else {
                // Request failed, handle error here
                console.error("Error joining match:", this.statusText);
            }
        }
    };

    xhttp.open("PUT", "/joinMatch");
    xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
    xhttp.send(JSON.stringify({ matchID: matchID, playerID: playerID }));
}