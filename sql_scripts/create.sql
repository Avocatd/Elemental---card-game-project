create table player (
    player_id int not null auto_increment,
    player_name VARCHAR(60) not null,                     #player normal name
    player_username VARCHAR(60) not null,                 #player nickname that appears on the match
    player_password VARCHAR(60) not null,                 #player password because we are unethical
    primary key (player_id)
);

create table card_ (
	card_id int not null auto_increment,
    card_number int not null,
    card_element_id int not null,                           #fk to element.element_id
    primary key (card_id)
);

create table matchcard (
    matchcard_id int not null,                              #fk to card_.card_id
    matchcard_match_id int not null,                        #fk to match_.match_id
    matchcard_cardstatus_id int not null,                   #fk to cardstatus.cardstatus_id
    matchcard_player_id int null                            #fk to player.player_id
);

create table cardstatus (
    cardstatus_id int not null auto_increment,
    cardstatus_name varchar(25),
    primary key (cardstatus_id)
);

create table element (
    element_id  int not null auto_increment,
    element_name varchar(25),
    element_id_stronger_than_id int not null,
    primary key (element_id)
);

create table match_ (
    match_id int not null auto_increment,
    match_player1_id int,                           	    #fk to player.player_id
    match_player2_id int,                                   #fk to player.player_id
    match_attacker_id int null,                         
    match_winplayer_id int null,                            #fk to player.player_id
    match_matchstatus_id int not null,                      #fk to matchstatus.matchstatus_id
    primary key (match_id)
);

create table matchstatus (
    matchstatus_id int not null auto_increment,
    matchstatus_name varchar(25),
    primary key (matchstatus_id)
);

create table round_ (
    round_number int,
    round_match_id int not null,                            #fk to match_.match_id
    primary key(round_number, round_match_id)
);

create table turn (
    turn_id int not null auto_increment,
    turn_player_id int not null,                            #fk to player.player_id
    turn_round_number int not null,                         #fk to round.round_number
    turn_round_match_id int not null,                       #fk to round.round_match_id
    turn_card_id int not null,                              #fk to card.card_id
    primary key (turn_id)
);

-- Foreign Keys
--
alter table  card_
add constraint card_fk_element
foreign key (card_element_id) references element(element_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;
--
alter table  matchcard
add constraint matchcard_fk_card
foreign key (matchcard_id) references card_(card_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  matchcard
add constraint matchcard_fk_match
foreign key (matchcard_match_id) references match_(match_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  matchcard
add constraint matchcard_fk_cardstatus
foreign key (matchcard_cardstatus_id) references cardstatus(cardstatus_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  matchcard
add constraint matchcard_fk_player
foreign key (matchcard_player_id) references player(player_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;
--
alter table  match_
add constraint match_fk_player1
foreign key (match_player1_id) references player(player_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  match_
add constraint match_fk_player2
foreign key (match_player2_id) references player(player_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  match_
add constraint match_fk_player
foreign key (match_winplayer_id) references player(player_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  match_
add constraint match_fk_matchsatus
foreign key (match_matchstatus_id) references matchstatus(matchstatus_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;
--
alter table  round_
add constraint round_fk_match_
foreign key (round_match_id) references match_(match_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;
--
alter table  turn
add constraint turn_fk_player
foreign key (turn_player_id) references player(player_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  turn
add constraint turn_fk_round
foreign key (turn_round_number) references round_(round_number)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  turn
add constraint turn_fk_round_match
foreign key (turn_round_match_id) references round_(round_match_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;

alter table  turn
add constraint turn_fk_card_
foreign key (turn_card_id) references card_(card_id)
ON DELETE NO ACTION ON UPDATE NO ACTION;