<?php
//Variables for the Database
$serverName = "LAPTOP-K0ARTV6C\SQLEXPRESS";
$connectionOptions = [
    "Database" => "DLSU",
    "UID" => "",
    "PWD" => ""
];

//Connection to the Database
$conn = sqlsrv_connect($serverName, $connectionOptions);
if ($conn == false) {
    die(print_r(sqlsrv_errors(), true));
}

//Get Value inside Form
$username = $_POST['email'];
$password = $_POST['password'];

//The one manager account: only these exact credentials are allowed (written here, not in the database)
$found = 0;
if ($username == "manager") {
    if ($password == "manager123") {
        $found = 1;
    }
}

//Valid times: every 30 minutes from 6:00 AM to 10:00 PM (the facility hours)
$timeslots = array('6:00 AM', '6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM',
                   '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM',
                   '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
                   '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM');
$slotcount = 33;   //how many times are in the list above

//Valid Max Players: 4 players per court (doubles), from 1 to 6 courts
$maxoptions = array('4', '8', '12', '16', '20', '24');

//============ STEP 1: check every open play and court, save nothing yet ============
$problems = "";

$sqlPlays = "SELECT * FROM OPEN_PLAYS";
$ansPlays = sqlsrv_query($conn, $sqlPlays);
while ($PLAY = sqlsrv_fetch_array($ansPlays)) {
    $id = $PLAY['OPEN_PLAY_ID'];

    //each field name ends with the open play number, for example title_3
    $title      = $_POST['title_' . $id];
    $playdate   = $_POST['playdate_' . $id];
    $starttime  = $_POST['starttime_' . $id];
    $endtime    = $_POST['endtime_' . $id];
    $maxplayers = $_POST['maxplayers_' . $id];
    $fee        = $_POST['fee_' . $id];

    //find where the start and end times are in the list
    $startpos = -1;
    $endpos   = -1;
    $i = 0;
    while ($i < $slotcount) {
        if ($timeslots[$i] == $starttime) {
            $startpos = $i;
        }
        if ($timeslots[$i] == $endtime) {
            $endpos = $i;
        }
        $i = $i + 1;
    }

    //how many slots players already reserved
    $sqlTaken = "SELECT SUM(SLOTS) AS taken FROM OPEN_PLAY_PLAYERS WHERE OPEN_PLAY_ID = '$id' AND STATUS = 'Joined'";
    $ansTaken = sqlsrv_query($conn, $sqlTaken);
    $TakenArray = sqlsrv_fetch_array($ansTaken);
    $taken = $TakenArray['taken'];
    if ($taken == null) {
        $taken = 0;
    }

    if ($title == "") {
        $problems = $problems . "<li>Open Play No. $id: the title is empty.</li>";
    }
    if ($playdate == "") {
        $problems = $problems . "<li>Open Play No. $id: please pick a date.</li>";
    }
    if ($startpos == -1) {
        $problems = $problems . "<li>Open Play No. $id: please pick a start time from the list.</li>";
    } else if ($endpos == -1) {
        $problems = $problems . "<li>Open Play No. $id: please pick an end time from the list.</li>";
    } else if ($endpos <= $startpos) {
        $problems = $problems . "<li>Open Play No. $id: the end time ($endtime) must be after the start time ($starttime).</li>";
    }
    if (in_array($maxplayers, $maxoptions) == false) {
        $problems = $problems . "<li>Open Play No. $id: please pick Max Players from the list.</li>";
    } else if ($maxplayers < $taken) {
        $problems = $problems . "<li>Open Play No. $id: players already reserved $taken slots, so Max Players can't be $maxplayers.</li>";
    }
    if ($fee == "") {
        $problems = $problems . "<li>Open Play No. $id: the fee is empty.</li>";
    } else if ($fee < 0) {
        $problems = $problems . "<li>Open Play No. $id: the fee can't be negative.</li>";
    }
}

$sqlCourts = "SELECT * FROM COURTS";
$ansCourts = sqlsrv_query($conn, $sqlCourts);
while ($COURT = sqlsrv_fetch_array($ansCourts)) {
    $id = $COURT['COURT_ID'];

    $courtname = $_POST['courtname_' . $id];
    $location  = $_POST['location_' . $id];
    $price     = $_POST['price_' . $id];

    if ($courtname == "") {
        $problems = $problems . "<li>Court No. $id: the court name is empty.</li>";
    }
    if ($location == "") {
        $problems = $problems . "<li>Court No. $id: the location is empty.</li>";
    }
    if ($price == "") {
        $problems = $problems . "<li>Court No. $id: the price is empty.</li>";
    } else if ($price < 0) {
        $problems = $problems . "<li>Court No. $id: the price can't be negative.</li>";
    }
}

