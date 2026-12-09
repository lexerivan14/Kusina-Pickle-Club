<?php
//Database, session, log in and form checks (shared by every page)
require __DIR__ . '/includes/bootstrap.php';

//Today's date and the current hour from SQL Server
$sqlToday = "SELECT CONVERT(VARCHAR(10), GETDATE(), 120) AS TODAY, DATEPART(HOUR, GETDATE()) AS NOWHOUR";
$sqlTodayParams = [];
$ansToday = db_query($sqlToday, $sqlTodayParams);
$TodayArray = sqlsrv_fetch_array($ansToday);
$today   = $TodayArray['TODAY'];
$nowhour = $TodayArray['NOWHOUR'];

//Search values: empty until a search form on this page is sent
$filterdate = "";
$venue      = "";
$keyword    = "";
$location   = "";
$bookdate   = "";

//If a search form was sent, use its values (every form on this page sends all five)
if ($_POST) {
    $filterdate = post('filterdate');
    $venue      = post('venue');
    $keyword    = post('keyword');
    $location   = post('location');
    $bookdate   = post('bookdate');
}

//No date picked yet: show today's hours
if ($bookdate == "") {
    $bookdate = $today;
}

//Hidden fields so each search keeps the other search's choices
$keepCourts = '<input type="hidden" name="keyword" value="' . h($keyword) . '">
               <input type="hidden" name="location" value="' . h($location) . '">
               <input type="hidden" name="bookdate" value="' . h($bookdate) . '">';
$keepPlays  = '<input type="hidden" name="filterdate" value="' . h($filterdate) . '">
               <input type="hidden" name="venue" value="' . h($venue) . '">';

//Open plays: upcoming only, then add the filters that were picked
$sql1 = "SELECT * FROM OPEN_PLAYS WHERE PLAY_DATE >= ?";
$sql1Params = [$today];
if ($filterdate != "") {
    $sql1 = $sql1 . " AND PLAY_DATE = ?";
    $sql1Params[] = $filterdate;
}
if ($venue != "") {
    $sql1 = $sql1 . " AND COURT_ID = ?";
    $sql1Params[] = $venue;
}
$sql1 = $sql1 . " ORDER BY PLAY_DATE, OPEN_PLAY_ID";
$result1 = db_query($sql1, $sql1Params);

//Courts: court name always, location only if one was picked
$sql2 = "SELECT * FROM COURTS WHERE COURT_NAME LIKE ?";
$sql2Params = ["%" . $keyword . "%"];
if ($location != "") {
    $sql2 = $sql2 . " AND LOCATION = ?";
    $sql2Params[] = $location;
}
$result2 = db_query($sql2, $sql2Params);

//Venues and locations for the dropdowns
$sqlVenues = "SELECT * FROM COURTS ORDER BY COURT_NAME";
$sqlVenuesParams = [];
$resultVenues = db_query($sqlVenues, $sqlVenuesParams);
$sqlPlaces = "SELECT DISTINCT LOCATION FROM COURTS ORDER BY LOCATION";
$sqlPlacesParams = [];
$resultPlaces = db_query($sqlPlaces, $sqlPlacesParams);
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
    <link rel="stylesheet" href="css/style.css?v=12">
