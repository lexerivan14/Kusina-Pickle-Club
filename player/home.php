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

//Is this the one manager account?
$ismanager = "no";
if ($email == "manager") {
    if ($password == "manager123") {
        $ismanager = "yes";
    }
}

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

//Get the search values (every form on this page sends all five)
$filterdate = $_POST['filterdate'];
$venue      = $_POST['venue'];
$keyword    = $_POST['keyword'];
$location   = $_POST['location'];
$bookdate   = $_POST['bookdate'];

//No date picked yet: show today's hours
if ($bookdate == "") {
    $bookdate = $today;
}

//Hidden fields so each search keeps the other search's choices
$keepCourts = '<input type="hidden" name="keyword" value="' . $keyword . '">
               <input type="hidden" name="location" value="' . $location . '">
               <input type="hidden" name="bookdate" value="' . $bookdate . '">';
$keepPlays  = '<input type="hidden" name="filterdate" value="' . $filterdate . '">
               <input type="hidden" name="venue" value="' . $venue . '">';

//Open plays: upcoming only, then add the filters that were picked
$sql1 = "SELECT * FROM OPEN_PLAYS WHERE PLAY_DATE >= '$today'";
if ($filterdate != "") {
    $sql1 = $sql1 . " AND PLAY_DATE = '$filterdate'";
}
if ($venue != "") {
    $sql1 = $sql1 . " AND COURT_ID = '$venue'";
}
$sql1 = $sql1 . " ORDER BY PLAY_DATE, OPEN_PLAY_ID";
$result1 = sqlsrv_query($conn, $sql1);

//Courts: court name always, location only if one was picked
$sql2 = "SELECT * FROM COURTS WHERE COURT_NAME LIKE '%$keyword%'";
if ($location != "") {
    $sql2 = $sql2 . " AND LOCATION = '$location'";
}
$result2 = sqlsrv_query($conn, $sql2);

