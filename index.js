const express = require("express");
const session = require("express-session");
const mysql = require("mysql2");

const connectionOptions = require("./connection");
const connection = mysql.createConnection(connectionOptions);
const PORT = process.env.PORT || 3000;
// Connect to database and check if it's working. Otherwise we cry with the server.
connection.connect((error) => {
    if (error) {
        console.log("💩 Error connection to DB: " + error);
        return;
    }
    console.log("🦄 Connected to database!");
});

const app = express();

app.use(
    session({
        secret: "yourDarkestSecret",
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: 1000 * 60 * 60 * 24,
        },
    })
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("www"));

//* middleware
function CheckAuthentication(request, response, next) {
    // Check if the user is authenticated
    if (request.session.authenticated) {
        // User is authenticated, proceed to the next middleware or route handler
        next();
    } else {
        // User is not authenticated, send an unauthorized status code
        response.status(401).send("Unauthorized");
    }
}
//*
//#region player related
app.get("/players", (request, response) => {
    connection.execute("SELECT * FROM player",
        function (error, rows, fields) {
            if (error) response.send(error);
            else response.send(rows);
        });
});

app.get("/profile", CheckAuthentication, (request, response) => {
    // This route will only be accessible to authenticated users
    connection.execute("SELECT * FROM player WHERE player_username = ?",
        [request.session.username],
        function (error, rows, fields) {
            if (error) response.send(error);
            else response.send(rows);
        });
});

app.post("/login", (request, response) => {
    var { username, password } = request.body;

    connection.execute('SELECT * FROM player WHERE player_username = ? AND player_password = ?',
        [username, password],
        function (error, result) {
            if (error) {
                response.status(500).send("Error. Please try again later.");
                console.error("Error. User not found", error);
            } else if (result.length === 0) {
                response.status(401).send({ "authenticated": false });
            } else {
                if (result[0].player_password === password) {
                    request.session.authenticated = true;
                    request.session.username = username;
                    response.send({ "authenticated": true, "username": username });
                    console.log("Player id below:");
                    console.log(result[0].player_id);
                    // getUserInfo(result[0].player_id);
                    return;
                } else {
                    response.status(401).send("Invalid username or password.");
                    return;
                }
            }
        }
    );
});

// getUserInfo = async function (playerID) {
//     connection.execute("SELECT player_username, player_id FROM player WHERE player_id = ?",
//         [playerID],
//         function (error, results, fields) {
//             if (error) {
//                 throw error;
//             }
//             if (results.length > 0) {
//                 var player = results[0];
//                 return player;
//             }
//         }
//     )
// }
//#endregion player related
//#region matches related
// Endpoint for getting all matches
app.get("/match", (request, response) => {
    connection.execute(
        "SELECT * FROM match_",
        [],
        function (error, results, fields) {
            if (error) {
                response.send(error);
                return;
            } else {
                response.send(results);
                return;
            }
        }
    );
});

function isPlayerInUnfinishedMatch(playerID, callback) {
    connection.execute(
        "SELECT * FROM match_ WHERE (match_player1_id = ? OR match_player2_id = ?) AND match_matchstatus_id IN (1, 3)",
        [playerID, playerID],
        function (error, playerMatches, fields) {
            if (error) {
                callback(error);
            } else {
                callback(playerMatches[0]);
            }
        }
    );
}

app.post("/createMatch", (request, response) => {
    var playerID = request.body.playerID;
    // if playerID is not set, we send a message to the user
    if (!playerID) {
        response.send("playerID is not set.");
        return;
    }

    isPlayerInUnfinishedMatch(playerID, function (inMatch) {
        if (inMatch) {
            response.send("You are already in a match. You cannot create another match.");
            console.log("You are already in a match. You cannot create another match.");
        } else {
            connection.execute(
                "INSERT INTO match_ (match_player1_id, match_matchstatus_id) VALUES (?,?)",
                [playerID, 3],
                function (error, results, fields) {
                    if (error) {
                        response.send(error);
                    } else {
                        // ❗ At the moment we are returning text but we could send a JSON with the playerID and match_id!!!
                        response.send("Match created. player_id: " + playerID);
                        console.log("Match created. player_id: " + playerID);
                        return;
                    }
                }
            );
        }
    })
});

