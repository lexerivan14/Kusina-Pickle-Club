<?php
//Database, session, log in and form checks (shared by every page)
require __DIR__ . '/../includes/bootstrap.php';

//Only the logged-in manager may use this page (set at log in). Stop before any database work.
if (!is_manager()) {
    http_response_code(403);
    show_notice("Manager log in needed", "Log in with the manager account to use this page.");
}
$found = 1;

//Hidden field that every form on this page sends back (blocks forms sent from other sites)
$hidden = csrf_field();

$title = post('title');
$venue = post('venue');
$playdate = post('playdate');
$starttime = post('starttime');
$endtime = post('endtime');
$skill = post('skill');
$maxplayers = post('maxplayers');
$fee = post('fee');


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
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
    $sqlParams = [$venue, $title, $playdate, $starttime, $endtime, $skill, $maxplayers, $fee];
    $result = db_query($sql, $sqlParams);

    if ($result) {
        $message = "Open play added.";
        $color = "success";
    } else {
        fail();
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
                            <?php echo csrf_field(); ?>
                            <button type="submit" class="nav-link">Home</button>
                        </form>
                    </li>
                    <li class="nav-item">
                        <form action="../manager/admin.php" method="POST">
                            <?php echo csrf_field(); ?>
                            <button type="submit" class="nav-link">Player list</button>
                        </form>
                    </li>
                    <li class="nav-item"><a class="nav-link" href="../account/logout.php">Log out</a></li>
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
        <div class="alert alert-<?php echo h($color); ?>"><?php echo h($message); ?></div>

        <!-- Go back to the dashboard while staying logged in -->
        <form action="manager.php" method="POST">
            <?php echo csrf_field(); ?>
            <button type="submit" class="btn btn-primary">Back to Manager Dashboard</button>
        </form>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
