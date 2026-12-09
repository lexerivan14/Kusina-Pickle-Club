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
$email     = $_POST['email'];
$password  = $_POST['password'];
$username  = $_POST['username'];
$firstname = $_POST['firstname'];
$lastname  = $_POST['lastname'];
$mobile    = $_POST['mobile'];
$birthdate = $_POST['birthdate'];
$country   = $_POST['country'];
$city      = $_POST['city'];
$shortbio  = $_POST['shortbio'];
$skill     = $_POST['skill'];

//Check if the email is already used by another account
$sqlEmail = "SELECT COUNT(PLAYER_ID) AS used FROM PLAYERS WHERE EMAIL = '$email'";
$ansEmail = sqlsrv_query($conn, $sqlEmail);
$EmailArray = sqlsrv_fetch_array($ansEmail);
$emailused = $EmailArray['used'];

//Check if the username is already used by another account
$sqlUser = "SELECT COUNT(PLAYER_ID) AS used FROM PLAYERS WHERE USERNAME = '$username'";
$ansUser = sqlsrv_query($conn, $sqlUser);
$UserArray = sqlsrv_fetch_array($ansUser);
$userused = $UserArray['used'];

//Check the picture type before saving anything
$allowfile = array('jpeg', 'png', 'jpg', 'gif');
$filetype = pathinfo($_FILES['picture']['name'], PATHINFO_EXTENSION);

//Decide if the registration can continue
$message = "";
if ($emailused > 0) {
    $message = "The email $email is already in use. Please use another email, or log in instead.";
} else if ($userused > 0) {
    $message = "The username $username is already taken. Please choose another username.";
} else if (in_array(strtolower($filetype), $allowfile) == false) {
    $message = "Only JPG, PNG or GIF pictures are allowed for your profile picture.";
}

//Everything is fine: save the player and the picture
if ($message == "") {

    //Insert Value to SQL
    $sql = "INSERT INTO PLAYERS (EMAIL, PASSWORD, USERNAME, FIRST_NAME, LAST_NAME, MOBILE,
            BIRTH_DATE, COUNTRY, CITY, SHORT_BIO, SKILL_LEVEL)
            VALUES ('$email', '$password', '$username', '$firstname', '$lastname', '$mobile',
            '$birthdate', '$country', '$city', '$shortbio', '$skill')";
    $result = sqlsrv_query($conn, $sql);

    if ($result == false) {
        die(print_r(sqlsrv_errors(), true));
    }

    //Get the new player's ID (only used inside, to name the picture file)
    $sql2 = "SELECT MAX(PLAYER_ID) AS PLAYER_ID FROM PLAYERS";
    $result2 = sqlsrv_query($conn, $sql2);
    $playerarray = sqlsrv_fetch_array($result2);
    $playerid = $playerarray['PLAYER_ID'];

    //Destination Upload
    $destination = "../Uploads/";

    //get the file details (example: 1005_me.jpg, so every player's photo is separate)
    $filename = $playerid . "_" . basename($_FILES['picture']['name']);

    //Target Destination/Path
    $targetfilepath = $destination . $filename;

    //Move the picture into the Uploads folder
    $finalfolder = move_uploaded_file($_FILES['picture']['tmp_name'], $targetfilepath);

    //Record to the Database
    if ($finalfolder) {
        $sql3 = "INSERT INTO UPLOADS (FILENAME, FILEPATH, DATE_UPLOADED, PLAYER_ID)
                 VALUES ('$filename', '$targetfilepath', GETDATE(), '$playerid')";
        $result3 = sqlsrv_query($conn, $sql3);

        if ($result3) {
            header("Location: success.php");
        } else {
            echo "Failed!";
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
        <div class="alert alert-warning"><?php echo $message; ?></div>
        <a href="register.php" class="btn btn-primary">Back to the form</a>
        <a href="login.php" class="btn btn-outline-primary ms-2">Log in instead</a>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
<?php } ?>
