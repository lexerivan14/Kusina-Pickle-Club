<?php
//Shared start for every page: settings, database, session, log in, safe output and form checks.
//Every page includes this file first, before anything is printed.
require __DIR__ . "/config.php";

//Never show PHP or database errors to visitors (they go to the server's error log instead)
ini_set("display_errors", "0");
ini_set("log_errors", "1");

//Security headers: no framing, no type guessing, and only load files from the sites this app uses
header("X-Frame-Options: DENY");
header("X-Content-Type-Options: nosniff");
header("Referrer-Policy: same-origin");
header("Content-Security-Policy: default-src 'self'; "
     . "script-src 'self' https://cdn.jsdelivr.net; "
     . "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; "
     . "font-src 'self' https://fonts.gstatic.com; "
     . "img-src 'self' data: https://images.unsplash.com; "
     . "form-action 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'");

//Session: the log in is remembered here, never in the page
$httpsOn = !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off";
session_name("KPCSESSID");
session_set_cookie_params([
    "lifetime" => 0,
    "path"     => "/",
    "httponly" => true,
    "secure"   => $httpsOn,
    "samesite" => "Lax"
]);
session_start();

//Connection to the Database
$conn = sqlsrv_connect($DB_SERVER, $DB_OPTIONS);
if ($conn === false) {
    fail("database connection");
}

//Form check token: every form sends it back, so other websites can't send forms for our users
if (empty($_SESSION["csrf"])) {
    $_SESSION["csrf"] = bin2hex(random_bytes(32));
}
if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $sentToken = $_POST["csrf"] ?? "";
    if (!is_string($sentToken) || !hash_equals($_SESSION["csrf"], $sentToken)) {
        http_response_code(400);
        show_notice("This form has expired", "Go back, reload the page and try again. If you were logged in, you may need to log in again.");
    }
}


/* ---------- Errors ---------- */

//Log the details on the server, show the visitor a short message, and stop
function fail($where = "")
{
    $details = function_exists("sqlsrv_errors") ? sqlsrv_errors() : null;
    error_log("Kusina Pickle Club error" . ($where != "" ? " ($where)" : "") . ": " . print_r($details, true));
    http_response_code(500);
    show_notice("Something went wrong", "The request could not be completed. Go back and try again.");
}

//A small plain page with one message, then stop
function show_notice($title, $text)
{
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">'
       . '<meta name="viewport" content="width=device-width, initial-scale=1.0">'
       . '<title>' . h($title) . '</title></head>'
       . '<body style="font-family: system-ui, sans-serif; max-width: 36rem; margin: 4rem auto; padding: 0 1rem;">'
       . '<h1 style="font-size: 1.5rem;">' . h($title) . '</h1><p>' . h($text) . '</p>'
       . '</body></html>';
    exit;
}


/* ---------- Database ---------- */

//Run a query with its values passed separately (the ? marks), never pasted into the SQL text
function db_query($sql, $params = [])
{
    global $conn;
    $result = sqlsrv_query($conn, $sql, $params);
    if ($result === false) {
        error_log("Kusina Pickle Club query failed: " . print_r(sqlsrv_errors(), true));
    }
    return $result;
}

//First row of a query, or null when there is none
function db_row($sql, $params = [])
{
    $result = db_query($sql, $params);
    if ($result === false) {
        return null;
    }
    $row = sqlsrv_fetch_array($result);
    if ($row === false || $row === null) {
        return null;
    }
    return $row;
}


/* ---------- Input and output ---------- */

//A text value sent by a form, or "" when it is missing
function post($name)
{
    $value = $_POST[$name] ?? "";
    if (!is_string($value)) {
        return "";
    }
    return $value;
}

//Make any value safe to print inside HTML (text and attribute values)
function h($value)
{
    if ($value instanceof DateTimeInterface) {
        $value = $value->format("Y-m-d");
    }
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8");
}

//The hidden field that every form must include
function csrf_field()
{
    return '<input type="hidden" name="csrf" value="' . h($_SESSION["csrf"]) . '">';
}


/* ---------- Log in ---------- */

//The logged-in player's row, or null
function current_player()
{
    if (empty($_SESSION["player_id"])) {
        return null;
    }
    return db_row("SELECT * FROM PLAYERS WHERE PLAYER_ID = ?", [$_SESSION["player_id"]]);
}

//Is the manager logged in?
function is_manager()
{
    return !empty($_SESSION["manager"]);
}

//Check an email (or the manager username) and password.
//Returns "player", "manager", "locked" (too many tries) or "" (wrong details).
function attempt_login($email, $password)
{
    global $MANAGER_USERNAME, $MANAGER_PASSWORD_HASH;

    if (login_locked()) {
        return "locked";
    }

    //The manager account: only a password hash is kept, outside git
    if ($email === $MANAGER_USERNAME) {
        if ($MANAGER_PASSWORD_HASH !== "" && password_verify($password, $MANAGER_PASSWORD_HASH)) {
            start_login();
            $_SESSION["manager"] = true;
            return "manager";
        }
        login_failed();
        return "";
    }

    $row = db_row("SELECT PLAYER_ID, PASSWORD FROM PLAYERS WHERE EMAIL = ?", [$email]);
    if ($row != null) {
        $stored = (string) $row["PASSWORD"];
        $ok = password_matches($password, $stored);

        //Older accounts saved the password as plain text (or with an old hash): replace it with a current hash
        if ($ok && (empty(password_get_info($stored)["algo"]) || password_needs_rehash($stored, PASSWORD_DEFAULT))) {
            save_password_hash($row["PLAYER_ID"], $password);
        }

        if ($ok) {
            start_login();
            $_SESSION["player_id"] = $row["PLAYER_ID"];
            return "player";
        }
    }

    login_failed();
    return "";
}