// Endpoint for joining a match
app.put("/joinMatch", (request, response) => {
    var playerID = request.body.playerID;
    var matchID = request.body.matchID;

    // If playerID or matchID is not set, we send a message to the user
    if (!playerID || !matchID) {
        response.send("Data is missing. 💩");
        return;
    }

    isPlayerInUnfinishedMatch(playerID, function (inMatch) {
        if (inMatch) {
            response.send("You are already in a match. You cannot join another match.");
        } else {
            // We are checking if the match exists and if the player2_id is not set. Also, we are checking if the player1_id is different from the playerID since he can't join his own match.
            connection.execute(
                "SELECT * FROM match_ WHERE match_id = ? AND match_player2_id is null AND match_player1_id != ?",
                [matchID, playerID],
                function (error, results, fields) {
                    if (error) {
                        response.send(error);
                    } else {
                        // If the results.length is 0 means that we don't have any match with the defined criteria.
                        if (results.length == 0) {
                            response.send("No match found with id " + matchID);
                        } else {
                            // If we have a match, we update the player2_id with the playerID
                            connection.execute(
                                "UPDATE match_ SET match_player2_id = ?, match_matchstatus_id = ? WHERE match_id = ?",
                                [playerID, 1, matchID],
                                function (error, results, fields) {
                                    if (error) {
                                        response.send(error);
                                    } else {
                                        response.send("You joined match " + matchID + " 💩🦄");
                                        console.log("You joined match " + matchID + " 💩🦄");
                                    }
                                }
                            );
                        }
                    }
                }
            );
        }
    });
});

app.get("/match/:id", (request, response) => {
    var matchID = request.params.id;
    connection.execute(
        "SELECT * FROM match_ WHERE match_id = ?",
        [matchID],
        function (error, results, fields) {
            if (error) {
                response.send(error);
            } else {
                response.send(results);
            }
        }
    );
});

/*
app.get("/getPlayerCardsId/match/:id/player/:playerid", (request, response) => {
    var matchID = request.params.id;
    var playerID = request.params.playerid;
    connection.execute(
        "SELECT matchcard_id FROM matchcard WHERE matchcard_match_id = ? and matchcard_player_id = ?",
        [matchID, playerID],
        function (error, results, fields) {
            if (error) {
                response.send(error);
            } else {
                response.send(results);
            }
        }
    );
});
*/
app.get("/getPlayerCardsId/match/:id/player/:playerid", (request, response) => {
    var matchID = request.params.id;
    var playerID = request.params.playerid;
    connection.execute(
        "SELECT element_name, card_element_id, card_number, card_id, matchcard_id FROM element JOIN card_ ON element_id = card_element_id JOIN matchcard ON card_id = matchcard_id WHERE matchcard_match_id = ? and matchcard_player_id = ?",
        [matchID, playerID],
        function (error, results, fields) {
            if (error) {
                response.send(error);
                return;
            } else {
                response.send(results);
                return;
            }
        }
    );
});
//#endregion matches related
//#region Card Related
var cards = [];
// Function to shuffle the cards
function shuffleCards(cards) {
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
}

// Function to distribute the cards
function distributeCards(cards) {
    let player1Hand = cards.slice(0, 8);
    let player2Hand = cards.slice(8, 16);
    let deck = cards.slice(16);
    return { player1Hand, player2Hand, deck };
}

// Function to insert cards into the matchcard table
function insertCardsIntoMatchcard(cards, match_id, cardstatus_id, player_id, response) {
    let counter = 0;
    cards.forEach((card) => {
        connection.execute("INSERT INTO matchcard (matchcard_id, matchcard_match_id, matchcard_cardstatus_id, matchcard_player_id) VALUES (?, ?, ?, ?)",
            [card.card_id, match_id, cardstatus_id, player_id],
            (error, results) => {
                if (error) {
                    console.log(error);
                } else {
                    counter++;
                    // console.log(`Inserted card number: ${card.card_id}`);
                }
            }
        );
    });
}

