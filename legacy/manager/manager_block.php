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

$courtid = post('court');
$blockdate = post('blockdate');
$blocktime = post('blocktime');
$reason = post('reason');


//Check if a player already booked this hour
$sql2 = "SELECT COUNT(BOOKING_ID) AS booked FROM BOOKINGS
         WHERE COURT_ID = ? AND BOOK_DATE = ? AND BOOK_TIME = ? AND STATUS = 'Booked'";
$sql2Params = [$courtid, $blockdate, $blocktime];
$ans2 = db_query($sql2, $sql2Params);
$BookedArray = sqlsrv_fetch_array($ans2);
$booked = $BookedArray['booked'];

//Check if this hour is already blocked
$sql3 = "SELECT COUNT(BLOCK_ID) AS blocked FROM BLOCKED_HOURS
         WHERE COURT_ID = ? AND BLOCK_DATE = ? AND BLOCK_TIME = ?";
$sql3Params = [$courtid, $blockdate, $blocktime];
$ans3 = db_query($sql3, $sql3Params);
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
             VALUES (?, ?, ?, ?)";
    $sqlParams = [$courtid, $blockdate, $blocktime, $reason];
    $result = db_query($sql, $sqlParams);

    if ($result) {
        $message = "Blocked $blockdate at $blocktime.";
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