//============ STEP 2: only if everything is valid, save everything ============
if ($found == 0) {
    $message = "Invalid credentials. Please log in again with the manager account.";
    $color = "danger";
    $problems = "";
} else if ($problems != "") {
    $message = "Nothing was saved. Please fix these first:";
    $color = "warning";
    $problems = '<ul class="mb-0 mt-2">' . $problems . '</ul>';
} else {
    $savedplays  = 0;
    $savedcourts = 0;

    //Update every open play
    $ansPlays = sqlsrv_query($conn, $sqlPlays);
    while ($PLAY = sqlsrv_fetch_array($ansPlays)) {
        $id = $PLAY['OPEN_PLAY_ID'];
        $title      = $_POST['title_' . $id];
        $venue      = $_POST['venue_' . $id];
        $playdate   = $_POST['playdate_' . $id];
        $skill      = $_POST['skill_' . $id];
        $starttime  = $_POST['starttime_' . $id];
        $endtime    = $_POST['endtime_' . $id];
        $maxplayers = $_POST['maxplayers_' . $id];
        $fee        = $_POST['fee_' . $id];

        $sqlUpdate = "UPDATE OPEN_PLAYS SET COURT_ID = '$venue', TITLE = '$title', PLAY_DATE = '$playdate',
                      START_TIME = '$starttime', END_TIME = '$endtime', SKILL_LEVEL = '$skill',
                      MAX_PLAYERS = '$maxplayers', FEE = '$fee'
                      WHERE OPEN_PLAY_ID = '$id'";
        $result = sqlsrv_query($conn, $sqlUpdate);
        if ($result == false) {
            die(print_r(sqlsrv_errors(), true));
        }
        $savedplays = $savedplays + 1;
    }

    //Update every court
    $ansCourts = sqlsrv_query($conn, $sqlCourts);
    while ($COURT = sqlsrv_fetch_array($ansCourts)) {
        $id = $COURT['COURT_ID'];
        $courtname = $_POST['courtname_' . $id];
        $location  = $_POST['location_' . $id];
        $price     = $_POST['price_' . $id];

        $sqlUpdate = "UPDATE COURTS SET COURT_NAME = '$courtname', LOCATION = '$location', PRICE_PER_HOUR = '$price'
                      WHERE COURT_ID = '$id'";
        $result = sqlsrv_query($conn, $sqlUpdate);
        if ($result == false) {
            die(print_r(sqlsrv_errors(), true));
        }
        $savedcourts = $savedcourts + 1;
    }

    $message = "All changes saved: $savedplays open play(s) and $savedcourts court(s).";
    $color = "success";
    $problems = "";
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Save Changes</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Semi+Condensed:wght@600;700&display=swap">
    <link rel="stylesheet" href="../css/style.css?v=12">
</head>
<body class="bg-light">
    <!-- Navigation bar -->
    <nav class="navbar navbar-expand-lg sticky-top">
        <div class="container">
            <span class="navbar-brand">Kusina</span>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="menu">
                <ul class="navbar-nav ms-auto">
                <?php if ($found == 1) { ?>
                    <!-- Manager links: each button carries the login so the manager stays logged in -->
                    <li class="nav-item">
                        <form action="../manager/manager.php" method="POST">
                            <input type="hidden" name="email" value="<?php echo $username; ?>">
                            <input type="hidden" name="password" value="<?php echo $password; ?>">
                            <button type="submit" class="nav-link">Home</button>
                        </form>
                    </li>
                    <li class="nav-item">
                        <form action="../manager/admin.php" method="POST">
                            <input type="hidden" name="email" value="<?php echo $username; ?>">
                            <input type="hidden" name="password" value="<?php echo $password; ?>">
                            <button type="submit" class="nav-link">Player list</button>
                        </form>
                    </li>
                    <li class="nav-item"><a class="nav-link" href="../index.php">Log out</a></li>
                <?php } else { ?>
                    <li class="nav-item"><a class="nav-link" href="../index.php">Home</a></li>
                    <li class="nav-item"><a class="nav-link" href="../index.php#faq">FAQ</a></li>
                    <li class="nav-item"><a class="nav-link" href="../account/login.php">Log in</a></li>
                    <li class="nav-item"><a class="nav-link" href="../account/register.php">Register as player</a></li>
                <?php } ?>
                </ul>
            </div>
        </div>
    </nav>

    <div class="container py-5" style="max-width: 600px;">
        <div class="alert alert-<?php echo $color; ?>"><?php echo $message; ?><?php echo $problems; ?></div>

        <!-- Go back to the dashboard while staying logged in -->
        <form action="manager.php" method="POST">
            <input type="hidden" name="email" value="<?php echo $username; ?>">
            <input type="hidden" name="password" value="<?php echo $password; ?>">
            <button type="submit" class="btn btn-primary">Back to Manager Dashboard</button>
        </form>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