app.get("/getcardelementweakness/:element_name", (request, response) => {
    let element = request.params.element_name; // Corrected line
    connection.execute(
        "SELECT element_name, element_id_stronger_than_id, card_element_id, card_number FROM element JOIN card_ ON element_id = card_element_id WHERE element_name = ?",
        [element],
        function (error, results, fields) {
            if (error) response.send(error);
            else if (results.length === 0)
                response.send("Wrong Element Info.");
            else {
                response.send(results);
                console.log(results);
            }
        }
    );
});

app.get("/getcards", (request, response) => {
    connection.execute(
        "SELECT card_id FROM card_",
        function (error, results, fields) {
            if (error) response.send(error);
            else if (results.length == 0)
                response.send("No cards found in the match.");
            else {
                cards = results;
                response.send(results);
                console.log(cards);
            }
        }
    );
});

app.get("/getcardelements", (request, response) => {
    connection.execute(
        "SELECT card_element_id FROM card_",
        function (error, results, fields) {
            if (error) response.send(error);
            else if (results.length == 0)
                response.send("Missing the Element.");
            else {
                response.send(results);
                console.log(results);
            }
        }
    )
});

//This gets all cards id from db, suffle them and distribute 8 cards to each player, the rest will to the deck already suffled
app.post("/distributeCards/match/:matchID", (request, response) => {
    let matchID = request.params.matchID;
    //check if theres 44 cards_id with the same matchcard_match_id, if yes then this endpoint throws, if no then distribute card
    connection.execute("SELECT matchcard_id FROM matchcard WHERE matchcard_match_id = ?",
        [matchID],
        function (error, results) {
            console.log('\x1b[36m%s\x1b[0m', results.length + " cards");
            if (error) {
                console.error(error);
                response.status(500).json({ error: "Internal server error" });
            } else if (results.length == 44) {
                response.send("cards already shuffled and distributed into this match.");
            } else {
                // Fetch player IDs for the match
                connection.execute(
                    "SELECT match_player1_id, match_player2_id FROM match_ WHERE match_id = ?",
                    [matchID],
                    (error, results) => {
                        if (error) {
                            console.error(error);
                            response.status(500).json({ error: "Internal server error" });
                        } else if (results.length === 0) {
                            response.status(404).json({ error: "Match not found" });
                        } else {
                            const player1ID = results[0].match_player1_id;
                            const player2ID = results[0].match_player2_id;

                            // Randomly select one player as the attacker
                            const attackerID = Math.random() < 0.5 ? player1ID : player2ID;

                            // Update the attacker in the match table
                            connection.execute(
                                "UPDATE match_ SET match_attacker_id = ? WHERE match_id = ?",
                                [attackerID, matchID],
                                (updateErr, updateResults) => {
                                    if (updateErr) {
                                        console.error(updateErr);
                                        response.status(500).json({ error: "Internal server error" });
                                    } else {
                                        // Continue with distributing cards
                                        distributeCardsAndSetAttacker(matchID, attackerID, player1ID, player2ID, response);
                                        startMatch(matchID);
                                    }
                                }
                            );
                        }
                    }
                );
            }
        }
    )
});

// Function to distribute cards and set the attacker
function distributeCardsAndSetAttacker(matchID, attackerID, player1ID, player2ID, response) {
    // Get all the cards
    connection.execute('SELECT card_id FROM card_',
        function (error, results, fields) {
            if (error) {
                response.send(error);
            } else if (results.length == 0) {
                response.send("No cards found in the match.");
            } else {
                // Shuffle the cards
                const cards = shuffleCards(results);

                // Distribute the cards
                const { player1Hand, player2Hand, deck } = distributeCards(cards);

                // Insert the cards into the matchcard table
                insertCardsIntoMatchcard(player1Hand, matchID, 2, player1ID, response);
                insertCardsIntoMatchcard(player2Hand, matchID, 2, player2ID, response);
                insertCardsIntoMatchcard(deck, matchID, 1, null, response);

                response.send("Cards distributed successfully for match:  " + matchID + ".");
            }
        }
    );
}
//#endregion card related
//#region game related

