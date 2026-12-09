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

//Birth date as text (YYYY-MM-DD) so the Edit profile form can show it
$birthdate = "";
$sqlBirth = "SELECT CONVERT(VARCHAR(10), BIRTH_DATE, 120) AS BIRTH FROM PLAYERS WHERE PLAYER_ID = '$regnum'";
$ansBirth = sqlsrv_query($conn, $sqlBirth);
$BirthArray = sqlsrv_fetch_array($ansBirth);
if ($BirthArray != null) {
    $birthdate = $BirthArray['BIRTH'];
}

//Today's date and the current hour from SQL Server
$sqlToday = "SELECT CONVERT(VARCHAR(10), GETDATE(), 120) AS TODAY, DATEPART(HOUR, GETDATE()) AS NOWHOUR";
$ansToday = sqlsrv_query($conn, $sqlToday);
$TodayArray = sqlsrv_fetch_array($ansToday);
$today   = $TodayArray['TODAY'];
$nowhour = $TodayArray['NOWHOUR'];

//Upcoming court bookings
$sql1 = "SELECT * FROM BOOKINGS
         WHERE PLAYER_ID = '$regnum' AND STATUS = 'Booked' AND BOOK_DATE >= '$today'
         ORDER BY BOOK_DATE";
$result1 = sqlsrv_query($conn, $sql1);

//Upcoming open plays I joined
$sql2 = "SELECT * FROM OPEN_PLAY_PLAYERS
         WHERE PLAYER_ID = '$regnum' AND STATUS = 'Joined'
         AND OPEN_PLAY_ID IN (SELECT OPEN_PLAY_ID FROM OPEN_PLAYS WHERE PLAY_DATE >= '$today')";
$result2 = sqlsrv_query($conn, $sql2);

//Past court bookings: date has passed, or cancelled
$sql3 = "SELECT * FROM BOOKINGS
         WHERE PLAYER_ID = '$regnum' AND (BOOK_DATE < '$today' OR STATUS = 'Cancelled')
         ORDER BY BOOK_DATE DESC";
$result3 = sqlsrv_query($conn, $sql3);

//Past open plays: date has passed, or I left
$sql4 = "SELECT * FROM OPEN_PLAY_PLAYERS
         WHERE PLAYER_ID = '$regnum'
         AND (STATUS = 'Left' OR OPEN_PLAY_ID IN (SELECT OPEN_PLAY_ID FROM OPEN_PLAYS WHERE PLAY_DATE < '$today'))
         ORDER BY JOIN_ID DESC";
