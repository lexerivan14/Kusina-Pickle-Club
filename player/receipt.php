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

//Which receipt: "court" (a booking) or "openplay" (a joined open play)
$type = $_POST['type'];
$id   = $_POST['id'];

if ($type == "court") {
    //Get the booking (only if it belongs to this player)
    $sql = "SELECT *, CONVERT(VARCHAR(16), DATE_BOOKED, 120) AS MADE_ON FROM BOOKINGS
            WHERE BOOKING_ID = '$id' AND PLAYER_ID = '$regnum'";
    $result = sqlsrv_query($conn, $sql);
    $ITEM = sqlsrv_fetch_array($result);

    if ($ITEM != null) {
        //Get the court
        $courtid = $ITEM['COURT_ID'];
        $sql2 = "SELECT * FROM COURTS WHERE COURT_ID = '$courtid'";
        $result2 = sqlsrv_query($conn, $sql2);
        $COURT = sqlsrv_fetch_array($result2);

        $refno    = "KPC-C-" . $ITEM['BOOKING_ID'];
        $kind     = "Court rental";
        $itemname = $COURT['COURT_NAME'];
        $place    = $COURT['LOCATION'];
        $itemdate = $ITEM['BOOK_DATE'];
        $itemtime = $ITEM['BOOK_TIME'];
        $quantity = "1 hour";
        $price    = $COURT['PRICE_PER_HOUR'];
        $total    = $COURT['PRICE_PER_HOUR'];
        $status   = $ITEM['STATUS'];
        $madeon   = $ITEM['MADE_ON'];
    }
} else {
    //Get the open play join (only if it belongs to this player)
    $sql = "SELECT *, CONVERT(VARCHAR(16), DATE_JOINED, 120) AS MADE_ON FROM OPEN_PLAY_PLAYERS
            WHERE JOIN_ID = '$id' AND PLAYER_ID = '$regnum'";
    $result = sqlsrv_query($conn, $sql);
    $ITEM = sqlsrv_fetch_array($result);

    if ($ITEM != null) {
        //Get the open play
        $openplayid = $ITEM['OPEN_PLAY_ID'];
        $sql2 = "SELECT * FROM OPEN_PLAYS WHERE OPEN_PLAY_ID = '$openplayid'";
        $result2 = sqlsrv_query($conn, $sql2);
        $PLAY = sqlsrv_fetch_array($result2);

        //Get the venue
        $courtid = $PLAY['COURT_ID'];
        $sql3 = "SELECT * FROM COURTS WHERE COURT_ID = '$courtid'";
        $result3 = sqlsrv_query($conn, $sql3);
        $COURT = sqlsrv_fetch_array($result3);

        $refno    = "KPC-O-" . $ITEM['JOIN_ID'];
        $kind     = "Open play";
        $itemname = $PLAY['TITLE'];
        $place    = $COURT['COURT_NAME'] . ", " . $COURT['LOCATION'];
        $itemdate = $PLAY['PLAY_DATE'];
        $itemtime = $PLAY['START_TIME'] . " - " . $PLAY['END_TIME'];
        $quantity = $ITEM['SLOTS'] . " slot(s)";
        $price    = $PLAY['FEE'];
        $total    = $ITEM['SLOTS'] * $PLAY['FEE'];
        $status   = $ITEM['STATUS'];
        $madeon   = $ITEM['MADE_ON'];
    }
}
//Cancelled bookings and open plays you left were not charged
$totallabel = "Total paid";
if ($ITEM != null) {
    if ($status == "Cancelled") {
        $totallabel = "Total (not charged)";
    }
    if ($status == "Left") {
        $totallabel = "Total (not charged)";
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receipt - Kusina Pickle Club</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Semi+Condensed:wght@600;700&display=swap">
    <link rel="stylesheet" href="../css/style.css?v=12">
</head>
<body>

<?php if ($player == null) { ?>
    <!-- Navigation bar for visitors -->
    <nav class="navbar navbar-expand-lg sticky-top">
        <div class="container">
            <a class="navbar-brand" href="../index.php">Kusina</a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="menu">
                <ul class="navbar-nav ms-auto">
                    <li class="nav-item"><a class="nav-link" href="../index.php">Home</a></li>
                    <li class="nav-item"><a class="nav-link" href="../index.php#faq">FAQ</a></li>
                    <li class="nav-item"><a class="nav-link" href="../account/login.php">Log in</a></li>
                    <li class="nav-item"><a class="nav-link" href="../account/register.php">Register as player</a></li>
                </ul>
            </div>
        </div>
    </nav>

    <div class="container py-5">
        <!-- Not logged in: send them to log in or create an account -->
        <div class="card mx-auto text-center" style="max-width: 500px;">
            <div class="card-body py-5">
                <h1 class="h4">Please log in first</h1>
                <p class="text-muted">You need a Kusina account to join open plays and rent courts.
                    If you typed your email or password, please check them.</p>
                <a href="../account/login.php" class="btn btn-primary">Log in</a>
                <a href="../account/register.php" class="btn btn-outline-primary">Create an account</a>
            </div>
        </div>
    </div>

<?php } else { ?>
    <!-- Navigation bar for logged-in players (each button sends the login to the next page) -->
    <nav class="navbar navbar-expand-lg sticky-top">
        <div class="container">
            <span class="navbar-brand">Kusina</span>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="menu">
                <div class="navbar-nav ms-auto">
                    <form action="home.php" method="POST">
                        <?php echo $hidden; ?>
                        <input type="hidden" name="filterdate" value="">
                        <input type="hidden" name="venue" value="">
                        <input type="hidden" name="keyword" value="">
                        <input type="hidden" name="location" value="">
                        <input type="hidden" name="bookdate" value="">
                        <button type="submit" class="nav-link">Home</button>
                    </form>
                    <form action="dashboard.php" method="POST">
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

    <div class="container py-5" style="max-width: 560px;">

    <?php if ($ITEM == null) { ?>
        <div class="alert alert-warning">Receipt not found.</div>

    <?php } else { ?>
        <div class="card receipt">
            <div class="card-body p-4">
                <div class="d-flex justify-content-between align-items-start mb-4">
                    <div>
                        <div class="fw-bold">Kusina Pickle Club</div>
                        <div class="small text-muted">Receipt</div>
                    </div>
                    <div class="text-end">
                        <div class="fw-bold"><?php echo $refno; ?></div>
                        <div class="small text-muted"><?php echo $madeon; ?></div>
                    </div>
                </div>

                <table class="table table-borderless mb-0">
                    <tr><td class="text-muted">Player</td><td class="text-end"><?php echo $player['FIRST_NAME'] . ' ' . $player['LAST_NAME']; ?></td></tr>
                    <tr><td class="text-muted">Type</td><td class="text-end"><?php echo $kind; ?></td></tr>
                    <tr><td class="text-muted">Item</td><td class="fw-bold text-end"><?php echo $itemname; ?></td></tr>
                    <tr><td class="text-muted">Venue</td><td class="text-end"><?php echo $place; ?></td></tr>
                    <tr><td class="text-muted">Date</td><td class="text-end"><?php echo $itemdate; ?></td></tr>
                    <tr><td class="text-muted">Time</td><td class="text-end"><?php echo $itemtime; ?></td></tr>
                    <tr><td class="text-muted">Quantity</td><td class="text-end"><?php echo $quantity; ?> &times; P<?php echo $price; ?></td></tr>
                    <tr><td class="text-muted">Status</td><td class="text-end"><?php echo $status; ?></td></tr>
                    <tr class="border-top"><td class="fw-bold fs-5"><?php echo $totallabel; ?></td><td class="fw-bold fs-5 text-end">P<?php echo $total; ?></td></tr>
                </table>
            </div>
        </div>
    <?php } ?>

        <div class="mt-3">
            <form action="dashboard.php" method="POST">
                <?php echo $hidden; ?>
                <button type="submit" class="btn btn-outline-primary">Back to My dashboard</button>
            </form>
        </div>
    </div>
<?php } ?>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
