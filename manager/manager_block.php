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
$courtid = $_POST['court'];
$blockdate = $_POST['blockdate'];
$blocktime = $_POST['blocktime'];
$reason = $_POST['reason'];

//The one manager account: only these exact credentials are allowed (written here, not in the database)
$found = 0;
if ($username == "manager") {
    if ($password == "manager123") {
        $found = 1;
    }
}

//Check if a player already booked this hour
$sql2 = "SELECT COUNT(BOOKING_ID) AS booked FROM BOOKINGS
         WHERE COURT_ID = '$courtid' AND BOOK_DATE = '$blockdate' AND BOOK_TIME = '$blocktime' AND STATUS = 'Booked'";
$ans2 = sqlsrv_query($conn, $sql2);
$BookedArray = sqlsrv_fetch_array($ans2);
$booked = $BookedArray['booked'];

//Check if this hour is already blocked
$sql3 = "SELECT COUNT(BLOCK_ID) AS blocked FROM BLOCKED_HOURS
         WHERE COURT_ID = '$courtid' AND BLOCK_DATE = '$blockdate' AND BLOCK_TIME = '$blocktime'";
$ans3 = sqlsrv_query($conn, $sql3);
$BlockedArray = sqlsrv_fetch_array($ans3);
$blocked = $BlockedArray['blocked'];

//Decide what happens
if ($found == 0) {
    $message = "Invalid credentials. Please log in again with the manager account.";
    $color = "danger";
} else if ($booked > 0) {
    $message = "A player already booked this hour, so it can't be blocked.";
    $color = "warning";
} else if ($blocked > 0) {
    $message = "This hour is already blocked.";
    $color = "warning";
} else {
    //Insert Value to SQL
    $sql = "INSERT INTO BLOCKED_HOURS (COURT_ID, BLOCK_DATE, BLOCK_TIME, REASON)
             VALUES ('$courtid', '$blockdate', '$blocktime', '$reason')";
    $result = sqlsrv_query($conn, $sql);

    if ($result) {
        $message = "Blocked $blockdate at $blocktime.";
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
    <title>Block an Hour</title>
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