//this run when the cards are distributed because that happens when both player are on match
function startMatch(matchID) {
    // Insert the first round into the round_ table
    connection.execute(
        'INSERT INTO round_ (round_number, round_match_id) VALUES (?, ?)',
        [1, matchID],
        function (error, results) {
            if (error) {
                console.error(error);
            } else {
                console.log('\x1b[36m%s\x1b[0m', "First round started for match:", matchID);
            }
        }
    );
}

app.get("/getlastCardPlayed/match/:matchID", (request, response) => {
    let matchID = request.params.matchID;

    connection.execute('Select turn_id, turn_card_id, card_number, element_name, turn_player_id from turn join match_ on match_id = turn_round_match_id join card_ on card_id = turn_card_id join element on element_id = card_element_id where turn_round_match_id = ?',
        [matchID],
        function (error, results, fields) {
            if (error) {
                response.send(error);
            } else {
                response.send(results);
            }
        }
    );
});

// Function to get element data from the database
function getElementData(elementID, callback) {
    connection.execute(`SELECT * FROM element WHERE element_id = ?`,
        [elementID],
        function (error, result) {
            if (error) {
                console.error(error);
                callback(false, null);
            } else {
                const elementID = result[0].element_id;
                console.log('\x1b[36m%s\x1b[0m', 'getElementData result below:');
                console.log(elementID);
                callback(true, elementID);
            }
        }
    );
}

function getPlayerCard(playerCardID, playerID, callback) {
    connection.execute(
        "SELECT matchcard_player_id, card_id, card_number, card_element_id FROM card_ JOIN matchcard on matchcard_id = card_id where matchcard_id = ? AND matchcard_player_id = ?",
        [playerCardID, playerID],
        (error, playerCardResults) => {
            if (error) {
                console.error(error);
                callback(false, null); // Assume move is invalid if an error occurs
            } else {
                const playerCard = playerCardResults[0];
                console.log('\x1b[36m%s\x1b[0m', "getPlayerCard result below:");
                console.log(playerCard);
                callback(true, playerCard);
            }
        }
    );
}

function getOpponentCard(opponentCardID, lastPlayerID, callback) {
    connection.execute(
        "SELECT turn_player_id, card_id, card_number, card_element_id FROM card_ JOIN turn on turn_card_id = card_id where turn_card_id = ? AND turn_player_id = ?",
        [opponentCardID, lastPlayerID],
        (error, opponentCardResults) => {
            if (error) {
                console.error(error);
                callback(false, null); // Assume move is invalid if an error occurs
            } else {
                const opponentCard = opponentCardResults[0];
                console.log('\x1b[36m%s\x1b[0m', 'getOpponentCard result below:');
                console.log(opponentCard);
                callback(true, opponentCard);
            }
        }
    );
}

