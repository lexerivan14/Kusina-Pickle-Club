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
$bookingid = post('bookingid');

//Check if this booking belongs to the player and is still active
$sql2 = "SELECT COUNT(BOOKING_ID) AS mine FROM BOOKINGS
         WHERE BOOKING_ID = ? AND PLAYER_ID = ? AND STATUS = 'Booked' AND BOOK_DATE >= ?";
$sql2Params = [$bookingid, $regnum, $today];
$ans2 = db_query($sql2, $sql2Params);
$MineArray = sqlsrv_fetch_array($ans2);
$mine = $MineArray['mine'];

//Decide what happens
if ($player == null) {
    $message = "You are logged out. Log in again to continue.";
    $color = "danger";
} else if ($mine == 0) {
    $message = "Booking number $bookingid is not one of your upcoming bookings, so it can't be cancelled.";
    $color = "warning";
} else {
    //Mark the booking as cancelled (it stays in your past activity)
    $sql3 = "UPDATE BOOKINGS SET STATUS = 'Cancelled' WHERE BOOKING_ID = ? AND PLAYER_ID = ?";
    $sql3Params = [$bookingid, $regnum];
    $result = db_query($sql3, $sql3Params);

    if ($result) {
        $message = "Booking number $bookingid was cancelled.";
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
    <title>Cancel Booking - Kusina Pickle Club</title>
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
            <form action="../player/dashboard.php" method="POST">
                <?php echo $hidden; ?>
                <button type="submit" class="btn btn-primary">Back to My dashboard</button>
            </form>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
