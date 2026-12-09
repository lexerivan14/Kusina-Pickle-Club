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

//Get the login sent by the previous page
$email    = $_POST['email'];
$password = $_POST['password'];

//Hidden fields that carry the player login to the next page
$hidden = '<input type="hidden" name="email" value="' . $email . '">
           <input type="hidden" name="password" value="' . $password . '">';

//Check the email and password
$sqlLogin = "SELECT * FROM PLAYERS WHERE EMAIL = '$email' AND PASSWORD = '$password'";
$ansLogin = sqlsrv_query($conn, $sqlLogin);
$player = sqlsrv_fetch_array($ansLogin);

//If found, remember the player's ID
$regnum = 0;
if ($player != null) {
    $regnum = $player['PLAYER_ID'];
}

//Get the player's profile picture (the newest picture they uploaded)
$profilephoto = "";
$sqlPhoto = "SELECT FILEPATH FROM UPLOADS WHERE PLAYER_ID = '$regnum' ORDER BY UPLOAD_ID DESC";
$ansPhoto = sqlsrv_query($conn, $sqlPhoto);
$PHOTO = sqlsrv_fetch_array($ansPhoto);
if ($PHOTO != null) {
    //only use it if it is a picture (old uploads could be PDF files)
    $phototype = pathinfo($PHOTO['FILEPATH'], PATHINFO_EXTENSION);
    if (in_array(strtolower($phototype), array('jpeg', 'png', 'jpg', 'gif'))) {
        $profilephoto = $PHOTO['FILEPATH'];
    }
}

//Today's date and the current hour from SQL Server
$sqlToday = "SELECT CONVERT(VARCHAR(10), GETDATE(), 120) AS TODAY, DATEPART(HOUR, GETDATE()) AS NOWHOUR";
$ansToday = sqlsrv_query($conn, $sqlToday);
$TodayArray = sqlsrv_fetch_array($ansToday);
$today   = $TodayArray['TODAY'];
$nowhour = $TodayArray['NOWHOUR'];

//Get Value inside Form
$courtid  = $_POST['court'];
$bookdate = $_POST['bookdate'];
$booktime = $_POST['booktime'];

//Check if someone already booked this court, date and time
$sql2 = "SELECT COUNT(BOOKING_ID) AS taken FROM BOOKINGS
         WHERE COURT_ID = '$courtid' AND BOOK_DATE = '$bookdate' AND BOOK_TIME = '$booktime' AND STATUS = 'Booked'";
$ans2 = sqlsrv_query($conn, $sql2);
$TakenArray = sqlsrv_fetch_array($ans2);
$taken = $TakenArray['taken'];

//Check if the manager blocked this court, date and time
$sql3 = "SELECT COUNT(BLOCK_ID) AS blocked FROM BLOCKED_HOURS
         WHERE COURT_ID = '$courtid' AND BLOCK_DATE = '$bookdate' AND BLOCK_TIME = '$booktime'";
$ans3 = sqlsrv_query($conn, $sql3);
$BlockedArray = sqlsrv_fetch_array($ans3);
$blocked = $BlockedArray['blocked'];

//Find which hour was picked (6 = 6:00 AM ... 21 = 9:00 PM), using the same labels as the home page
$pickedhour = 0;
$hour = 6;
while ($hour <= 21) {
    $starthour = $hour;
    if ($hour > 12) {
        $starthour = $hour - 12;
    }
    $startampm = "AM";
    if ($hour >= 12) {
        $startampm = "PM";
    }
    $endhour = $hour + 1;
    $endampm = "AM";
    if ($endhour >= 12) {
        $endampm = "PM";
    }
    if ($endhour > 12) {
        $endhour = $endhour - 12;
    }
    if ($booktime == $starthour . ":00 " . $startampm . " - " . $endhour . ":00 " . $endampm) {
        $pickedhour = $hour;
    }
    $hour = $hour + 1;
}

//Has the picked hour already passed today?
$ispast = "no";
if ($bookdate == $today) {
    if ($pickedhour <= $nowhour) {
        $ispast = "yes";
    }
}

//Does this court exist?
$sqlCourt = "SELECT COUNT(COURT_ID) AS courtfound FROM COURTS WHERE COURT_ID = '$courtid'";
$ansCourt = sqlsrv_query($conn, $sqlCourt);
$CourtArray = sqlsrv_fetch_array($ansCourt);

//Decide what happens
$bookingid = 0;
if ($player == null) {
    $message = "Wrong email or password.";
    $color = "danger";
} else if ($CourtArray['courtfound'] == 0) {
    $message = "That court does not exist.";
    $color = "warning";
} else if ($pickedhour == 0) {
    $message = "Please pick a time from the list.";
    $color = "warning";
} else if ($bookdate < $today) {
    $message = "That date has already passed. Please pick another date.";
    $color = "warning";
} else if ($ispast == "yes") {
    $message = "That hour has already passed today. Please pick a later time.";
    $color = "warning";
} else if ($taken > 0) {
    $message = "Sorry, that court is already booked on $bookdate at $booktime. Please pick another time.";
    $color = "warning";
} else if ($blocked > 0) {
    $message = "Sorry, the court is closed on $bookdate at $booktime. Please pick another time.";
    $color = "warning";
} else {
    //Insert Value to SQL
    $sql4 = "INSERT INTO BOOKINGS (COURT_ID, PLAYER_ID, BOOK_DATE, BOOK_TIME, STATUS, DATE_BOOKED)
             VALUES ('$courtid', '$regnum', '$bookdate', '$booktime', 'Booked', GETDATE())";
    $result = sqlsrv_query($conn, $sql4);

    if ($result) {
        $message = "Court booked for $bookdate at $booktime.";
        $color = "success";

        //Get the new booking number for the receipt
        $sql5 = "SELECT MAX(BOOKING_ID) AS BOOKING_ID FROM BOOKINGS WHERE PLAYER_ID = '$regnum'";
        $ans5 = sqlsrv_query($conn, $sql5);
        $NewArray = sqlsrv_fetch_array($ans5);
        $bookingid = $NewArray['BOOKING_ID'];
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
    <title>Book a Court - Kusina Pickle Club</title>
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
                            <img src="<?php echo $profilephoto; ?>" class="avatar avatar-sm" alt="Profile picture">
                        <?php } else { ?>
                            <span class="avatar avatar-sm avatar-empty"></span>
                        <?php } ?>
                    </span>
                    <a class="nav-link" href="../index.php">Log out</a>
                </div>
            </div>
        </div>
    </nav>

    <div class="container py-5" style="max-width: 600px;">
        <div class="alert alert-<?php echo $color; ?>"><?php echo $message; ?></div>

        <div class="d-flex flex-wrap gap-2">
            <?php if ($bookingid > 0) { ?>
                <form action="../player/receipt.php" method="POST">
                    <?php echo $hidden; ?>
                    <input type="hidden" name="type" value="court">
                    <input type="hidden" name="id" value="<?php echo $bookingid; ?>">
                    <button type="submit" class="btn btn-primary">View receipt</button>
                </form>
            <?php } ?>
            <form action="../player/home.php#courts" method="POST">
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