function isValidMove(playerID, playerCardID, matchID, opponentCardID, callback) {
    getLastPlayerData(matchID, (lastPlayerID, lastplayedCardID) => {
        console.log('\x1b[36m%s\x1b[0m', 'inside isValidMove getLastPlayerData lastPlayerID restult below:');
        console.log(lastPlayerID);
        getPlayerCard(playerCardID, playerID, (isPlayerCardValid, playerCard) => {
            if (!isPlayerCardValid) {
                callback(false);
            } else {
                if (!lastPlayerID) {
                    callback(false); // Handle if last player ID is not found
                } else {
                    getOpponentCard(opponentCardID, lastPlayerID, (isOpponentCardValid, opponentCard) => {
                        if (!isOpponentCardValid) {
                            callback(false);
                        } else {
                            getElementData(playerCard.card_element_id, (playerElement) => {
                                getElementData(opponentCard.card_element_id, (opponentElement) => {
                                    console.log('\x1b[36m%s\x1b[0m', "inside isValid - playerCard.element_id");
                                    console.log(playerCard.card_element_id);
                                    console.log('\x1b[36m%s\x1b[0m', "inside isValid - opponentCard.element_id");
                                    console.log(opponentCard.card_element_id);

                                    console.log('\x1b[36m%s\x1b[0m', "inside isValid - playerCard.card_number");
                                    console.log(playerCard.card_number);
                                    console.log('\x1b[36m%s\x1b[0m', "inside isValid - opponentCard.card_number");
                                    console.log(opponentCard.card_number);
                                    if (
                                        playerCard.card_element_id === opponentCard.card_element_id &&
                                        playerCard.card_number > opponentCard.card_number
                                    ) {
                                        callback(true);
                                        console.log("card with same element played");
                                    } else if (playerElement.element_id_stronger_than_id === opponentElement.element_id) {
                                        callback(true);
                                        console.log("card with stronger element played");
                                    } else {
                                        //! make the cards that are false unable to play
                                        callback(false);
                                        console.log("play not valid");
                                    }
                                });
                            });
                        }
                    });
                }
            }
        });
    });
}

// Expose the isPlayerTurn endpoint
app.get('/isPlayerTurn', (req, res) => {
    const matchID = req.query.matchID;
    const playerID = req.query.playerID;

    isPlayerTurn(matchID, playerID, (isTurn) => {
        res.json({ isTurn: isTurn });
    });
});

// Function to check if it's the player's turn
function isPlayerTurn(matchID, playerID, callback) {
    getLastPlayerData(matchID, (lastPlayerID, lastplayedCardID) => {
        if (lastPlayerID === null) {
            callback(true); // It's the Attacker's turn
            console.log('\x1b[36m%s\x1b[0m', "its attacker's turn");
        } else if (lastPlayerID.toString() !== playerID) {
            callback(true); // It's the player's turn
            console.log('\x1b[36m%s\x1b[0m', "its player turn");
            console.log(lastPlayerID);
        } else {
            callback(false); // It's not the player's turn
            console.log('\x1b[36m%s\x1b[0m', "ain't players turn");
            console.log(lastPlayerID);
        }
    });
}

// Function to retrieve the last player's ID
function getLastPlayerData(matchID, callback) {
    connection.execute(
        "SELECT turn_player_id, turn_card_id FROM turn WHERE turn_round_match_id = ? AND turn_round_number = (SELECT MAX(turn_round_number) FROM turn WHERE turn_round_match_id = ?)",
        [matchID, matchID],
        (error, results) => {
            if (error) {
                console.error(error);
            }
            console.log('\x1b[36m%s\x1b[0m', "getLastPlayerData result[] below:");
            console.log(results[results.length - 1]);

            const lastPlayerID = results[results.length - 1] ? results[results.length - 1].turn_player_id : null;
            const lastplayedCardID = results[results.length - 1] ? results[results.length - 1].turn_card_id : null;
            console.log('\x1b[36m%s\x1b[0m', "getLastPlayerData result lastPlayerID below:");
            console.log(lastPlayerID);
            console.log('\x1b[36m%s\x1b[0m', "getLastPlayerData result lastPlayerID Card below:");
            console.log(lastplayedCardID);

            callback(lastPlayerID, lastplayedCardID);
        }
    );
}

function updateTurn(matchID, playerID, cardID) {
    // Fetch current round number
    connection.execute(
        'SELECT MAX(round_number) AS max_round FROM round_ WHERE round_match_id = ?',
        [matchID],
        function (error, results) {
            if (error) {
                console.error(error);
                return;
            } else {
                const currentRound = results[0].max_round;
                connection.execute(
                    'INSERT INTO turn (turn_player_id, turn_round_number, turn_round_match_id, turn_card_id) VALUES (?, ?, ?, ?)',
                    [playerID, currentRound, matchID, cardID],
                    (error, results) => {
                        if (error) {
                            console.error(error);
                            return;
                        }
                    }
                );
            }
        }
    );
}