//Venues and locations for the dropdowns
$sqlVenues = "SELECT * FROM COURTS ORDER BY COURT_NAME";
$resultVenues = sqlsrv_query($conn, $sqlVenues);
$sqlPlaces = "SELECT DISTINCT LOCATION FROM COURTS ORDER BY LOCATION";
$resultPlaces = sqlsrv_query($conn, $sqlPlaces);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kusina Pickle Club</title>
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
        <!-- Wrong email or password: show the message and the login form again -->
        <div class="mx-auto" style="max-width: 450px;">
            <h1 class="h3 text-center mb-4">Log in</h1>

            <?php if ($ismanager == "yes") { ?>
                <!-- The manager account: continue to the Admin page with a button that carries the login -->
                <div class="card text-center">
                    <div class="card-body py-4">
                        <p class="mb-3">Manager account</p>
                        <form action="../manager/manager.php" method="POST">
                            <input type="hidden" name="email" value="<?php echo $email; ?>">
                            <input type="hidden" name="password" value="<?php echo $password; ?>">
                            <button type="submit" class="btn btn-primary">Open Admin page</button>
                        </form>
                    </div>
                </div>
            <?php } else { ?>
            <div class="alert alert-danger">Invalid credentials. Please check your email and password.</div>

            <div class="card">
                <div class="card-body">
                    <form action="home.php" method="POST">
                        <input type="hidden" name="filterdate" value="">
                        <input type="hidden" name="venue" value="">
                        <input type="hidden" name="keyword" value="">
                        <input type="hidden" name="location" value="">
                        <input type="hidden" name="bookdate" value="">
                        <div class="mb-3">
                            <label for="email" class="form-label">Email</label>
                            <input type="text" id="email" name="email" class="form-control" value="<?php echo $email; ?>" required>
                        </div>
                        <div class="mb-3">
                            <label for="password" class="form-label">Password</label>
                            <input type="password" id="password" name="password" class="form-control" required autofocus>
                        </div>
                        <button type="submit" class="btn btn-primary w-100">Log in</button>
                    </form>
                </div>
            </div>

            <p class="text-center mt-3">No account yet? <a href="../account/register.php">Create one</a></p>
            <?php } ?>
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

    <!-- Hero -->
    <header class="container hero">
        <div class="row g-4 align-items-end">
            <div class="col-lg-7">
                <p class="text-muted mb-2 d-flex align-items-center gap-2">
                    <?php if ($profilephoto != "") { ?>
                        <img src="<?php echo $profilephoto; ?>" class="avatar avatar-md" alt="Profile picture">
                    <?php } else { ?>
                        <span class="avatar avatar-md avatar-empty"></span>
                    <?php } ?>
                    Welcome back, <?php echo $player['FIRST_NAME']; ?>.
                </p>
                <h1 class="brand-title">Own the<br>kitchen.</h1>
            </div>
            <div class="col-lg-5">
                <p class="lead text-muted mb-4">Kusina Pickle Club: open plays and court rentals in Dasmari&ntilde;as, Cavite.</p>
                <a href="#openplays" class="btn btn-primary btn-lg px-4">Find a game</a>
                <a href="#courts" class="btn btn-outline-primary btn-lg px-4 ms-2">Book a court</a>
            </div>
        </div>
        <!-- Court plan: the yellow zones are the kitchens -->
        <figure class="court-figure">
            <img src="../img/court.svg" class="court-plan" alt="Top view of a pickleball court with both kitchens shaded yellow">
            <figcaption>The kitchen is the 7-foot zone on each side of the net. No volleys inside it.</figcaption>
        </figure>
    </header>

    <!-- ===== OPEN PLAYS ===== -->
    <section id="openplays" class="section-line py-5">
        <div class="container">
            <h2 class="display-title mb-4">Open plays</h2>

            <!-- Filter by date or venue (reloads this page) -->
            <form action="home.php#openplays" method="POST" class="search-bar mb-4">
                <?php echo $hidden; ?>
                <?php echo $keepCourts; ?>
                <div class="row g-2 align-items-end">
                    <div class="col-sm-5 col-md-4">
                        <label for="filterdate" class="form-label">Date</label>
                        <input type="date" id="filterdate" name="filterdate" class="form-control" value="<?php echo $filterdate; ?>" min="<?php echo $today; ?>">
                    </div>
                    <div class="col-sm-7 col-md-5">
                        <label for="venue" class="form-label">Venue</label>
                        <select id="venue" name="venue" class="form-select">
                            <option value="">All venues</option>
                            <?php
                                while ($PLACE = sqlsrv_fetch_array($resultVenues)) {
                                    $selected = "";
                                    if ($PLACE['COURT_ID'] == $venue) {
                                        $selected = "selected";
                                    }
                                    echo '<option value="' . $PLACE['COURT_ID'] . '" ' . $selected . '>' . $PLACE['COURT_NAME'] . '</option>';
                                }
                            ?>
                        </select>
                    </div>
                    <div class="col-md-3">
                        <button type="submit" class="btn btn-primary w-100">Filter</button>
                    </div>
                </div>
            </form>

            <?php
                $lastdate = "";
                $number = 1;
                while ($PLAY = sqlsrv_fetch_array($result1)) {
                    $openplayid = $PLAY['OPEN_PLAY_ID'];

                    //New date: print a date heading and start a new row of cards
                    if ($PLAY['PLAY_DATE'] != $lastdate) {
                        if ($lastdate != "") {
                            echo '</div>';
                        }
                        echo '<h3 class="date-heading">' . $PLAY['PLAY_DATE'] . '</h3>
                              <div class="row g-4 mb-5">';
                        $lastdate = $PLAY['PLAY_DATE'];
                    }

                    //Get the venue of this open play
                    $courtid = $PLAY['COURT_ID'];
                    $sqlVenue = "SELECT * FROM COURTS WHERE COURT_ID = '$courtid'";
                    $ansVenue = sqlsrv_query($conn, $sqlVenue);
                    $VENUE = sqlsrv_fetch_array($ansVenue);

                    //Count the slots already taken
                    $sqlTaken = "SELECT SUM(SLOTS) AS taken FROM OPEN_PLAY_PLAYERS WHERE OPEN_PLAY_ID = '$openplayid' AND STATUS = 'Joined'";
                    $ansTaken = sqlsrv_query($conn, $sqlTaken);
                    $TakenArray = sqlsrv_fetch_array($ansTaken);
                    $taken = $TakenArray['taken'];
                    if ($taken == null) {
                        $taken = 0;
                    }
                    $slotsleft = $PLAY['MAX_PLAYERS'] - $taken;

                    //Did I already join? How many slots?
                    $sqlMine = "SELECT SLOTS FROM OPEN_PLAY_PLAYERS WHERE OPEN_PLAY_ID = '$openplayid' AND PLAYER_ID = '$regnum' AND STATUS = 'Joined'";
                    $ansMine = sqlsrv_query($conn, $sqlMine);
                    $MINE = sqlsrv_fetch_array($ansMine);

                    //Build the roster: names of players who joined
                    $sqlRoster = "SELECT * FROM OPEN_PLAY_PLAYERS WHERE OPEN_PLAY_ID = '$openplayid' AND STATUS = 'Joined'";
                    $ansRoster = sqlsrv_query($conn, $sqlRoster);
                    $roster = "";
                    while ($JOINED = sqlsrv_fetch_array($ansRoster)) {
                        $joinedid = $JOINED['PLAYER_ID'];
                        $sqlName = "SELECT FIRST_NAME, LAST_NAME FROM PLAYERS WHERE PLAYER_ID = '$joinedid'";
                        $ansName = sqlsrv_query($conn, $sqlName);
                        $NAME = sqlsrv_fetch_array($ansName);
                        $roster = $roster . '<li>' . $NAME['FIRST_NAME'] . ' ' . $NAME['LAST_NAME'] . ' <span class="text-muted">&times;' . $JOINED['SLOTS'] . '</span></li>';
                    }
                    if ($roster == "") {
                        $roster = '<li class="text-muted">No players yet</li>';
                    }

                    //Choose what to show at the bottom: Leave, Full, or Join with slots
                    if ($MINE != null) {
                        $action = '<p class="small mb-2">You reserved <strong>' . $MINE['SLOTS'] . ' slot(s)</strong>.</p>
                            <form action="../openplay/leave.php" method="POST">' . $hidden . '
                                <input type="hidden" name="openplay" value="' . $openplayid . '">
                                <button type="submit" class="btn btn-outline-danger w-100">Leave</button>
                            </form>';
                    } else if ($slotsleft <= 0) {
                        $action = '<button class="btn btn-secondary w-100" disabled>Full</button>';
                    } else {
                        $action = '<form action="../openplay/join.php" method="POST" class="d-flex gap-2">' . $hidden . '
                                <input type="hidden" name="openplay" value="' . $openplayid . '">
                                <select name="slots" class="form-select" style="max-width: 120px;">
                                    <option value="1">1 slot</option>
                                    <option value="2">2 slots</option>
                                    <option value="3">3 slots</option>
                                    <option value="4">4 slots</option>
                                </select>
                                <button type="submit" class="btn btn-primary flex-fill">Join</button>
                            </form>';
                    }

                    //show the manager's uploaded photo, or a plain "No photo yet" box
                    $photoHtml = '<div class="play-photo d-flex align-items-center justify-content-center text-muted small">No photo yet</div>';
                    if ($PLAY['OPEN_PLAY_PHOTO'] != null) {
                        $photoHtml = '<img src="' . "../" . $PLAY['OPEN_PLAY_PHOTO'] . '" class="play-photo" alt="' . $PLAY['TITLE'] . '">';
                    }

                    echo '<div class="col-md-6 col-lg-4">
                        <div class="card h-100">
                            ' . $photoHtml . '
                            <div class="card-body">
                                <p class="small text-muted mb-1">' . $PLAY['SKILL_LEVEL'] . '</p>
                                <h4 class="h5 mb-1">' . $PLAY['TITLE'] . '</h4>
                                <p class="mb-3">' . $VENUE['COURT_NAME'] . '<br><span class="small text-muted">' . $VENUE['LOCATION'] . '</span></p>
                                <div class="d-flex justify-content-between mb-2">
                                    <span>' . $PLAY['START_TIME'] . ' - ' . $PLAY['END_TIME'] . '</span>
                                    <span class="fw-bold">P' . $PLAY['FEE'] . ' / slot</span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="badge bg-success">' . $slotsleft . ' of ' . $PLAY['MAX_PLAYERS'] . ' slots left</span>
                                    <button class="btn btn-link btn-sm p-0" type="button" data-bs-toggle="collapse" data-bs-target="#roster' . $openplayid . '">See players</button>
                                </div>
                                <ul class="collapse roster mt-2" id="roster' . $openplayid . '">' . $roster . '</ul>
                            </div>
                            <div class="card-footer bg-white border-0 pt-0 pb-3">' . $action . '</div>
                        </div>
                    </div>';
                }

                if ($lastdate != "") {
                    echo '</div>';
                } else {
                    echo '<div class="alert alert-secondary">No open plays match. Try another date or venue.</div>';
                }
            ?>
        </div>
    </section>

    <!-- ===== COURTS ===== -->
    <section id="courts" class="section-line py-5">
        <div class="container">
            <h2 class="display-title mb-4">Courts</h2>

            <!-- Search by court name, location and date (reloads this page) -->
            <form action="home.php#courts" method="POST" class="search-bar mb-3">
                <?php echo $hidden; ?>
                <?php echo $keepPlays; ?>
                <div class="row g-2 align-items-end">
                    <div class="col-md-4">
                        <label for="keyword" class="form-label">Court name</label>
                        <input type="text" id="keyword" name="keyword" class="form-control" value="<?php echo $keyword; ?>" placeholder="Any court">
                    </div>
                    <div class="col-md-3">
                        <label for="location" class="form-label">Location</label>
                        <select id="location" name="location" class="form-select">
                            <option value="">All locations</option>
                            <?php
                                while ($PLACE = sqlsrv_fetch_array($resultPlaces)) {
                                    $selected = "";
                                    if ($PLACE['LOCATION'] == $location) {
                                        $selected = "selected";
                                    }
                                    echo '<option value="' . $PLACE['LOCATION'] . '" ' . $selected . '>' . $PLACE['LOCATION'] . '</option>';
                                }
                            ?>
                        </select>
                    </div>
                    <div class="col-md-3">
                        <label for="bookdate" class="form-label">Date</label>
                        <input type="date" id="bookdate" name="bookdate" class="form-control" value="<?php echo $bookdate; ?>" min="<?php echo $today; ?>">
                    </div>
                    <div class="col-md-2">
                        <button type="submit" class="btn btn-primary w-100">Search</button>
                    </div>
                </div>
            </form>

            <!-- Legend -->
            <p class="small text-muted mb-4">
                Hours for <strong><?php echo $bookdate; ?></strong>:
                <span class="slot-key slot-open ms-2"></span> Available
                <span class="slot-key slot-booked ms-3"></span> Booked
                <span class="slot-key slot-closed ms-3"></span> Closed or past
            </p>

            <?php
                if ($bookdate < $today) {
                    echo '<div class="alert alert-warning">Please pick today or a later date.</div>';
                } else {
                    $courtsfound = 0;
                    $number = 1;
                    while ($COURT = sqlsrv_fetch_array($result2)) {
                        $courtsfound = $courtsfound + 1;
                        $courtid = $COURT['COURT_ID'];

                        //show the manager's uploaded photo, or a plain "No photo yet" box
                        $photoHtml = '<div class="court-side-photo d-flex align-items-center justify-content-center text-muted small">No photo yet</div>';
                        if ($COURT['COURT_PHOTO'] != null) {
                            $photoHtml = '<img src="' . "../" . $COURT['COURT_PHOTO'] . '" class="court-side-photo" alt="' . $COURT['COURT_NAME'] . '">';
                        }

                        echo '<div class="card mb-4">
                            <div class="row g-0">
                                <div class="col-md-4">
                                    ' . $photoHtml . '
                                </div>
                                <div class="col-md-8">
                                    <div class="card-body">
                                        <h3 class="h4 mb-1">' . $COURT['COURT_NAME'] . '</h3>
                                        <p class="text-muted mb-3">' . $COURT['LOCATION'] . ' &middot; P' . $COURT['PRICE_PER_HOUR'] . ' per hour</p>
                                        <div class="d-flex flex-wrap gap-2">';

                        //Show every hour from 6:00 AM to 9:00 PM for the chosen date
                        $hour = 6;
                        while ($hour <= 21) {

                            //Make the label, for example "6:00 AM - 7:00 AM"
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
                            $booktime   = $starthour . ":00 " . $startampm . " - " . $endhour . ":00 " . $endampm;
                            $shortlabel = $starthour . ":00 " . $startampm;

                            //Is this hour already booked?
                            $sqlBooked = "SELECT COUNT(BOOKING_ID) AS booked FROM BOOKINGS
                                          WHERE COURT_ID = '$courtid' AND BOOK_DATE = '$bookdate' AND BOOK_TIME = '$booktime' AND STATUS = 'Booked'";
                            $ansBooked = sqlsrv_query($conn, $sqlBooked);
                            $BookedArray = sqlsrv_fetch_array($ansBooked);

                            //Did the manager close this hour?
                            $sqlBlocked = "SELECT COUNT(BLOCK_ID) AS blocked FROM BLOCKED_HOURS
                                           WHERE COURT_ID = '$courtid' AND BLOCK_DATE = '$bookdate' AND BLOCK_TIME = '$booktime'";
                            $ansBlocked = sqlsrv_query($conn, $sqlBlocked);
                            $BlockedArray = sqlsrv_fetch_array($ansBlocked);

                            //Has this hour already passed today?
                            $ispast = "no";
                            if ($bookdate == $today) {
                                if ($hour <= $nowhour) {
                                    $ispast = "yes";
                                }
                            }

                            if ($BookedArray['booked'] > 0) {
                                echo '<span class="slot slot-booked">' . $shortlabel . '</span>';
                            } else if ($BlockedArray['blocked'] > 0) {
                                echo '<span class="slot slot-closed">' . $shortlabel . '</span>';
                            } else if ($ispast == "yes") {
                                echo '<span class="slot slot-closed">' . $shortlabel . '</span>';
                            } else {
                                //Available: clicking goes to the confirmation page
                                echo '<form action="../catalog/book_confirm.php" method="POST">
                                        ' . $hidden . '
                                        <input type="hidden" name="court" value="' . $courtid . '">
                                        <input type="hidden" name="bookdate" value="' . $bookdate . '">
                                        <input type="hidden" name="booktime" value="' . $booktime . '">
                                        <button type="submit" class="slot slot-open">' . $shortlabel . '</button>
                                      </form>';
                            }

                            $hour = $hour + 1;
                        }

                        echo '          </div>
                                    </div>
                                </div>
                            </div>
                        </div>';
                    }

                    if ($courtsfound == 0) {
                        echo '<div class="alert alert-secondary">No courts match your search.</div>';
                    }
                }
            ?>
        </div>
    </section>

    <!-- ===== FAQ (Bootstrap Accordion) ===== -->
    <section id="faq" class="section-line py-5">
        <div class="container">
            <div class="row g-5">
                <div class="col-lg-4">
                    <h2 class="display-title mb-3">FAQ</h2>
                    <p class="text-muted">Quick answers about accounts, open plays and court bookings.</p>
                </div>
                <div class="col-lg-8">
                    <!-- data-bs-parent keeps only one answer open at a time -->
                    <div class="accordion" id="faqList">
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq1" aria-expanded="false" aria-controls="faq1">
                            How do I create an account?
                        </button>
                    </h3>
                    <div id="faq1" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">Click <strong>Register as player</strong>, fill in your details and upload a photo of yourself. Your photo becomes your profile picture. Then log in with your email and password.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq2" aria-expanded="false" aria-controls="faq2">
                            How do I log in?
                        </button>
                    </h3>
                    <div id="faq2" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">Click <strong>Log in</strong> and use the email and password you registered with.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq3" aria-expanded="false" aria-controls="faq3">
                            How do I join an open play?
                        </button>
                    </h3>
                    <div id="faq3" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">After logging in, find a session in <strong>Open plays</strong> on your home page, choose how many slots you need (1 to 4) and click <strong>Join</strong>. You can filter sessions by date or venue.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq4" aria-expanded="false" aria-controls="faq4">
                            Can I see who else is playing?
                        </button>
                    </h3>
                    <div id="faq4" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">Yes. Click <strong>See players</strong> on any open play card to see the names of players who already joined and how many slots each one reserved.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq5" aria-expanded="false" aria-controls="faq5">
                            How do I book a court?
                        </button>
                    </h3>
                    <div id="faq5" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">In <strong>Courts</strong>, search by court name, location or date, then click an available hour. Check the details on the confirmation page and click <strong>Confirm booking</strong>. Each booking is one hour.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq6" aria-expanded="false" aria-controls="faq6">
                            What are the court hours?
                        </button>
                    </h3>
                    <div id="faq6" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">Courts are open from 6:00 AM to 10:00 PM every day. Hours that are already booked, closed by the venue, or already past can't be picked.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq7" aria-expanded="false" aria-controls="faq7">
                            Can I cancel a booking or leave an open play?
                        </button>
                    </h3>
                    <div id="faq7" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">Yes. Go to <strong>My dashboard</strong> and click <strong>Cancel</strong> next to a booking or <strong>Leave</strong> next to an open play. Your slots or hour become free for other players, and the record stays in your Past activity.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq8" aria-expanded="false" aria-controls="faq8">
                            Where can I see my receipts?
                        </button>
                    </h3>
                    <div id="faq8" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">Every booking and open play has a <strong>Receipt</strong> button on My dashboard, including the ones in Past activity.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq9" aria-expanded="false" aria-controls="faq9">
                            How do I change my profile picture?
                        </button>
                    </h3>
                    <div id="faq9" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">On <strong>My dashboard</strong>, choose a new JPG, PNG or GIF picture and click <strong>Change photo</strong>.</div>
                    </div>
                </div>
                <div class="accordion-item">
                    <h3 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#faq10" aria-expanded="false" aria-controls="faq10">
                            Where are the courts?
                        </button>
                    </h3>
                    <div id="faq10" class="accordion-collapse collapse" data-bs-parent="#faqList">
                        <div class="accordion-body">All Kusina Pickle Club courts are in Dasmari&ntilde;as, Cavite: Salitran, Paliparan and Burol.</div>
                    </div>
                </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- ===== CONTACT ===== -->
    <section class="section-line py-5">
        <div class="container">
            <div class="row g-5">
                <div class="col-md-5">
                    <h2 class="display-title mb-3">Questions?</h2>
                    <p class="text-muted">Send us a message and we'll get back to you.</p>
                </div>
                <div class="col-md-7">
                    <form action="../contact.php" method="POST" class="row g-3">
                        <div class="col-sm-6">
                            <label for="name" class="form-label">Name</label>
                            <input type="text" id="name" name="name" class="form-control" value="<?php echo $player['FIRST_NAME'] . ' ' . $player['LAST_NAME']; ?>" required>
                        </div>
                        <div class="col-sm-6">
                            <label for="contactemail" class="form-label">Email</label>
                            <input type="email" id="contactemail" name="email" class="form-control" value="<?php echo $email; ?>" required>
                        </div>
                        <div class="col-12">
                            <label for="message" class="form-label">Message</label>
                            <textarea id="message" name="message" class="form-control" rows="3" required></textarea>
                        </div>
                        <div class="col-12">
                            <button type="submit" class="btn btn-primary px-4">Send</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </section>

    <!-- Footer -->
    <footer class="section-line py-4">
        <div class="container d-flex flex-wrap justify-content-between gap-2 small text-muted">
            <span>&copy; 2026 Kusina Pickle Club &middot; Dasmari&ntilde;as, Cavite</span>
            <span>Photos from <a href="https://unsplash.com" class="text-muted">Unsplash</a></span>
        </div>
    </footer>
<?php } ?>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