$result4 = sqlsrv_query($conn, $sql4);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Dashboard - Kusina Pickle Club</title>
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

    <div class="container py-5">
        <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div class="d-flex align-items-center gap-3">
                <!-- Profile picture -->
                <?php if ($profilephoto != "") { ?>
                    <img src="<?php echo $profilephoto; ?>" class="avatar avatar-lg" alt="Profile picture">
                <?php } else { ?>
                    <span class="avatar avatar-lg avatar-empty"></span>
                <?php } ?>
                <div>
                <h1 class="display-title mb-1">Hello, <?php echo $player['FIRST_NAME']; ?>.</h1>
                <p class="text-muted mb-0"><?php echo $player['SKILL_LEVEL']; ?> &middot; <?php echo $player['CITY']; ?></p>

                <!-- Short bio: only shown if the player typed one -->
                <?php if ($player['SHORT_BIO'] != "") { ?>
                    <p class="player-bio mb-0">"<?php echo $player['SHORT_BIO']; ?>"</p>
                <?php } ?>

                <!-- Change photo: same upload steps as registration -->
                <form action="update_photo.php" method="POST" enctype="multipart/form-data" class="d-flex flex-wrap gap-2 mt-2">
                    <?php echo $hidden; ?>
                    <input type="file" name="picture" class="form-control form-control-sm" style="max-width: 230px;" accept=".jpg, .png, .jpeg, .gif" required>
                    <button type="submit" class="btn btn-sm btn-outline-primary">Change photo</button>
                    <button type="button" class="btn btn-sm btn-outline-primary" data-bs-toggle="collapse" data-bs-target="#editProfile">Edit profile</button>
                </form>
                </div>
            </div>
            <div class="d-flex gap-2">
            <form action="home.php#openplays" method="POST">
                <?php echo $hidden; ?>
                <input type="hidden" name="filterdate" value="">
                <input type="hidden" name="venue" value="">
                <input type="hidden" name="keyword" value="">
                <input type="hidden" name="location" value="">
                <input type="hidden" name="bookdate" value="">
                <button type="submit" class="btn btn-primary">Find a game</button>
            </form>
            <form action="home.php#courts" method="POST">
                <?php echo $hidden; ?>
                <input type="hidden" name="filterdate" value="">
                <input type="hidden" name="venue" value="">
                <input type="hidden" name="keyword" value="">
                <input type="hidden" name="location" value="">
                <input type="hidden" name="bookdate" value="">
                <button type="submit" class="btn btn-outline-primary">Book a court</button>
            </form>
            </div>
        </div>

        <!-- Edit profile: opens when the Edit profile button is clicked -->
        <div class="collapse mb-4" id="editProfile">
            <div class="card">
                <div class="card-header fw-bold">Edit profile</div>
                <div class="card-body">
                    <form action="update_profile.php" method="POST" enctype="multipart/form-data" class="row g-3">
                        <?php echo $hidden; ?>
                        <div class="col-md-6">
                            <label for="firstname" class="form-label">First Name</label>
                            <input id="firstname" name="firstname" type="text" class="form-control" value="<?php echo $player['FIRST_NAME']; ?>" required>
                        </div>
                        <div class="col-md-6">
                            <label for="lastname" class="form-label">Last Name</label>
                            <input id="lastname" name="lastname" type="text" class="form-control" value="<?php echo $player['LAST_NAME']; ?>" required>
                        </div>
                        <div class="col-md-6">
                            <label for="mobile" class="form-label">Mobile Number</label>
                            <input id="mobile" name="mobile" type="tel" class="form-control" value="<?php echo $player['MOBILE']; ?>">
                        </div>
                        <div class="col-md-6">
                            <label for="birthdate" class="form-label">Birth Date</label>
                            <input id="birthdate" name="birthdate" type="date" class="form-control" value="<?php echo $birthdate; ?>" required>
                        </div>
                        <div class="col-md-6">
                            <label for="editcountry" class="form-label">Country/Region</label>
                            <input id="editcountry" name="country" type="text" class="form-control" list="editcountries" value="<?php echo $player['COUNTRY']; ?>" required>
                            <datalist id="editcountries">
                                <option value="Philippines">
                                <option value="Singapore">
                                <option value="Malaysia">
                                <option value="Japan">
                                <option value="United States">
                            </datalist>
                        </div>
                        <div class="col-md-6">
                            <label for="city" class="form-label">City</label>
                            <input id="city" name="city" type="text" class="form-control" value="<?php echo $player['CITY']; ?>" required>
                        </div>
                        <div class="col-12">
                            <label for="shortbio" class="form-label">Short Bio <span class="text-muted small">(optional)</span></label>
                            <textarea id="shortbio" name="shortbio" class="form-control" rows="3"><?php echo $player['SHORT_BIO']; ?></textarea>
                        </div>
                        <div class="col-12">
                            <label for="newpicture" class="form-label">Profile Picture <span class="text-muted small">(optional)</span></label>
                            <input id="newpicture" name="picture" type="file" class="form-control" accept=".jpg, .png, .jpeg, .gif">
                        </div>
                        <div class="col-12">
                            <p class="fw-bold mb-0 mt-2">Change password <span class="text-muted small fw-normal">(leave blank to keep your password)</span></p>
                        </div>
                        <div class="col-md-4">
                            <label for="currentpassword" class="form-label">Current Password</label>
                            <input id="currentpassword" name="currentpassword" type="password" class="form-control">
                        </div>
                        <div class="col-md-4">
                            <label for="newpassword" class="form-label">New Password</label>
                            <input id="newpassword" name="newpassword" type="password" class="form-control">
                        </div>
                        <div class="col-md-4">
                            <label for="confirmpassword" class="form-label">Confirm New Password</label>
                            <input id="confirmpassword" name="confirmpassword" type="password" class="form-control">
                        </div>
                        <div class="col-12">
                            <button type="submit" class="btn btn-primary">Save profile</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>

        <!-- Three views: upcoming courts, upcoming open plays, past activity -->
        <ul class="nav nav-tabs mb-4">
            <li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-courts">Reserved courts</button></li>
            <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-plays">Open play games</button></li>
            <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-past">Past activity</button></li>
        </ul>

        <div class="tab-content">

            <!-- ===== UPCOMING COURTS ===== -->
            <div class="tab-pane fade show active" id="tab-courts">
                <div class="table-responsive">
                    <table class="table align-middle">
                        <thead class="table-primary">
                            <tr>
                                <th>REF. NO.</th>
                                <th>COURT</th>
                                <th>DATE</th>
                                <th>TIME</th>
                                <th>PRICE</th>
                                <th></th>
                            </tr>
                        </thead>
                        <?php
                            $count = 0;
                            while ($BOOKING = sqlsrv_fetch_array($result1)) {
                                $count = $count + 1;
                                $courtid = $BOOKING['COURT_ID'];

                                //get the court name and price
                                $sqlCourt = "SELECT * FROM COURTS WHERE COURT_ID = '$courtid'";
                                $ansCourt = sqlsrv_query($conn, $sqlCourt);
                                $COURT = sqlsrv_fetch_array($ansCourt);

                                echo '<tr>
                                    <td>KPC-C-' . $BOOKING['BOOKING_ID'] . '</td>
                                    <td>' . $COURT['COURT_NAME'] . '</td>
                                    <td>' . $BOOKING['BOOK_DATE'] . '</td>
                                    <td>' . $BOOKING['BOOK_TIME'] . '</td>
                                    <td>P' . $COURT['PRICE_PER_HOUR'] . '</td>
                                    <td class="text-end">
                                        <form action="receipt.php" method="POST" class="d-inline">' . $hidden . '
                                            <input type="hidden" name="type" value="court">
                                            <input type="hidden" name="id" value="' . $BOOKING['BOOKING_ID'] . '">
                                            <button type="submit" class="btn btn-sm btn-outline-primary">Receipt</button>
                                        </form>
                                        <form action="../catalog/cancel_booking.php" method="POST" class="d-inline">' . $hidden . '
                                            <input type="hidden" name="bookingid" value="' . $BOOKING['BOOKING_ID'] . '">
                                            <button type="submit" class="btn btn-sm btn-outline-danger">Cancel</button>
                                        </form>
                                    </td>
                                    </tr>';
                            }
                            if ($count == 0) {
                                echo '<tr><td colspan="6" class="text-muted py-4">No upcoming court bookings.</td></tr>';
                            }
                        ?>
                    </table>
                </div>
            </div>

            <!-- ===== UPCOMING OPEN PLAYS ===== -->
            <div class="tab-pane fade" id="tab-plays">
                <div class="table-responsive">
                    <table class="table align-middle">
                        <thead class="table-primary">
                            <tr>
                                <th>REF. NO.</th>
                                <th>OPEN PLAY</th>
                                <th>DATE</th>
                                <th>TIME</th>
                                <th>SLOTS</th>
                                <th>TOTAL</th>
                                <th></th>
                            </tr>
                        </thead>
                        <?php
                            $count = 0;
                            while ($JOINED = sqlsrv_fetch_array($result2)) {
                                $count = $count + 1;
                                $openplayid = $JOINED['OPEN_PLAY_ID'];

                                //get the details of this open play
                                $sqlPlay = "SELECT * FROM OPEN_PLAYS WHERE OPEN_PLAY_ID = '$openplayid'";
                                $ansPlay = sqlsrv_query($conn, $sqlPlay);
                                $PLAY = sqlsrv_fetch_array($ansPlay);

                                $total = $JOINED['SLOTS'] * $PLAY['FEE'];

                                echo '<tr>
                                    <td>KPC-O-' . $JOINED['JOIN_ID'] . '</td>
                                    <td>' . $PLAY['TITLE'] . '</td>
                                    <td>' . $PLAY['PLAY_DATE'] . '</td>
                                    <td>' . $PLAY['START_TIME'] . ' - ' . $PLAY['END_TIME'] . '</td>
                                    <td>' . $JOINED['SLOTS'] . '</td>
                                    <td>P' . $total . '</td>
                                    <td class="text-end">
                                        <form action="receipt.php" method="POST" class="d-inline">' . $hidden . '
                                            <input type="hidden" name="type" value="openplay">
                                            <input type="hidden" name="id" value="' . $JOINED['JOIN_ID'] . '">
                                            <button type="submit" class="btn btn-sm btn-outline-primary">Receipt</button>
                                        </form>
                                        <form action="../openplay/leave.php" method="POST" class="d-inline">' . $hidden . '
                                            <input type="hidden" name="openplay" value="' . $openplayid . '">
                                            <button type="submit" class="btn btn-sm btn-outline-danger">Leave</button>
                                        </form>
                                    </td>
                                    </tr>';
                            }
                            if ($count == 0) {
                                echo '<tr><td colspan="7" class="text-muted py-4">No upcoming open plays.</td></tr>';
                            }
                        ?>
                    </table>
                </div>
            </div>

            <!-- ===== PAST ACTIVITY ===== -->
            <div class="tab-pane fade" id="tab-past">
                <div class="table-responsive">
                    <table class="table align-middle">
                        <thead class="table-primary">
                            <tr>
                                <th>REF. NO.</th>
                                <th>TYPE</th>
                                <th>ITEM</th>
                                <th>DATE</th>
                                <th>STATUS</th>
                                <th>TOTAL</th>
                                <th></th>
                            </tr>
                        </thead>
                        <?php
                            $count = 0;

                            //Past court bookings
                            while ($BOOKING = sqlsrv_fetch_array($result3)) {
                                $count = $count + 1;
                                $courtid = $BOOKING['COURT_ID'];

                                $sqlCourt = "SELECT * FROM COURTS WHERE COURT_ID = '$courtid'";
                                $ansCourt = sqlsrv_query($conn, $sqlCourt);
                                $COURT = sqlsrv_fetch_array($ansCourt);

                                //Cancelled, or the date passed so it was used
                                $status = "Completed";
                                if ($BOOKING['STATUS'] == "Cancelled") {
                                    $status = "Cancelled";
                                }

                                echo '<tr>
                                    <td>KPC-C-' . $BOOKING['BOOKING_ID'] . '</td>
                                    <td>Court rental</td>
                                    <td>' . $COURT['COURT_NAME'] . '<br><span class="small text-muted">' . $BOOKING['BOOK_TIME'] . '</span></td>
                                    <td>' . $BOOKING['BOOK_DATE'] . '</td>
                                    <td>' . $status . '</td>
                                    <td>P' . $COURT['PRICE_PER_HOUR'] . '</td>
                                    <td class="text-end">
                                        <form action="receipt.php" method="POST">' . $hidden . '
                                            <input type="hidden" name="type" value="court">
                                            <input type="hidden" name="id" value="' . $BOOKING['BOOKING_ID'] . '">
                                            <button type="submit" class="btn btn-sm btn-outline-primary">Receipt</button>
                                        </form>
                                    </td>
                                    </tr>';
                            }

                            //Past open plays
                            while ($JOINED = sqlsrv_fetch_array($result4)) {
                                $count = $count + 1;
                                $openplayid = $JOINED['OPEN_PLAY_ID'];

                                $sqlPlay = "SELECT * FROM OPEN_PLAYS WHERE OPEN_PLAY_ID = '$openplayid'";
                                $ansPlay = sqlsrv_query($conn, $sqlPlay);
                                $PLAY = sqlsrv_fetch_array($ansPlay);

                                //Left, or the date passed so it was played
                                $status = "Played";
                                if ($JOINED['STATUS'] == "Left") {
                                    $status = "Left";
                                }
                                $total = $JOINED['SLOTS'] * $PLAY['FEE'];

                                echo '<tr>
                                    <td>KPC-O-' . $JOINED['JOIN_ID'] . '</td>
                                    <td>Open play</td>
                                    <td>' . $PLAY['TITLE'] . '<br><span class="small text-muted">' . $JOINED['SLOTS'] . ' slot(s)</span></td>
                                    <td>' . $PLAY['PLAY_DATE'] . '</td>
                                    <td>' . $status . '</td>
                                    <td>P' . $total . '</td>
                                    <td class="text-end">
                                        <form action="receipt.php" method="POST">' . $hidden . '
                                            <input type="hidden" name="type" value="openplay">
                                            <input type="hidden" name="id" value="' . $JOINED['JOIN_ID'] . '">
                                            <button type="submit" class="btn btn-sm btn-outline-primary">Receipt</button>
                                        </form>
                                    </td>
                                    </tr>';
                            }

                            if ($count == 0) {
                                echo '<tr><td colspan="7" class="text-muted py-4">No past activity yet.</td></tr>';
                            }
                        ?>
                    </table>
                </div>
            </div>

        </div>
    </div>
<?php } ?>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
