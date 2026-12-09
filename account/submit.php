<?php
//Database, session, log in and form checks (shared by every page)
require __DIR__ . '/../includes/bootstrap.php';

//Get Value inside Form
$email     = post('email');
$password  = post('password');
$username  = post('username');
$firstname = post('firstname');
$lastname  = post('lastname');
$mobile    = post('mobile');
$birthdate = post('birthdate');
$country   = post('country');
$city      = post('city');
$shortbio  = post('shortbio');
$skill     = post('skill');

//Check if the email is already used by another account
$sqlEmail = "SELECT COUNT(PLAYER_ID) AS used FROM PLAYERS WHERE EMAIL = ?";
$sqlEmailParams = [$email];
$ansEmail = db_query($sqlEmail, $sqlEmailParams);
$EmailArray = sqlsrv_fetch_array($ansEmail);
$emailused = $EmailArray['used'];

//Check if the username is already used by another account
$sqlUser = "SELECT COUNT(PLAYER_ID) AS used FROM PLAYERS WHERE USERNAME = ?";
$sqlUserParams = [$username];
$ansUser = db_query($sqlUser, $sqlUserParams);
$UserArray = sqlsrv_fetch_array($ansUser);
$userused = $UserArray['used'];

//Check the picture before saving anything: it must really be a JPG, PNG or GIF of at most 5 MB
$pictureproblem = check_image_upload('picture');

//Decide if the registration can continue
$message = "";
if ($email == "" || $username == "") {
    $message = "Fill in your email and username.";
} else if ($email == $MANAGER_USERNAME || $username == $MANAGER_USERNAME) {
    $message = "That email or username is reserved. Please choose another.";
} else if (strlen($password) < 8) {
    $message = "Your password must be at least 8 characters long.";
} else if ($emailused > 0) {
    $message = "The email $email is already in use. Please use another email, or log in instead.";
} else if ($userused > 0) {
    $message = "The username $username is already taken. Please choose another username.";
} else if ($pictureproblem != "") {
    $message = $pictureproblem;
}

//Everything is fine: save the player and the picture
if ($message == "") {

    //Insert Value to SQL
    $sql = "INSERT INTO PLAYERS (EMAIL, PASSWORD, USERNAME, FIRST_NAME, LAST_NAME, MOBILE,
            BIRTH_DATE, COUNTRY, CITY, SHORT_BIO, SKILL_LEVEL)
            VALUES (?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?)";
    //The password is saved only as a hash, never as the password itself
    $sqlParams = [$email, password_hash($password, PASSWORD_DEFAULT), $username, $firstname, $lastname, $mobile, $birthdate, $country, $city, $shortbio, $skill];
    $result = db_query($sql, $sqlParams);

    if ($result == false) {
        fail();
    }

    //Get the new player's ID (only used inside, to name the picture file)
    $sql2 = "SELECT MAX(PLAYER_ID) AS PLAYER_ID FROM PLAYERS";
    $sql2Params = [];
    $result2 = db_query($sql2, $sql2Params);
    $playerarray = sqlsrv_fetch_array($result2);
    $playerid = $playerarray['PLAYER_ID'];

    //Destination Upload
    $destination = "../Uploads/";

    //Save the picture under a new random name (example: 1005_3f9c2a1b7d4e6f80.jpg), never the name it was sent with
    $saved = save_image_upload('picture', $destination, $playerid . "_");
    $finalfolder = $saved['ok'];

    //Record to the Database
    if ($finalfolder) {
        $filename       = $saved['filename'];
        $targetfilepath = $saved['path'];
        $sql3 = "INSERT INTO UPLOADS (FILENAME, FILEPATH, DATE_UPLOADED, PLAYER_ID)
                 VALUES (?, ?, GETDATE(), ?)";
        $sql3Params = [$filename, $targetfilepath, $playerid];
        $result3 = db_query($sql3, $sql3Params);

        if ($result3) {
            header("Location: success.php");
            exit;
        } else {
            fail();
        }
    }
}
?>
<?php if ($message != "") { ?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Create Account - Kusina Pickle Club</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Semi+Condensed:wght@600;700&display=swap">
    <link rel="stylesheet" href="../css/style.css?v=12">
</head>
<body>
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
                    <li class="nav-item"><a class="nav-link" href="login.php">Log in</a></li>
                    <li class="nav-item"><a class="nav-link" href="register.php">Register as player</a></li>
                </ul>
            </div>
        </div>
    </nav>

    <div class="container py-5" style="max-width: 560px;">
        <div class="alert alert-warning"><?php echo h($message); ?></div>
        <a href="register.php" class="btn btn-primary">Back to the form</a>
        <a href="login.php" class="btn btn-outline-primary ms-2">Log in instead</a>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
<?php } ?>