app.put("/playCard/match/:matchID/matchplayer/:playerID", (request, response) => {
    var matchID = request.params.matchID;
    var playerID = request.params.playerID;
    var { cardID } = request.body;

    // Check if the player is the attacker
    connection.execute(
        "SELECT match_attacker_id FROM match_ WHERE match_id = ?",
        [matchID],
        (error, results) => {
            if (error) {
                console.error(error);
                response.status(500).json({ error: "Internal server error" });
                return;
            }

            if (results.length === 0) {
                response.status(404).json({ error: "Match not found" });
                return;
            }

            const attackerID = results[0].match_attacker_id.toString();
            // Check if it's the player's turn
            isPlayerTurn(matchID, playerID, (isTurn) => {
                if (!isTurn) {
                    response.status(403).json({ error: "It's not your turn to play." });
                    return;
                } else {
                    // If it's the player's turn, proceed with the play
                    getLastPlayerData(matchID, (lastPlayerID, lastplayedCardID) => {
                        if (lastPlayerID === null) {
                            if (attackerID !== playerID) {
                                response.status(403).json({ error: "Only the attacker can play a card at the beginning of the round." });
                                return;
                            } else {
                                playCardAndUpdateResponse(matchID, playerID, cardID, response);
                                console.log("attacker played his card");
                            }
                        } else {
                            isValidMove(playerID, cardID, matchID, lastplayedCardID, (isValid) => {
                                if (!isValid) {
                                    // If the move is not valid, end the round
                                    endRound(matchID, lastPlayerID, playerID, response);
                                    console.log('whomp whomp');
                                } else {
                                    playCardAndUpdateResponse(matchID, playerID, cardID, response);
                                    console.log("playcard - lastplayer not null and if isvalid");
                                }
                            });
                        }
                    });
                }
            });
        }
    );
});

// Function to play the card and update response
function playCardAndUpdateResponse(matchID, playerID, cardID, response) {
    playCard(matchID, playerID, cardID, (playCardError, playCardResult) => {
        if (playCardError) {
            response.status(500).json({ error: "Internal server error" });
        } else {
            response.status(200).json({ msg: "Card Played" });
        }
    });
}

// Function to play the card
function playCard(matchID, playerID, cardID, callback) {
    // Check if the player has the specified card in their hand
    connection.execute(
        "SELECT matchcard_id, matchcard_match_id, matchcard_cardstatus_id, matchcard_player_id " +
        "FROM matchcard " +
        "WHERE matchcard_match_id = ? AND matchcard_player_id = ? AND matchcard_id = ? AND matchcard_cardstatus_id = ?", //2 represents "Player hand" status
        [matchID, playerID, cardID, 2],
        function (error, results) {
            if (error) {
                console.error(error);
                response.status(500).json({ error: "Internal server error" });
                return;
            } else if (results.length === 0) {
                // Card not found in player's hand
                response.status(400).json({ error: "Card not in player's hand" });
                return;
            } else {
                // Proceed with playing the card
                // Update matchcard table when the card is played
                connection.execute(
                    "UPDATE matchcard SET matchcard_cardstatus_id = ?, matchcard_player_id = ? WHERE matchcard_match_id = ? AND matchcard_id = ?",
                    [4, null, matchID, cardID],
                    function (updateErr, updateResults) {
                        if (updateErr) {
                            console.error(updateErr);
                            callback(updateErr);
                        } else {
                            updateTurn(matchID, playerID, cardID);
                            callback(null, updateResults);
                        }
                    }
                );
            }
        }
    );
}

