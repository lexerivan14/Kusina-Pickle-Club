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




//Valid times: every 30 minutes from 6:00 AM to 10:00 PM (the facility hours)
$timeslots = array('6:00 AM', '6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM',
                   '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM',
                   '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
                   '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM');
$slotcount = 33;   //how many times are in the list above

//Valid Max Players: 4 players per court (doubles), from 1 to 6 courts
$maxoptions = array('4', '8', '12', '16', '20', '24');

//Open plays
$sql1 = "SELECT * FROM OPEN_PLAYS ORDER BY PLAY_DATE";
$sql1Params = [];
$result1 = db_query($sql1, $sql1Params);

//Courts (one for the cards, one for the Block Hours dropdown)
$sql2 = "SELECT * FROM COURTS";
$sql2Params = [];
$result2 = db_query($sql2, $sql2Params);
$sql3 = "SELECT * FROM COURTS";
$sql3Params = [];
$result3 = db_query($sql3, $sql3Params);

//All bookings
$sql4 = "SELECT * FROM BOOKINGS ORDER BY BOOK_DATE, COURT_ID";
$sql4Params = [];
$result4 = db_query($sql4, $sql4Params);

//All open play reservations (these are bookings too)
$sql7 = "SELECT * FROM OPEN_PLAY_PLAYERS ORDER BY JOIN_ID";
$sql7Params = [];
$result7 = db_query($sql7, $sql7Params);

//Courts again for the Add Open Play venue dropdown
$sql6 = "SELECT * FROM COURTS";
$sql6Params = [];
$result6 = db_query($sql6, $sql6Params);

