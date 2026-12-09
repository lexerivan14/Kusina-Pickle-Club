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

//Destination Upload
$destination = "../Uploads/";

//Check the picture: it must really be a JPG, PNG or GIF of at most 5 MB
$pictureproblem = check_image_upload('picture');

//Decide what happens
if ($player == null) {
    $message = "You are logged out. Log in again to change your picture.";
    $color = "danger";
} else if ($pictureproblem == "") {
    //Save it under a new random name (example: 1005_3f9c2a1b7d4e6f80.jpg), never the name it was sent with
    $saved = save_image_upload('picture', $destination, $regnum . "_");
    $finalfolder = $saved['ok'];

    //Record to the Database (the newest upload becomes the profile picture)
    if ($finalfolder) {
        $filename       = $saved['filename'];
        $targetfilepath = $saved['path'];
        $sql = "INSERT INTO UPLOADS (FILENAME, FILEPATH, DATE_UPLOADED, PLAYER_ID)
                VALUES (?, ?, GETDATE(), ?)";
        $sqlParams = [$filename, $targetfilepath, $regnum];
        $result = db_query($sql, $sqlParams);

        if ($result) {
            $message = "Your profile picture was updated.";
            $color = "success";
            $profilephoto = $targetfilepath;   //show the new picture in the navbar right away
        } else {
            fail();
        }
    } else {
        $message = "The picture could not be saved. Please try again.";
        $color = "danger";
    }
} else {
    $message = $pictureproblem;
    $color = "warning";
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profile Picture - Kusina Pickle Club</title>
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
            <form action="dashboard.php" method="POST">
                <?php echo $hidden; ?>
                <button type="submit" class="btn btn-primary">Back to My dashboard</button>
            </form>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
