document.addEventListener("DOMContentLoaded", function () {
    var playerData = [];
    var playerName = document.getElementById("username");
    var xhttp = new XMLHttpRequest();

    xhttp.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            var data = xhttp.responseText;
            playerData = JSON.parse(data);
            playerName.innerHTML = playerData[0].player_username;
            console.log("%crooms playerData[0].player_id below:", "color: orange");
            console.log(playerData[0].player_id);
        }
    };

    xhttp.open("GET", "/profile");
    xhttp.send();
});
