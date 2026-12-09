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
$title = $_POST['title'];
$venue = $_POST['venue'];
$playdate = $_POST['playdate'];
$starttime = $_POST['starttime'];
$endtime = $_POST['endtime'];
$skill = $_POST['skill'];
$maxplayers = $_POST['maxplayers'];
$fee = $_POST['fee'];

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

//Find where the start and end times are in the list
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

//Decide what happens
if ($found == 0) {
    $message = "Invalid credentials. Please log in again with the manager account.";
    $color = "danger";
} else if ($startpos == -1) {
    $message = "Please pick a start time from the list.";
    $color = "warning";
} else if ($endpos == -1) {
    $message = "Please pick an end time from the list.";
    $color = "warning";
} else if ($endpos <= $startpos) {
    $message = "The end time ($endtime) must be after the start time ($starttime). Nothing was added.";
    $color = "warning";
} else if (in_array($maxplayers, $maxoptions) == false) {
    $message = "Please pick Max Players from the list.";
    $color = "warning";
} else if ($fee < 0) {
    $message = "The fee can't be negative.";
    $color = "warning";
} else {
    //Insert Value to SQL
    $sql = "INSERT INTO OPEN_PLAYS (COURT_ID, TITLE, PLAY_DATE, START_TIME, END_TIME, SKILL_LEVEL, MAX_PLAYERS, FEE)
             VALUES ('$venue', '$title', '$playdate', '$starttime', '$endtime', '$skill', '$maxplayers', '$fee')";
    $result = sqlsrv_query($conn, $sql);

    if ($result) {
        $message = "Open play added.";
        $color = "success";
    } else {
        die(print_r(sqlsrv_errors(), true));
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Add Open Play</title>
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
        <div class="alert alert-<?php echo $color; ?>"><?php echo $message; ?></div>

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