</head>
<body>

    <!-- Navigation bar for visitors -->
    <nav class="navbar navbar-expand-lg sticky-top">
        <div class="container">
            <a class="navbar-brand" href="index.php">Kusina</a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="menu">
                <ul class="navbar-nav ms-auto">
                    <li class="nav-item"><a class="nav-link" href="index.php">Home</a></li>
                    <li class="nav-item"><a class="nav-link" href="index.php#faq">FAQ</a></li>
                    <li class="nav-item"><a class="nav-link" href="account/login.php">Log in</a></li>
                    <li class="nav-item"><a class="nav-link" href="account/register.php">Register as player</a></li>
                </ul>
            </div>
        </div>
    </nav>

    <!-- Hero -->
    <header class="container hero">
        <div class="row g-4 align-items-end">
            <div class="col-lg-7">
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
            <img src="img/court.svg" class="court-plan" alt="Top view of a pickleball court with both kitchens shaded yellow">
            <figcaption>The kitchen is the 7-foot zone on each side of the net. No volleys inside it.</figcaption>
        </figure>
    </header>

    <!-- ===== OPEN PLAYS ===== -->
    <section id="openplays" class="section-line py-5">
        <div class="container">
            <h2 class="display-title mb-4">Open plays</h2>

            <!-- Filter by date or venue (reloads this page) -->
            <form action="index.php#openplays" method="POST" class="search-bar mb-4">
                <?php echo csrf_field(); ?>
                <?php echo $keepCourts; ?>
                <div class="row g-2 align-items-end">
                    <div class="col-sm-5 col-md-4">
                        <label for="filterdate" class="form-label">Date</label>
                        <input type="date" id="filterdate" name="filterdate" class="form-control" value="<?php echo h($filterdate); ?>" min="<?php echo h($today); ?>">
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
                                    echo '<option value="' . h($PLACE['COURT_ID']) . '" ' . $selected . '>' . h($PLACE['COURT_NAME']) . '</option>';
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
                        echo '<h3 class="date-heading">' . h($PLAY['PLAY_DATE']) . '</h3>
                              <div class="row g-4 mb-5">';
                        $lastdate = $PLAY['PLAY_DATE'];
                    }

                    //Get the venue of this open play
                    $courtid = $PLAY['COURT_ID'];
                    $sqlVenue = "SELECT * FROM COURTS WHERE COURT_ID = ?";
                    $sqlVenueParams = [$courtid];
                    $ansVenue = db_query($sqlVenue, $sqlVenueParams);
                    $VENUE = sqlsrv_fetch_array($ansVenue);

                    //Count the slots already taken
                    $sqlTaken = "SELECT SUM(SLOTS) AS taken FROM OPEN_PLAY_PLAYERS WHERE OPEN_PLAY_ID = ? AND STATUS = 'Joined'";
                    $sqlTakenParams = [$openplayid];
                    $ansTaken = db_query($sqlTaken, $sqlTakenParams);
                    $TakenArray = sqlsrv_fetch_array($ansTaken);
                    $taken = $TakenArray['taken'];
                    if ($taken == null) {
                        $taken = 0;
                    }
                    $slotsleft = $PLAY['MAX_PLAYERS'] - $taken;

                    //Visitors log in first to join
                    if ($slotsleft <= 0) {
                        $action = '<button class="btn btn-secondary w-100" disabled>Full</button>';
                    } else {
                        $action = '<a href="account/login.php" class="btn btn-primary w-100">Join</a>';
                    }

                    //show the manager's uploaded photo, or a plain "No photo yet" box
                    $photoHtml = '<div class="play-photo d-flex align-items-center justify-content-center text-muted small">No photo yet</div>';
                    if ($PLAY['OPEN_PLAY_PHOTO'] != null) {
                        $photoHtml = '<img src="' . h($PLAY['OPEN_PLAY_PHOTO']) . '" class="play-photo" alt="' . h($PLAY['TITLE']) . '">';
                    }

                    echo '<div class="col-md-6 col-lg-4">
                        <div class="card h-100">
                            ' . $photoHtml . '
                            <div class="card-body">
                                <p class="small text-muted mb-1">' . h($PLAY['SKILL_LEVEL']) . '</p>
                                <h4 class="h5 mb-1">' . h($PLAY['TITLE']) . '</h4>
                                <p class="mb-3">' . h($VENUE['COURT_NAME']) . '<br><span class="small text-muted">' . h($VENUE['LOCATION']) . '</span></p>
                                <div class="d-flex justify-content-between mb-2">
                                    <span>' . h($PLAY['START_TIME']) . ' - ' . h($PLAY['END_TIME']) . '</span>
                                    <span class="fw-bold">P' . h($PLAY['FEE']) . ' / slot</span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="badge bg-success">' . h($slotsleft) . ' of ' . h($PLAY['MAX_PLAYERS']) . ' slots left</span>
                                </div>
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
            <form action="index.php#courts" method="POST" class="search-bar mb-3">
                <?php echo csrf_field(); ?>
                <?php echo $keepPlays; ?>
                <div class="row g-2 align-items-end">
                    <div class="col-md-4">
                        <label for="keyword" class="form-label">Court name</label>
                        <input type="text" id="keyword" name="keyword" class="form-control" value="<?php echo h($keyword); ?>" placeholder="Any court">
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
                                    echo '<option value="' . h($PLACE['LOCATION']) . '" ' . $selected . '>' . h($PLACE['LOCATION']) . '</option>';
                                }
                            ?>
                        </select>
                    </div>
                    <div class="col-md-3">
                        <label for="bookdate" class="form-label">Date</label>
                        <input type="date" id="bookdate" name="bookdate" class="form-control" value="<?php echo h($bookdate); ?>" min="<?php echo h($today); ?>">
                    </div>
                    <div class="col-md-2">
                        <button type="submit" class="btn btn-primary w-100">Search</button>
                    </div>
                </div>
            </form>

            <!-- Legend -->
            <p class="small text-muted mb-4">
                Hours for <strong><?php echo h($bookdate); ?></strong>:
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
                            $photoHtml = '<img src="' . h($COURT['COURT_PHOTO']) . '" class="court-side-photo" alt="' . h($COURT['COURT_NAME']) . '">';
                        }

                        echo '<div class="card mb-4">
                            <div class="row g-0">
                                <div class="col-md-4">
                                    ' . $photoHtml . '
                                </div>
                                <div class="col-md-8">
                                    <div class="card-body">
                                        <h3 class="h4 mb-1">' . h($COURT['COURT_NAME']) . '</h3>
                                        <p class="text-muted mb-3">' . h($COURT['LOCATION']) . ' &middot; P' . h($COURT['PRICE_PER_HOUR']) . ' per hour</p>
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
                                          WHERE COURT_ID = ? AND BOOK_DATE = ? AND BOOK_TIME = ? AND STATUS = 'Booked'";
                            $sqlBookedParams = [$courtid, $bookdate, $booktime];
                            $ansBooked = db_query($sqlBooked, $sqlBookedParams);
                            $BookedArray = sqlsrv_fetch_array($ansBooked);

                            //Did the manager close this hour?
                            $sqlBlocked = "SELECT COUNT(BLOCK_ID) AS blocked FROM BLOCKED_HOURS
                                           WHERE COURT_ID = ? AND BLOCK_DATE = ? AND BLOCK_TIME = ?";
                            $sqlBlockedParams = [$courtid, $bookdate, $booktime];
                            $ansBlocked = db_query($sqlBlocked, $sqlBlockedParams);
                            $BlockedArray = sqlsrv_fetch_array($ansBlocked);

                            //Has this hour already passed today?
                            $ispast = "no";
                            if ($bookdate == $today) {
                                if ($hour <= $nowhour) {
                                    $ispast = "yes";
                                }
                            }

                            if ($BookedArray['booked'] > 0) {
                                echo '<span class="slot slot-booked">' . h($shortlabel) . '</span>';
                            } else if ($BlockedArray['blocked'] > 0) {
                                echo '<span class="slot slot-closed">' . h($shortlabel) . '</span>';
                            } else if ($ispast == "yes") {
                                echo '<span class="slot slot-closed">' . h($shortlabel) . '</span>';
                            } else {
                                //Available: visitors log in first to book it
                                echo '<a href="account/login.php" class="slot slot-open">' . h($shortlabel) . '</a>';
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
                    <form action="contact.php" method="POST" class="row g-3">
                        <?php echo csrf_field(); ?>
                        <div class="col-sm-6">
                            <label for="name" class="form-label">Name</label>
                            <input type="text" id="name" name="name" class="form-control" required>
                        </div>
                        <div class="col-sm-6">
                            <label for="contactemail" class="form-label">Email</label>
                            <input type="email" id="contactemail" name="email" class="form-control" required>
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

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
