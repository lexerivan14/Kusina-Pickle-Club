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

$courtid = post('court');


//Decide what happens
if ($found == 0) {
    $message = "Invalid credentials. Please log in again with the manager account.";
    $color = "danger";
} else {
    //Destination Upload
    $destination = "../Uploads/";

    //Check the photo: it must really be a JPG, PNG or GIF of at most 5 MB
    $pictureproblem = check_image_upload('photo');

    //If the file is correct
    if ($pictureproblem == "") {
        //New random name (example: court2_3f9c2a1b7d4e6f80.jpg), so courts never share a file
        $saved = save_image_upload('photo', $destination, "court" . preg_replace('/\D/', '', $courtid) . "_");
        $finalfolder = $saved['ok'];
        $filename = $finalfolder ? $saved['filename'] : "";

        //Record to the Database
        if ($finalfolder) {
            //Record the path from the main folder, for example Uploads/court1.jpg
            $photopath = "Uploads/" . $filename;
            $sql2 = "UPDATE COURTS SET COURT_PHOTO = ? WHERE COURT_ID = ?";
            $sql2Params = [$photopath, $courtid];
            $result2 = db_query($sql2, $sql2Params);

            if ($result2) {
                $message = "Court photo updated.";
                $color = "success";
            } else {
                fail();
            }
        } else {
            $message = "The photo could not be saved.";
            $color = "danger";
        }
    } else {
        $message = $pictureproblem;
        $color = "warning";
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Change Court Photo</title>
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

    <div class="container py-5" style="max-width: 600px;">
        <div class="alert alert-<?php echo h($color); ?>"><?php echo h($message); ?></div>

        <!-- Go back to the dashboard while staying logged in -->
        <form action="manager.php" method="POST">
            <?php echo csrf_field(); ?>
            <button type="submit" class="btn btn-primary">Back to Manager Dashboard</button>
        </form>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
