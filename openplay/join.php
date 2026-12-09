<?php
//Database, session, log in and form checks (shared by every page)
require __DIR__ . '/../includes/bootstrap.php';

//The logged-in player comes from the session (set once at log in), never from the form
$player = current_player();

//If found, remember the player's ID
$regnum = 0;
if ($player != null) {
    $regnum = $player['PLAYER_ID'];
}

//Hidden field that every form on this page sends back (blocks forms sent from other sites)
$hidden = csrf_field();

//Get the player's profile picture (the newest picture they uploaded)
$profilephoto = profile_photo($regnum);

//Today's date and the current hour from SQL Server
$sqlToday = "SELECT CONVERT(VARCHAR(10), GETDATE(), 120) AS TODAY, DATEPART(HOUR, GETDATE()) AS NOWHOUR";
$sqlTodayParams = [];
$ansToday = db_query($sqlToday, $sqlTodayParams);
$TodayArray = sqlsrv_fetch_array($ansToday);
$today   = $TodayArray['TODAY'];
$nowhour = $TodayArray['NOWHOUR'];

//Get Value inside Form
$openplayid = post('openplay');
$slots      = post('slots');

//Check if the player already joined this open play
$sql2 = "SELECT COUNT(PLAYER_ID) AS already FROM OPEN_PLAY_PLAYERS
         WHERE OPEN_PLAY_ID = ? AND PLAYER_ID = ? AND STATUS = 'Joined'";
$sql2Params = [$openplayid, $regnum];
$ans2 = db_query($sql2, $sql2Params);
$AlreadyArray = sqlsrv_fetch_array($ans2);
$already = $AlreadyArray['already'];

//Count the slots already taken by everyone
$sql3 = "SELECT SUM(SLOTS) AS taken FROM OPEN_PLAY_PLAYERS WHERE OPEN_PLAY_ID = ? AND STATUS = 'Joined'";
$sql3Params = [$openplayid];
$ans3 = db_query($sql3, $sql3Params);
$TakenArray = sqlsrv_fetch_array($ans3);
$taken = $TakenArray['taken'];
if ($taken == null) {
    $taken = 0;
}

//Get the maximum number of slots and the date
$sql4 = "SELECT MAX_PLAYERS, PLAY_DATE FROM OPEN_PLAYS WHERE OPEN_PLAY_ID = ?";
$sql4Params = [$openplayid];
$ans4 = db_query($sql4, $sql4Params);
$PlayArray = sqlsrv_fetch_array($ans4);
$max = 0;
if ($PlayArray != null) {
    $max = $PlayArray['MAX_PLAYERS'];
}
$slotsleft = $max - $taken;

//Decide what happens
$joinid = 0;
if ($player == null) {
    $message = "You are logged out. Log in again to continue.";
    $color = "danger";
} else if ($PlayArray == null) {
    $message = "That open play does not exist.";
    $color = "warning";
} else if ($PlayArray['PLAY_DATE'] < $today) {
    $message = "This open play already happened.";
    $color = "warning";
} else if ($already > 0) {
    $message = "You already joined this open play.";
    $color = "warning";
} else if (in_array($slots, array('1', '2', '3', '4')) == false) {
    $message = "Please pick 1 to 4 slots.";
    $color = "warning";
} else if ($slotsleft <= 0) {
    $message = "Sorry, this open play is already full.";
    $color = "warning";
} else if ($taken + $slots > $max) {
    $message = "Sorry, only $slotsleft slot(s) are left in this open play.";
    $color = "warning";
} else {
    //Insert Value to SQL
    $sql5 = "INSERT INTO OPEN_PLAY_PLAYERS (OPEN_PLAY_ID, PLAYER_ID, SLOTS, STATUS, DATE_JOINED)
             VALUES (?, ?, ?, 'Joined', GETDATE())";
    $sql5Params = [$openplayid, $regnum, $slots];
    $result = db_query($sql5, $sql5Params);

    if ($result) {
        $message = "You reserved $slots slot(s). See you on the court!";
        $color = "success";

        //Get the new join number for the receipt
        $sql6 = "SELECT MAX(JOIN_ID) AS JOIN_ID FROM OPEN_PLAY_PLAYERS WHERE PLAYER_ID = ?";
        $sql6Params = [$regnum];
        $ans6 = db_query($sql6, $sql6Params);
        $NewArray = sqlsrv_fetch_array($ans6);
        $joinid = $NewArray['JOIN_ID'];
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
    <title>Join Open Play - Kusina Pickle Club</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Semi+Condensed:wght@600;700&display=swap">
    <link rel="stylesheet" href="../css/style.css?v=12">
</head>
<body>
    <!-- Navigation bar for logged-in players (each button sends the login to the next page) -->
    <nav class="navbar navbar-expand-lg sticky-top">
        <div class="container">
            <span class="navbar-brand">Kusina</span>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="menu">
                <div class="navbar-nav ms-auto">
                    <form action="../player/home.php" method="POST">
                        <?php echo $hidden; ?>
                        <input type="hidden" name="filterdate" value="">
                        <input type="hidden" name="venue" value="">
                        <input type="hidden" name="keyword" value="">
                        <input type="hidden" name="location" value="">
                        <input type="hidden" name="bookdate" value="">
                        <button type="submit" class="nav-link">Home</button>
                    </form>
                    <form action="../player/dashboard.php" method="POST">
                        <?php echo $hidden; ?>
                        <button type="submit" class="nav-link">My dashboard</button>
                    </form>
                    <span class="nav-link d-flex align-items-center">
                        <?php if ($profilephoto != "") { ?>
                            <img src="<?php echo h($profilephoto); ?>" class="avatar avatar-sm" alt="Profile picture">
                        <?php } else { ?>
                            <span class="avatar avatar-sm avatar-empty"></span>
                        <?php } ?>
                    </span>
                    <a class="nav-link" href="../account/logout.php">Log out</a>
                </div>
            </div>
        </div>
    </nav>

    <div class="container py-5" style="max-width: 600px;">
        <div class="alert alert-<?php echo h($color); ?>"><?php echo h($message); ?></div>

        <div class="d-flex flex-wrap gap-2">
            <?php if ($joinid > 0) { ?>
                <form action="../player/receipt.php" method="POST">
                    <?php echo $hidden; ?>
                    <input type="hidden" name="type" value="openplay">
                    <input type="hidden" name="id" value="<?php echo h($joinid); ?>">
                    <button type="submit" class="btn btn-primary">View receipt</button>
                </form>
            <?php } ?>
            <form action="../player/home.php#openplays" method="POST">
                <?php echo $hidden; ?>
                <input type="hidden" name="filterdate" value="">
                <input type="hidden" name="venue" value="">
                <input type="hidden" name="keyword" value="">
                <input type="hidden" name="location" value="">
                <input type="hidden" name="bookdate" value="">
                <button type="submit" class="btn btn-outline-primary">Back to Home</button>
            </form>
            <form action="../player/dashboard.php" method="POST">
                <?php echo $hidden; ?>
                <button type="submit" class="btn btn-outline-primary">My dashboard</button>
            </form>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
