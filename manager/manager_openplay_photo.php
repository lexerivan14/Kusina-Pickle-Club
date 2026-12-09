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
$openplayid = $_POST['openplay'];

//The one manager account: only these exact credentials are allowed (written here, not in the database)
$found = 0;
if ($username == "manager") {
    if ($password == "manager123") {
        $found = 1;
    }
}

//Decide what happens
if ($found == 0) {
    $message = "Invalid credentials. Please log in again with the manager account.";
    $color = "danger";
} else {
    //Destination Upload
    $destination = "../Uploads/";

    //get the file details
    $filename = "openplay" . $openplayid . "_" . basename($_FILES['photo']['name']);   //example: openplay3_photo.jpg, so open plays never share a file

    //Target Destination/Path
    $targetfilepath = $destination . $filename;

    //Allowed File
    $allowfile = array('jpeg', 'png', 'jpg', 'gif');

    //Check the file extension of the file
    $filetype = pathinfo($targetfilepath, PATHINFO_EXTENSION);

    //If the file is correct
    if (in_array(strtolower($filetype), $allowfile)) {
        $finalfolder = move_uploaded_file($_FILES['photo']['tmp_name'], $targetfilepath);

        //Record to the Database
        if ($finalfolder) {
            //Record the path from the main folder, for example Uploads/openplay3_photo.jpg
            $photopath = "Uploads/" . $filename;
            $sql2 = "UPDATE OPEN_PLAYS SET OPEN_PLAY_PHOTO = '$photopath' WHERE OPEN_PLAY_ID = '$openplayid'";
            $result2 = sqlsrv_query($conn, $sql2);

            if ($result2) {
                $message = "Open play photo updated.";
                $color = "success";
            } else {
                die(print_r(sqlsrv_errors(), true));
            }
        } else {
            $message = "The photo could not be saved.";
            $color = "danger";
        }
    } else {
        $message = "Only JPG, PNG or GIF photos are allowed.";
        $color = "warning";
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Change Open Play Photo</title>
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
