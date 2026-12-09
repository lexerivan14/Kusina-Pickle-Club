<?php
//Session and form checks (shared by every page)
require __DIR__ . '/../includes/bootstrap.php';

//Forget the log in, then go to the home page
logout();
header("Location: ../index.php");
exit;