//Does a typed password match the stored one? (a hash, or plain text from accounts made before hashing)
function password_matches($password, $stored)
{
    $stored = (string) $stored;
    if (!empty(password_get_info($stored)["algo"])) {
        return password_verify($password, $stored);
    }
    return $stored !== "" && hash_equals($stored, $password);
}

//Did the player choose a file in this upload field?
function file_chosen($field)
{
    return isset($_FILES[$field]["error"]) && $_FILES[$field]["error"] !== UPLOAD_ERR_NO_FILE;
}

//Store a player's password as a hash
function save_password_hash($playerid, $password)
{
    db_query("UPDATE PLAYERS SET PASSWORD = ? WHERE PLAYER_ID = ?",
             [password_hash($password, PASSWORD_DEFAULT), $playerid]);
}

//New session id and new form token after logging in
function start_login()
{
    session_regenerate_id(true);
    $_SESSION = [];
    $_SESSION["csrf"] = bin2hex(random_bytes(32));
    login_reset();
}

//Forget the log in
function logout()
{
    $_SESSION = [];
    $cookie = session_get_cookie_params();
    setcookie(session_name(), "", [
        "expires"  => time() - 3600,
        "path"     => $cookie["path"],
        "secure"   => $cookie["secure"],
        "httponly" => true,
        "samesite" => "Lax"
    ]);
    session_destroy();
}


/* ---------- Log-in attempt limit (per IP address) ---------- */

function login_attempts_file()
{
    $ip = $_SERVER["REMOTE_ADDR"] ?? "unknown";
    return sys_get_temp_dir() . DIRECTORY_SEPARATOR . "kpc_login_" . sha1($ip) . ".json";
}

function login_attempts()
{
    global $LOGIN_WINDOW;
    $file = login_attempts_file();
    $data = ["count" => 0, "first" => time()];
    if (is_file($file)) {
        $saved = json_decode((string) @file_get_contents($file), true);
        if (is_array($saved) && isset($saved["count"], $saved["first"]) && time() - $saved["first"] < $LOGIN_WINDOW) {
            $data = $saved;
        }
    }
    return $data;
}

function login_locked()
{
    global $LOGIN_MAX_ATTEMPTS;
    return login_attempts()["count"] >= $LOGIN_MAX_ATTEMPTS;
}

function login_failed()
{
    $data = login_attempts();
    $data["count"] = $data["count"] + 1;
    @file_put_contents(login_attempts_file(), json_encode($data), LOCK_EX);
}

function login_reset()
{
    @unlink(login_attempts_file());
}


/* ---------- Pictures ---------- */

//The player's newest uploaded picture, or "" when there is none
function profile_photo($regnum)
{
    $PHOTO = db_row("SELECT TOP 1 FILEPATH FROM UPLOADS WHERE PLAYER_ID = ? ORDER BY UPLOAD_ID DESC", [$regnum]);
    if ($PHOTO != null) {
        //only use it if it is a picture (old uploads could be PDF files)
        $phototype = pathinfo($PHOTO["FILEPATH"], PATHINFO_EXTENSION);
        if (in_array(strtolower($phototype), array("jpeg", "png", "jpg", "gif"))) {
            return $PHOTO["FILEPATH"];
        }
    }
    return "";
}

//Is the uploaded file a real JPG, PNG or GIF of at most 5 MB? Returns "" when it is, or a message.
function check_image_upload($field)
{
    $file = $_FILES[$field] ?? null;
    if (!is_array($file) || !isset($file["error"]) || is_array($file["error"]) || $file["error"] !== UPLOAD_ERR_OK) {
        return "Choose a JPG, PNG or GIF picture of at most 5 MB.";
    }
    if ($file["size"] > 5 * 1024 * 1024) {
        return "The picture is larger than 5 MB. Choose a smaller one.";
    }
    $info = @getimagesize($file["tmp_name"]);
    if ($info === false || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_GIF], true)) {
        return "Only JPG, PNG or GIF pictures are allowed.";
    }
    return "";
}

//Check and save an uploaded picture.
//The file must really be a JPG, PNG or GIF of at most 5 MB. It gets a new random name, so its own name is never used.
//Returns ["ok" => true, "filename" => ..., "path" => ...] or ["ok" => false, "message" => ...].
function save_image_upload($field, $destination, $prefix)
{
    $problem = check_image_upload($field);
    if ($problem != "") {
        return ["ok" => false, "message" => $problem];
    }

    $file = $_FILES[$field];
    $types = [IMAGETYPE_JPEG => "jpg", IMAGETYPE_PNG => "png", IMAGETYPE_GIF => "gif"];
    $info = getimagesize($file["tmp_name"]);
    $filename = $prefix . bin2hex(random_bytes(8)) . "." . $types[$info[2]];
    $path = $destination . $filename;
    if (!move_uploaded_file($file["tmp_name"], $path)) {
        return ["ok" => false, "message" => "The picture could not be saved. Try again."];
    }
    return ["ok" => true, "filename" => $filename, "path" => $path];
}
