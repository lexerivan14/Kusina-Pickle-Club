<?php
//Database, session, log in and form checks (shared by every page)
require __DIR__ . '/includes/bootstrap.php';

//Get Value inside Form
$name    = post('name');
$email   = post('email');
$message = post('message');

//Insert Value to SQL
$sql = "INSERT INTO CONTACT_MESSAGES (NAME, EMAIL, MESSAGE, DATE_SENT)
        VALUES (?, ?, ?, GETDATE())";
$sqlParams = [$name, $email, $message];
$result = db_query($sql, $sqlParams);

if ($result == false) {
    fail();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Message Sent</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Semi+Condensed:wght@600;700&display=swap">
    <link rel="stylesheet" href="css/style.css?v=12">
</head>
<body class="bg-light">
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

    <div class="container py-5 text-center" style="max-width: 600px;">
        <h1 class="display-title">Thank you.</h1>
        <p>We got your message and will reply to <?php echo h($email); ?> soon.</p>
        <a href="index.php" class="btn btn-primary">Back to Home</a>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
