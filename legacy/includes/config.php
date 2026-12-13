<?php
//Settings shared by every page.
//Secrets do NOT go here: this file is in git. Put them in config.local.php (ignored by git).

//Database connection (Windows authentication, so no password is stored)
$DB_SERVER  = "LAPTOP-K0ARTV6C\SQLEXPRESS";
$DB_OPTIONS = [
    "Database" => "DLSU",
    "UID" => "",
    "PWD" => "",
    "CharacterSet" => "UTF-8"
];

//The one manager account.
//The password is stored only as a hash, set in config.local.php or the KPC_MANAGER_PASSWORD_HASH environment variable.
//Make a hash with:  php -r "echo password_hash('your-new-password', PASSWORD_DEFAULT);"
//While no hash is set, the manager login is switched off.
$MANAGER_USERNAME      = "manager";
$MANAGER_PASSWORD_HASH = getenv("KPC_MANAGER_PASSWORD_HASH") ?: "";

//Log-in attempts allowed per IP address before a 15 minute wait
$LOGIN_MAX_ATTEMPTS = 5;
$LOGIN_WINDOW       = 15 * 60;

//Local overrides (not in git)
if (is_file(__DIR__ . "/config.local.php")) {
    require __DIR__ . "/config.local.php";
}
