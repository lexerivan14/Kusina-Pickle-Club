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

//get reg number from the search form
//Get the manager login sent by the previous page (empty if the page was opened directly)
$username = "";
$password = "";
if ($_POST) {
    $username = $_POST['email'];
    $password = $_POST['password'];
}

//Check the one manager account
$found = 0;
if ($username == "manager") {
    if ($password == "manager123") {
        $found = 1;
    }
}

//Nothing to search until the Player list search box is used
$regnum = "";
$player = null;
$upload = null;
if ($_POST) {
    $regnum = $_POST['regnum'];
}

if ($regnum != "") {
    //get the player record based on reg number
    $sql = "SELECT * FROM PLAYERS WHERE PLAYER_ID = '$regnum'";
    $result = sqlsrv_query($conn, $sql);
    $player = sqlsrv_fetch_array($result);

    //get the profile picture of the player
    $sql2 = "SELECT FILEPATH FROM UPLOADS WHERE PLAYER_ID = '$regnum' ORDER BY UPLOAD_ID DESC";   //newest picture first
    $result2 = sqlsrv_query($conn, $sql2);
    $upload = sqlsrv_fetch_array($result2);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Search Records</title>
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
                    <li class="nav-item"><a class="nav-link" href="login.php">Log in</a></li>
                    <li class="nav-item"><a class="nav-link" href="register.php">Register as player</a></li>
                <?php } ?>
                </ul>
            </div>
        </div>
    </nav>

    <div class="container py-5" style="max-width: 700px;">
        <h1 class="mb-4">User Record</h1>

        <?php if ($found == 0) { ?>
            <div class="alert alert-danger">Invalid credentials. Please log in again with the manager account.</div>
            <a href="login.php" class="btn btn-primary">Back to Log in</a>
        <?php } else if ($regnum == "") { ?>
            <div class="alert alert-secondary">Search for a player from the Player list.</div>
        <?php } else if ($player == null) { ?>
            <div class="alert alert-warning">No player found with ID <?php echo $regnum; ?>.</div>
        <?php } else { ?>
            <div class="card">
                <div class="card-body row g-3">
                    <div class="col-md-6">
                        <label class="form-label">Player ID</label>
                        <input type="text" class="form-control" value="<?php echo $player['PLAYER_ID']; ?>" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Username</label>
                        <input type="text" class="form-control" value="<?php echo $player['USERNAME']; ?>" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">First Name</label>
                        <input type="text" class="form-control" value="<?php echo $player['FIRST_NAME']; ?>" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Last Name</label>
                        <input type="text" class="form-control" value="<?php echo $player['LAST_NAME']; ?>" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Mobile Number</label>
                        <input type="text" class="form-control" value="<?php echo $player['MOBILE']; ?>" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Skill Level</label>
                        <input type="text" class="form-control" value="<?php echo $player['SKILL_LEVEL']; ?>" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Country/Region</label>
                        <input type="text" class="form-control" value="<?php echo $player['COUNTRY']; ?>" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">City</label>
                        <input type="text" class="form-control" value="<?php echo $player['CITY']; ?>" readonly>
                    </div>
                    <div class="col-12">
                        <label class="form-label">Short Bio</label>
                        <textarea class="form-control" rows="3" readonly><?php echo $player['SHORT_BIO']; ?></textarea>
                    </div>
                    <div class="col-12">
                        <?php if ($upload == null) { ?>
                            <span class="text-muted">No profile picture</span>
                        <?php } else { ?>
                            <img src="<?php echo $upload['FILEPATH']; ?>" class="avatar avatar-lg" alt="Profile picture">
                        <?php } ?>
                    </div>
                </div>
            </div>
        <?php } ?>

        <form action="../manager/admin.php" method="POST">
            <input type="hidden" name="email" value="<?php echo $username; ?>">
            <input type="hidden" name="password" value="<?php echo $password; ?>">
            <button type="submit" class="btn btn-primary mt-3">Search again</button>
        </form>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