//All blocked hours
$sql5 = "SELECT * FROM BLOCKED_HOURS ORDER BY BLOCK_DATE, COURT_ID";
$sql5Params = [];
$result5 = db_query($sql5, $sql5Params);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Manager Dashboard</title>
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

    <div class="container py-4">

    <?php if ($found == 0) { ?>
        <!-- Wrong username or password -->
        <div class="alert alert-danger">Invalid credentials. Please log in again with the manager account.</div>
        <a href="../account/login.php" class="btn btn-primary">Back to Log in</a>

    <?php } else { ?>
        <div class="manager-band rounded-4 px-4 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
                <h1 class="display-title mb-1">Admin</h1>
                <p class="text-muted mb-0">Court Manager</p>
            </div>
            <form action="admin.php" method="POST">
                <?php echo $hidden; ?>
                <button type="submit" class="btn btn-primary">Player List &amp; Search</button>
            </form>
        </div>

        <!-- ONE form for all Open Play and Court edits. The fields inside the cards join it with form="saveAll". -->
        <form id="saveAll" action="manager_save_all.php" method="POST">
            <?php echo $hidden; ?>
        </form>

        <!-- The only Save button: saves every open play and court edit together -->
        <div class="save-bar d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <span class="small text-muted">Edit any open play or court below, then save everything at once.</span>
            <button type="submit" form="saveAll" class="btn btn-primary px-4">Save Changes</button>
        </div>

        <!-- Tabs for each part of the dashboard -->
        <ul class="nav nav-tabs mb-3">
            <li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-plays">Open Plays</button></li>
            <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-courts">Courts</button></li>
            <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-bookings">Bookings</button></li>
            <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-blocked">Blocked Hours</button></li>
        </ul>

        <div class="tab-content">

            <!-- ===== OPEN PLAYS ===== -->
            <div class="tab-pane fade show active" id="tab-plays">

                <!-- Toolbar: title on the left, Add button on the right -->
                <div class="admin-toolbar">
                    <div>
                        <h2 class="h5 mb-0">Open plays</h2>
                        <p class="text-muted small mb-0">Edit the details, then press Save Changes at the top.</p>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="collapse" data-bs-target="#addPlay">+ Add open play</button>
                </div>

                <!-- Add a new open play (opens when + Add open play is clicked) -->
                <div class="collapse" id="addPlay">
                <div class="card mb-4 admin-add">
                    <div class="card-body">
                        <form action="manager_openplay_add.php" method="POST" class="row g-2">
                            <?php echo $hidden; ?>
                            <div class="col-md-4"><label class="form-label">Title</label><input type="text" name="title" class="form-control" required></div>
                            <div class="col-md-4">
                                <label class="form-label">Venue</label>
                                <select name="venue" class="form-select" required>
                                    <?php
                                        while ($VENUE = sqlsrv_fetch_array($result6)) {
                                            echo '<option value="' . h($VENUE['COURT_ID']) . '">' . h($VENUE['COURT_NAME']) . '</option>';
                                        }
                                    ?>
                                </select>
                            </div>
                            <div class="col-md-4"><label class="form-label">Date</label><input type="date" name="playdate" class="form-control" required></div>
                            <div class="col-md-2">
                                <label class="form-label">Start</label>
                                <select name="starttime" class="form-select" required>
                                    <?php
                                        $i = 0;
                                        while ($i < $slotcount) {
                                            $selected = "";
                                            if ($timeslots[$i] == "6:00 AM") {
                                                $selected = "selected";
                                            }
                                            echo '<option ' . $selected . '>' . h($timeslots[$i]) . '</option>';
                                            $i = $i + 1;
                                        }
                                    ?>
                                </select>
                            </div>
                            <div class="col-md-2">
                                <label class="form-label">End</label>
                                <select name="endtime" class="form-select" required>
                                    <?php
                                        $i = 0;
                                        while ($i < $slotcount) {
                                            $selected = "";
                                            if ($timeslots[$i] == "8:00 AM") {
                                                $selected = "selected";
                                            }
                                            echo '<option ' . $selected . '>' . h($timeslots[$i]) . '</option>';
                                            $i = $i + 1;
                                        }
                                    ?>
                                </select>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label">Skill Level</label>
                                <select name="skill" class="form-select">
                                    <option>Beginner</option>
                                    <option>Intermediate</option>
                                    <option>Advanced</option>
                                    <option>All Levels</option>
                                </select>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label">Max Players</label>
                                <select name="maxplayers" class="form-select" required>
                                    <option value="4">4 (1 court)</option>
                                    <option value="8">8 (2 courts)</option>
                                    <option value="12" selected>12 (3 courts)</option>
                                    <option value="16">16 (4 courts)</option>
                                    <option value="20">20 (5 courts)</option>
                                    <option value="24">24 (6 courts)</option>
                                </select>
                            </div>
                            <div class="col-md-4"><label class="form-label">Fee (PHP)</label><input type="number" name="fee" class="form-control" min="0" step="0.01" required></div>
                            <div class="col-12"><button type="submit" class="btn btn-primary">Add Open Play</button></div>
                        </form>
                    </div>
                </div>
                </div>

                <!-- Edit or delete each open play -->
                <div class="row g-3">
                <?php
                    while ($PLAY = sqlsrv_fetch_array($result1)) {
                        $openplayid = $PLAY['OPEN_PLAY_ID'];

                        //get the players who joined this open play (not the ones who left)
                        $sqlJoined = "SELECT PLAYER_ID, SLOTS FROM OPEN_PLAY_PLAYERS WHERE OPEN_PLAY_ID = ? AND STATUS = 'Joined'";
                        $sqlJoinedParams = [$openplayid];
                        $ansJoined = db_query($sqlJoined, $sqlJoinedParams);
                        $roster = "";
                        $joined = 0;
                        while ($JOINED = sqlsrv_fetch_array($ansJoined)) {
                            $playerid = $JOINED['PLAYER_ID'];

                            //get the name of the player
                            $sqlName = "SELECT FIRST_NAME, LAST_NAME FROM PLAYERS WHERE PLAYER_ID = ?";
                            $sqlNameParams = [$playerid];
                            $ansName = db_query($sqlName, $sqlNameParams);
                            $NAME = sqlsrv_fetch_array($ansName);

                            $roster = $roster . '<li class="list-group-item py-1">' . h($playerid) . ' - ' . h($NAME['FIRST_NAME']) . ' ' . h($NAME['LAST_NAME']) . ' &times;' . h($JOINED['SLOTS']) . '</li>';
                            $joined = $joined + $JOINED['SLOTS'];
                        }
                        if ($roster == "") {
                            $roster = '<li class="list-group-item py-1 text-muted">No players yet</li>';
                        }

                        //venue dropdown with this open play's venue already selected
                        $sqlVenues = "SELECT * FROM COURTS";
                        $sqlVenuesParams = [];
                        $ansVenues = db_query($sqlVenues, $sqlVenuesParams);
                        $venueOptions = "";
                        while ($VENUE = sqlsrv_fetch_array($ansVenues)) {
                            $selected = "";
                            if ($VENUE['COURT_ID'] == $PLAY['COURT_ID']) {
                                $selected = "selected";
                            }
                            $venueOptions = $venueOptions . '<option value="' . h($VENUE['COURT_ID']) . '" ' . $selected . '>' . h($VENUE['COURT_NAME']) . '</option>';
                        }

                        //Start and End dropdowns with this open play's times selected
                        $startOptions = "";
                        $endOptions = "";
                        if (in_array($PLAY['START_TIME'], $timeslots) == false) {
                            $startOptions = '<option selected>' . h($PLAY['START_TIME']) . '</option>';   //old time: shown so the admin can change it
                        }
                        if (in_array($PLAY['END_TIME'], $timeslots) == false) {
                            $endOptions = '<option selected>' . h($PLAY['END_TIME']) . '</option>';
                        }
                        $i = 0;
                        while ($i < $slotcount) {
                            $selected = "";
                            if ($timeslots[$i] == $PLAY['START_TIME']) {
                                $selected = "selected";
                            }
                            $startOptions = $startOptions . '<option ' . $selected . '>' . h($timeslots[$i]) . '</option>';

                            $selected = "";
                            if ($timeslots[$i] == $PLAY['END_TIME']) {
                                $selected = "selected";
                            }
                            $endOptions = $endOptions . '<option ' . $selected . '>' . h($timeslots[$i]) . '</option>';
                            $i = $i + 1;
                        }

                        //Max Players dropdown: groups of 4, but never below the slots already reserved
                        $maxOptionsHtml = "";
                        $courts = 1;
                        while ($courts <= 6) {
                            $value = $courts * 4;
                            $selected = "";
                            if ($value == $PLAY['MAX_PLAYERS']) {
                                $selected = "selected";
                            }
                            $disabled = "";
                            if ($value < $joined) {
                                $disabled = "disabled";
                            }
                            $courtword = "courts";
                            if ($courts == 1) {
                                $courtword = "court";
                            }
                            $maxOptionsHtml = $maxOptionsHtml . '<option value="' . h($value) . '" ' . $selected . ' ' . h($disabled) . '>' . h($value) . ' (' . h($courts) . ' ' . h($courtword) . ')</option>';
                            $courts = $courts + 1;
                        }

                        //Skill level dropdown with this open play's level selected
                        $skillOptions = "";
                        $levels = array('Beginner', 'Intermediate', 'Advanced', 'All Levels');
                        $i = 0;
                        while ($i < 4) {
                            $selected = "";
                            if ($levels[$i] == $PLAY['SKILL_LEVEL']) {
                                $selected = "selected";
                            }
                            $skillOptions = $skillOptions . '<option ' . $selected . '>' . h($levels[$i]) . '</option>';
                            $i = $i + 1;
                        }

                        //show the photo if the open play has one
                        $playPhoto = '<div class="admin-photo admin-photo-empty">No photo yet</div>';
                        $removePlayPhoto = "";
                        if ($PLAY['OPEN_PLAY_PHOTO'] != null) {
                            $playPhoto = '<img src="../' . h($PLAY['OPEN_PLAY_PHOTO']) . '" class="admin-photo" alt="Open play photo">';
                            $removePlayPhoto = '<form action="manager_openplay_photo_remove.php" method="POST">
                                        ' . $hidden . '
                                        <input type="hidden" name="openplay" value="' . h($openplayid) . '">
                                        <button type="submit" class="btn btn-link btn-sm text-danger p-0">Remove photo</button>
                                    </form>';
                        }

                        //roster: show a friendly line when nobody joined yet
                        if ($roster == "") {
                            $roster = '<li class="list-group-item px-0 text-muted">No players yet</li>';
                        }

                        echo '<div class="col-12">
                            <div class="card admin-item">
                                <div class="row g-0">

                                    <!-- Left: photo and photo buttons -->
                                    <div class="col-md-3 admin-media">
                                        ' . $playPhoto . '
                                        <form action="manager_openplay_photo.php" method="POST" enctype="multipart/form-data" class="mt-2">
                                            ' . $hidden . '
                                            <input type="hidden" name="openplay" value="' . h($openplayid) . '">
                                            <div class="input-group input-group-sm">
                                                <input type="file" name="photo" class="form-control" accept=".jpg, .png, .jpeg, .gif" required>
                                                <button type="submit" class="btn btn-outline-primary">Upload</button>
                                            </div>
                                        </form>
                                        ' . $removePlayPhoto . '
                                    </div>

                                    <!-- Middle: the details (saved by the one Save Changes button, form="saveAll") -->
                                    <div class="col-md-6 admin-fields">
                                        <div class="admin-id">Open Play No. ' . h($openplayid) . '</div>
                                        <div class="row g-2">
                                            <div class="col-md-7"><label class="form-label small">Title</label><input type="text" form="saveAll" name="title_' . h($openplayid) . '" class="form-control form-control-sm" value="' . h($PLAY['TITLE']) . '"></div>
                                            <div class="col-md-5"><label class="form-label small">Venue</label><select form="saveAll" name="venue_' . h($openplayid) . '" class="form-select form-select-sm">' . h($venueOptions) . '</select></div>
                                            <div class="col-md-4"><label class="form-label small">Date</label><input type="date" form="saveAll" name="playdate_' . h($openplayid) . '" class="form-control form-control-sm" value="' . h($PLAY['PLAY_DATE']) . '"></div>
                                            <div class="col-6 col-md-4"><label class="form-label small">Start</label><select form="saveAll" name="starttime_' . h($openplayid) . '" class="form-select form-select-sm">' . h($startOptions) . '</select></div>
                                            <div class="col-6 col-md-4"><label class="form-label small">End</label><select form="saveAll" name="endtime_' . h($openplayid) . '" class="form-select form-select-sm">' . h($endOptions) . '</select></div>
                                            <div class="col-md-4"><label class="form-label small">Skill Level</label><select form="saveAll" name="skill_' . h($openplayid) . '" class="form-select form-select-sm">' . h($skillOptions) . '</select></div>
                                            <div class="col-6 col-md-4"><label class="form-label small">Max Players</label><select form="saveAll" name="maxplayers_' . h($openplayid) . '" class="form-select form-select-sm">' . h($maxOptionsHtml) . '</select></div>
                                            <div class="col-6 col-md-4"><label class="form-label small">Fee (PHP)</label><input type="number" form="saveAll" name="fee_' . h($openplayid) . '" min="0" step="0.01" class="form-control form-control-sm" value="' . h($PLAY['FEE']) . '"></div>
                                        </div>
                                    </div>

                                    <!-- Right: slots, roster and delete -->
                                    <div class="col-md-3 admin-side">
                                        <div class="admin-count">' . h($joined) . ' <span>of ' . h($PLAY['MAX_PLAYERS']) . ' slots taken</span></div>
                                        <div class="fw-bold small mt-3">Player Roster</div>
                                        <ul class="list-group list-group-flush small admin-roster">' . $roster . '</ul>
                                        <form action="manager_openplay_delete.php" method="POST" class="mt-auto pt-3">
                                            ' . $hidden . '
                                            <input type="hidden" name="openplay" value="' . h($openplayid) . '">
                                            <button type="submit" class="btn btn-sm btn-outline-danger w-100">Delete Open Play</button>
                                        </form>
                                    </div>

                                </div>
                            </div>
                        </div>';
                    }
                ?>
                </div>
            </div>

            <!-- ===== COURTS ===== -->
            <div class="tab-pane fade" id="tab-courts">

                <!-- Toolbar: title on the left, Add button on the right -->
                <div class="admin-toolbar">
                    <div>
                        <h2 class="h5 mb-0">Courts</h2>
                        <p class="text-muted small mb-0">Edit the details, then press Save Changes at the top.</p>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="collapse" data-bs-target="#addCourt">+ Add court</button>
                </div>

                <!-- Add a new court (opens when + Add court is clicked) -->
                <div class="collapse" id="addCourt">
                <div class="card mb-4 admin-add">
                    <div class="card-body">
                        <form action="manager_court_add.php" method="POST" class="row g-2 align-items-end">
                            <?php echo $hidden; ?>
                            <div class="col-md-4"><label class="form-label">Court Name</label><input type="text" name="courtname" class="form-control" required></div>
                            <div class="col-md-3"><label class="form-label">Location</label><input type="text" name="location" class="form-control" placeholder="Salitran, Dasmarinas, Cavite" required></div>
                            <div class="col-md-3"><label class="form-label">Price per Hour (PHP)</label><input type="number" name="price" class="form-control" min="0" step="0.01" required></div>
                            <div class="col-md-2"><button type="submit" class="btn btn-primary w-100">Add Court</button></div>
                        </form>
                    </div>
                </div>
                </div>

                <!-- Edit, change photo or delete each court -->
                <div class="row g-3">
                <?php
                    while ($COURT = sqlsrv_fetch_array($result2)) {
                        $courtid = $COURT['COURT_ID'];

                        //get the players who booked this court (not the cancelled ones), by date
                        $sqlBooked = "SELECT * FROM BOOKINGS WHERE COURT_ID = ? AND STATUS = 'Booked' ORDER BY BOOK_DATE";
                        $sqlBookedParams = [$courtid];
                        $ansBooked = db_query($sqlBooked, $sqlBookedParams);
                        $courtRoster = "";
                        $bookedcount = 0;
                        while ($BOOKED = sqlsrv_fetch_array($ansBooked)) {
                            $playerid = $BOOKED['PLAYER_ID'];

                            //get the name of the player
                            $sqlName = "SELECT FIRST_NAME, LAST_NAME FROM PLAYERS WHERE PLAYER_ID = ?";
                            $sqlNameParams = [$playerid];
                            $ansName = db_query($sqlName, $sqlNameParams);
                            $NAME = sqlsrv_fetch_array($ansName);

                            $courtRoster = $courtRoster . '<li class="list-group-item py-1">' . h($playerid) . ' - ' . h($NAME['FIRST_NAME']) . ' ' . h($NAME['LAST_NAME']) . '<br><span class="text-muted">' . h($BOOKED['BOOK_DATE']) . ', ' . h($BOOKED['BOOK_TIME']) . '</span></li>';
                            $bookedcount = $bookedcount + 1;
                        }
                        if ($courtRoster == "") {
                            $courtRoster = '<li class="list-group-item py-1 text-muted">No bookings yet</li>';
                        }

                        //show the photo if the court has one
                        $photo = '<div class="admin-photo admin-photo-empty">No photo yet</div>';
                        $removePhoto = "";
                        if ($COURT['COURT_PHOTO'] != null) {
                            $photo = '<img src="../' . h($COURT['COURT_PHOTO']) . '" class="admin-photo" alt="Court photo">';
                            $removePhoto = '<form action="manager_court_photo_remove.php" method="POST">
                                        ' . $hidden . '
                                        <input type="hidden" name="court" value="' . h($courtid) . '">
                                        <button type="submit" class="btn btn-link btn-sm text-danger p-0">Remove photo</button>
                                    </form>';
                        }

                        echo '<div class="col-12">
                            <div class="card admin-item">
                                <div class="row g-0">

                                    <!-- Left: photo and photo buttons -->
                                    <div class="col-md-3 admin-media">
                                        ' . $photo . '
                                        <form action="manager_court_photo.php" method="POST" enctype="multipart/form-data" class="mt-2">
                                            ' . $hidden . '
                                            <input type="hidden" name="court" value="' . h($courtid) . '">
                                            <div class="input-group input-group-sm">
                                                <input type="file" name="photo" class="form-control" accept=".jpg, .png, .jpeg, .gif" required>
                                                <button type="submit" class="btn btn-outline-primary">Upload</button>
                                            </div>
                                        </form>
                                        ' . $removePhoto . '
                                    </div>

                                    <!-- Middle: the details (saved by the one Save Changes button, form="saveAll") -->
                                    <div class="col-md-6 admin-fields">
                                        <div class="admin-id">Court No. ' . h($courtid) . '</div>
                                        <div class="row g-2">
                                            <div class="col-12"><label class="form-label small">Court Name</label><input type="text" form="saveAll" name="courtname_' . h($courtid) . '" class="form-control form-control-sm" value="' . h($COURT['COURT_NAME']) . '"></div>
                                            <div class="col-md-8"><label class="form-label small">Location</label><input type="text" form="saveAll" name="location_' . h($courtid) . '" class="form-control form-control-sm" value="' . h($COURT['LOCATION']) . '"></div>
                                            <div class="col-md-4"><label class="form-label small">Price per Hour (PHP)</label><input type="number" form="saveAll" name="price_' . h($courtid) . '" min="0" step="0.01" class="form-control form-control-sm" value="' . h($COURT['PRICE_PER_HOUR']) . '"></div>
                                        </div>
                                    </div>

                                    <!-- Right: price summary and delete -->
                                    <div class="col-md-3 admin-side">
                                        <div class="admin-count">' . h($bookedcount) . ' <span>booking(s) &middot; P' . h($COURT['PRICE_PER_HOUR']) . ' per hour</span></div>
                                        <div class="fw-bold small mt-3">Booked by</div>
                                        <ul class="list-group list-group-flush small admin-roster">' . h($courtRoster) . '</ul>
                                        <form action="manager_court_delete.php" method="POST" class="mt-auto pt-3">
                                            ' . $hidden . '
                                            <input type="hidden" name="court" value="' . h($courtid) . '">
                                            <button type="submit" class="btn btn-sm btn-outline-danger w-100">Delete Court</button>
                                        </form>
                                    </div>

                                </div>
                            </div>
                        </div>';
                    }
                ?>
                </div>
            </div>

            <!-- ===== BOOKINGS ===== -->
            <div class="tab-pane fade" id="tab-bookings">
                <div class="table-responsive">
                    <table class="table table-striped bg-white">
                        <thead class="table-primary">
                            <tr>
                                <th>BOOKING NO.</th>
                                <th>TYPE</th>
                                <th>COURT</th>
                                <th>DATE</th>
                                <th>TIME</th>
                                <th>PLAYER</th>
                                <th>STATUS</th>
                                <th>PRICE</th>
                            </tr>
                        </thead>
                        <?php
                            $total = 0;
                            while ($BOOKING = sqlsrv_fetch_array($result4)) {
                                $courtid  = $BOOKING['COURT_ID'];
                                $playerid = $BOOKING['PLAYER_ID'];

                                //get the court name and price
                                $sqlCourt = "SELECT * FROM COURTS WHERE COURT_ID = ?";
                                $sqlCourtParams = [$courtid];
                                $ansCourt = db_query($sqlCourt, $sqlCourtParams);
                                $COURT = sqlsrv_fetch_array($ansCourt);

                                //get the player name
                                $sqlName = "SELECT FIRST_NAME, LAST_NAME FROM PLAYERS WHERE PLAYER_ID = ?";
                                $sqlNameParams = [$playerid];
                                $ansName = db_query($sqlName, $sqlNameParams);
                                $NAME = sqlsrv_fetch_array($ansName);

                                //only active bookings count as earnings
                                if ($BOOKING['STATUS'] == "Booked") {
                                    $total = $total + $COURT['PRICE_PER_HOUR'];
                                }

                                echo '<tr>
                                    <td>KPC-C-' . h($BOOKING['BOOKING_ID']) . '</td>
                                    <td>Court rental</td>
                                    <td>' . h($COURT['COURT_NAME']) . '</td>
                                    <td>' . h($BOOKING['BOOK_DATE']) . '</td>
                                    <td>' . h($BOOKING['BOOK_TIME']) . '</td>
                                    <td>' . h($playerid) . ' - ' . h($NAME['FIRST_NAME']) . ' ' . h($NAME['LAST_NAME']) . '</td>
                                    <td>' . h($BOOKING['STATUS']) . '</td>
                                    <td>PHP ' . h($COURT['PRICE_PER_HOUR']) . '</td>
                                    </tr>';
                            }

                            //Open play reservations are bookings too, so list them here as well
                            while ($JOINED = sqlsrv_fetch_array($result7)) {
                                $openplayid = $JOINED['OPEN_PLAY_ID'];
                                $playerid   = $JOINED['PLAYER_ID'];
                                $slots      = $JOINED['SLOTS'];

                                //get the open play
                                $sqlPlay = "SELECT * FROM OPEN_PLAYS WHERE OPEN_PLAY_ID = ?";
                                $sqlPlayParams = [$openplayid];
                                $ansPlay = db_query($sqlPlay, $sqlPlayParams);
                                $PLAY = sqlsrv_fetch_array($ansPlay);

                                //get the court of that open play
                                $courtid = $PLAY['COURT_ID'];
                                $sqlCourt2 = "SELECT * FROM COURTS WHERE COURT_ID = ?";
                                $sqlCourt2Params = [$courtid];
                                $ansCourt2 = db_query($sqlCourt2, $sqlCourt2Params);
                                $COURT2 = sqlsrv_fetch_array($ansCourt2);

                                //get the player name
                                $sqlName2 = "SELECT FIRST_NAME, LAST_NAME FROM PLAYERS WHERE PLAYER_ID = ?";
                                $sqlName2Params = [$playerid];
                                $ansName2 = db_query($sqlName2, $sqlName2Params);
                                $NAME2 = sqlsrv_fetch_array($ansName2);

                                //fee is per slot, so multiply by the slots reserved
                                $paid = $PLAY['FEE'] * $slots;

                                //only players who are still joined count as earnings
                                if ($JOINED['STATUS'] == "Joined") {
                                    $total = $total + $paid;
                                }

                                echo '<tr>
                                    <td>KPC-O-' . h($JOINED['JOIN_ID']) . '</td>
                                    <td>Open play (' . h($slots) . ' slot/s)</td>
                                    <td>' . h($COURT2['COURT_NAME']) . '</td>
                                    <td>' . h($PLAY['PLAY_DATE']) . '</td>
                                    <td>' . h($PLAY['START_TIME']) . ' - ' . h($PLAY['END_TIME']) . '</td>
                                    <td>' . h($playerid) . ' - ' . h($NAME2['FIRST_NAME']) . ' ' . h($NAME2['LAST_NAME']) . '</td>
                                    <td>' . h($JOINED['STATUS']) . '</td>
                                    <td>PHP ' . h($paid) . '</td>
                                    </tr>';
                            }
                        ?>
                    </table>
                </div>
                <h4 class="text-end">Total Earnings: PHP <?php echo h($total); ?></h4>
            </div>

            <!-- ===== BLOCKED HOURS ===== -->
            <div class="tab-pane fade" id="tab-blocked">

                <!-- Block an hour -->
                <div class="card mb-4">
                    <div class="card-header fw-bold">Block an Hour</div>
                    <div class="card-body">
                        <form action="manager_block.php" method="POST" class="row g-2">
                            <?php echo $hidden; ?>
                            <div class="col-md-6">
                                <label class="form-label">Court</label>
                                <select name="court" class="form-select" required>
                                    <?php
                                        while ($OPTION = sqlsrv_fetch_array($result3)) {
                                            echo '<option value="' . h($OPTION['COURT_ID']) . '">' . h($OPTION['COURT_NAME']) . '</option>';
                                        }
                                    ?>
                                </select>
                            </div>
                            <div class="col-md-6"><label class="form-label">Date</label><input type="date" name="blockdate" class="form-control" required></div>
                            <div class="col-md-6">
                                <label class="form-label">Time</label>
                                <select name="blocktime" class="form-select" required>
                                    <option>6:00 AM - 7:00 AM</option>
                                    <option>7:00 AM - 8:00 AM</option>
                                    <option>8:00 AM - 9:00 AM</option>
                                    <option>9:00 AM - 10:00 AM</option>
                                    <option>10:00 AM - 11:00 AM</option>
                                    <option>11:00 AM - 12:00 PM</option>
                                    <option>12:00 PM - 1:00 PM</option>
                                    <option>1:00 PM - 2:00 PM</option>
                                    <option>2:00 PM - 3:00 PM</option>
                                    <option>3:00 PM - 4:00 PM</option>
                                    <option>4:00 PM - 5:00 PM</option>
                                    <option>5:00 PM - 6:00 PM</option>
                                    <option>6:00 PM - 7:00 PM</option>
                                    <option>7:00 PM - 8:00 PM</option>
                                    <option>8:00 PM - 9:00 PM</option>
                                    <option>9:00 PM - 10:00 PM</option>
                                </select>
                            </div>
                            <div class="col-md-6"><label class="form-label">Reason</label><input type="text" name="reason" class="form-control" placeholder="Maintenance" required></div>
                            <div class="col-12"><button type="submit" class="btn btn-dark">Block Hour</button></div>
                        </form>
                    </div>
                </div>

                <!-- List of blocked hours -->
                <div class="table-responsive">
                    <table class="table table-striped bg-white align-middle">
                        <thead class="table-secondary">
                            <tr>
                                <th>COURT</th>
                                <th>DATE</th>
                                <th>TIME</th>
                                <th>REASON</th>
                                <th></th>
                            </tr>
                        </thead>
                        <?php
                            while ($BLOCK = sqlsrv_fetch_array($result5)) {
                                $courtid = $BLOCK['COURT_ID'];

                                //get the court name
                                $sqlCourt = "SELECT COURT_NAME FROM COURTS WHERE COURT_ID = ?";
                                $sqlCourtParams = [$courtid];
                                $ansCourt = db_query($sqlCourt, $sqlCourtParams);
                                $COURT = sqlsrv_fetch_array($ansCourt);

                                echo '<tr>
                                    <td>' . h($COURT['COURT_NAME']) . '</td>
                                    <td>' . h($BLOCK['BLOCK_DATE']) . '</td>
                                    <td>' . h($BLOCK['BLOCK_TIME']) . '</td>
                                    <td>' . h($BLOCK['REASON']) . '</td>
                                    <td>
                                        <form action="manager_unblock.php" method="POST">
                                            ' . $hidden . '
                                            <input type="hidden" name="block" value="' . h($BLOCK['BLOCK_ID']) . '">
                                            <button type="submit" class="btn btn-sm btn-outline-secondary">Unblock</button>
                                        </form>
                                    </td>
                                    </tr>';
                            }
                        ?>
                    </table>
                </div>
            </div>

        </div>
    <?php } ?>

    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>