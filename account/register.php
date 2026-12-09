<?php
//Session and form checks (shared by every page)
require __DIR__ . '/../includes/bootstrap.php';
?>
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
<body class="bg-light">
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

    <!-- Registration form -->
    <section id="register" class="py-5">
        <div class="container">
            <h2 class="text-center">Create Account and Preferences</h2>
            <p class="text-center text-muted">Fields marked <span class="text-danger">*</span> are required.</p>

            <form action="submit.php" method="POST" enctype="multipart/form-data" class="mx-auto" style="max-width: 800px;">
                <?php echo csrf_field(); ?>

                <!-- 1) Account Information -->
                <div class="card mb-4">
                    <div class="card-header fw-bold">1) Account Information</div>
                    <div class="card-body row g-3">
                        <div class="col-md-6">
                            <label for="email" class="form-label">Email <span class="text-danger">*</span></label>
                            <input id="email" name="email" type="email" class="form-control" placeholder="Enter your email" required>
                        </div>
                        <div class="col-md-6">
                            <label for="password" class="form-label">Password <span class="text-danger">*</span></label>
                            <input id="password" name="password" type="password" class="form-control" placeholder="At least 8 characters" minlength="8" required>
                        </div>
                        <div class="col-md-6">
                            <label for="username" class="form-label">Username <span class="text-danger">*</span></label>
                            <input id="username" name="username" type="text" class="form-control" placeholder="Enter your username" required>
                        </div>
                    </div>
                </div>

                <!-- 2) Personal Details -->
                <div class="card mb-4">
                    <div class="card-header fw-bold">2) Personal Details</div>
                    <div class="card-body row g-3">
                        <div class="col-md-6">
                            <label for="firstname" class="form-label">First Name <span class="text-danger">*</span></label>
                            <input id="firstname" name="firstname" type="text" class="form-control" placeholder="Enter your first name" required>
                        </div>
                        <div class="col-md-6">
                            <label for="lastname" class="form-label">Last Name <span class="text-danger">*</span></label>
                            <input id="lastname" name="lastname" type="text" class="form-control" placeholder="Enter your last name" required>
                        </div>
                        <div class="col-md-6">
                            <label for="mobile" class="form-label">Mobile Number</label>
                            <input id="mobile" name="mobile" type="tel" class="form-control" placeholder="0976-131-4732">
                        </div>
                        <div class="col-md-6">
                            <label for="birthdate" class="form-label">Birth Date <span class="text-danger">*</span></label>
                            <input id="birthdate" name="birthdate" type="date" class="form-control" required>
                        </div>
                        <div class="col-md-6">
                            <label for="country" class="form-label">Country/Region <span class="text-danger">*</span></label>
                            <input id="country" name="country" type="text" class="form-control" placeholder="Start typing..." list="countries" required>
                            <datalist id="countries">
                                <option value="Philippines">
                                <option value="Singapore">
                                <option value="Malaysia">
                                <option value="Japan">
                                <option value="United States">
                            </datalist>
                        </div>
                        <div class="col-md-6">
                            <label for="city" class="form-label">City <span class="text-danger">*</span></label>
                            <input id="city" name="city" type="text" class="form-control" placeholder="Enter your city" required>
                        </div>
                        <div class="col-12">
                            <label for="shortbio" class="form-label">Short Bio <span class="text-muted small">(optional)</span></label>
                            <textarea id="shortbio" name="shortbio" class="form-control" rows="3" placeholder="Tell us about yourself"></textarea>
                        </div>
                    </div>
                </div>

                <!-- 3) Preferences -->
                <div class="card mb-4">
                    <div class="card-header fw-bold">3) Preferences</div>
                    <div class="card-body">
                        <label class="form-label d-block">Pickleball Skill Level</label>
                        <div class="form-check form-check-inline">
                            <input class="form-check-input" type="radio" name="skill" id="skill1" value="Beginner" checked>
                            <label class="form-check-label" for="skill1">Beginner</label>
                        </div>
                        <div class="form-check form-check-inline">
                            <input class="form-check-input" type="radio" name="skill" id="skill2" value="Intermediate">
                            <label class="form-check-label" for="skill2">Intermediate</label>
                        </div>
                        <div class="form-check form-check-inline">
                            <input class="form-check-input" type="radio" name="skill" id="skill3" value="Advanced">
                            <label class="form-check-label" for="skill3">Advanced</label>
                        </div>
                    </div>
                </div>

                <!-- 4) Profile Picture -->
                <div class="card mb-4">
                    <div class="card-header fw-bold">4) Profile Picture</div>
                    <div class="card-body">
                        <label for="picture" class="form-label">Upload a photo of yourself <span class="text-danger">*</span></label>
                        <input type="file" id="picture" name="picture" class="form-control" accept=".jpg, .png, .jpeg, .gif" required>
                        <div class="form-text">JPG, PNG, GIF or PDF only.</div>
                    </div>
                </div>

                <button type="submit" class="btn btn-primary btn-lg w-100">Create Account</button>
            </form>
        </div>
    </section>

    <p class="text-center pb-5">Already have an account? <a href="login.php">Log in</a></p>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
