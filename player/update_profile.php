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

//Get the new profile details from the Edit profile form
$firstname       = $_POST['firstname'];
$lastname        = $_POST['lastname'];
$mobile          = $_POST['mobile'];
$birthdate       = $_POST['birthdate'];
$country         = $_POST['country'];
$city            = $_POST['city'];
$shortbio        = $_POST['shortbio'];
$currentpassword = $_POST['currentpassword'];
$newpassword     = $_POST['newpassword'];
$confirmpassword = $_POST['confirmpassword'];

//New picture (only checked if the player chose a file)
$destination = "../Uploads/";
$filename = $regnum . "_" . basename($_FILES['picture']['name']);
$targetfilepath = $destination . $filename;
$allowfile = array('jpeg', 'png', 'jpg', 'gif');
$filetype = pathinfo($targetfilepath, PATHINFO_EXTENSION);

//Decide what happens
if ($player == null) {
    $message = "Wrong email or password.";
    $color = "danger";
} else if ($firstname == "" || $lastname == "" || $birthdate == "" || $country == "" || $city == "") {
    $message = "Please fill in your name, birth date, country and city. Nothing was changed.";
    $color = "warning";
} else if ($newpassword != "" && $currentpassword != $password) {
    $message = "Your current password is incorrect. Nothing was changed.";
    $color = "warning";
} else if ($newpassword != $confirmpassword) {
    $message = "The new passwords do not match. Nothing was changed.";
    $color = "warning";
} else if ($_FILES['picture']['name'] != "" && in_array(strtolower($filetype), $allowfile) == false) {
    $message = "Only JPG, PNG or GIF pictures are allowed. Nothing was changed.";
    $color = "warning";
} else {
    //Update the personal details (and the password, if a new one was typed)
    if ($newpassword != "") {
        $sql = "UPDATE PLAYERS SET FIRST_NAME = '$firstname', LAST_NAME = '$lastname', MOBILE = '$mobile',
                BIRTH_DATE = '$birthdate', COUNTRY = '$country', CITY = '$city', SHORT_BIO = '$shortbio',
                PASSWORD = '$newpassword'
                WHERE PLAYER_ID = '$regnum'";
    } else {
        $sql = "UPDATE PLAYERS SET FIRST_NAME = '$firstname', LAST_NAME = '$lastname', MOBILE = '$mobile',
                BIRTH_DATE = '$birthdate', COUNTRY = '$country', CITY = '$city', SHORT_BIO = '$shortbio'
                WHERE PLAYER_ID = '$regnum'";
    }
    $result = sqlsrv_query($conn, $sql);
    if ($result == false) {
        die(print_r(sqlsrv_errors(), true));
    }
    $message = "Your profile was updated.";
    $color = "success";

    //Save the new picture (the newest upload becomes the profile picture)
    if ($_FILES['picture']['name'] != "") {
        $finalfolder = move_uploaded_file($_FILES['picture']['tmp_name'], $targetfilepath);
        if ($finalfolder) {
            $sql2 = "INSERT INTO UPLOADS (FILENAME, FILEPATH, DATE_UPLOADED, PLAYER_ID)
                     VALUES ('$filename', '$targetfilepath', GETDATE(), '$regnum')";
            $result2 = sqlsrv_query($conn, $sql2);
            if ($result2 == false) {
                die(print_r(sqlsrv_errors(), true));
            }
            $profilephoto = $targetfilepath;   //show the new picture in the navbar right away
        } else {
            $message = "Your name was saved, but the picture could not be uploaded. Check the Uploads folder.";
            $color = "warning";
        }
    }

    //The password changed: the hidden login fields must carry the new one from now on
    if ($newpassword != "") {
        $password = $newpassword;
        $hidden = '<input type="hidden" name="email" value="' . $email . '">
           <input type="hidden" name="password" value="' . $password . '">';
        $message = $message . " Your new password is now active.";
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit Profile - Kusina Pickle Club</title>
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

    <div class="container py-5" style="max-width: 600px;">
        <div class="alert alert-<?php echo $color; ?>"><?php echo $message; ?></div>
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