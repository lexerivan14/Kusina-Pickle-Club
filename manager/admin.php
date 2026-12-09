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

//Count all registered players
$sql1 = "SELECT COUNT(PLAYER_ID) AS playercount FROM PLAYERS";
$result = sqlsrv_query($conn, $sql1);
$Arrayresult = sqlsrv_fetch_array($result);
$PlayerCount = $Arrayresult['playercount'];

//Get all players
$sql2 = "SELECT * FROM PLAYERS";
$result = sqlsrv_query($conn, $sql2);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>All Records</title>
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

    <?php if ($found == 0) { ?>
    <div class="container py-5">
        <div class="alert alert-danger">Invalid credentials. Please log in again with the manager account.</div>
        <a href="../account/login.php" class="btn btn-primary">Back to Log in</a>
    </div>
    <?php } else { ?>
    <div class="container py-5">
        <!-- Search by player ID -->
        <div class="card mb-4" style="max-width: 600px;">
            <div class="card-body">
                <h2 class="card-title h4">Search Record</h2>
                <form action="../account/search.php" method="POST" class="input-group">
                    <input type="hidden" name="email" value="<?php echo $username; ?>">
                    <input type="hidden" name="password" value="<?php echo $password; ?>">
                    <input type="number" name="regnum" class="form-control" placeholder="Input player ID here" required>
                    <button type="submit" class="btn btn-primary">Search User</button>
                </form>
            </div>
        </div>

        <h1>Player List</h1>
        <h4>Total Number of Records: <?php echo $PlayerCount; ?></h4>

        <div class="table-responsive">
            <table class="table table-striped table-hover bg-white">
                <thead class="table-primary">
                    <tr>
                        <th>PLAYER ID</th>
                        <th>USERNAME</th>
                        <th>NAME</th>
                        <th>CITY</th>
                        <th>SKILL LEVEL</th>
                    </tr>
                </thead>
                <?php
                    while ($RECORD = sqlsrv_fetch_array($result)) {
                        $playerid   = $RECORD['PLAYER_ID'];
                        $username   = $RECORD['USERNAME'];
                        $playername = $RECORD['FIRST_NAME'] . ' ' . $RECORD['LAST_NAME'];
                        $playercity = $RECORD['CITY'];
                        $playerskill = $RECORD['SKILL_LEVEL'];

                        echo '<tr>
                            <td>' . $playerid . '</td>
                            <td>' . $username . '</td>
                            <td>' . $playername . '</td>
                            <td>' . $playercity . '</td>
                            <td>' . $playerskill . '</td>
                            </tr>';
                    }
                ?>
            </table>
        </div>
    </div>

    <?php } ?>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
