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

//Get the hour the player picked
$courtid  = post('court');
$bookdate = post('bookdate');
$booktime = post('booktime');

//Get the court details
$sql = "SELECT * FROM COURTS WHERE COURT_ID = ?";
$sqlParams = [$courtid];
$result = db_query($sql, $sqlParams);
$COURT = sqlsrv_fetch_array($result);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Confirm Booking - Kusina Pickle Club</title>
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

    <div class="container py-5" style="max-width: 560px;">
        <h1 class="display-title mb-4">Confirm booking</h1>

        <div class="card mb-4">
            <div class="card-body">
                <table class="table table-borderless mb-0">
                    <tr><td class="text-muted">Court</td><td class="fw-bold text-end"><?php echo h($COURT['COURT_NAME']); ?></td></tr>
                    <tr><td class="text-muted">Location</td><td class="text-end"><?php echo h($COURT['LOCATION']); ?></td></tr>
                    <tr><td class="text-muted">Date</td><td class="text-end"><?php echo h($bookdate); ?></td></tr>
                    <tr><td class="text-muted">Time</td><td class="text-end"><?php echo h($booktime); ?></td></tr>
                    <tr class="border-top"><td class="fw-bold">Total</td><td class="fw-bold text-end">P<?php echo h($COURT['PRICE_PER_HOUR']); ?></td></tr>
                </table>
            </div>
        </div>

        <div class="d-flex gap-2">
            <!-- Confirm: save the booking -->
            <form action="book.php" method="POST" class="flex-fill">
                <?php echo $hidden; ?>
                <input type="hidden" name="court" value="<?php echo h($courtid); ?>">
                <input type="hidden" name="bookdate" value="<?php echo h($bookdate); ?>">
                <input type="hidden" name="booktime" value="<?php echo h($booktime); ?>">
                <button type="submit" class="btn btn-primary w-100">Confirm booking</button>
            </form>

            <!-- Go back to the same date -->
            <form action="../player/home.php#courts" method="POST" class="flex-fill">
                <?php echo $hidden; ?>
                <input type="hidden" name="filterdate" value="">
                <input type="hidden" name="venue" value="">
                <input type="hidden" name="keyword" value="">
                <input type="hidden" name="location" value="">
                <input type="hidden" name="bookdate" value="<?php echo h($bookdate); ?>">
                <button type="submit" class="btn btn-outline-primary w-100">Pick another time</button>
            </form>
        </div>
    </div>
<?php } ?>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