// Function to end the round and update the game state based on the winner
function endRound(matchID, roundWinnerID, roundLooserID, response) {
    //update round number on round_ table
    updateRound(matchID);
    // Fetch the attacker's ID from the match table
    connection.execute(
        "SELECT match_attacker_id FROM match_ WHERE match_id = ?",
        [matchID],
        (error, results) => {
            if (error) {
                console.error(error);
                response.status(500).json({ error: "Internal server error" });
                return;
            } if (results.length === 0) {
                response.status(404).json({ error: "Match not found" });
                return;
            }

            const attackerID = results[0].match_attacker_id;
            // Determine the new attacker based on the round winner
            let newAttackerID;
            if (roundWinnerID === attackerID) {
                // Redistribute cards
                redistributeCardsToLoser(matchID, roundLooserID, (redistributeErr) => {
                    if (redistributeErr) {
                        console.error(redistributeErr);
                        response.status(500).json({ error: "Internal server error" });
                        return;
                    }
                });
            } else {
                // Move cards to trash
                moveCardsToTrash(matchID, (moveToTrashErr) => {
                    if (moveToTrashErr) {
                        console.error(moveToTrashErr);
                        response.status(500).json({ error: "Internal server error" });
                        return;
                    }
                });
                // Update attacker in the match
                newAttackerID = attackerID;
                updateAttacker(matchID, newAttackerID, (updateErr) => {
                    if (updateErr) {
                        console.error(updateErr);
                        response.status(500).json({ error: "Internal server error" });
                        return;
                    } else {
                        response.status(200).json({ message: "Attaker changed" });
                        return;
                    }
                });
            }
        });
}

function updateRound(matchID) {
    connection.execute("SELECT MAX(turn_round_number) from turn WHERE turn_round_match_id = ?",
        [matchID],
        function (error, results) {
            var turn_number = results[0].turn_round_number;
            console.log('\x1b[36m%s\x1b[0m', "updateRound result turn number");
            console.log(turn_number);
            connection.execute(
                'INSERT INTO round_ (round_number, round_match_id) VALUES (?,?)',
                [turn_number++, matchID],
                function (error, results) {
                    if (error) {
                        console.error(error);
                    } else {
                        console.log('\x1b[36m%s\x1b[0m', "Round ended. Next round started:");
                        console.log(turn_number);
                    }
                }
            )
        }
    )
}

// Function to move played cards to trash
function moveCardsToTrash(matchID, callback) {
    // Update matchcard table to move played cards to trash (status: "Trash")
    connection.execute(
        "UPDATE matchcard SET matchcard_cardstatus_id = ? WHERE matchcard_match_id = ? AND matchcard_cardstatus_id = ?",
        [3, matchID, 4],
        (error, results) => {
            if (error) {
                callback(error);
            } else {
                callback(null);
            }
        }
    );
}

// Function to redistribute cards to the opponent
function redistributeCardsToLoser(matchID, opponentID, callback) {
    // Update matchcard table to assign played cards to the opponent
    connection.execute(
        "UPDATE matchcard SET matchcard_player_id = ?, matchcard_cardstatus_id = ? WHERE matchcard_match_id = ? AND matchcard_cardstatus_id = ?",
        [opponentID, 2, matchID, 4], //4 represents "Played" status and 2 represents "Player hand" status
        (error, results) => {
            if (error) {
                callback(error);
            } else {
                callback(null);
            }
        }
    );
}

// Function to update attacker and defender in the match
function updateAttacker(matchID, newAttackerID, callback) {
    // Update match table with new attacker and defender
    connection.execute(
        "UPDATE match_ SET match_attacker_id = ? WHERE match_id = ?",
        [newAttackerID, matchID],
        (error, results) => {
            if (error) {
                callback(error);
            } else {
                callback(null);
            }
        }
    );
}

app.get("/getCurrentRoundAndTurnInfo/match/:matchID", (request, response) => {
    let matchID = request.params.matchID
    connection.execute("SELECT turn_id, turn_round_number FROM turn WHERE turn_round_match_id = ?",
        [matchID],
        function (error, results) {
            if (error) {
                console.error(error);
            } else {
                response.send(results);
            }
        }
    )
})
//#endregion game related

// Note: Only 1 program can be listening at a single port at any time. This means we can't execute this server two times in the same port...
app.listen(PORT, () => {
    console.log("Server is running on localhost:" + PORT);
});
